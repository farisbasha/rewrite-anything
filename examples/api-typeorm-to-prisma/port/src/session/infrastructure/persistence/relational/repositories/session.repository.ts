import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prisma/prisma.service';
import { NullableType } from '../../../../../utils/types/nullable.type';
import { SessionRepository } from '../../session.repository';
import { Session } from '../../../../domain/session';
import { SessionMapper } from '../mappers/session.mapper';
import { User } from '../../../../../users/domain/user';
import { SessionEntity } from '../entities/session.entity';
import {
  toUserEntity,
  UserRow,
} from '../../../../../users/infrastructure/persistence/relational/entities/user-row';

@Injectable()
export class SessionRelationalRepository implements SessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  private get sessions() {
    return this.prisma.db.orm.public.Session;
  }

  // TypeORM's findOne() left soft-deleted sessions out and joined the eager user with the user's own soft-delete
  // condition in the ON clause, so a session of a deleted user came back with `user` set to null.
  private async findEntity(id: number): Promise<SessionEntity | null> {
    const row = await this.sessions
      .where({ id })
      .where({ deletedAt: null })
      .first();
    if (!row) return null;
    const user =
      row.userId === null
        ? null
        : await this.prisma.db.orm.public.User.where({ id: row.userId })
            .where({ deletedAt: null })
            .include('photo')
            .include('role')
            .include('status')
            .first();
    const entity = new SessionEntity();
    entity.id = row.id;
    entity.hash = row.hash;
    entity.createdAt = row.createdAt;
    entity.updatedAt = row.updatedAt;
    entity.deletedAt = row.deletedAt as Date;
    entity.user = (
      user ? toUserEntity(user as UserRow) : null
    ) as SessionEntity['user'];
    entity.setEntityName();
    return entity;
  }

  async findById(id: Session['id']): Promise<NullableType<Session>> {
    const entity = await this.findEntity(Number(id));
    return entity ? SessionMapper.toDomain(entity) : null;
  }

  async create(data: Session): Promise<Session> {
    const entity = SessionMapper.toPersistence(data);
    const row = await this.sessions.create({
      hash: entity.hash,
      userId: entity.user.id,
    });
    entity.id = row.id;
    entity.createdAt = row.createdAt;
    entity.updatedAt = row.updatedAt;
    entity.deletedAt = row.deletedAt as Date;
    return entity as unknown as Session;
  }

  async update(
    id: Session['id'],
    payload: Partial<
      Omit<Session, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
    >,
  ): Promise<Session | null> {
    const current = await this.findEntity(Number(id));
    if (!current) {
      throw new Error('Session not found');
    }
    const entity = SessionMapper.toPersistence({
      ...SessionMapper.toDomain(current),
      ...payload,
    });
    // save() wrote only what changed, with "updatedAt" in the same UPDATE.
    const changes: Record<string, unknown> = {};
    if (entity.hash !== undefined && entity.hash !== current.hash)
      changes.hash = entity.hash;
    const userId = entity.user.id;
    if (userId !== (current.user ? current.user.id : null))
      changes.userId = userId;
    if (Object.keys(changes).length > 0) {
      const row = await this.sessions
        .where({ id: current.id })
        .updateFirst((_s, { fns }) => ({
          ...changes,
          updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
        }));
      entity.updatedAt = row!.updatedAt;
    }
    return SessionMapper.toDomain(entity);
  }

  async updateByHash(
    conditions: { id: Session['id']; hash: Session['hash'] },
    payload: Partial<
      Omit<Session, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
    >,
  ): Promise<Session | null> {
    // TypeORM's update() matched on id and hash only (it applied no soft-delete condition) and set "updatedAt" too.
    const affected = await this.sessions
      .where({ id: Number(conditions.id), hash: conditions.hash })
      .updateAndCount((_s, { fns }) => ({
        hash: payload.hash as string,
        updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
      }));
    if (!affected) {
      return null;
    }
    const entity = await this.findEntity(Number(conditions.id));
    return entity ? SessionMapper.toDomain(entity) : null;
  }

  async deleteById(id: Session['id']): Promise<void> {
    await this.softDelete(this.sessions.where({ id: Number(id) }));
  }

  async deleteByUserId(conditions: { userId: User['id'] }): Promise<void> {
    await this.softDelete(
      this.sessions.where({ userId: Number(conditions.userId) }),
    );
  }

  async deleteByUserIdWithExclude(conditions: {
    userId: User['id'];
    excludeSessionId: Session['id'];
  }): Promise<void> {
    await this.softDelete(
      this.sessions
        .where({ userId: Number(conditions.userId) })
        .where((s) => s.id.neq(Number(conditions.excludeSessionId))),
    );
  }

  // softDelete(): both columns in one UPDATE, already deleted sessions included.
  private softDelete(
    sessions: ReturnType<SessionRelationalRepository['sessions']['where']>,
  ) {
    return sessions.updateAll((_s, { fns }) => ({
      deletedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
      updatedAt: fns.raw`CURRENT_TIMESTAMP`.returns('pg/timestamp-date@1'),
    }));
  }
}
