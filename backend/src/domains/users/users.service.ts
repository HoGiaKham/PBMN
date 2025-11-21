import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcryptjs";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { In, Repository, SelectQueryBuilder } from "typeorm";
import { User } from "./entities/user.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { Role } from "../roles/entities/role.entity";
import { FindUsersQueryDto } from "./dto/find-users-query.dto";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { normalizeVietnameseText } from "src/shared/utils/slug.util";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(UserGroupMemberEntity)
    private groupMemberRepo: Repository<UserGroupMemberEntity>,
    private dbUtilsService: DbUtilsService,
  ) {}

  // Lấy tất cả user
  async findAll(query: FindUsersQueryDto): Promise<PaginatedResult<User>> {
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
            .select([
              "member.userId",
              "group.id",
              "group.name",
              "group.type",
            ])
            .getMany();

          // Map groups vào users
          const groupMap = new Map<string, Array<{ id: string; name: string; type: string }>>();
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

  // Lấy user theo username
  async findByUsername(username: string): Promise<User | null> {
    const user = await this.dbUtilsService.executeSafely(() =>
      this.userRepo.findOne({
        where: { username },
        withDeleted: false,
      }),
    );

    return user;
  }

  // Tìm user theo ID
  async findOne(id: string | number): Promise<User | null> {
    const normalizedId = id.toString();
    return this.dbUtilsService.executeSafely(() =>
      this.userRepo.findOne({
        where: { id: normalizedId },
        relations: ["roles", "roles.permissions"],
        withDeleted: false,
      }),
    );
  }

  // Tạo mới user
  async create(data: CreateUserDto): Promise<User> {
    const existingUser = await this.userRepo.findOne({
      where: { username: data.username },
      withDeleted: false,
    });

    if (existingUser) {
      throw new Error(`Username "${data.username}" already exists`);
    }

    if (data.password !== data.repeatPassword) {
      throw new Error("Password confirmation does not match");
    }

    const roles = data.roleIds?.length
      ? await this.roleRepo.findBy({ id: In(data.roleIds) })
      : [];

    const user = this.userRepo.create({
      username: data.username,
      fullName: data.fullName,
      isActive: data.isActive ?? true,
      password: await bcrypt.hash(data.password, 10),
      roles,
      importMetadata: data.importMetadata ?? null,
    });

    return this.dbUtilsService.executeSafely(() => this.userRepo.save(user));
  }

  // Cập nhật user
  async update(id: string | number, data: UpdateUserDto): Promise<User | null> {
    const normalizedId = id.toString();
    const user = await this.userRepo.findOne({
      where: { id: normalizedId },
      relations: ["roles"], // cần lấy roles hiện tại
    });
    if (!user) return null;

    if (data.password) {
      if (!data.repeatPassword || data.password !== data.repeatPassword) {
        throw new Error("Password confirmation does not match");
      }
      user.password = await bcrypt.hash(data.password, 10);
    }

    if (data.fullName !== undefined) user.fullName = data.fullName;
    if (data.isActive !== undefined) user.isActive = data.isActive;
    if (data.importMetadata !== undefined)
      user.importMetadata = data.importMetadata;

    if (data.roleIds !== undefined) {
      user.roles = await this.roleRepo.findBy({ id: In(data.roleIds) });
    }

    return this.userRepo.save(user);
  }

  // Xoá mềm (soft delete)
  async delete(id: string | number): Promise<boolean> {
    const normalizedId = id.toString();
    const result = await this.dbUtilsService.executeSafely(() =>
      this.userRepo.softDelete(normalizedId),
    );
    return !!result?.affected;
  }

  async validatePassword(
    inputPassword: string,
    hashed: string,
  ): Promise<boolean> {
    return bcrypt.compare(inputPassword, hashed);
  }
}
