import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MinioProvider } from "src/infrastructure/minio/minio.provider";
import { UploadFile } from "./domain/entities/upload-file.entity";
import { UploadController } from "./interface/controllers/upload.controller";
import { FindFilesByUserUseCase } from "./application/use-cases/find-files-by-user.usecase";
import { UploadFileFromMulterUseCase } from "./application/use-cases/upload-file-from-multer.usecase";
import { CreatePresignedUrlUseCase } from "./application/use-cases/create-presigned-url.usecase";
import { FinalizeUploadUseCase } from "./application/use-cases/finalize-upload.usecase";

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([UploadFile])],
  controllers: [UploadController],
  providers: [
    MinioProvider,
    FindFilesByUserUseCase,
    UploadFileFromMulterUseCase,
    CreatePresignedUrlUseCase,
    FinalizeUploadUseCase,
  ],
  exports: [
    FindFilesByUserUseCase,
    UploadFileFromMulterUseCase,
    CreatePresignedUrlUseCase,
    FinalizeUploadUseCase,
  ],
})
export class UploadModule {}
