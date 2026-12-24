---
type: fix
---
`rwa detect`: a move picked by something the app clearly has (Prisma 7 to 8, Express 4 to 5, Mongoose to Prisma, Sequelize to Drizzle, Redux, styled-components, class components) is listed before the targets that only share its framework, so an Express app on Prisma 7 sees the Prisma 8 upgrade in the plain-text plan (it was the 7th target, after the 6 shown). When the text cuts the list it now says so (`+N more: rwa detect --json lists every target`), two such moves to the same target are both kept, and Prisma, Drizzle, Zustand and Tailwind CSS targets get readable names.
