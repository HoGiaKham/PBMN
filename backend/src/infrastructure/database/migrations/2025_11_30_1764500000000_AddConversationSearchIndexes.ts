import { MigrationInterface, QueryRunner } from "typeorm";

export class AddConversationSearchIndexes1764500000000
  implements MigrationInterface
{
  name = "AddConversationSearchIndexes1764500000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Enable pg_trgm extension nếu chưa có (cho trigram search với ILIKE)
    await queryRunner.query(`
      CREATE EXTENSION IF NOT EXISTS pg_trgm;
    `);

    // 2. Tạo GIN index với pg_trgm cho user_name để tối ưu ILIKE search
    // Index này sẽ giúp tăng tốc độ search với pattern matching (ILIKE '%pattern%')
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_user_name_gin_trgm" 
      ON "conversation" 
      USING GIN ("user_name" gin_trgm_ops)
    `);

    // 3. Tạo GIN index cho phone_numbers jsonb để tối ưu search trong JSONB array
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_phone_numbers_gin" 
      ON "conversation" 
      USING GIN ("phone_numbers" jsonb_path_ops)
    `);

    // 4. Tạo expression indexes cụ thể cho các field trong phone_numbers array
    // Để tối ưu search theo international, national, raw
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_phone_numbers_international" 
      ON "conversation" 
      USING GIN ((jsonb_path_query_array("phone_numbers", '$[*].international')))
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_phone_numbers_national" 
      ON "conversation" 
      USING GIN ((jsonb_path_query_array("phone_numbers", '$[*].national')))
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_phone_numbers_raw" 
      ON "conversation" 
      USING GIN ((jsonb_path_query_array("phone_numbers", '$[*].raw')))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes theo thứ tự ngược lại
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_conversation_phone_numbers_raw"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_conversation_phone_numbers_national"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_conversation_phone_numbers_international"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_conversation_phone_numbers_gin"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_conversation_user_name_gin_trgm"`,
    );
    // Lưu ý: Không drop extension pg_trgm vì có thể được dùng ở nơi khác
  }
}

