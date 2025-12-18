import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnDef } from "../../domain/entities/column.entity";

@Injectable()
export class RemoveColumnUseCase {
  private readonly logger = new Logger(RemoveColumnUseCase.name);

  constructor(
    @InjectRepository(ColumnDef)
    private readonly colRepo: Repository<ColumnDef>,
  ) {}

  /**
   * Remove column
   *
   * @param id - Column ID
   * @returns { success: true }
   */
  async execute(id: string): Promise<{ success: boolean }> {
    const res = await this.colRepo.delete(id);
    if (!res.affected) throw new NotFoundException("Column not found");
    return { success: true };
  }
}

