import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { normalizeVietnameseText } from "src/shared/utils/slug.util";
import { Repository, SelectQueryBuilder } from "typeorm";
import { UserGroupMemberEntity } from "../../../user-groups/domain/entities/user-group-member.entity";
import { FindUsersQueryDto } from "../dto/find-users-query.dto";
import { User } from "../../domain/entities/user.entity";

@Injectable()
export class FindUsersUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(UserGroupMemberEntity)
    private readonly groupMemberRepo: Repository<UserGroupMemberEntity>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(query: FindUsersQueryDto): Promise<PaginatedResult<User>> {
    const {
      page,
      limit,
      username,
      fullName,
      search,
      isConnectAdChannel,
      includeGroups,
      isActive,
      roleId,
      groupId,
    } = query;
    const skip = (page - 1) * limit;

    const applyFilters = <T extends SelectQueryBuilder<User>>(qb: T): T => {
      qb.where("user.deleted_at IS NULL");

      if (username) {
        qb.andWhere("LOWER(user.username) LIKE LOWER(:username)", {
          username: `%${username}%`,
        });
      }

      if (fullName) {
        qb.andWhere("LOWER(user.full_name) LIKE LOWER(:fullName)", {
          fullName: `%${fullName}%`,
        });
      }

      if (search) {
        // Normalize search term: loại bỏ dấu và chuyển về lowercase
        const normalizedSearch = normalizeVietnameseText(search);
        // Tìm kiếm trong cả username và fullName với điều kiện OR
        // Sử dụng database function normalize_vietnamese_text để so sánh
        qb.andWhere(
          `(
            public.normalize_vietnamese_text(user.username) LIKE :normalizedSearch
            OR
            public.normalize_vietnamese_text(user.full_name) LIKE :normalizedSearch
          )`,
          { normalizedSearch: `%${normalizedSearch}%` },
        );
      }

      if (typeof isActive === "boolean") {
        qb.andWhere("user.is_active = :isActive", { isActive });
      }

      if (roleId) {
        // Sử dụng subquery để tránh conflict với các join khác
        const roleSubQuery = `(
          SELECT 1 
          FROM user_roles ur 
          WHERE ur.user_id = user.id 
          AND ur.role_id = :roleId 
          LIMIT 1
        )`;
        qb.andWhere(`EXISTS ${roleSubQuery}`, { roleId });
      }

      if (groupId) {
        // Sử dụng subquery để tránh conflict với các join khác
        const groupSubQuery = `(
          SELECT 1 
          FROM user_group_member ugm 
          WHERE ugm.user_id = user.id 
          AND ugm.group_id = :groupId 
          LIMIT 1
        )`;
        qb.andWhere(`EXISTS ${groupSubQuery}`, { groupId });
      }

      if (typeof isConnectAdChannel === "boolean") {
        // Sử dụng subquery với raw SQL để tránh lỗi metadata
        const subQuery = `(
          SELECT 1 
          FROM account_channel ac 
          WHERE ac.user_id = user.id 
          AND ac.is_active = true 
          LIMIT 1
        )`;

        if (isConnectAdChannel) {
          qb.andWhere(`EXISTS ${subQuery}`);
        } else {
          qb.andWhere(`NOT EXISTS ${subQuery}`);
        }
      }

      return qb;
    };

    return this.dbUtilsService.executeSafely(async () => {
      const countQuery = applyFilters(this.userRepo.createQueryBuilder("user"));
      const total = await countQuery.getCount();

      const dataQuery = applyFilters(this.userRepo.createQueryBuilder("user"));

      const users = await dataQuery
        .orderBy("user.created_at", "DESC")
        .skip(skip)
        .take(limit)
        .getMany();

      // Load roles cho từng user để tránh conflict với subquery EXISTS
      // Chỉ load roles, không load permissions để tránh lag
      if (users.length > 0) {
        const userIds = users.map((u) => u.id);
        const usersWithRoles = await this.userRepo
          .createQueryBuilder("user")
          .leftJoinAndSelect("user.roles", "role")
          .where("user.id IN (:...userIds)", { userIds })
          .select(["user.id", "role.id", "role.name", "role.description"])
          .getMany();

        // Map roles vào users
        const roleMap = new Map(
          usersWithRoles.map((u) => [u.id, u.roles || []]),
        );
        users.forEach((user) => {
          user.roles = roleMap.get(user.id) || [];
        });

        // Load groups nếu includeGroups = true
        if (includeGroups === true) {
          const membersWithGroups = await this.groupMemberRepo
            .createQueryBuilder("member")
            .leftJoinAndSelect("member.group", "group")
            .where("member.userId IN (:...userIds)", { userIds })
            .select(["member.userId", "group.id", "group.name", "group.type"])
            .getMany();

          // Map groups vào users
          const groupMap = new Map<
            string,
            Array<{ id: string; name: string; type: string }>
          >();
          membersWithGroups.forEach((member) => {
            if (member.group) {
              const userId = member.userId;
              if (!groupMap.has(userId)) {
                groupMap.set(userId, []);
              }
              groupMap.get(userId)!.push({
                id: member.group.id,
                name: member.group.name,
                type: member.group.type,
              });
            }
          });

          // Thêm groups vào user object
          users.forEach((user) => {
            (user as any).groups = groupMap.get(user.id) || [];
          });
        }
      }

      return { data: users, total, page, limit };
    });
  }
}

