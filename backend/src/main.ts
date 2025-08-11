import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import cookieParser from 'cookie-parser'

async function bootstrap() {
  // const isProd = process.env.NODE_ENV === 'production'
  const origins = (process.env.CORS_ORIGINS ?? 'http://localhost:3000').split(',').map(s => s.trim()).filter(Boolean)

  const credentials = (process.env.CORS_CREDENTIALS ?? 'true').toLowerCase() === 'true'

  const app = await NestFactory.create(AppModule, {
    // bufferLogs: true,
    // logger: isProd ? false : undefined,
    cors: {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true) // cho phép request server-to-server / curl
        if (origins.includes(origin)) return cb(null, true)
        return cb(new Error('Not allowed by CORS'))
      },
      credentials,
      optionsSuccessStatus: 204,
    },
  })

  // if (isProd) {
  //   const winstonLogger = WinstonModule.createLogger({
  //     transports: [
  //       new transports.Console({
  //         format: format.combine(
  //           format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  //           nestWinstonModuleUtilities.format.nestLike('MyApp', {
  //             prettyPrint: false, // tắt màu, gọn gàng
  //           }),
  //         ),
  //       }),
  //       // Bạn có thể thêm File transport nếu muốn
  //       // new transports.File({ filename: 'logs/error.log', level: 'error' }),
  //       // new transports.File({ filename: 'logs/combined.log' }),
  //     ],
  //   })

  //   app.useLogger(winstonLogger)
  // } else {
  //   // Dev thì để logger mặc định, nhưng mình vẫn có thể thêm log khởi động
  //   const logger = new Logger('Bootstrap')
  //   logger.log('🚀 Running in development mode with Nest default logger')
  // }

  app.use(cookieParser())

  app.useGlobalInterceptors(new LoggingInterceptor())

  const config = new DocumentBuilder()
    .setTitle('SocialFlow')
    .setDescription('API cho hệ thống SocialFlow')
    .setVersion('1.0')
    .addBearerAuth() // Cho phép test JWT token
    .build()

  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('api-docs', app, document) // Truy cập tại /api-docs

  await app.listen(process.env.PORT ?? 3001)
}
bootstrap()
