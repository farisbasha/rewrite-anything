import { EntityRelationalHelper } from '../../../../../utils/relational-entity-helper';

// The row of the `file` table (src/prisma/contract.prisma, model File).
export class FileEntity extends EntityRelationalHelper {
  id: string;

  path: string;
}
