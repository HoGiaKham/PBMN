import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm';
import { AdChannelStatus } from '../types/ad-channel-status.type';
import { ChannelProvider, ChannelProviderEnum } from '../types/channel-provider.type';


@Entity('ad_channel')
@Unique(['adProviderId'])
export class AdChannel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  accountId: number;

  @Column({ type: 'enum', enum: ChannelProviderEnum })
  provider: ChannelProvider;

  @Column({ length: 128 })
  adProviderId: string;

  @Column({ length: 255 })
  adProviderName: string;

  @Column({ type: 'enum', enum: AdChannelStatus, default: AdChannelStatus.ACTIVE })
  status: AdChannelStatus;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
