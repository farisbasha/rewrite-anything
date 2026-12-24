import { EntityRelationalHelper } from '../../../../../utils/relational-entity-helper';

// The row of the `status` table (src/prisma/contract.prisma, model Status).
export class StatusEntity extends EntityRelationalHelper {
  id: number;

  name?: string;
}
