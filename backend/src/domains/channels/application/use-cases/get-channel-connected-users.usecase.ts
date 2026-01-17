import { Injectable } from '@nestjs/common';
import { GetChannelByIdUseCase } from './get-channel-by-id.usecase'; 
import { AccountChannelRole } from '../../types/enums/account-channel-role.enum'; 

@Injectable()
export class GetChannelConnectedUsersUseCase {
  constructor(
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
  ) {}

  async execute(currentUserId: string, channelId: string) {
    
    const channel = await this.getChannelByIdUseCase.execute(currentUserId, channelId, { 
      includeAllMembers: true 
    });

    const connections = channel.accountChannels || [];

    return connections
      .filter(conn => conn.isActive) 
      .map(conn => ({
        userId: conn.userId,
        username: conn.user?.username,
        fullName: conn.user?.fullName,
        roles: conn.roles || [],
        isOwner: conn.roles?.includes(AccountChannelRole.AD_OWNER) 
      }));
  }
}