import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";

@Injectable()
export class FindUserByIdUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(id: string | number): Promise<User | null> {
    const normalizedId = id.toString();
    return this.dbUtilsService.executeSafely(() =>
      this.userRepo.findOne({
        where: { id: normalizedId },
        relations: ["roles", "roles.permissions"],
        withDeleted: false,
      }),
    );
  }
}

