import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MinioProvider } from "src/infrastructure/minio/minio.provider";
import { UploadFile } from "./entities/upload-file.entity";
import { UploadController } from "./upload.controller";
import { UploadService } from "./upload.service";

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([UploadFile]),
  ],
  controllers: [UploadController],
  providers: [UploadService, MinioProvider],
  exports: [UploadService],
})
export class UploadModule { }
