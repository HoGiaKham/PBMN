import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import * as path from 'path';

const isTrue = (v?: string) => String(v).toLowerCase() === 'true';

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: (process.env.DB_TYPE as any),
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '3306', 10),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: [path.join(__dirname, '..', '..', '**', '*.entity.{ts,js}')],
  synchronize: isTrue(process.env.DB_SYNC ?? 'true'),
  logging: isTrue(process.env.DB_LOGGING ?? 'false'),
  // Nếu bạn thích dùng 1 biến URL duy nhất, bật 2 dòng dưới:
  // url: process.env.DATABASE_URL,  // ví dụ: mysql://user:pass@host:3306/db
  // type: 'mysql',
};