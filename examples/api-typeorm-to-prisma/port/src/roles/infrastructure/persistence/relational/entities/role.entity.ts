import { EntityRelationalHelper } from '../../../../../utils/relational-entity-helper';

// The row of the `role` table (src/prisma/contract.prisma, model Role).
export class RoleEntity extends EntityRelationalHelper {
  id: number;

  name?: string;
}
