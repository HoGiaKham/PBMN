import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-express";
import { TypeOrmModule } from "@nestjs/typeorm";
import { memoryStorage } from "multer";
import { MinioProvider } from "src/infrastructure/minio/minio.provider";
import { UploadFile } from "./entities/upload-file.entity";
import { UploadController } from "./upload.controller";
import { UploadService } from "./upload.service";

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([UploadFile]),
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: () => ({
        storage: memoryStorage(),
      }),
    }),
  ],
  controllers: [UploadController],
  providers: [UploadService, MinioProvider],
  exports: [UploadService],
})
export class UploadModule {}
