import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { StatusEnum } from '../../../../statuses/statuses.enum';

@Injectable()
export class StatusSeedService {
  constructor(private readonly prisma: PrismaService) {}

  async run() {
    const statuses = this.prisma.db.orm.public.Status;
    if (!(await statuses.first())) {
      await statuses.createAll([
        { id: StatusEnum.active, name: 'Active' },
        { id: StatusEnum.inactive, name: 'Inactive' },
      ]);
    }
  }
}
