import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { UploadFile } from "../../domain/entities/upload-file.entity";
import { FindFilesByUserUseCase } from "../../application/use-cases/find-files-by-user.usecase";
import { UploadFileFromMulterUseCase } from "../../application/use-cases/upload-file-from-multer.usecase";
import { CreatePresignedUrlUseCase } from "../../application/use-cases/create-presigned-url.usecase";
import { FinalizeUploadUseCase } from "../../application/use-cases/finalize-upload.usecase";
import { CreatePresignedUrlDto } from "../../application/dto/create-presigned-url.dto";
import { FinalizeUploadDto } from "../../application/dto/finalize-upload.dto";

@UseGuards(JwtAuthGuard)
@Controller("upload")
export class UploadController {
  constructor(
    private readonly findFilesByUserUseCase: FindFilesByUserUseCase,
    private readonly uploadFileFromMulterUseCase: UploadFileFromMulterUseCase,
    private readonly createPresignedUrlUseCase: CreatePresignedUrlUseCase,
    private readonly finalizeUploadUseCase: FinalizeUploadUseCase,
  ) {}

  /**
   * Upload 1 file trực tiếp (Multer)
   */
  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: string,
  ): Promise<UploadFile & { url: string }> {
    return this.uploadFileFromMulterUseCase.execute(file, userId);
  }

  /**
   * Upload nhiều file trực tiếp (Multer)
   */
  @Post("multi")
  @UseInterceptors(FilesInterceptor("files", 20))
  async uploadMany(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUserId() userId: string,
  ): Promise<Array<UploadFile & { url: string }>> {
    const results: Array<UploadFile & { url: string }> = [];
    for (const f of files) {
      results.push(await this.uploadFileFromMulterUseCase.execute(f, userId));
    }
    return results;
  }

  /**
   * List file theo user
   */
  @Get()
  async listFiles(
    @CurrentUserId() userId: string,
    @Query("destination") destination?: string,
  ): Promise<UploadFile[]> {
    return this.findFilesByUserUseCase.execute(userId, destination);
  }

  /**
   * Tạo presigned URL để client PUT file trực tiếp lên MinIO
   */
  @Post("presign")
  async presign(
    @CurrentUserId() userId: string,
    @Body() dto: CreatePresignedUrlDto,
  ): Promise<{
    sessionId: string;
    key: string;
    expiresIn: number;
    uploadUrl: string;
    url: string;
  }> {
    return this.createPresignedUrlUseCase.execute(userId, dto);
  }

  /**
   * Finalize sau khi client PUT thành công
   */
  @Post("complete")
  async complete(
    @Body() dto: FinalizeUploadDto,
  ): Promise<UploadFile & { url: string }> {
    return this.finalizeUploadUseCase.execute(dto);
  }
}


