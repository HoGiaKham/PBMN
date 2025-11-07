import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./report.controller";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";

@Module({
  imports: [TypeOrmModule.forFeature([ReportAdSpend, AccountAdChannel])],
  controllers: [ReportController],
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule {}
