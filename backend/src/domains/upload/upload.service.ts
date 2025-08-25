import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { UploadFile } from './entities/upload-file.entity';

type CreateOpts = {
  destination?: string | null;
};

@Injectable()
export class UploadService {
  constructor(
    @InjectRepository(UploadFile)
    private readonly repo: Repository<UploadFile>,
    private readonly config: ConfigService,
  ) {}

  private getPublicPrefix(): string {
    const pref = this.config.get<string>('PUBLIC_FILES_PREFIX');
    return (pref ?? '/files').replace(/\/+$/, '');
  }

  async findByUser(
    userId: number,
    destination?: string,
  ): Promise<UploadFile[]> {
    const where: FindOptionsWhere<UploadFile> = { userId };
    if (destination) where.destination = destination;

    return this.repo.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async createFromMulter(
    file: Express.Multer.File,
    userId?: number,
    opts?: CreateOpts,
  ): Promise<UploadFile> {
    if (!file) throw new BadRequestException('Missing file');

    const prefix = this.getPublicPrefix();
    const relativePath = `${prefix}/${file.filename}`.replace(/\/{2,}/g, '/');

    const entity = this.repo.create({
      filename: file.filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      relativePath,
      destination: opts?.destination ?? null,
      userId: userId ?? null,
    });

    return this.repo.save(entity);
  }

  async createManyFromMulter(
    files: Express.Multer.File[],
    userId?: number,
    opts?: CreateOpts,
  ): Promise<UploadFile[]> {
    if (!files?.length) return [];

    const prefix = this.getPublicPrefix();

    const entities = files.map((f) =>
      this.repo.create({
        filename: f.filename,
        originalName: f.originalname,
        mimeType: f.mimetype,
        size: f.size,
        relativePath: `${prefix}/${f.filename}`.replace(/\/{2,}/g, '/'),
        destination: opts?.destination ?? null,
        userId: userId ?? null,
      }),
    );

    return this.repo.save(entities);
  }
}
