import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { UploadFile } from "../../domain/entities/upload-file.entity";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { FindAllFilesByUserUseCase } from "../../application/use-cases/find-all-files-by-user.usecase";
import { FindFileByIdUseCase } from "../../application/use-cases/find-file-by-id.usecase";
import { DeleteFileUseCase } from "../../application/use-cases/delete-file.usecase";

@UseGuards(JwtAuthGuard)
@Controller("files")
export class FileUploadController {
  constructor(
    private readonly findAllFilesByUserUseCase: FindAllFilesByUserUseCase,
    private readonly findFileByIdUseCase: FindFileByIdUseCase,
    private readonly deleteFileUseCase: DeleteFileUseCase,
  ) {}

  @Get()
  async listFiles(
    @CurrentUserId() userId: string,
    @Query() query: PaginatedQuery,
    @Query("destination") destination?: string,
  ): Promise<PaginatedResult<UploadFile>> {
    return this.findAllFilesByUserUseCase.execute(userId, query, destination);
  }

  @Get(":id")
  async getFile(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<UploadFile> {
    return this.findFileByIdUseCase.execute(id, userId);
  }

  @Delete(":id")
  async deleteFile(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    return this.deleteFileUseCase.execute(id, userId);
  }
}


