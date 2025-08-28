import {
  Controller,
  Get,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { UploadService } from "./upload.service";

@UseGuards(JwtAuthGuard)
@Controller("upload")
export class UploadController {
  constructor(
    private readonly config: ConfigService,
    private readonly uploadsService: UploadService,
  ) {}

  @Get()
  async listFiles(
    @CurrentUserId() userId: number,
    @Query("destination") destination?: string,
  ) {
    const base = this.config.get<string>("PUBLIC_BASE_URL");
    const items = await this.uploadsService.findByUser(userId, destination);

    const toUrl = (relativePath: string) =>
      base
        ? `${base}${relativePath.startsWith("/") ? "" : "/"}${relativePath}`
        : relativePath;

    return items.map((s) => ({
      id: s.id,
      filename: s.filename,
      originalname: s.originalName,
      size: s.size,
      mimeType: s.mimeType,
      destination: s.destination,
      relativePath: s.relativePath,
      url: toUrl(s.relativePath),
      createdAt: s.createdAt,
    }));
  }

  @Post()
  @UseInterceptors(FileInterceptor("file"))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUserId() userId: number,
    @Query("destination") destination?: string,
  ) {
    const saved = await this.uploadsService.createFromMulter(file, userId, {
      destination,
    });

    const base = this.config.get<string>("PUBLIC_BASE_URL");

    return {
      id: saved.id,
      filename: saved.filename,
      originalname: saved.originalName,
      size: saved.size,
      mimeType: saved.mimeType,
      relativePath: saved.relativePath,
      url: `${base}${saved.relativePath}`,
      createdAt: saved.createdAt,
    };
  }

  @Post("multi")
  @UseInterceptors(FilesInterceptor("files", 20))
  async uploadMany(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUserId() userId: number,
    @Query("destination") destination?: string,
  ) {
    const saved = await this.uploadsService.createManyFromMulter(
      files,
      userId,
      { destination },
    );
    return saved.map((s) => ({
      id: s.id,
      filename: s.filename,
      originalname: s.originalName,
      size: s.size,
      mimeType: s.mimeType,
      relativePath: s.relativePath,
      createdAt: s.createdAt,
    }));
  }
}
