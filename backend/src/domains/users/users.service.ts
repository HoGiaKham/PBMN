import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcryptjs";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { In, Repository } from "typeorm";
import { User } from "./entities/user.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { CreateUserDto } from "./dto/create-user.dto";
import { Role } from "../roles/entities/role.entity";

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    private dbUtilsService: DbUtilsService,
  ) {}

  // Lấy tất cả user
  async findAll(options: {
    page: number;
    limit: number;
    username?: string;
    fullName?: string;
  }): Promise<PaginatedResult<User>> {
    const { page, limit, username, fullName } = options;
    const skip = (page - 1) * limit;

    return this.dbUtilsService.executeSafely(async () => {
      // Count
      const countQuery = this.userRepo.createQueryBuilder("user");
      countQuery.where("user.deletedAt IS NULL");

      if (username) {
        countQuery.andWhere("LOWER(user.username) LIKE LOWER(:username)", {
          username: `%${username}%`,
        });
      }

      if (fullName) {
        countQuery.andWhere("LOWER(user.fullName) LIKE LOWER(:fullName)", {
          fullName: `%${fullName}%`,
        });
      }

      const total = await countQuery.getCount();

      // Data query
      const userQuery = this.userRepo
        .createQueryBuilder("user")
        .leftJoinAndSelect("user.roles", "role")
        .where("user.deletedAt IS NULL");

      if (username) {
        userQuery.andWhere("LOWER(user.username) LIKE LOWER(:username)", {
          username: `%${username}%`,
        });
      }

      if (fullName) {
        userQuery.andWhere("LOWER(user.fullName) LIKE LOWER(:fullName)", {
          fullName: `%${fullName}%`,
        });
      }

      const data = await userQuery
        .orderBy("user.createdAt", "DESC")
        .skip(skip)
        .take(limit)
        .getMany();

      return { data, total, page, limit };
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
  async findOne(id: number): Promise<User | null> {
    return this.dbUtilsService.executeSafely(() =>
      this.userRepo.findOne({
        where: { id },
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
    });

    return this.dbUtilsService.executeSafely(() => this.userRepo.save(user));
  }

  // Cập nhật user
  async update(id: number, data: UpdateUserDto): Promise<User | null> {
    const user = await this.userRepo.findOne({
      where: { id },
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

    if (data.roleIds !== undefined) {
      user.roles = await this.roleRepo.findBy({ id: In(data.roleIds) });
    }

    return this.userRepo.save(user);
  }

  // Xoá mềm (soft delete)
  async delete(id: number): Promise<boolean> {
    const result = await this.dbUtilsService.executeSafely(() =>
      this.userRepo.softDelete(id),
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
