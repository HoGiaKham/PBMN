import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FileUploadService } from "./file-upload.service";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { UploadFile } from "./entities/upload-file.entity";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@UseGuards(JwtAuthGuard)
@Controller("files")
export class FileUploadController {
  constructor(private readonly fileService: FileUploadService) {}

  @Get()
  async listFiles(
    @CurrentUserId() userId: number,
    @Query() query: PaginatedQuery,
    @Query("destination") destination?: string,
  ): Promise<PaginatedResult<UploadFile>> {
    return this.fileService.findAllByUser(userId, query, destination);
  }

  @Get(":id")
  async getFile(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.fileService.findOne(id, userId);
  }

  @Delete(":id")
  async deleteFile(
    @CurrentUserId() userId: number,
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.fileService.remove(id, userId);
  }
}
