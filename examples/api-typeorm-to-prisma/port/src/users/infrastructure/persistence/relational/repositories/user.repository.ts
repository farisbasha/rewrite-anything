import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prisma/prisma.service';
import { NullableType } from '../../../../../utils/types/nullable.type';
import { FilterUserDto, SortUserDto } from '../../../../dto/query-user.dto';
import { User } from '../../../../domain/user';
import { UserRepository } from '../../user.repository';
import { UserMapper } from '../mappers/user.mapper';
import { IPaginationOptions } from '../../../../../utils/types/pagination-options';
import { UserEntity } from '../entities/user.entity';
import { toUserEntity, UserRow } from '../entities/user-row';

// The columns a save() could change, in the order TypeORM's UserEntity declared them. A nullable one that the saved
// object leaves undefined comes back as null, as TypeORM's SubjectExecutor set it after every insert and update.
const SCALARS = [
  'email',
  'password',
  'provider',
  'socialId',
  'firstName',
  'lastName',
] as const;
const NULLABLE = new Set<string>([
  'email',
  'password',
  'socialId',
  'firstName',
  'lastName',
]);
const RELATIONS = [
  ['photo', 'photoId'],
  ['role', 'roleId'],
  ['status', 'statusId'],
] as const;
// The fields the list may be sorted by: the columns of the user table (SortUserDto takes any key of User).
const SORTABLE = new Set<string>([
  'id',
  ...SCALARS,
  'createdAt',
  'updatedAt',
  'deletedAt',
]);

