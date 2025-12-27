import { DataSource } from "typeorm";
import { join, resolve } from "path";
import { config } from "dotenv";
import { SnakeNamingStrategy } from "./snake-naming.strategy";

export const toBoolean = (
  value: string | undefined,
  fallback = false,
): boolean => (value !== undefined ? value.toLowerCase() === "true" : fallback);

// Tính project root một lần và cache (tối ưu performance)
// Khi chạy từ dist: dist/src/infrastructure/database -> 4 cấp lên -> backend root
// Khi chạy từ source: src/infrastructure/database -> 3 cấp lên -> backend root
const isDist = __dirname.includes("dist");
const projectRoot = isDist
  ? resolve(__dirname, "../../../../")
  : resolve(__dirname, "../../../");

// Load environment variables từ project root
const envPath = resolve(projectRoot, ".env");
config({ path: envPath });

const type = process.env.DB_TYPE as any;
const host = process.env.DB_HOST;
const port = parseInt(process.env.DB_PORT ?? "5432", 10);
const username = process.env.DB_USERNAME;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;
const schema = process.env.DB_SCHEMA ?? undefined;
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

// Entities path: scan tất cả entity files
// Khi build: dist/src/**/*.entity.js
// Khi dev: src/**/*.entity.ts
const entitiesPath = isDist
  ? join(__dirname, "../../**/*.entity.js")
  : join(__dirname, "../../**/*.entity.ts");

// Migrations directory: luôn trỏ về source folder
// migration-gen.js sẽ tự động di chuyển file vào các subfolder theo ngày (YY-MM-DD)
const migrationsBaseDir = resolve(projectRoot, "src/infrastructure/database/migrations");

// TypeORM migrations path: sử dụng glob pattern để scan tất cả subdirectories
// Khi chạy từ dist với ts-node/register, TypeORM sẽ load TypeScript files từ source folder
// Pattern: tìm tất cả file .ts/.js trong migrations và subdirectories (bỏ qua seeds)
// Sử dụng absolute path để đảm bảo TypeORM tìm đúng
const migrationsPath = isDist
  ? join(projectRoot, "dist/src/infrastructure/database/migrations/**/*.js")
  : join(projectRoot, "src/infrastructure/database/migrations/**/*.ts");

// Export migrationsBaseDir để có thể sử dụng trong scripts khác
export { migrationsBaseDir as migrationsDir };

// Debug info (chỉ khi chạy migration generate)
if (process.argv.includes("migration:generate")) {
  console.log("📋 Migration Generate Debug Info:");
  console.log("   Database:", database);
  console.log("   Host:", host);
  console.log("   Port:", port);
  console.log("   Type:", type);
  console.log("   Entities path:", entitiesPath);
  console.log("   Migrations base directory:", migrationsBaseDir);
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
  // Migrations: sử dụng glob pattern để scan tất cả subdirectories
  // migration-gen.js tổ chức migrations theo ngày (YY-MM-DD)
  // TypeORM sẽ tự động tìm và load tất cả migrations trong các subfolder
  migrations: [migrationsPath],
  migrationsTableName: "migrations",
  synchronize,
  logging,
  namingStrategy: new SnakeNamingStrategy(),
});

export default dataSource;
