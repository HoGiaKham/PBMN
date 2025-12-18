import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";
import { TableConfig } from "../../domain/entities/table-config.entity";

@Injectable()
export class DeleteConfigUseCase {
  private readonly logger = new Logger(DeleteConfigUseCase.name);

  constructor(
    private readonly cacheService: CacheService,
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
  ) {}

  /**
   * Xoá một cấu hình bảng theo id.
   *
   * @param userId - User ID
   * @param id - Config ID
   * @returns HttpResult
   */
  async execute(userId: string, id: string): Promise<HttpResult> {
    await this.cacheService.deleteKeysByTag(`table_config:user`);
    // Xoá chỉ khi id và ownerId trùng user → GLOBAL (ownerId=null) sẽ không bị xoá
    const res = await this.cfgRepo.delete({ id, ownerId: userId });
    if (!res.affected) {
      // Ẩn thông tin tồn tại/không có quyền
      throw new NotFoundException("TableConfig not found");
    }
    return { success: true, message: "Delete successfully" };
  }
}

