import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountChannel } from '../../domain/entities/account-channel.entity';
import { AccountChannelRole } from '../../types/enums/account-channel-role.enum'; 

@Injectable()
export class GetChannelConnectedUsersUseCase {
  constructor(
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  async execute(channelId: string) {
    const connections = await this.accountChannelRepo.find({
      where: { 
        channelId,
        isActive: true
      },
      relations: ['user'],
      select: {
        id: true,
        userId: true,
        roles: true,
        user: {
          id: true,
          username: true,
          fullName: true,
        }
      }
    });

    return connections.map(conn => ({
      userId: conn.userId,
      username: conn.user?.username,
      fullName: conn.user?.fullName,
      roles: conn.roles || [],
      isOwner: conn.roles?.includes(AccountChannelRole.AD_OWNER) 
    }));
  }
}