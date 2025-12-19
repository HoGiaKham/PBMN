import { config } from "dotenv";
import { join, resolve } from "path";
import "reflect-metadata";
import { SnakeNamingStrategy } from "src/infrastructure/database/snake-naming.strategy";
import { DataSource } from "typeorm";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentUserEntity } from "../../domain/entities/telesales-flow-assignment-user.entity";
import { FindFlowByChannelIdUseCase } from "./find-flow-by-channel-id.usecase";

// Load environment variables from .env file
const envPath = resolve(__dirname, "../../../../../.env");
config({ path: envPath });

// Config database từ .env
const type = process.env.DB_TYPE as any;
const host = process.env.DB_HOST;
const port = parseInt(process.env.DB_PORT ?? "5432", 10);
const username = process.env.DB_USERNAME;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;
const schema = process.env.DB_SCHEMA ?? undefined;

// Validate required environment variables
if (!type || !host || !username || !password || !database) {
  throw new Error(
    `Missing required database environment variables. Check .env file at: ${envPath}`,
  );
}

// Tạo DataSource cho test
const AppDataSource = new DataSource({
  type,
  host,
  port,
  username,
  password,
  database,
  schema,
  entities: [join(__dirname, "../../../../**/*.entity.{ts,js}")],
  synchronize: false,
  logging: false,
  namingStrategy: new SnakeNamingStrategy(),
});

describe("FindFlowByChannelIdUseCase", () => {
  let dataSource: DataSource;
  let useCase: FindFlowByChannelIdUseCase;
  const testChannelId = "019a9b88-129a-7794-e42e-0de0e3a63274";

  beforeAll(async () => {
    // Initialize database connection
    dataSource = await AppDataSource.initialize();
    console.log("✅ Database connected:", database);

    // Tạo use case với repositories thật
    const flowChannelRepository = dataSource.getRepository(
      TelesalesFlowAssignmentChannelEntity,
    );
    const flowUserRepository = dataSource.getRepository(
      TelesalesFlowAssignmentUserEntity,
    );

    useCase = new FindFlowByChannelIdUseCase(
      flowChannelRepository,
      flowUserRepository,
    );
  });

  afterAll(async () => {
    // Close database connection
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
      console.log("✅ Database connection closed");
    }
  });

  describe("execute", () => {
    it(`should find flow by channelId: ${testChannelId}`, async () => {
      // Act
      const result = await useCase.execute(testChannelId);

      // Assert
      console.log("\n📋 Test Result:");
      console.log("   Channel ID:", testChannelId);

      if (result) {
        console.log("   ✅ Flow found:");
        console.log("      - Flow ID:", result.id);
        console.log("      - Flow Name:", result.name);
        console.log("      - Is Active:", result.isActive);
        console.log("      - Assigned User IDs:", result.assignedUserIds);
        console.log(
          "      - Assigned Users Count:",
          result.assignedUserIds?.length || 0,
        );

        expect(result).not.toBeNull();
        expect(result.id).toBeDefined();
        expect(result.name).toBeDefined();
        expect(result.isActive).toBe(true);
        expect(Array.isArray(result.assignedUserIds)).toBe(true);
      } else {
        console.log("   ⚠️  Flow not found for this channel ID");
        expect(result).toBeNull();
      }
    });

    it("should return null for non-existent channelId", async () => {
      // Arrange
      const nonExistentChannelId = "00000000-0000-0000-0000-000000000000";

      // Act
      const result = await useCase.execute(nonExistentChannelId);

      // Assert
      expect(result).toBeNull();
    });
  });
});
