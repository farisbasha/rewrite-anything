import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../prisma/prisma.service';
import { FileRepository } from '../../file.repository';
import { FileMapper } from '../mappers/file.mapper';
import { FileType } from '../../../../domain/file';
import { NullableType } from '../../../../../utils/types/nullable.type';
import { FileEntity } from '../entities/file.entity';

@Injectable()
export class FileRelationalRepository implements FileRepository {
  constructor(private readonly prisma: PrismaService) {}

  private get files() {
    return this.prisma.db.orm.public.File;
  }

  async create(data: FileType): Promise<FileType> {
    const entity = FileMapper.toPersistence(data);
    // The database generates the id (uuid_generate_v4()), as it did under TypeORM.
    const row = await this.files.create({ path: entity.path });
    entity.id = row.id;
    return FileMapper.toDomain(entity);
  }

  async findById(id: FileType['id']): Promise<NullableType<FileType>> {
    const row = await this.files.where({ id }).first();
    return row ? FileMapper.toDomain(loaded(row)) : null;
  }

  async findByIds(ids: FileType['id'][]): Promise<FileType[]> {
    const rows = await this.files.where((f) => f.id.in(ids)).all();
    return rows.map((row) => FileMapper.toDomain(loaded(row)));
  }
}

function loaded(row: { id: string; path: string }): FileEntity {
  const entity = Object.assign(new FileEntity(), row);
  entity.setEntityName();
  return entity;
}
