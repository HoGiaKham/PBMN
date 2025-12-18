import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { UpdateAccountChannelRolesDto } from "../dto/update-account-channel-roles.dto";
import { AccountChannel } from "../../domain/entities/account-channel.entity";
import { AccountChannelRole } from "../../types/enums/account-channel-role.enum";

/**
 * Use case: Cập nhật roles cho account channels
 */
@Injectable()
export class UpdateAccountChannelRolesUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async execute(
    userId: string,
    dto: UpdateAccountChannelRolesDto,
  ): Promise<{ updated: number }> {
    const uniqueIds = Array.from(new Set(dto.accountChannelIds));

    const accountChannels = await this.accountChannelRepo.find({
      where: { id: In(uniqueIds), userId },
    });

    if (accountChannels.length !== uniqueIds.length) {
      const foundIds = new Set(accountChannels.map((item) => item.id));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `Không tìm thấy account_channel với id: ${missing.join(", ")}`,
      );
    }

    const channelIds = Array.from(
      new Set(accountChannels.map((item) => item.channelId)),
    );

    let existingAssignments: AccountChannel[] = [];

    if (dto.assign) {
      existingAssignments = await this.accountChannelRepo
        .createQueryBuilder("ac")
        .leftJoinAndSelect("ac.channel", "channel")
        .leftJoinAndSelect("ac.user", "user")
        .where("ac.userId = :userId", { userId })
        .andWhere("ac.channelId IN (:...channelIds)", { channelIds })
        .andWhere("ac.roles::jsonb ? :role", {
          role: dto.role,
        })
        .getMany();
    }

    const updatedEntities: AccountChannel[] = [];

    for (const entity of accountChannels) {
      if (dto.assign) {
        const duplicated = existingAssignments.find(
          (item) =>
            item.id !== entity.id &&
            item.userId === entity.userId &&
            item.channelId === entity.channelId,
        );

        if (duplicated) {
          // Lấy thông tin channel và user từ duplicated entity
          const channelName =
            duplicated.channel?.providerName ||
            `channel ${duplicated.channelId}`;
          const userName =
            duplicated.user?.fullName ||
            duplicated.user?.username ||
            `user ${duplicated.userId}`;

          throw new BadRequestException(
            `Trang "${channelName}" đã được người dùng "${userName}" kết nối trước đó với quyền ${dto.role}`,
          );
        }
      }

      // Đảm bảo roles luôn là array (không null/undefined)
      const currentRoles = Array.isArray(entity.roles) ? entity.roles : [];
      const roleSet = new Set<AccountChannelRole>(currentRoles);

      if (dto.assign) {
        roleSet.add(dto.role);
      } else {
        roleSet.delete(dto.role);
      }

      const nextRoles = Array.from(roleSet);
      const hasChanged =
        currentRoles.length !== nextRoles.length ||
        nextRoles.some((role) => !currentRoles.includes(role));

      if (!hasChanged) {
        continue;
      }

      // Đảm bảo luôn là array, không phải null/undefined
      entity.roles = nextRoles;

      if (dto.assign && entity.roles?.includes(dto.role)) {
        existingAssignments.push(entity);
      }

      updatedEntities.push(entity);
    }

    if (updatedEntities.length === 0) {
      return { updated: 0 };
    }

    await this.accountChannelRepo.save(updatedEntities);
    return { updated: updatedEntities.length };
  }
}

