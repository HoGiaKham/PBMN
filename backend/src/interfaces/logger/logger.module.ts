import { Module } from '@nestjs/common';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

@Module({
  imports: [
    WinstonModule.forRoot({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: {
        service: 'nestjs-backend',
        instance: process.env.INSTANCE_ID ?? 'app-1',
        env: process.env.NODE_ENV ?? 'prod',
      },
      transports: [new winston.transports.Console()],
    }),
  ],
})
export class ProdLoggerModule { }
