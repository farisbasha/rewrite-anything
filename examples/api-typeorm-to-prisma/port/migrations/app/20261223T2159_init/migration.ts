#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/f105f9fdf47526c2a80b04ba8b22acee5e59c44720cfd4ada0c7be4fea14f219/contract';
import endContract from '../../snapshots/f105f9fdf47526c2a80b04ba8b22acee5e59c44720cfd4ada0c7be4fea14f219/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createExtension({ schema: 'public', extension: 'uuid-ossp' }),
      this.createTable({
        schema: 'public',
        table: 'file',
        columns: [
          col('id', 'uuid', {
            notNull: true,
            default: fn(sql`uuid_generate_v4()`),
            codecRef: { codecId: 'pg/uuid@1' },
          }),
          col('path', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1' },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'PK_36b46d232307066b3a2c9ea3a1d' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'role',
        columns: [
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1' },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'PK_b36bcfe02fc8de3c57a8b2391c2' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'session',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('hash', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1' },
          }),
          col('createdAt', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('updatedAt', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('deletedAt', 'timestamp(6)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('userId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PK_f55da76ac1c3ac420f444d2ff11' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'status',
        columns: [
          col('id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'character varying', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1' },
          }),
        ],
        constraints: [primaryKey(['id'], { name: 'PK_e12743a7086ec826733f54e1d95' })],
      }),
      this.createTable({
        schema: 'public',
        table: 'user',
        columns: [
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('email', 'character varying', { codecRef: { codecId: 'sql/varchar@1' } }),
          col('password', 'character varying', { codecRef: { codecId: 'sql/varchar@1' } }),
          col('provider', 'character varying', {
            notNull: true,
            default: lit('email'),
            codecRef: { codecId: 'sql/varchar@1' },
          }),
          col('socialId', 'character varying', { codecRef: { codecId: 'sql/varchar@1' } }),
          col('firstName', 'character varying', { codecRef: { codecId: 'sql/varchar@1' } }),
          col('lastName', 'character varying', { codecRef: { codecId: 'sql/varchar@1' } }),
          col('createdAt', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('updatedAt', 'timestamp(6)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('deletedAt', 'timestamp(6)', {
            codecRef: { codecId: 'pg/timestamp-date@1', typeParams: { precision: 6 } },
          }),
          col('photoId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('roleId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('statusId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'], { name: 'PK_cace4a159ff9f2512dd42373760' })],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user',
        constraint: 'REL_75e2be4ce11d447ef43be0e374',
        columns: ['photoId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'user',
        constraint: 'UQ_e12875dfb3b1d92d7d7c5377e22',
        columns: ['email'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'session',
        index: 'IDX_3d2f174ef04fb312fdebd0ddc5',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'IDX_58e4dbff0e1a32a9bdc861bb29',
        columns: ['firstName'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'IDX_9bd2fe7a8e694dedc4ec2f666f',
        columns: ['socialId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'user',
        index: 'IDX_f0e1b4ecdca13b177e2e3a0613',
        columns: ['lastName'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'session',
        foreignKey: {
          name: 'FK_3d2f174ef04fb312fdebd0ddc53',
          columns: ['userId'],
          references: { schema: 'public', table: 'user', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user',
        foreignKey: {
          name: 'FK_75e2be4ce11d447ef43be0e374f',
          columns: ['photoId'],
          references: { schema: 'public', table: 'file', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user',
        foreignKey: {
          name: 'FK_c28e52f758e7bbc53828db92194',
          columns: ['roleId'],
          references: { schema: 'public', table: 'role', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'user',
        foreignKey: {
          name: 'FK_dc18daa696860586ba4667a9d31',
          columns: ['statusId'],
          references: { schema: 'public', table: 'status', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
