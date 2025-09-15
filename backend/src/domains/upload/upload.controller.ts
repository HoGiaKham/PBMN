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
import { UploadService } from "./upload.service";

@UseGuards(JwtAuthGuard)
@Controller("upload")
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  /**
   * Upload 1 file trực tiếp (Multer)
   */
  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: number,
    // @Query("destination") _destination?: string,
  ) {
    return this.uploadService.createFromMulter(file, userId);
  }

  /**
   * Upload nhiều file trực tiếp (Multer)
   */
  @Post("multi")
  @UseInterceptors(FilesInterceptor("files", 20))
  async uploadMany(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUserId() userId: number,
    // @Query("destination") _destination?: string,
  ) {
    const results: any[] = [];
    for (const f of files) {
      results.push(await this.uploadService.createFromMulter(f, userId));
    }
    return results;
  }

  /**
   * List file theo user
   */
  @Get()
  async listFiles(
    @CurrentUserId() userId: number,
    @Query("destination") destination?: string,
  ) {
    return this.uploadService.findByUser(userId, destination);
  }

  /**
   * Tạo presigned URL để client PUT file trực tiếp lên MinIO
   */
  @Post("presign")
  async presign(
    @CurrentUserId() userId: number,
    @Body()
    body: { originalName: string; mimeType: string; destination?: string },
  ) {
    return this.uploadService.createPresignedUrl(
      userId,
      body.originalName,
      body.mimeType,
      body.destination,
    );
  }

  /**
   * Finalize sau khi client PUT thành công
   */
  @Post("complete")
  async complete(@Body() body: { sessionId: string; size: number }) {
    return this.uploadService.finalizeUpload(body.sessionId, body.size);
  }
}
