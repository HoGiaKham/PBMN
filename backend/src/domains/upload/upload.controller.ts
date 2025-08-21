import {
  Controller,
  Post,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('upload')
export class UploadController {
  constructor(private readonly config: ConfigService) { }

  @Post()
  @UseInterceptors(FileInterceptor('file'))
  uploadFile(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    const base =
      this.config.get<string>('PUBLIC_BASE_URL') ||
      `${req.protocol}://${req.get('host')}`;
    const url = `${base}/files/${file.filename}`;
    return {
      filename: file.filename,
      originalname: file.originalname,
      size: file.size,
      url
    };
  }

  @Post('multi')
  @UseInterceptors(FilesInterceptor('files', 20))
  uploadMany(@UploadedFiles() files: Express.Multer.File[]) {
    return files.map(f => ({
      filename: f.filename,
      originalname: f.originalname,
      size: f.size,
    }));
  }
}
