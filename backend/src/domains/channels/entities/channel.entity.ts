import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import {
  ChannelProvider,
  ChannelProviderEnum,
} from "../types/channel-provider.type";

@Entity("channel")
@Unique(["providerId"])
export class Channel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  accountId: number;

  @Column()
  providerId: string;

  @Column()
  providerName: string;

  @Column({ nullable: true })
  providerCategory?: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  providerPicture?: string;

  @Column({ type: "enum", enum: ChannelProviderEnum })
  provider: ChannelProvider;

  @OneToMany(() => AccountChannel, (ac) => ac.channel)
  accountChannels: AccountChannel[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
