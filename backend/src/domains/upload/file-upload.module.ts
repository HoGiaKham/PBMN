import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UploadFile } from "./domain/entities/upload-file.entity";
import { FileUploadController } from "./interface/controllers/file-upload.controller";
import { FindAllFilesByUserUseCase } from "./application/use-cases/find-all-files-by-user.usecase";
import { FindFileByIdUseCase } from "./application/use-cases/find-file-by-id.usecase";
import { DeleteFileUseCase } from "./application/use-cases/delete-file.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([UploadFile])],
  providers: [
    FindAllFilesByUserUseCase,
    FindFileByIdUseCase,
    DeleteFileUseCase,
  ],
  controllers: [FileUploadController],
  exports: [
    FindAllFilesByUserUseCase,
    FindFileByIdUseCase,
    DeleteFileUseCase,
  ],
})
export class FileUploadModule {}
