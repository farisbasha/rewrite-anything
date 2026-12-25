import 'dotenv/config'
import { db } from './db'
import express from 'express'

const app = express()

app.use(express.json())

// Prisma ORM 7 checked every value against the schema before it sent a query: a wrong type was an error (a 500 here)
// and no row was written. Prisma 8 sends the value to PostgreSQL, which casts a number into a text column. These checks
// keep the old answers.
const isText = (v: unknown): v is string => typeof v === 'string'
const isOptionalText = (v: unknown): v is string | null | undefined => v === undefined || v === null || typeof v === 'string'
function requireText(v: unknown, field: string): string {
  if (!isText(v)) throw new TypeError(`Invalid value for ${field}`)
  return v
}
function optionalText(v: unknown, field: string): string | null | undefined {
  if (!isOptionalText(v)) throw new TypeError(`Invalid value for ${field}`)
  return v
}
// Prisma ORM 7 sent an Int argument through JSON: NaN became null and a fraction was cut to an integer.
const prisma7Int = (n: number): number | null => (Number.isNaN(n) ? null : Math.trunc(n))
function requireInt(n: number, field: string): number {
  const v = prisma7Int(n)
  if (v === null) throw new TypeError(`Argument ${field} must not be null`)
  return v
}

app.post(`/signup`, async (req, res) => {
  const { name, email, posts } = req.body

  const postData = posts?.map((post: { title?: unknown; content?: unknown }) => {
    return { title: post?.title, content: post?.content }
  })
  const user = { email: requireText(email, 'email'), name: optionalText(name, 'name') }
  const newPosts = (postData ?? []).map((p: { title?: unknown; content?: unknown }) => ({
    title: requireText(p.title, 'title'),
    content: optionalText(p.content, 'content'),
  }))

  const result = await db.orm.public.User.create({
    ...user,
    ...(newPosts.length > 0 && { posts: (p) => p.create(newPosts) }),
  })
  res.json(result)
})

app.post(`/post`, async (req, res) => {
  const { title, content, authorEmail } = req.body
  const data = { title: requireText(title, 'title'), content: optionalText(content, 'content') }
  // Prisma 8's connect() takes the related row's primary key only: find the author by email first. As in Prisma ORM 7,
  // an unknown email is an error (P2025 there), which Express answers with a 500.
  const author = await db.orm.public.User.where({ email: requireText(authorEmail, 'authorEmail') })
    .select('id')
    .first()
  if (author === null) throw new Error(`No user with email ${authorEmail}`)
  const result = await db.orm.public.Post.create({
    ...data,
    author: (a) => a.connect({ id: author.id }),
  })
  res.json(result)
})

app.put('/post/:id/views', async (req, res) => {
  const { id } = req.params

  try {
    const post = await db.orm.public.Post.where({ id: requireInt(Number(id), 'id') }).updateFirst((p, { fns }) => ({
      viewCount: fns.add(p.viewCount, 1),
    }))
    if (post === null) throw new Error(`Post ${id} not found`)

    res.json(post)
  } catch (error) {
    res.json({ error: `Post with ID ${id} does not exist in the database` })
  }
})

app.put('/publish/:id', async (req, res) => {
  const { id } = req.params

  try {
    const postData = await db.orm.public.Post.whereUnique({ id: requireInt(Number(id), 'id') })
      .select('published')
      .first()

    // `Number(id) || undefined` was a missing filter in Prisma ORM 7, an error; Prisma 8 refuses it too, so say it here.
    const postId = Number(id) || undefined
    if (postId === undefined) throw new Error('A post id is required')
    const updatedPost = await db.orm.public.Post.where({ id: requireInt(postId, 'id') }).updateFirst({
      published: !postData?.published,
    })
    if (updatedPost === null) throw new Error(`Post ${id} not found`)
    res.json(updatedPost)
  } catch (error) {
    res.json({ error: `Post with ID ${id} does not exist in the database` })
  }
})

app.delete(`/post/:id`, async (req, res) => {
  const { id } = req.params
  // Prisma ORM 7's delete() threw P2025 for a missing row; Prisma 8's deleteFirst() returns null.
  const post = await db.orm.public.Post.where({ id: requireInt(Number(id), 'id') }).deleteFirst()
  if (post === null) throw new Error(`Post ${id} not found`)
  res.json(post)
})

app.get('/users', async (req, res) => {
  const users = await db.orm.public.User.all()
  res.json(users)
})

app.get('/user/:id/drafts', async (req, res) => {
  const { id } = req.params

  const drafts = await db.orm.public.Post.where({ authorId: prisma7Int(Number(id)), published: false }).all()

  res.json(drafts)
})

app.get(`/post/:id`, async (req, res) => {
  const { id }: { id?: string } = req.params

  const post = await db.orm.public.Post.whereUnique({ id: requireInt(Number(id), 'id') }).first()
  res.json(post)
})

app.get('/feed', async (req, res) => {
  const { searchString, skip, take, orderBy } = req.query

  const takeCount = Number(take) || undefined
  const skipCount = Number(skip) || undefined
  if (orderBy !== undefined && orderBy !== 'asc' && orderBy !== 'desc') throw new Error(`Invalid orderBy: ${orderBy}`)
  if (skipCount !== undefined && skipCount < 0) throw new Error('skip must be positive')
  // Prisma ORM 7's `contains` is LIKE '%value%' with the value as written: `%` and `_` in it stay wildcards.
  const pattern = searchString ? `%${requireText(searchString, 'searchString')}%` : undefined
  // Prisma ORM 7 ordered by the primary key when it paginated without an order, and read a negative `take` from the
  // end of that order.
  const paginated = takeCount !== undefined || skipCount !== undefined
  const fromEnd = takeCount !== undefined && takeCount < 0
  const updatedAsc = orderBy === 'asc' ? !fromEnd : fromEnd

  const posts = await db.orm.public.Post.where({ published: true })
    .with((q) => pattern !== undefined && q.where((p, { fns }) => fns.or(p.title.like(pattern), p.content.like(pattern))))
    .include('author')
    .orderBy([
      ...(orderBy !== undefined ? [(p: any) => (updatedAsc ? p.updatedAt.asc() : p.updatedAt.desc())] : []),
      ...(paginated ? [(p: any) => (fromEnd ? p.id.desc() : p.id.asc())] : []),
    ])
    .with((q) => skipCount !== undefined && q.offset(Math.trunc(skipCount)))
    .with((q) => takeCount !== undefined && q.limit(Math.abs(Math.trunc(takeCount))))
    .all()

  res.json(fromEnd ? posts.reverse() : posts)
})

const server = app.listen(3000, () =>
  console.log(`
🚀 Server ready at: http://localhost:3000
⭐️ See sample requests: https://github.com/prisma/prisma-examples/blob/latest/orm/express/README.md#using-the-rest-api`),
)
