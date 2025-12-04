import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./domain/entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./interface/controllers/report.controller";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { MessageEntity } from "../facebook-domain/facebook-messages/entities/message.entity";
import { User } from "../users/entities/user.entity";
import { UserGroupMemberEntity } from "../user-groups/entities/user-group-member.entity";
import { UserGroupEntity } from "../user-groups/entities/user-group.entity";
import { GetStatisticUserChatUseCase } from "./application/use-cases/get-statistic-user-chat.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ReportAdSpend,
      AccountAdChannel,
      MessageEntity,
      User,
      UserGroupMemberEntity,
      UserGroupEntity,
    ]),
    ProducersModule,
  ],
  controllers: [ReportController],
  providers: [ReportService, GetStatisticUserChatUseCase],
  exports: [ReportService],
})
export class ReportModule {}
