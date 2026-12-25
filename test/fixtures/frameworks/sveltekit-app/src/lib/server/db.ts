import { DATABASE_URL } from '$env/static/private';
import { drizzle } from 'drizzle-orm/node-postgres';
import { pgTable, serial, text } from 'drizzle-orm/pg-core';

export const items = pgTable('items', { id: serial('id').primaryKey(), name: text('name') });
export const db = drizzle(DATABASE_URL);
