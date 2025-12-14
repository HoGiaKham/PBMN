import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./domain/entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./interface/controllers/report.controller";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { MessageEntity } from "../message/domain/entities/message.entity";
import { User } from "../users/entities/user.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { GetStatisticUserChatUseCase } from "./application/use-cases/get-statistic-user-chat.usecase";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { Channel } from "../channels/domain/entities/channel.entity";
import { GetGroupsUseCase } from "./application/use-cases/get-groups.usecase";
import { GetChannelsUseCase } from "./application/use-cases/get-channels.usecase";
import { GetTelesalesTaskStatisticUseCase } from "./application/use-cases/get-telesales-task-statistic.usecase";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ReportAdSpend,
      AccountAdChannel,
      MessageEntity,
      User,
      UserGroupMemberEntity,
      UserGroupEntity,
      AccountChannel,
      Channel,
      TelesalesTaskEntity,
      TelesalesFlowAssignmentEntity,
    ]),
    ProducersModule,
  ],
  controllers: [ReportController],
  providers: [
    ReportService,
    GetStatisticUserChatUseCase,
    GetGroupsUseCase,
    GetChannelsUseCase,
    GetTelesalesTaskStatisticUseCase,
  ],
  exports: [ReportService],
})
export class ReportModule {}
