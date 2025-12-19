import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcryptjs";
import { In, Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";
import { UpdateUserDto } from "../dto/update-user.dto";
import { Role } from "../../../roles/domain/entities/role.entity";

@Injectable()
export class UpdateUserUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
  ) {}

  async execute(id: string | number, data: UpdateUserDto): Promise<User> {
    const normalizedId = id.toString();
    const user = await this.userRepo.findOne({
      where: { id: normalizedId },
      relations: ["roles"], // cần lấy roles hiện tại
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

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
}
