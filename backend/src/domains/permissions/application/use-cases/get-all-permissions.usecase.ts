import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Permission } from "../../domain/entities/permission.entity";

/**
 * Use case: Lấy tất cả permissions
 */
@Injectable()
export class GetAllPermissionsUseCase {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
  ) {}

  async execute(): Promise<Permission[]> {
    return this.permissionRepo.find();
  }
}
