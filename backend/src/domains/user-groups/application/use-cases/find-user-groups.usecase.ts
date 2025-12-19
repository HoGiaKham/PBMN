import { Injectable, Inject } from "@nestjs/common";
import { IUserGroupRepository } from "../../domain/repositories/user-group.repository.interface";
import { UserGroupRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetUserGroupDto } from "../dto/get-user-group.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UserGroupEntity } from "../../domain/entities/user-group.entity";

@Injectable()
export class FindUserGroupsUseCase {
  constructor(
    @Inject(UserGroupRepositoryToken)
    private readonly groupRepository: IUserGroupRepository,
  ) {}

  async execute(
    dto: GetUserGroupDto,
  ): Promise<PaginatedResult<UserGroupEntity>> {
    const result = await this.groupRepository.findAll({
      type: dto.type,
      isActive: dto.isActive,
      search: dto.search,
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
}
