import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookAttachmentsService } from "./facebook-attachments.service";
import { FacebookAttachmentsController } from "./facebook-attachments.controller";
import { UploadFile } from "../../upload/domain/entities/upload-file.entity";
import { StorageModule } from "src/infrastructure/minio/minio.module";

/**
 * Module quản lý Facebook Message Attachments
 *
 * - Upload files lên Facebook
 * - Lưu metadata vào DB
 * - Stream files từ MinIO
 * - Provide service cho các module khác sử dụng
 */
@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([UploadFile]),
    StorageModule, // Import để inject MinIO client
    // CacheModule không cần import vì GlobalCacheModule đã là Global module
  ],
  controllers: [FacebookAttachmentsController],
  providers: [FacebookAttachmentsService],
  exports: [FacebookAttachmentsService], // Export để facebook-messages có thể inject
})
export class FacebookAttachmentsModule {}
