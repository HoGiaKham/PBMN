import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";

@Injectable()
export class FindOneColumnUseCase {
  private readonly logger = new Logger(FindOneColumnUseCase.name);

  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
  ) {}

  /**
   * Find one column
   *
   * @param id - Column ID
   * @returns ColumnDef
   */
  async execute(id: string): Promise<ColumnDef> {
    const row = await this.colRepo.findOne({
      where: { id },
      relations: { group: true },
    });
    if (!row) throw new NotFoundException("Column not found");
    return row;
  }
}

