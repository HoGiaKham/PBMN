import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateUserDto } from "../../application/dto/create-user.dto";
import { UpdateUserDto } from "../../application/dto/update-user.dto";
import { User } from "../../domain/entities/user.entity";
import { FindUsersQueryDto } from "../../application/dto/find-users-query.dto";
import { FindAllUsersQueryDto } from "../../application/dto/find-all-users-query.dto";
import { FindUsersUseCase } from "../../application/use-cases/find-users.usecase";
import { FindAllUsersUseCase } from "../../application/use-cases/find-all-users.usecase";
import { FindUserByIdUseCase } from "../../application/use-cases/find-user-by-id.usecase";
import { FindUserByUsernameUseCase } from "../../application/use-cases/find-user-by-username.usecase";
import { CreateUserUseCase } from "../../application/use-cases/create-user.usecase";
import { UpdateUserUseCase } from "../../application/use-cases/update-user.usecase";
import { DeleteUserUseCase } from "../../application/use-cases/delete-user.usecase";

@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(
    private readonly findUsersUseCase: FindUsersUseCase,
    private readonly findAllUsersUseCase: FindAllUsersUseCase,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly findUserByUsernameUseCase: FindUserByUsernameUseCase,
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly updateUserUseCase: UpdateUserUseCase,
    private readonly deleteUserUseCase: DeleteUserUseCase,
  ) {}

  // GET /users
  @Get()
  async findAll(
    @Query() query: FindUsersQueryDto,
  ): Promise<PaginatedResult<User>> {
    return this.findUsersUseCase.execute(query);
  }

  // GET /users/all
  @Get("all")
  async findAllUsers(
    @Query() query: FindAllUsersQueryDto,
  ): Promise<HttpResult<User[]>> {
    const users = await this.findAllUsersUseCase.execute(query);
    return {
      success: true,
      data: users,
    };
  }

  // GET /users/:id
  @Get(":id")
  async findOne(@Param("id") id: string): Promise<User> {
    const user = await this.findUserByIdUseCase.execute(id);
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  // GET /users/by-username/:username
  @Get("by-username/:username")
  async findByUsername(@Param("username") username: string): Promise<User> {
    const user = await this.findUserByUsernameUseCase.execute(username);
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  // POST /users
  @Post()
  async create(@Body() data: CreateUserDto): Promise<User> {
    return this.createUserUseCase.execute(data);
  }

  // PUT /users/:id
  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() data: UpdateUserDto,
  ): Promise<User> {
    try {
      return await this.updateUserUseCase.execute(id, data);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new NotFoundException("User not found or update failed");
    }
  }

  // DELETE /users/:id (soft delete)
  @Delete(":id")
  async delete(@Param("id") id: string): Promise<{ success: boolean }> {
    const success = await this.deleteUserUseCase.execute(id);
    if (!success)
      throw new NotFoundException("User not found or already deleted");
    return { success };
  }
}
