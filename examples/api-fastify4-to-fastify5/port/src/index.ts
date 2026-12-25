import fs from 'fs/promises'
import path from 'path'
import Fastify, { FastifyInstance } from 'fastify'
import secureJson from 'secure-json-parse'
import fastifyStatic from '@fastify/static'
// Fix Bug: [fetch is not defined](Ubuntu16 Cannot Upgrade Node to v18.*)
import 'isomorphic-fetch'
import { Sequelize } from 'sequelize'
import { applyRuntimeOptions, getRuntimeOptions, ServerRuntimeOptions } from './helper/runtime'

let fastify: FastifyInstance | null = null
let sequelize: Sequelize | null = null
let serverAddress = ''
let appPromise: Promise<FastifyInstance> | null = null

const ensureDatabaseDirectory = async (dbPath: string) => {
  await fs.mkdir(path.dirname(dbPath), { recursive: true })
}

// Backward-safe SQLite migration: sequelize.sync() never adds columns to
// existing tables, so new columns must be added explicitly via ALTER TABLE.
const hasColumn = async (table: string, column: string) => {
  if (!sequelize) {
    return false
  }

  const [results] = await sequelize.query(`PRAGMA table_info(${table})`)
  return results.some((row: any) => row.name === column)
}

// Convert legacy kind=LIABILITY rows (positive amount) back to negative amounts.
const migrateKindToSignBasedAmounts = async () => {
  if (!sequelize) {
    return
  }

  for (const table of ['assets', 'record']) {
    if (!(await hasColumn(table, 'kind'))) {
      continue
    }

    const [result] = await sequelize.query(
      `UPDATE ${table} SET amount = -ABS(amount) WHERE kind = 'LIABILITY' AND amount > 0`,
    )
    const changes = (result as { changes?: number }).changes ?? 0
    if (changes > 0) {
      console.log(`Migrated ${changes} legacy liability rows in ${table} to negative amounts`)
    }
  }
}

const addColumnIfNotExists = async (table: string, column: string, definition: string) => {
  if (!sequelize) {
    return
  }

  try {
    const [results] = await sequelize.query(`PRAGMA table_info(${table})`)
    const hasColumn = results.some((row: any) => row.name === column)

    if (!hasColumn) {
      console.log(`Adding ${column} column to ${table} table...`)
      await sequelize.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
      console.log(`✅ ${column} column added to ${table} table successfully!`)
    }
  } catch (err) {
    console.error(`Error adding ${column} column to ${table} table:`, err)
  }
}

const connectToSqlite = async () => {
  if (!sequelize) {
    throw new Error('Sequelize has not been initialized.')
  }

  try {
    await ensureDatabaseDirectory(getRuntimeOptions().dbPath)
    await sequelize.sync()
    await addColumnIfNotExists('assets', 'tags', "TEXT DEFAULT ''")
    await addColumnIfNotExists('record', 'tags', "TEXT DEFAULT ''")
    await migrateKindToSignBasedAmounts()
    console.log('🎊 Database synced!')
  } catch (err) {
    console.error('Failed to sync database:', err)
    throw err
  }
}

const setupStaticFiles = (app: FastifyInstance, publicDir: string) => {
  // Its own scope, so the error handler below sees only the static routes (@fastify/static 11 hands a route's errors
  // to the error handler of the scope it was registered in).
  app.register(async (scope) => {
    // fastify4-to-fastify5/plugins.08: @fastify/static 11 answers 403 FST_STATIC_FORBIDDEN_PATH to a non-canonical
    // path (`//`, `.` segments) before looking for a file; version 7 found no file and the not-found handler
    // answered. The guard stays (no file is served through such a path); the answer is the not-found handler's again.
    scope.setErrorHandler((error, _request, reply) => {
      if ((error as { code?: string }).code === 'FST_STATIC_FORBIDDEN_PATH') return reply.callNotFound()
      throw error
    })
    await scope.register(fastifyStatic, {
      root: publicDir,
      prefix: '',
      // @fastify/static 11 (fastify4-to-fastify5/plugins.04) ignores dot folders by default; version 7 served them
      // (`.well-known/`).
      dotfiles: 'allow',
    })
  })
}

