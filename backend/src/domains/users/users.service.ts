import { Injectable } from "@nestjs/common";
import { User } from "./domain/entities/user.entity";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { UpdateUserDto } from "./application/dto/update-user.dto";
import { CreateUserDto } from "./application/dto/create-user.dto";
import { FindUsersQueryDto } from "./application/dto/find-users-query.dto";
import { FindUsersUseCase } from "./application/use-cases/find-users.usecase";
import { FindUserByIdUseCase } from "./application/use-cases/find-user-by-id.usecase";
import { FindUserByUsernameUseCase } from "./application/use-cases/find-user-by-username.usecase";
import { CreateUserUseCase } from "./application/use-cases/create-user.usecase";
import { UpdateUserUseCase } from "./application/use-cases/update-user.usecase";
import { DeleteUserUseCase } from "./application/use-cases/delete-user.usecase";
import { ValidatePasswordUseCase } from "./application/use-cases/validate-password.usecase";

/**
 * UsersService - Facade service để backward compatibility
 * Tất cả methods delegate đến các use case tương ứng
 * @deprecated Nên sử dụng các use case trực tiếp thay vì service này
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly findUsersUseCase: FindUsersUseCase,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly findUserByUsernameUseCase: FindUserByUsernameUseCase,
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
    private readonly deleteUserUseCase: DeleteUserUseCase,
    private readonly validatePasswordUseCase: ValidatePasswordUseCase,
  ) {}

  // Lấy tất cả user
  async findAll(query: FindUsersQueryDto): Promise<PaginatedResult<User>> {
    return this.findUsersUseCase.execute(query);
  }

  // Lấy user theo username
  async findByUsername(username: string): Promise<User | null> {
    return this.findUserByUsernameUseCase.execute(username);
  }

  // Tìm user theo ID
  async findOne(id: string | number): Promise<User | null> {
    return this.findUserByIdUseCase.execute(id);
  }

  // Tạo mới user
  async create(data: CreateUserDto): Promise<User> {
    return this.createUserUseCase.execute(data);
  }

  // Cập nhật user
  async update(id: string | number, data: UpdateUserDto): Promise<User | null> {
    try {
      return await this.updateUserUseCase.execute(id, data);
    } catch (error) {
      // UpdateUserUseCase throws NotFoundException, nhưng service trả về null để backward compatibility
      if (error instanceof Error && error.name === "NotFoundException") {
        return null;
      }
      throw error;
    }
  }

  // Xoá mềm (soft delete)
  async delete(id: string | number): Promise<boolean> {
    return this.deleteUserUseCase.execute(id);
  }

  async validatePassword(
    inputPassword: string,
    hashed: string,
  ): Promise<boolean> {
    return this.validatePasswordUseCase.execute(inputPassword, hashed);
  }
}
