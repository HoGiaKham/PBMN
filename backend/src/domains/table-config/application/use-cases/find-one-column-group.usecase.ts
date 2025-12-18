import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ColumnGroup } from "../../domain/entities/column-group.entity";

@Injectable()
export class FindOneColumnGroupUseCase {
  private readonly logger = new Logger(FindOneColumnGroupUseCase.name);

  constructor(
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  /**
   * Find one column group
   *
   * @param id - Group ID
   * @returns ColumnGroup
   */
  async execute(id: string): Promise<ColumnGroup | null> {
    return this.groupRepo.findOne({ where: { id } });
  }
}

