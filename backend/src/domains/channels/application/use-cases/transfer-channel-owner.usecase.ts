import { Injectable, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { AccountChannel } from '../../domain/entities/account-channel.entity';
import { AccountChannelRole } from '../../types/enums/account-channel-role.enum';
import { CacheService } from "src/infrastructure/cache/cache.service"; 

@Injectable()
export class TransferChannelOwnerUseCase {
  private readonly logger = new Logger(TransferChannelOwnerUseCase.name);

  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService, 
  ) {}

  async execute(currentUserId: string, channelId: string, newOwnerUserId: string) {
    await this.dataSource.transaction(async (manager) => {
      const targetConnection = await manager.findOne(AccountChannel, {
        where: { channelId, userId: newOwnerUserId }
      });

      if (!targetConnection) {
        throw new BadRequestException('Nhân viên này chưa được kết nối với kênh.');
      }

      const currentOwnerConnection = await manager.createQueryBuilder(AccountChannel, 'ac')
        .where('ac.channel_id = :channelId', { channelId })
        .andWhere(`ac.roles @> :role`, { role: JSON.stringify([AccountChannelRole.AD_OWNER]) }) 
        .getOne();

      if (currentOwnerConnection) {
        if (currentOwnerConnection.userId !== currentUserId) {
          throw new ForbiddenException('Bạn không phải Owner!');
        }
        currentOwnerConnection.roles = currentOwnerConnection.roles.filter(r => r !== AccountChannelRole.AD_OWNER);
        await manager.save(currentOwnerConnection);
      }
      
      if (!targetConnection.roles) targetConnection.roles = [];
      if (!targetConnection.roles.includes(AccountChannelRole.AD_OWNER)) {
        targetConnection.roles.push(AccountChannelRole.AD_OWNER);
        await manager.save(targetConnection);
      }
    });

    this.clearCacheIdeally(channelId);
    
    return { success: true, message: 'Chuyển quyền thành công!' };
  }

  private async clearCacheIdeally(channelId: string) {
    try {
      const allMembers = await this.accountChannelRepo.find({
        where: { channelId },
        select: ['userId'],
      });

      if (allMembers.length === 0) return;

      this.logger.log(`Bắt đầu xóa cache cho ${allMembers.length} users của channel ${channelId}`);
      const BATCH_SIZE = 50; 
      
      for (let i = 0; i < allMembers.length; i += BATCH_SIZE) {
        const batch = allMembers.slice(i, i + BATCH_SIZE);
        const tasks = batch.map(member => 
            this.cacheService.deleteKeysByTag(`channel:userId_${member.userId}`)
        );
        await Promise.all(tasks);
      }

      this.logger.log(`Đã xóa xong cache cho channel ${channelId}`);

    } catch (error) {
      this.logger.error(`Lỗi xóa cache background: ${error}`);
    }
  }
}