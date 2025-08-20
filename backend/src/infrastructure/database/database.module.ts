// database.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as path from 'path';

const isTrue = (v?: string) => String(v).toLowerCase() === 'true';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const type = config.get<string>('DB_TYPE') as any;
        const host = config.get<string>('DB_HOST');
        const port = parseInt(config.get('DB_PORT') ?? '3306', 10);
        const username = config.get<string>('DB_USERNAME');
        const password = config.get<string>('DB_PASSWORD');
        const database = config.get<string>('DB_NAME');

        return {
          type,
          host,
          port,
          username,
          password,
          database,
          entities: [
            path.join(__dirname, '..', '..', '**', '*.entity.{js,ts}'),
          ],
          synchronize: isTrue(config.get('DB_SYNC') ?? 'true'),
          logging: isTrue(config.get('DB_LOGGING') ?? 'false'),
        };
      },
    }),
  ],
})
export class DatabaseModule {}
