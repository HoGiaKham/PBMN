const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// Lấy argument từ command line (tên migration)
const migrationName = process.argv[2];

if (!migrationName) {
  console.error("❌ Error: Migration name is required");
  console.error("   Usage: npm run migration:gen <MigrationName>");
  process.exit(1);
}

const projectRoot = path.resolve(__dirname, "..");

// Nơi TypeORM thường generate migration (theo thứ tự ưu tiên)
// TypeORM có thể tạo migration ở root hoặc trong các folder migration
const generatedDirs = [
  projectRoot, // Thường tạo ở root
  path.join(projectRoot, "src/migration"),
  path.join(projectRoot, "migration"),
  path.join(projectRoot, "dist/src/infrastructure/database/migrations"),
  path.join(projectRoot, "dist/migration"),
];

// Tạo folder theo ngày (format: YY-MM-DD, ví dụ: 25-12-24)
function getDateFolderName() {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const year = now.getFullYear();
  const yy = String(year).substring(2, 4); // Last 2 digits of year
  return `${yy}-${month}-${day}`;
}

// Base migrations directory
const baseMigrationsDir = path.join(
  projectRoot,
  "src/infrastructure/database/migrations"
);

// Đảm bảo base directory tồn tại
if (!fs.existsSync(baseMigrationsDir)) {
  fs.mkdirSync(baseMigrationsDir, { recursive: true });
}

// Target directory: baseMigrationsDir/YY-MM-DD
const dateFolder = getDateFolderName();
const targetDir = path.join(baseMigrationsDir, dateFolder);

// Đảm bảo target directory tồn tại
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
  console.log(`📁 Created date folder: ${dateFolder}`);
}

function isMigrationFile(file) {
  // Match pattern: số_tên.ts hoặc timestamp-tên.ts
  return (
    file.endsWith(".ts") &&
    (/^\d+.*\.ts$/.test(file) || /^\d+-.*\.ts$/.test(file))
  );
}

function getFileModifiedTime(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return stats.mtimeMs;
  } catch {
    return 0;
  }
}

function findAndMoveLatestMigration() {
  // Tìm file migration mới nhất (dựa trên thời gian modified)
  // Tìm trong tất cả các directory có thể chứa migration
  let latestMigration = null;
  let latestTime = 0;
  const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;

  for (const dir of generatedDirs) {
    if (!fs.existsSync(dir)) continue;

    try {
      const files = fs.readdirSync(dir);

      for (const file of files) {
        if (isMigrationFile(file)) {
          const filePath = path.join(dir, file);
          
          // Bỏ qua nếu file đã nằm trong target directory (tránh di chuyển lại)
          if (filePath.startsWith(targetDir)) continue;
          
          const fileTime = getFileModifiedTime(filePath);

          // Chỉ lấy file mới nhất (modified trong vòng 5 phút gần đây)
          if (fileTime > latestTime && fileTime > fiveMinutesAgo) {
            latestTime = fileTime;
            latestMigration = { file, path: filePath, dir };
          }
        }
      }
    } catch (error) {
      // Bỏ qua lỗi nếu không đọc được directory
      continue;
    }
  }

  if (!latestMigration) {
    console.log("⚠️  No migration file found to move");
    console.log("   Make sure migration was generated successfully");
    return false;
  }

  const { file, path: fromPath } = latestMigration;
  const toPath = path.join(targetDir, file);

  // Kiểm tra xem file đã tồn tại trong target chưa
  if (fs.existsSync(toPath)) {
    console.log(`⚠️  Migration file already exists: ${file}`);
    console.log(`   Skipping move. If you want to replace, delete the existing file first.`);
    return false;
  }

  // Di chuyển file vào folder theo ngày
  try {
    fs.renameSync(fromPath, toPath);
    console.log(`✅ Moved migration: ${file}`);
    console.log(`   From: ${path.relative(projectRoot, fromPath)}`);
    console.log(`   To: ${path.relative(projectRoot, toPath)}`);
    console.log(`   Date folder: ${dateFolder}`);
    return true;
  } catch (error) {
    console.error(`❌ Error moving migration file: ${error.message}`);
    return false;
  }
}

// Main execution
try {
  // Đảm bảo target folder đã được tạo trước khi generate
  console.log(`📁 Target folder: ${dateFolder}`);
  
  console.log(`📦 Building project...`);
  execSync("npm run build", { stdio: "inherit", cwd: projectRoot });

  console.log(`\n🔨 Generating migration: ${migrationName}`);
  execSync(
    `node --require ts-node/register ./node_modules/typeorm/cli.js migration:generate -d dist/src/infrastructure/database/data-source.js ${migrationName}`,
    { stdio: "inherit", cwd: projectRoot }
  );

  console.log(`\n📁 Moving migration file to ${dateFolder}/...`);
  const moved = findAndMoveLatestMigration();

  if (moved) {
    console.log(`\n✅ Migration generated and moved successfully!`);
    console.log(`   Location: src/infrastructure/database/migrations/${dateFolder}/`);
  } else {
    console.log(`\n⚠️  Migration generated but could not be moved automatically.`);
    console.log(`   Please check the migration file location manually.`);
    console.log(`   Expected location: src/infrastructure/database/migrations/${dateFolder}/`);
    process.exit(1);
  }
} catch (error) {
  console.error(`\n❌ Error: ${error.message}`);
  process.exit(1);
}
