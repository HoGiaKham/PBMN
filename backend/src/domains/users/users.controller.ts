import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User } from "./entities/user.entity";
import { UsersService } from "./users.service";

@UseGuards(JwtAuthGuard)
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /users
  @Get()
  async findAll(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query("username") username?: string,
    @Query("fullName") fullName?: string,
  ): Promise<PaginatedResult<User>> {
    return this.usersService.findAll({
      page,
      limit,
      username,
      fullName,
    });
  }

  // GET /users/:id
  @Get(":id")
  async findOne(@Param("id", ParseIntPipe) id: number): Promise<User> {
    const user = await this.usersService.findOne(id);
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  // GET /users/by-username/:username
  @Get("by-username/:username")
  async findByUsername(@Param("username") username: string): Promise<User> {
    const user = await this.usersService.findByUsername(username);
    if (!user) throw new NotFoundException("User not found");
    return user;
  }

  // POST /users
  @Post()
  async create(@Body() data: CreateUserDto): Promise<User> {
    return this.usersService.create(data);
  }

  // PUT /users/:id
  @Put(":id")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() data: UpdateUserDto,
  ): Promise<User> {
    const user = await this.usersService.update(id, data);
    if (!user) throw new NotFoundException("User not found or update failed");
    return user;
  }

  // DELETE /users/:id (soft delete)
  @Delete(":id")
  async delete(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<{ success: boolean }> {
    const success = await this.usersService.delete(id);
    if (!success)
      throw new NotFoundException("User not found or already deleted");
    return { success };
  }
}
