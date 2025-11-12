import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./report.controller";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([ReportAdSpend, AccountAdChannel]),
    ProducersModule,
  ],
  controllers: [ReportController],
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule {}
