import {
  Injectable,
  NotFoundException,
  Inject,
  ConflictException,
} from "@nestjs/common";
import { TelesalesTaskStatusEntity } from "./entities/telesales-task-status.entity";
import { ITelesalesTaskStatusRepository } from "./repositories/telesales-task-status.repository.interface";
import { TelesalesTaskStatusRepositoryToken } from "src/shared/tokens/di.tokens";
import { CreateTelesalesTaskStatusDto } from "./dto/create-telesales-task-status.dto";
import { UpdateTelesalesTaskStatusDto } from "./dto/update-telesales-task-status.dto";
import { GetTelesalesTaskStatusDto } from "./dto/get-telesales-task-status.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { generateUniqueCode } from "src/shared/utils/slug.util";

@Injectable()
export class TelesalesTaskStatusService {
  constructor(
    @Inject(TelesalesTaskStatusRepositoryToken)
    private readonly statusRepository: ITelesalesTaskStatusRepository,
  ) {}

  /**
   * Lấy danh sách status với phân trang và filter
   */
  async findAll(
    dto: GetTelesalesTaskStatusDto,
  ): Promise<PaginatedResult<TelesalesTaskStatusEntity>> {
    const result = await this.statusRepository.findAll({
      isActive: dto.isActive,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Lấy tất cả status (không phân trang) - dùng cho dropdown
   */
  async findAllAll(isActive?: boolean): Promise<TelesalesTaskStatusEntity[]> {
    const result = await this.statusRepository.findAll({
      isActive,
      page: 1,
      limit: 10000, // Lấy tất cả
    });
    return result.data;
  }

  /**
   * Lấy status theo ID
   */
  async findById(id: string): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }
    return status;
  }

  /**
   * Lấy status theo code
   */
  async findByCode(code: string): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findByCode(code);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with code ${code} not found`,
      );
    }
    return status;
  }

  /**
   * Tạo status mới
   * Tự động generate code từ label nếu không có code
   */
  async create(
    dto: CreateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    try {
      // Nếu không có code, tự động generate từ label
      let code = dto.code;
      if (!code) {
        code = await generateUniqueCode(dto.label, async (c: string) => {
          const existing = await this.statusRepository.findByCode(c);
          return !!existing;
        });
      } else {
        // Kiểm tra code đã tồn tại chưa
        const existing = await this.statusRepository.findByCode(code);
        if (existing) {
          throw new ConflictException(
            `Status with code ${code} already exists`,
          );
        }
      }

      // Kiểm tra label đã tồn tại chưa (case-insensitive)
      const allStatuses = await this.statusRepository.findAll({});
      const existingLabel = allStatuses.data.find(
        (s) => s.label.toLowerCase() === dto.label.toLowerCase(),
      );
      if (existingLabel) {
        throw new ConflictException(
          `Status with label "${dto.label}" already exists`,
        );
      }

      return await this.statusRepository.create({
        ...dto,
        code,
        orderIndex: dto.orderIndex ?? 0,
        isActive: dto.isActive ?? true,
      });
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to create status: ${error.message}`);
    }
  }

  /**
   * Cập nhật status
   */
  async update(
    id: string,
    dto: UpdateTelesalesTaskStatusDto,
  ): Promise<TelesalesTaskStatusEntity> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }

    try {
      // Nếu update code, kiểm tra code mới có trùng với status khác không
      if (dto.code && dto.code !== status.code) {
        const existing = await this.statusRepository.findByCode(dto.code);
        if (existing) {
          throw new ConflictException(
            `Status with code ${dto.code} already exists`,
          );
        }
      }

      // Nếu update label, kiểm tra label mới có trùng với status khác không
      if (dto.label && dto.label.toLowerCase() !== status.label.toLowerCase()) {
        const newLabel = dto.label; // Store to help TypeScript type narrowing
        const allStatuses = await this.statusRepository.findAll({});
        const existingLabel = allStatuses.data.find(
          (s) =>
            s.id !== id && s.label.toLowerCase() === newLabel.toLowerCase(),
        );
        if (existingLabel) {
          throw new ConflictException(
            `Status with label "${newLabel}" already exists`,
          );
        }
      }

      return await this.statusRepository.update(id, dto);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new Error(`Failed to update status: ${error.message}`);
    }
  }

  /**
   * Xóa status
   */
  async delete(id: string): Promise<void> {
    const status = await this.statusRepository.findById(id);
    if (!status) {
      throw new NotFoundException(
        `TelesalesTaskStatus with id ${id} not found`,
      );
    }

    // TODO: Có thể thêm validation để không cho xóa status đang được sử dụng
    // (kiểm tra xem có task nào đang dùng status này không)

    await this.statusRepository.delete(id);
  }
}
