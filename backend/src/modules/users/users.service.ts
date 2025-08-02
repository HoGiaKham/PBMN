import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { DbUtilsService } from 'src/common/services/db-utils.service';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { PaginatedResult } from 'src/common/dto/paginated-result.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepository: Repository<User>,
    private dbUtilsService: DbUtilsService,
  ) {
  }

  // Lấy tất cả user
  async findAll(options: { page: number; limit: number; username?: string; fullName?: string }): Promise<PaginatedResult<User>> {
    const { page, limit, username, fullName } = options;
    const skip = (page - 1) * limit;

    return this.dbUtilsService.executeSafely(async () => {
      const queryBuilder = this.userRepository.createQueryBuilder('user');

      queryBuilder.where('user.deletedAt IS NULL');

      if (username) {
        queryBuilder.andWhere('user.username ILIKE :username', {
          username: `%${username}%`,
        });
      }

      if (fullName) {
        queryBuilder.andWhere('user.fullName ILIKE :fullName', {
          fullName: `%${fullName}%`,
        });
      }

      queryBuilder.skip(skip).take(limit).orderBy('user.createdAt', 'DESC');

      const [data, total] = await queryBuilder.getManyAndCount();

      return { data, total, page, limit };
    })
  }

  // Lấy user theo username
  async findByUsername(username: string): Promise<User | null> {
    const user = await this.dbUtilsService.executeSafely(() =>
      this.userRepository.findOne({
        where: { username },
        withDeleted: false,
      }),
    );

    return user;
  }

  // Tìm user theo ID
  async findOne(id: number): Promise<User | null> {
    return this.dbUtilsService.executeSafely(() =>
      this.userRepository.findOne({ where: { id }, withDeleted: false }),
    );
  }

  // Tạo mới user
  async create(data: Partial<User>): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: { username: data.username },
      withDeleted: false,
    });

    if (existingUser) {
      throw new Error(`Username "${data.username}" already exists`);
    }

    const user = this.userRepository.create(data);

    if (data.password) {
      user.password = await bcrypt.hash(data.password, 10);
    }

    return this.dbUtilsService.executeSafely(() =>
      this.userRepository.save(user),
    );
  }

  // Cập nhật user
  async update(id: number, data: Partial<User>): Promise<User | null> {
    const existing = await this.findOne(id);
    if (!existing) return null;

    const updated = this.userRepository.merge(existing, data);

    if (data.password) {
      updated.password = await bcrypt.hash(data.password, 10);
    }

    return this.dbUtilsService.executeSafely(() =>
      this.userRepository.save(updated),
    );
  }

  // Xoá mềm (soft delete)
  async delete(id: number): Promise<boolean> {
    const result = await this.dbUtilsService.executeSafely(() =>
      this.userRepository.softDelete(id),
    );
    return !!result?.affected;
  }

  async validatePassword(inputPassword: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(inputPassword, hashed);
  }
}
