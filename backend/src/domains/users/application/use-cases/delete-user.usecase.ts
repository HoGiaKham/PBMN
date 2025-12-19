import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DbUtilsService } from "src/common/services/db-utils.service";
import { Repository } from "typeorm";
import { User } from "../../domain/entities/user.entity";

@Injectable()
export class DeleteUserUseCase {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly dbUtilsService: DbUtilsService,
  ) {}

  async execute(id: string | number): Promise<boolean> {
    const normalizedId = id.toString();
    const result = await this.dbUtilsService.executeSafely(() =>
      this.userRepo.softDelete(normalizedId),
    );
    return !!result?.affected;
  }
}

