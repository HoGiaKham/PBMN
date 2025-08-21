
import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import * as path from 'path';
import { ServeStaticModule } from '@nestjs/serve-static';

@Module({
  imports: [
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uploadDir = path.resolve(
          config.get<string>('UPLOAD_DIR') || 'uploads',
        );

        // đảm bảo thư mục tồn tại (an toàn khi chạy trong container lần đầu)
        fs.mkdirSync(uploadDir, { recursive: true });

        return {
          storage: diskStorage({
            destination: (_req, _file, cb) => cb(null, uploadDir),
            filename: (_req, file, cb) => {
              const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
              cb(null, unique + path.extname(file.originalname));
            },
          }),
          // tuỳ chọn thêm:
          // limits: { fileSize: 10 * 1024 * 1024 },
          // fileFilter: (_req, file, cb) => cb(null, true),
        };
      },
    }),
    ServeStaticModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ([
        {
          rootPath: path.resolve(config.get('UPLOAD_DIR') || 'uploads'),
          serveRoot: '/files',           // => http(s)://host/files/<filename>
          serveStaticOptions: {
            index: false,
            // Tùy chọn: cache control
            // setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'),
          },
        },
      ]),
    }),
  ],
  controllers: [UploadController],
})
export class UploadModule { }
