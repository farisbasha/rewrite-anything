import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { RoleEnum } from '../../../../roles/roles.enum';

@Injectable()
export class RoleSeedService {
  constructor(private readonly prisma: PrismaService) {}

  async run() {
    const roles = this.prisma.db.orm.public.Role;
    // Same order as before: User (2) first, then Admin (1).
    if (!(await roles.where({ id: RoleEnum.user }).first())) {
      await roles.create({ id: RoleEnum.user, name: 'User' });
    }
    if (!(await roles.where({ id: RoleEnum.admin }).first())) {
      await roles.create({ id: RoleEnum.admin, name: 'Admin' });
    }
  }
}
