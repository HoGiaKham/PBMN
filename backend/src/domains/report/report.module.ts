import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./domain/entities/report-ad-spend.entity";
import { ReportController } from "./interface/controllers/report.controller";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { MessageEntity } from "../message/domain/entities/message.entity";
import { User } from "../users/domain/entities/user.entity";
import { UserGroupMemberEntity } from "../user-groups/domain/entities/user-group-member.entity";
import { UserGroupEntity } from "../user-groups/domain/entities/user-group.entity";
import { GetStatisticUserChatUseCase } from "./application/use-cases/get-statistic-user-chat.usecase";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { Channel } from "../channels/domain/entities/channel.entity";
import { GetGroupsUseCase } from "./application/use-cases/get-groups.usecase";
import { GetChannelsUseCase } from "./application/use-cases/get-channels.usecase";
import { GetTelesalesTaskStatisticUseCase } from "./application/use-cases/get-telesales-task-statistic.usecase";
import { GetTaskPerformanceUseCase } from "./application/use-cases/report-task-performance/get-task-performance.usecase";
import { GetTaskMarketingPerformanceUseCase } from "./application/use-cases/report-task-performance/get-task-marketing-performance.usecase";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { TelesalesFlowAssignmentEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { TelesalesFlowAssignmentUserEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-user.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../telesale-flow/domain/entities/telesales-flow-assignment-channel.entity";
import { OrderEntity } from "../orders/domain/entities/order.entity";
import { OrderItemEntity } from "../orders/domain/entities/order-item.entity";
import { GetDashboardDataUseCase } from "./application/use-cases/report-ad-spend/get-dashboard-data.usecase";
import { GetAdSpendUsersReportUseCase } from "./application/use-cases/report-ad-spend/get-ad-spend-users-report.usecase";
import { GetAdSpendChannelsReportUseCase } from "./application/use-cases/report-ad-spend/get-ad-spend-channels-report.usecase";
import { GetDailyRevenueReportUseCase } from "./application/use-cases/report-ad-spend/get-daily-revenue-report.usecase";
import { UpdateAdSpendReportUseCase } from "./application/use-cases/update-ad-spend-report.usecase";
import { ReportHelperService } from "./application/use-cases/report-ad-spend/report-helper.service";
import { UsersModule } from "../users/users.module";
import { UserGroupsModule } from "../user-groups/user-groups.module";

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
      TelesalesFlowAssignmentUserEntity,
      TelesalesFlowAssignmentChannelEntity,
      UserGroupEntity,
      OrderEntity,
      OrderItemEntity,
    ]),
    ProducersModule,
    UsersModule,
    UserGroupsModule,
  ],
  controllers: [ReportController],
  providers: [
    ReportHelperService,
    GetDashboardDataUseCase,
    GetAdSpendUsersReportUseCase,
    GetAdSpendChannelsReportUseCase,
    GetDailyRevenueReportUseCase,
    UpdateAdSpendReportUseCase,
    GetStatisticUserChatUseCase,
    GetGroupsUseCase,
    GetChannelsUseCase,
    GetTelesalesTaskStatisticUseCase,
    GetTaskPerformanceUseCase,
    GetTaskMarketingPerformanceUseCase,
  ],
})
export class ReportModule { }
