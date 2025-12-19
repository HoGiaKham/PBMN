import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";

@Injectable()
export class FindUserByUsernameUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(username: string): Promise<User | null> {
    return this.dbUtilsService.executeSafely(() =>
      this.userRepo.findOne({
        where: { username },
        withDeleted: false,
      }),
    );
  }
}

