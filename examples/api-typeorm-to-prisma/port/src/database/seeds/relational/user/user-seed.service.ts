import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../../../../prisma/prisma.service';
import { RoleEnum } from '../../../../roles/roles.enum';
import { StatusEnum } from '../../../../statuses/statuses.enum';

@Injectable()
export class UserSeedService {
  constructor(private readonly prisma: PrismaService) {}

  async run() {
    const users = this.prisma.db.orm.public.User;
    // The original counted users of each role (soft-deleted ones left out, as TypeORM's count() does).
    const adminExists = await users
      .where({ roleId: RoleEnum.admin, deletedAt: null })
      .first();
    if (!adminExists) {
      const salt = await bcrypt.genSalt();
      const password = await bcrypt.hash('secret', salt);
      await users.create({
        firstName: 'Super',
        lastName: 'Admin',
        email: 'admin@example.com',
        password,
        roleId: RoleEnum.admin,
        statusId: StatusEnum.active,
      });
    }

    const userExists = await users
      .where({ roleId: RoleEnum.user, deletedAt: null })
      .first();
    if (!userExists) {
      const salt = await bcrypt.genSalt();
      const password = await bcrypt.hash('secret', salt);
      await users.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password,
        roleId: RoleEnum.user,
        statusId: StatusEnum.active,
      });
    }
  }
}
