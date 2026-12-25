export default async (fastify) => {
  const rateLimitOptions = {
    max: 600,
    ban: 10,
    timeWindow: 1000 * 60,
    hook: 'preHandler',
    keyGenerator: (request) => {
      console.log(`request.headers：`, request.headers)
      return request.headers['x-real-ip'] || request.headers['x-forwarded-for'] || request.ip
    },
  }

  return await fastify
    .register(import('@fastify/helmet'), {
      global: true,
      contentSecurityPolicy: false,
      // @fastify/helmet 13 runs helmet 8 (fastify4-to-fastify5/plugins.03): helmet 7 turned the embedder policy off by
      // default and helmet 8 raised the HSTS max-age to 365 days. These are helmet 6's defaults, as Fastify 4 sent them.
      crossOriginEmbedderPolicy: true,
      strictTransportSecurity: { maxAge: 15552000, includeSubDomains: true },
    })
    .register(import('@fastify/cookie'))
    .register(import('@fastify/rate-limit'), rateLimitOptions)
    .register(import('fastify-xml-body-parser'))
    .register(require('@fastify/multipart'))
    .register(import('./middleware/auth'))
    .ready((err) => {
      if (err) console.log(`Something Error @Start：${err}`)
      console.log('all is well. Good things are about to happen.')
    })
}
