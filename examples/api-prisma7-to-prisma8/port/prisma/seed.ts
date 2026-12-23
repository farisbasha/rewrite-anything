// Prisma 8 has no `prisma db seed`: run this file with `npx tsx prisma/seed.ts`.
import { all } from '@prisma/orm-postgres/orm-client'
import { db } from '../src/db'

const userData = [
  {
    name: 'Alice',
    email: 'alice@prisma.io',
    posts: [
      {
        title: 'Join the Prisma Discord',
        content: 'https://pris.ly/discord',
        published: true,
      },
    ],
  },
  {
    name: 'Nilu',
    email: 'nilu@prisma.io',
    posts: [
      {
        title: 'Follow Prisma on Twitter',
        content: 'https://www.twitter.com/prisma',
        published: true,
      },
    ],
  },
  {
    name: 'Mahmoud',
    email: 'mahmoud@prisma.io',
    posts: [
      {
        title: 'Ask a question about Prisma on GitHub',
        content: 'https://www.github.com/prisma/orm/discussions',
        published: true,
      },
      {
        title: 'Prisma on YouTube',
        content: 'https://pris.ly/youtube',
      },
    ],
  },
]

async function main() {
  console.log(`Start seeding ...`)

  // Clear existing data
  await db.orm.public.Post.where(all()).deleteAll()
  await db.orm.public.User.where(all()).deleteAll()

  for (const { posts, ...u } of userData) {
    const user = await db.orm.public.User.create({ ...u, posts: (p) => p.create(posts) })
    console.log(`Created user with id: ${user.id}`)
  }
  console.log(`Seeding finished.`)
}

main()
  .then(async () => {
    await db.close()
  })
  .catch(async (e) => {
    console.error(e)
    await db.close()
    process.exit(1)
  })
