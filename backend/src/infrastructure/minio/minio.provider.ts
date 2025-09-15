import { Client } from "minio";
import { ConfigService } from "@nestjs/config";

export const MinioProvider = {
  provide: "MINIO_CLIENT",
  useFactory: (config: ConfigService) => {
    return new Client({
      endPoint: config.get("MINIO_ENDPOINT") || "localhost",
      port: parseInt(config.get("MINIO_PORT") || "9000"),
      useSSL: false,
      accessKey: config.get("MINIO_ACCESS_KEY"),
      secretKey: config.get("MINIO_SECRET_KEY"),
    });
  },
  inject: [ConfigService],
};