@Injectable()
export class UsersRelationalRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  private get users() {
    return this.prisma.db.orm.public.User;
  }

  // TypeORM's repository read the three eager relations on every find and left soft-deleted rows out.
  private live() {
    return this.users
      .where({ deletedAt: null })
      .include('photo')
      .include('role')
      .include('status');
  }

  async create(data: User): Promise<User> {
    const entity = UserMapper.toPersistence(data);
    // save() inserted the columns the object had a value for and let the database fill the rest (id, provider,
    // createdAt and updatedAt from their defaults).
    const values: Record<string, unknown> = {};
    for (const column of SCALARS) {
      if (entity[column] !== undefined) values[column] = entity[column];
    }
    for (const [relation, column] of RELATIONS) {
      const related = entity[relation];
      if (related !== undefined)
        values[column] = related === null ? null : related.id;
    }
    const row = await this.users.create(values as never);
    // The answer is the saved object plus what the INSERT returned (id, provider, createdAt, updatedAt, deletedAt), not
    // a fresh read: a relation given by id only stays `{ id }`.
    entity.id = row.id;
    entity.provider = row.provider;
    entity.createdAt = row.createdAt;
    entity.updatedAt = row.updatedAt;
    entity.deletedAt = row.deletedAt as Date;
    return UserMapper.toDomain(nullUndefinedColumns(entity));
  }

  async findManyWithPagination({
    filterOptions,
    sortOptions,
    paginationOptions,
  }: {
    filterOptions?: FilterUserDto | null;
    sortOptions?: SortUserDto[] | null;
    paginationOptions: IPaginationOptions;
  }): Promise<User[]> {
    const sorts = (sortOptions ?? []).map((sort) => {
      if (!SORTABLE.has(sort.orderBy)) {
        throw new Error(
          `Property "${sort.orderBy}" was not found in "UserEntity".`,
        );
      }
      return {
        field: sort.orderBy,
        desc: String(sort.order).toUpperCase() === 'DESC',
      };
    });
    const roleIds = filterOptions?.roles?.length
      ? filterOptions.roles.map((role) => Number(role.id))
      : null;

    const sortBy = sorts.map(
      (s) => (u: any) => (s.desc ? u[s.field].desc() : u[s.field].asc()),
    );
    // find({ skip, take }) applied each only when it was truthy, so `limit=0` lists every user. With neither, TypeORM
    // read the users and their eager relations in one query, ordered by the sort only.
    const skip = (paginationOptions.page - 1) * paginationOptions.limit;
    const take = paginationOptions.limit;
    if (!skip && !take) {
      let all = this.live();
      if (roleIds) all = all.where((u) => u.roleId.in(roleIds));
      if (sorts.length) all = all.orderBy(sortBy);
      const rows = await all.all();
      return rows.map((row) =>
        UserMapper.toDomain(toUserEntity(row as UserRow)),
      );
    }

    // With skip or take, TypeORM paged in two queries: first the ids of the page (DISTINCT, ordered by the sort and then
    // by id), then the rows of those ids, ordered by the sort only. Without a sort neither query orders the rows of the
    // page, so they come in the order PostgreSQL returns them, which an update changes.
    let ids = this.users.where({ deletedAt: null });
    if (roleIds) ids = ids.where((u) => u.roleId.in(roleIds));
    let ordered = ids.orderBy([...sortBy, (u) => u.id.asc()]);
    if (skip) ordered = ordered.offset(skip);
    if (take) ordered = ordered.limit(take);
    const page = await ordered.select('id').all();
    if (page.length === 0) return [];

    let rows = this.live().where((u) => u.id.in(page.map((p) => p.id)));
    if (sorts.length) rows = rows.orderBy(sortBy);
    const entities = await rows.all();
    return entities.map((row) =>
      UserMapper.toDomain(toUserEntity(row as UserRow)),
    );
  }

  async findById(id: User['id']): Promise<NullableType<User>> {
    const entity = await this.findEntity(Number(id));
    return entity ? UserMapper.toDomain(entity) : null;
  }

  async findByIds(ids: User['id'][]): Promise<User[]> {
    const rows = await this.live()
      .where((u) => u.id.in(ids.map(Number)))
      .all();
    return rows.map((row) => UserMapper.toDomain(toUserEntity(row as UserRow)));
  }

  async findByEmail(email: User['email']): Promise<NullableType<User>> {
    if (!email) return null;
    const row = await this.live().where({ email }).first();
    return row ? UserMapper.toDomain(toUserEntity(row as UserRow)) : null;
  }

  async findBySocialIdAndProvider({
    socialId,
    provider,
  }: {
    socialId: User['socialId'];
    provider: User['provider'];
  }): Promise<NullableType<User>> {
    if (!socialId || !provider) return null;
    const row = await this.live().where({ socialId, provider }).first();
    return row ? UserMapper.toDomain(toUserEntity(row as UserRow)) : null;
  }

  async update(id: User['id'], payload: Partial<User>): Promise<User> {
    const current = await this.findEntity(Number(id));
    if (!current) {
      throw new Error('User not found');
    }
    // The original merged the payload over the stored user, keys with undefined values included, and save()d the
    // result: save() wrote only the columns whose new value was defined and differed from the stored one, set
    // "updatedAt" = CURRENT_TIMESTAMP in the same UPDATE, and wrote nothing at all when nothing changed.
    const entity = UserMapper.toPersistence({
      ...UserMapper.toDomain(current),
      ...payload,
    });
    const changes: Record<string, unknown> = {};
    for (const column of SCALARS) {
      const value = entity[column];
      if (value !== undefined && value !== current[column])
        changes[column] = value;
    }
    for (const [relation, column] of RELATIONS) {
      const related = entity[relation];
      if (related === undefined) continue;
      const next = related === null ? null : related.id;
      const stored = current[relation] ? current[relation]!.id : null;
      if (next !== stored) changes[column] = next;
    }
    if (Object.keys(changes).length > 0) {
      const row = await this.users
        .where({ id: current.id })
        .updateFirst((_u, { fns }) => ({
          ...changes,
          updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
        }));
      entity.updatedAt = row!.updatedAt;
      // As with create(), the answer is the saved object, not a fresh read. TypeORM set the nullable columns the object
      // left undefined to null only after a write: when nothing changed, they stay undefined (absent from the answer).
      nullUndefinedColumns(entity);
    }
    return UserMapper.toDomain(entity);
  }

  async remove(id: User['id']): Promise<void> {
    // softDelete() set both columns in one UPDATE, whether or not the user was already deleted.
    await this.users.where({ id: Number(id) }).updateAll((_u, { fns }) => ({
      deletedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
      updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
    }));
  }

  private async findEntity(id: number): Promise<UserEntity | null> {
    const row = await this.live().where({ id }).first();
    return row ? toUserEntity(row as UserRow) : null;
  }
}

function nullUndefinedColumns(entity: UserEntity): UserEntity {
  for (const column of NULLABLE) {
    if ((entity as any)[column] === undefined) (entity as any)[column] = null;
  }
  return entity;
}
