import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { WINSTON_MODULE_NEST_PROVIDER } from "nest-winston";
import { AppModule } from "./app.module";
import { HttpExceptionFilter } from "./common/exceptions";
import { LoggingInterceptor } from "./common/interceptors";
import { LoggingLocalInterceptor } from "./common/interceptors/logging-local.interceptor";
import { RedisIoAdapter } from "./infrastructure/redis/redis-io.adapter";

async function bootstrap() {
  const isProd = process.env.NODE_ENV === 'production'

  const origins = (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const credentials =
    (process.env.CORS_CREDENTIALS ?? "true").toLowerCase() === "true";

  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    // logger: isProd ? false : undefined,
    cors: {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // cho phép request server-to-server / curl
        if (origins.includes(origin)) return cb(null, true);
        return cb(new Error("Not allowed by CORS"));
      },
      credentials,
      optionsSuccessStatus: 204,
      maxAge: 86400, // Cache preflight response trong 24 giờ (86400 giây)
    },
  });

   if (isProd) { 
    app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
    app.useGlobalInterceptors(new LoggingInterceptor(app.get(WINSTON_MODULE_NEST_PROVIDER)));
  } else {
    app.useGlobalInterceptors(new LoggingLocalInterceptor());
  }


  const redisIoAdapter = new RedisIoAdapter(app);
  await redisIoAdapter.connectToRedis();
  app.useWebSocketAdapter(redisIoAdapter);

  app.use(cookieParser());

  // Global Exception Filter - xử lý tất cả exceptions
  app.useGlobalFilters(new HttpExceptionFilter());

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true, // Loại bỏ các field không được định nghĩa trong DTO
      forbidNonWhitelisted: false, // Không throw error cho field thừa
    }),
  );

  const config = new DocumentBuilder()
    .setTitle("SocialFlow")
    .setDescription("API cho hệ thống SocialFlow")
    .setVersion("1.0")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api-docs", app, document);

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
