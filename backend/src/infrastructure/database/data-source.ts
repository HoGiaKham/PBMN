import { DataSource } from "typeorm";
import { join, resolve } from "path";
import { config } from "dotenv";
import { SnakeNamingStrategy } from "./snake-naming.strategy";

export const toBoolean = (
  value: string | undefined,
  fallback = false,
): boolean => (value !== undefined ? value.toLowerCase() === "true" : fallback);

// Load environment variables from .env file
// Đơn giản hóa: tìm .env từ backend root (đi lên từ dist/src/infrastructure/database)
const envPath = __dirname.includes("dist")
  ? resolve(__dirname, "../../../../.env") // Từ dist folder
  : resolve(__dirname, "../../../.env"); // Từ source folder

config({ path: envPath });

const type = process.env.DB_TYPE as any;
const host = process.env.DB_HOST;
const port = parseInt(process.env.DB_PORT ?? "5432", 10);
const username = process.env.DB_USERNAME;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;
const schema = process.env.DB_SCHEMA ?? undefined;
// Bật logging khi generate migration để debug
const logging = toBoolean(process.env.DB_LOGGING, true);
const synchronize = toBoolean(process.env.DB_SYNC, false);

// Validate required environment variables
if (!type || !host || !username || !password || !database) {
  console.error("❌ Missing required database environment variables:");
  console.error("   DB_TYPE:", type || "MISSING");
  console.error("   DB_HOST:", host || "MISSING");
  console.error("   DB_USERNAME:", username || "MISSING");
  console.error("   DB_PASSWORD:", password ? "***" : "MISSING");
  console.error("   DB_NAME:", database || "MISSING");
  console.error("   .env path:", envPath);
  throw new Error("Missing required database environment variables");
}

// Đảm bảo entities path đúng sau khi build
// Khi build, __dirname sẽ là dist/src/infrastructure/database
// Entities sẽ ở dist/src/**/*.entity.js (domains, shared, etc.)
// Cần đi lên 2 cấp: dist/src/infrastructure/database -> dist/src/infrastructure -> dist/src
const entitiesPath = join(__dirname, "../../**/*.entity.{ts,js}");
// Load migrations từ migrations/ và migrations/seeds/
// Sử dụng ** để match cả folder con, TypeORM sẽ tự động sắp xếp theo timestamp trong tên file
// Hỗ trợ format:
// - yyyyMMddHHmmss_yyyy_mm_dd_Name (ví dụ: 20251118085109_2025_11_18_SeedMissingPermissions) - timestamp ở đầu để TypeORM parse, date format để dễ đọc
// - yyyyMMddHHmmss-Name (ví dụ: 20251118085109-SeedMissingPermissions) - format cũ
// - yyyyMMddHHmmssName (ví dụ: 20251118085109SeedMissingPermissions) - format cũ không có dấu
// - yyyy_mm_dd_HHMMSS_Name (ví dụ: 2025_11_18_085109_SeedMissingPermissions) - format mới, TypeORM sẽ parse số đầu tiên 2025
const migrationsPath = join(__dirname, "./migrations/**/*.{ts,js}");

// Debug info (chỉ khi chạy migration generate)
if (process.argv.includes("migration:generate")) {
  console.log("📋 Migration Generate Debug Info:");
  console.log("   Database:", database);
  console.log("   Host:", host);
  console.log("   Port:", port);
  console.log("   Type:", type);
  console.log("   Entities path:", entitiesPath);
  console.log("   Migrations path:", migrationsPath);
  console.log("   .env path:", envPath);
}

const dataSource = new DataSource({
  type,
  host,
  port,
  username,
  password,
  database,
  schema,
  entities: [entitiesPath],
  migrations: [migrationsPath],
  synchronize,
  logging,
  namingStrategy: new SnakeNamingStrategy(),
});

export default dataSource;
