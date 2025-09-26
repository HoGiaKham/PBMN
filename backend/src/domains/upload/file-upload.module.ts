import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UploadFile } from "./entities/upload-file.entity";
import { FileUploadService } from "./file-upload.service";
import { FileUploadController } from "./file-upload.controller";

@Module({
  imports: [TypeOrmModule.forFeature([UploadFile])],
  providers: [FileUploadService],
  controllers: [FileUploadController],
})
export class FileUploadModule {}
