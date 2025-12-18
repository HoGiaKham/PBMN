import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ILike, Repository } from "typeorm";
import { ColumnGroup } from "../../domain/entities/column-group.entity";
import { FilterGroupDto } from "../dto/filter-group.dto";

@Injectable()
export class FindAllColumnGroupsUseCase {
  private readonly logger = new Logger(FindAllColumnGroupsUseCase.name);

  constructor(
    @InjectRepository(ColumnGroup)
    private readonly groupRepo: Repository<ColumnGroup>,
  ) {}

  /**
   * Find all column groups
   *
   * @param query - FilterGroupDto
   * @returns Paginated result
   */
  async execute(query: FilterGroupDto) {
    const { page = 1, limit = 50, name, code } = query;
    const where: any = {};
    if (name) where.name = ILike(`%${name}%`);
    if (code) where.code = ILike(`%${code}%`);

    const [data, total] = await this.groupRepo.findAndCount({
      where,
      order: { sortOrder: "ASC", name: "ASC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, total, page, limit };
  }
}

