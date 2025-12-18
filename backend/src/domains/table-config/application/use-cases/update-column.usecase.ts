import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnGroup } from "../../domain/entities/column-group.entity";
import { ColumnDef } from "../../domain/entities/column.entity";
import { UpsertColumnDto } from "../dto/upsert-column.dto";

@Injectable()
export class UpdateColumnUseCase {
  private readonly logger = new Logger(UpdateColumnUseCase.name);

  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  /**
   * Update column
   *
   * @param id - Column ID
   * @param dto - UpsertColumnDto
   * @returns ColumnDef
   */
  async execute(id: string, dto: UpsertColumnDto): Promise<ColumnDef> {
    const col = await this.colRepo.findOne({
      where: { id },
      relations: { group: true },
    });
    if (!col) throw new NotFoundException("Column not found");

    if (dto.groupId && dto.groupId !== col.group?.id) {
      const group = await this.groupRepo.findOne({
        where: { id: dto.groupId },
      });
      if (!group) throw new BadRequestException("Invalid groupId");
      col.group = group;
    }

    col.key = dto.key.trim();
    col.label = dto.label.trim();
    col.description = dto.description?.trim();
    col.format = dto.format;
    col.sources = dto.sources;
    col.defaultWidth = dto.defaultWidth;
    col.enable = dto.enable;
    col.enableWorkflow = dto.enableWorkflow;
    col.keys = dto.keys ?? [];

    try {
      return await this.colRepo.save(col);
    } catch (e: any) {
      if (e?.code === "23505") {
        throw new ConflictException(`Column key "${dto.key}" already exists`);
      }
      throw e;
    }
  }
}

