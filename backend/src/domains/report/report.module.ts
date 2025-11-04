import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportAdSpend } from "./entities/report-ad-spend.entity";
import { ReportService } from "./report.service";
import { ReportController } from "./report.controller";

@Module({
  imports: [TypeOrmModule.forFeature([ReportAdSpend])],
  controllers: [ReportController],
  providers: [ReportService],
  exports: [ReportService],
})
export class ReportModule {}
