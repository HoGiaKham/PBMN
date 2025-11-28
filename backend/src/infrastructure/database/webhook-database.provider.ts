import { Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Pool } from "pg";

export const WEBHOOK_DATABASE_POOL = Symbol("WEBHOOK_DATABASE_POOL");

export const webhookDatabasePoolProvider: Provider = {
  provide: WEBHOOK_DATABASE_POOL,
  inject: [ConfigService],
  useFactory: (configService: ConfigService) => {
    const host = configService.get<string>("WEBHOOK_DB_HOST");
    const port = configService.get<number>("WEBHOOK_DB_PORT");
    const username = configService.get<string>("WEBHOOK_DB_USERNAME");
    const password = configService.get<string>("WEBHOOK_DB_PASSWORD");
    const database = configService.get<string>("WEBHOOK_DB_NAME");

    if (!host || !port || !username || !password || !database) {
      throw new Error(
        "Missing required webhook database environment variables. Please check: WEBHOOK_DB_HOST, WEBHOOK_DB_PORT, WEBHOOK_DB_USERNAME, WEBHOOK_DB_PASSWORD, WEBHOOK_DB_NAME",
      );
    }

    const pool = new Pool({
      host,
      port: typeof port === "number" ? port : parseInt(port, 10),
      user: username,
      password,
      database,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    });

    // Handle pool errors
    pool.on("error", (err) => {
      console.error("Unexpected error on idle webhook database client", err);
    });

    return pool;
  },
};

