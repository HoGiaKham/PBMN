import { Client } from "minio";
import { ConfigService } from "@nestjs/config";

export const MinioProvider = {
  provide: "MINIO_CLIENT",
  useFactory: (config: ConfigService) => {
    return new Client({
      endPoint: config.get<string>("MINIO_ENDPOINT") || "minio",
      port: parseInt(config.get<string>("MINIO_PORT") || "443", 10),
      useSSL: config.get<string>("MINIO_USE_SSL") === "true",
      accessKey: config.get<string>("MINIO_ACCESS_KEY"),
      secretKey: config.get<string>("MINIO_SECRET_KEY"),
    });
  },
  inject: [ConfigService],
};
