import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { SearchMembersDto } from "../dto/search-members.dto";

/**
 * Use case: Tìm kiếm members để thêm vào conversation
 */
@Injectable()
export class SearchMembersUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async execute(currentUserId: string, dto: SearchMembersDto) {
    const qb = this.userRepository
      .createQueryBuilder("user")
      .where("user.id != :currentUserId", { currentUserId })
      .andWhere("user.isActive = :isActive", { isActive: true })
      .orderBy("user.fullName", "ASC");

    if (dto.keyword) {
      qb.andWhere("(user.fullName LIKE :like OR user.username LIKE :like)", {
        like: `%${dto.keyword}%`,
      });
    }

    return qb.select(["user.id", "user.fullName", "user.username"]).getMany();
  }
}
