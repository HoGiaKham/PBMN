import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UploadFile } from "src/domains/upload/domain/entities/upload-file.entity";
import { UploadModule } from "src/domains/upload/upload.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { AdBatch } from "./entities/ad-batch.entity";
import { AdJobLog } from "./entities/ad-job-log.entity";
import { AdJob } from "./entities/ad-job.entity";
import { FacebookAdsCreatorController } from "./facebook-ads-creator.controller";
import { FacebookAdsCreatorService } from "./facebook-ads-creator.service";

@Module({
  imports: [
    HttpModule,
    UploadModule,
    ProducersModule,
    TypeOrmModule.forFeature([AdBatch, AdJob, AdJobLog, UploadFile]),
  ],
  controllers: [FacebookAdsCreatorController],
  providers: [FacebookAdsCreatorService],
  exports: [FacebookAdsCreatorService],
})
export class FacebookAdsCreatorModule {}
