import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { LoggingInterceptor } from "./common/interceptors";
import { TransformResponseInterceptor } from "./common/interceptors/transform-response.interceptor";

async function bootstrap() {
  // const isProd = process.env.NODE_ENV === 'production'
  const origins = (process.env.CORS_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const credentials =
    (process.env.CORS_CREDENTIALS ?? "true").toLowerCase() === "true";

  const app = await NestFactory.create(AppModule, {
    // bufferLogs: true,
    // logger: isProd ? false : undefined,
    cors: {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true); // cho phép request server-to-server / curl
        if (origins.includes(origin)) return cb(null, true);
        return cb(new Error("Not allowed by CORS"));
      },
      credentials,
      optionsSuccessStatus: 204,
    },
  });

  app.use(cookieParser());
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    // new TransformResponseInterceptor(), // ⚠️ SECURITY: Loại bỏ sensitive fields (@Exclude)
  );
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // để @Type hoạt động
      // whitelist: true, // loại bỏ field thừa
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

  // Handle tạm để xử lý vấn đề trong trường hợp Facebook webhook gửi không đúng định dạng
  // app.use('/webhook/facebook', bodyParser.raw({ type: 'application/json' }));

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
