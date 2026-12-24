import { UserEntity } from '../../../../../users/infrastructure/persistence/relational/entities/user.entity';
import { EntityRelationalHelper } from '../../../../../utils/relational-entity-helper';

// The row of the `session` table (src/prisma/contract.prisma, model Session); `user` was an eager relation under
// TypeORM and is read with include() here.
export class SessionEntity extends EntityRelationalHelper {
  id: number;

  user: UserEntity;

  hash: string;

  createdAt: Date;

  updatedAt: Date;

  deletedAt: Date;
}