/**
 * Fastify 5 changed three answers about request bodies that the clients of this server rely on; this keeps Fastify 4's.
 * - fastify4-to-fastify5/request.02: a DELETE (or OPTIONS) with `Content-Type: application/json` and neither
 *   `Content-Length` nor `Transfer-Encoding` reached the handler with no body on Fastify 4 (lib/handleRequest.js of
 *   4.29.1); Fastify 5 runs the parser and answers 400 FST_ERR_CTP_EMPTY_JSON_BODY.
 * - fastify4-to-fastify5/request.07: malformed JSON, and a body with a __proto__ key or a constructor with a prototype,
 *   answered 400 with secure-json-parse's own message and no code on Fastify 4 (getDefaultJsonParser in
 *   lib/contentTypeParser.js of 4.29.1); Fastify 5 wraps both as FST_ERR_CTP_INVALID_JSON_BODY. The parser below runs
 *   secure-json-parse the way Fastify 4 did, so poisoned bodies are still refused. An empty body still goes to Fastify's
 *   own parser (FST_ERR_CTP_EMPTY_JSON_BODY on both majors).
 * - fastify4-to-fastify5/request.08: the 415 message named the content type ("Unsupported Media Type: %s" in
 *   lib/errors.js of 4.29.1); Fastify 5 drops it.
 */
const keepFastify4BodyAnswers = (app: FastifyInstance) => {
  const fastifyJson = app.getDefaultJsonParser('error', 'error')
  app.removeContentTypeParser('application/json')
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    const text = body as string
    const headers = request.headers
    if (
      text.length === 0 &&
      (request.method === 'DELETE' || request.method === 'OPTIONS') &&
      headers['content-length'] === undefined &&
      headers['transfer-encoding'] === undefined
    ) {
      done(null, undefined)
      return
    }
    if (text.length === 0) {
      fastifyJson(request, text, done)
      return
    }
    let json: unknown
    try {
      json = secureJson.parse(text, { protoAction: 'error', constructorAction: 'error' })
    } catch (err) {
      ;(err as { statusCode?: number }).statusCode = 400
      done(err as Error, undefined)
      return
    }
    done(null, json)
  })
  app.addHook('onError', async (request, _reply, error) => {
    if ((error as { code?: string }).code === 'FST_ERR_CTP_INVALID_MEDIA_TYPE' && request.headers['content-type']) {
      error.message = `Unsupported Media Type: ${request.headers['content-type']}`
    }
  })
}

const setupNotFoundHandler = (app: FastifyInstance, publicDir: string) => {
  app.setNotFoundHandler(async (request, reply) => {
    if (!request.url.includes('/api/')) {
      const indexHtmlContent = await fs.readFile(path.join(publicDir, 'index.html'), 'utf-8')
      reply.type('text/html').send(indexHtmlContent)
    } else {
      reply.code(404).send({ error: 'Oops , Page Not Found.' })
    }
  })
}

const loadServerModules = async () => {
  const [registerModule, routesModule, modelsModule] = await Promise.all([
    import('./register'),
    import('./routes'),
    import('./models'),
    import('./models/customCurrency'),
    import('./models/userSettings'),
    import('./models/assets'),
    import('./models/records'),
    import('./models/insights'),
    import('./models/goals'),
    import('./models/password'),
    import('./models/session'),
  ])

  sequelize = modelsModule.sequelize

  return {
    registerPlugins: registerModule.default,
    routes: routesModule.default,
  }
}

export const createApp = async (options: ServerRuntimeOptions = {}) => {
  if (fastify) {
    return fastify
  }

  if (appPromise) {
    return appPromise
  }

  appPromise = (async () => {
    const runtimeOptions = applyRuntimeOptions(options)
    // Fastify 5 (fastify4-to-fastify5/request.01): useSemicolonDelimiter defaults to false, so `/api/x;a=1` would no longer
    // route to `/api/x` with the query `a=1` as it did on Fastify 4.
    const app = Fastify({ logger: true, useSemicolonDelimiter: true })
    keepFastify4BodyAnswers(app)
    const { registerPlugins, routes } = await loadServerModules()

    await connectToSqlite()
    await registerPlugins(app)
    routes.forEach((route: any) => app.route(route))
    setupStaticFiles(app, runtimeOptions.publicDir)
    setupNotFoundHandler(app, runtimeOptions.publicDir)

    fastify = app
    return app
  })()

  try {
    return await appPromise
  } catch (error) {
    appPromise = null
    throw error
  }
}

export const startServer = async (options: ServerRuntimeOptions = {}) => {
  const app = await createApp(options)
  const runtimeOptions = getRuntimeOptions()

  if (!app.server.listening) {
    serverAddress = await app.listen({
      host: runtimeOptions.host,
      port: runtimeOptions.port,
    })
    app.log.info(`server listening on ${serverAddress}`)
  }

  return {
    address: serverAddress,
    app,
    options: runtimeOptions,
  }
}

export const stopServer = async () => {
  if (fastify) {
    await fastify.close()
  }

  if (sequelize) {
    await sequelize.close()
  }

  fastify = null
  sequelize = null
  serverAddress = ''
  appPromise = null
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
