import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { MulterModule } from "@nestjs/platform-express";
import { ServeStaticModule } from "@nestjs/serve-static";
import { TypeOrmModule } from "@nestjs/typeorm";
import * as fs from "fs";
import { diskStorage } from "multer";
import * as path from "path";
import { UploadFile } from "./entities/upload-file.entity";
import { UploadController } from "./upload.controller";
import { UploadService } from "./upload.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([UploadFile]),
    MulterModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uploadDir = path.resolve(
          config.get<string>("UPLOAD_DIR") || "uploads",
        );

        // đảm bảo thư mục tồn tại (an toàn khi chạy trong container lần đầu)
        fs.mkdirSync(uploadDir, { recursive: true });

        return {
          storage: diskStorage({
            destination: (_req, _file, cb) => cb(null, uploadDir),
            filename: (_req, file, cb) => {
              const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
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
      useFactory: (config: ConfigService) => [
        {
          rootPath: path.resolve(config.get("UPLOAD_DIR") || "uploads"),
          serveRoot: "/files", // => http(s)://host/files/<filename>
          serveStaticOptions: {
            index: false,
            setHeaders: (res) => {
              res.setHeader(
                "Cache-Control",
                "public, max-age=31536000, immutable",
              );
            },
          },
        },
      ],
    }),
  ],
  controllers: [UploadController],
  providers: [UploadService],
  exports: [UploadService],
})
export class UploadModule {}
