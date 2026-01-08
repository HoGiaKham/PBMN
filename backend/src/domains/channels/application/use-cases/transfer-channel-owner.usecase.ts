import { Injectable, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { AccountChannel } from '../../domain/entities/account-channel.entity';
import { AccountChannelRole } from '../../types/enums/account-channel-role.enum';

@Injectable()
export class TransferChannelOwnerUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    private readonly dataSource: DataSource,
  ) {}

  async execute(currentUserId: string, channelId: string, newOwnerUserId: string) {
    return this.dataSource.transaction(async (manager) => {
      const allConnections = await manager.find(AccountChannel, {
        where: { channelId }
      });

      const existingOwnerConnection = allConnections.find(c => 
        c.roles?.includes(AccountChannelRole.AD_OWNER)
      );

      // Nếu ĐÃ CÓ Owner VÀ người đang thao tác không phải là Owner đó -> Chặn.
      // Nếu chưa có Owner (mất acc), thì dòng này false -> Cho qua -> Người nào được tick chọn thì có quyền gán owner mới
      if (existingOwnerConnection && existingOwnerConnection.userId !== currentUserId) {
        throw new ForbiddenException('Kênh này đang thuộc sở hữu của người khác. Bạn không có quyền thay đổi!');
      }


      const targetConnection = allConnections.find(c => c.userId === newOwnerUserId);
      
      if (!targetConnection) {
        throw new BadRequestException('Nhân viên này chưa được kết nối với kênh, không thể chuyển quyền.');
      }

      const OWNER_ROLE = AccountChannelRole.AD_OWNER; 

      for (const conn of allConnections) {
        let roles = conn.roles || [];
        let isModified = false;

        // Set quyền cho người mới
        if (conn.userId === newOwnerUserId) {
          if (!roles.includes(OWNER_ROLE)) {
            roles.push(OWNER_ROLE);
            isModified = true;
          }
        } 
        // Gỡ quyền của tất cả người khác
        else {
          if (roles.includes(OWNER_ROLE)) {
            roles = roles.filter(r => r !== OWNER_ROLE);
            isModified = true;
          }
        }

        if (isModified) {
          conn.roles = roles;
          await manager.save(conn);
        }
      }

      return { success: true, message: 'Đã chuyển quyền Ad Owner thành công!' };
    });
  }
}