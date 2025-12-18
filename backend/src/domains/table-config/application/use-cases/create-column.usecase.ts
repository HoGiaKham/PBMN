import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnGroup } from "../../domain/entities/column-group.entity";
import { ColumnDef } from "../../domain/entities/column.entity";
import { UpsertColumnDto } from "../dto/upsert-column.dto";

@Injectable()
export class CreateColumnUseCase {
  private readonly logger = new Logger(CreateColumnUseCase.name);

  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  /**
   * Create column
   *
   * @param dto - UpsertColumnDto
   * @returns ColumnDef
   */
  async execute(dto: UpsertColumnDto): Promise<ColumnDef> {
    const group = await this.groupRepo.findOne({ where: { id: dto.groupId } });
    if (!group) throw new BadRequestException("Invalid groupId");

    const entity = this.colRepo.create({
      key: dto.key.trim(),
      label: dto.label.trim(),
      description: dto.description?.trim(),
      format: dto.format,
      sources: dto.sources,
      defaultWidth: dto.defaultWidth,
      group,
      enable: dto.enable,
      enableWorkflow: dto.enableWorkflow,
      keys: dto.keys,
    });

    try {
      return await this.colRepo.save(entity);
    } catch (e: any) {
      if (e?.code === "23505") {
        // unique violation (Postgres)
        throw new ConflictException(`Column key "${dto.key}" already exists`);
      }
      throw e;
    }
  }
}

