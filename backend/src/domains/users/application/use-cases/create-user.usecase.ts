import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcryptjs";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { In, Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";
import { CreateUserDto } from "../dto/create-user.dto";
import { Role } from "../../../roles/domain/entities/role.entity";

@Injectable()
export class CreateUserUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(data: CreateUserDto): Promise<User> {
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
}

