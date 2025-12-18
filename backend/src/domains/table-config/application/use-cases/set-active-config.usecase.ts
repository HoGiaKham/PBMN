import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { TableConfig } from "../../domain/entities/table-config.entity";
import { TableConfigActive } from "../../domain/entities/table-config-active.entity";
import { SetActiveConfigDto } from "../dto/set-active-config.dto";
import { GetAllowedConfigsUseCase } from "./get-allowed-configs.usecase";

@Injectable()
export class SetActiveConfigUseCase {
  private readonly logger = new Logger(SetActiveConfigUseCase.name);

  constructor(
    @InjectRepository(TableConfig)
    private readonly cfgRepo: Repository<TableConfig>,
    @InjectRepository(TableConfigActive)
    private readonly activeRepo: Repository<TableConfigActive>,
    private readonly getAllowedConfigsUseCase: GetAllowedConfigsUseCase,
  ) {}

  /**
   * Thiết lập/Thay đổi "cấu hình đang chọn" theo user & source (UPSERT).
   *
   * @param userId - User ID
   * @param dto - SetActiveConfigDto
   * @returns Bản ghi TableConfigActive sau khi lưu.
   */
  async execute(
    userId: string,
    dto: SetActiveConfigDto,
  ): Promise<TableConfigActive> {
    // validate configId hợp lệ & được phép với user
    const cfg = await this.cfgRepo.findOne({ where: { id: dto.configId } });
    if (!cfg) throw new NotFoundException("Config not found");

    const allowed = await this.getAllowedConfigsUseCase.execute(
      userId,
      dto.source,
    );

    if (!allowed.some((c) => c.id === cfg.id)) {
      throw new ForbiddenException("Config is not allowed for this user");
    }

    // upsert by unique (userId, source)
    let rec = await this.activeRepo.findOne({
      where: { userId, source: dto.source },
    });
    if (!rec) {
      rec = this.activeRepo.create({
        userId,
        source: dto.source,
        configId: dto.configId,
      });
    } else {
      rec.configId = dto.configId;
    }
    return this.activeRepo.save(rec);
  }
}

