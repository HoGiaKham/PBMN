import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./report.controller";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { User } from "../users/entities/user.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([ReportAdSpend, AccountAdChannel, User]),
  ],
  controllers: [ReportController],
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule {}
