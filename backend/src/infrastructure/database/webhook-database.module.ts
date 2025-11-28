import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import {
  WEBHOOK_DATABASE_POOL,
  webhookDatabasePoolProvider,
} from "./webhook-database.provider";

/**
 * Module cung cấp connection pool cho webhook database
 * Được đánh dấu là Global để có thể inject vào bất kỳ module nào
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [webhookDatabasePoolProvider],
  exports: [WEBHOOK_DATABASE_POOL],
})
export class WebhookDatabaseModule {}

