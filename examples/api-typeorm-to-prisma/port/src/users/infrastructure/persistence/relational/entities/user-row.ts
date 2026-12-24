import { FileEntity } from '../../../../../files/infrastructure/persistence/relational/entities/file.entity';
import { RoleEntity } from '../../../../../roles/infrastructure/persistence/relational/entities/role.entity';
import { StatusEntity } from '../../../../../statuses/infrastructure/persistence/relational/entities/status.entity';
import { UserEntity } from './user.entity';

// A `user` row as Prisma ORM reads it with include('photo'), include('role') and include('status').
export interface UserRow {
  id: number;
  email: string | null;
  password: string | null;
  provider: string;
  socialId: string | null;
  firstName: string | null;
  lastName: string | null;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  photo: { id: string; path: string } | null;
  role: { id: number; name: string } | null;
  status: { id: number; name: string } | null;
}

// Builds the entity TypeORM's loader built: every column set (null included), each eager to-one relation an entity or
// null, and `__entity` on every entity read from the database (TypeORM's @AfterLoad).
export function toUserEntity(row: UserRow): UserEntity {
  const entity = new UserEntity();
  entity.id = row.id;
  entity.email = row.email;
  entity.password = row.password as string;
  entity.provider = row.provider;
  entity.socialId = row.socialId;
  entity.firstName = row.firstName;
  entity.lastName = row.lastName;
  entity.createdAt = row.createdAt;
  entity.updatedAt = row.updatedAt;
  entity.deletedAt = row.deletedAt as Date;
  entity.photo = row.photo
    ? loaded(Object.assign(new FileEntity(), row.photo))
    : null;
  entity.role = row.role
    ? loaded(Object.assign(new RoleEntity(), row.role))
    : null;
  entity.status = (
    row.status ? loaded(Object.assign(new StatusEntity(), row.status)) : null
  ) as StatusEntity;
  return loaded(entity);
}

function loaded<T extends { setEntityName(): void }>(entity: T): T {
  entity.setEntityName();
  return entity;
}
