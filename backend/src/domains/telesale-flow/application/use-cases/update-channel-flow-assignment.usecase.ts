import { Injectable, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { TelesalesFlowAssignmentChannelEntity } from '../../domain/entities/telesales-flow-assignment-channel.entity';
import { AccountChannel } from 'src/domains/channels/domain/entities/account-channel.entity';
import { AccountChannelRole } from 'src/domains/channels/types/enums/account-channel-role.enum';

@Injectable()
export class UpdateChannelFlowAssignmentUseCase {
  private readonly logger = new Logger(UpdateChannelFlowAssignmentUseCase.name);

  constructor(
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepo: Repository<TelesalesFlowAssignmentChannelEntity>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    private readonly dataSource: DataSource,
  ) {}

  async execute(userId: string, channelId: string, flowId: string | null) {
    this.logger.log(`Updating channel flow. User: ${userId}, Channel: ${channelId}, Target Flow: ${flowId || 'Unassign'}`);

    const userChannel = await this.accountChannelRepo.findOne({
      where: { channelId, userId }
    });

    const isOwner = userChannel?.roles?.includes(AccountChannelRole.AD_OWNER);

    if (!isOwner) {
      this.logger.warn(`User ${userId} tried to change flow but is NOT the Ad Owner of channel ${channelId}`);
      throw new ForbiddenException('Bạn không có quyền thay đổi luồng của kênh này (Chỉ Ad Owner mới được phép).');
    }

    return this.dataSource.transaction(async (manager) => {
      const currentAssignment = await manager.findOne(TelesalesFlowAssignmentChannelEntity, {
        where: { channelId },
      });

      if (!flowId) {
        if (currentAssignment) {
          await manager.delete(TelesalesFlowAssignmentChannelEntity, currentAssignment.id);
        }
        return { success: true, message: 'Đã gỡ kênh khỏi luồng làm việc!' };
      }

      if (currentAssignment) {
        await manager.update(
          TelesalesFlowAssignmentChannelEntity,
          currentAssignment.id,
          { flowId: flowId }
        );
      } else {
        const newAssignment = this.flowChannelRepo.create({
          channelId: channelId,
          flowId: flowId,
        });
        await manager.save(newAssignment);
      }

      return { success: true, message: 'Cập nhật luồng thành công!' };
    });
  }
}