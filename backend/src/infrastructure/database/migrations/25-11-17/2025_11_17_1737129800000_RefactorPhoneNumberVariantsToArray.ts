import { MigrationInterface, QueryRunner } from "typeorm";

export class RefactorPhoneNumberVariantsToArray1737129800000
  implements MigrationInterface
{
  name = "RefactorPhoneNumberVariantsToArray1737129800000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log(
      "⚡ Refactoring PhoneNumberVariants to array format in conversation...",
    );

    // 1. Thay đổi phone_numbers trong conversation từ object sang array
    // Cấu trúc cũ: {international: [], national: [], raw: []}
    // Cấu trúc mới: Array<{international, national, raw}>
    // Bước 1: Convert sang jsonb, giữ nguyên array nếu đã là array
    await queryRunner.query(`
      ALTER TABLE "conversation" 
      ALTER COLUMN "phone_numbers" TYPE jsonb USING 
        CASE 
          WHEN "phone_numbers" IS NULL THEN '[]'::jsonb
          WHEN jsonb_typeof("phone_numbers") = 'array' THEN "phone_numbers"
          WHEN jsonb_typeof("phone_numbers") = 'object' THEN "phone_numbers"::jsonb
          ELSE '[]'::jsonb
        END
    `);

    // Bước 2: Transform data từ object sang array bằng UPDATE với function
    // Tạo function để transform (có thể reuse function từ migration trước nếu đã tồn tại)
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION transform_phones_object_to_array(phones_obj jsonb)
      RETURNS jsonb AS $$
      DECLARE
        result jsonb := '[]'::jsonb;
        int_arr jsonb;
        nat_arr jsonb;
        raw_arr jsonb;
        max_len int;
        i int;
        int_val text;
        nat_val text;
        raw_val text;
      BEGIN
        IF phones_obj IS NULL OR jsonb_typeof(phones_obj) != 'object' THEN
          RETURN '[]'::jsonb;
        END IF;

        int_arr := COALESCE(phones_obj->'international', '[]'::jsonb);
        nat_arr := COALESCE(phones_obj->'national', '[]'::jsonb);
        raw_arr := COALESCE(phones_obj->'raw', '[]'::jsonb);

        max_len := GREATEST(
          jsonb_array_length(int_arr),
          jsonb_array_length(nat_arr),
          jsonb_array_length(raw_arr),
          0
        );

        FOR i IN 0..max_len - 1 LOOP
          int_val := (int_arr->>i);
          nat_val := (nat_arr->>i);
          raw_val := (raw_arr->>i);

          IF int_val IS NOT NULL OR nat_val IS NOT NULL OR raw_val IS NOT NULL THEN
            result := result || jsonb_build_array(
              jsonb_build_object(
                'international', COALESCE(int_val, ''),
                'national', COALESCE(nat_val, ''),
                'raw', COALESCE(raw_val, '')
              )
            );
          END IF;
        END LOOP;

        RETURN result;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Sử dụng function để update
    await queryRunner.query(`
      UPDATE "conversation"
      SET "phone_numbers" = transform_phones_object_to_array("phone_numbers")
      WHERE "phone_numbers" IS NOT NULL 
        AND jsonb_typeof("phone_numbers") = 'object'
        AND ("phone_numbers" ? 'international' 
          OR "phone_numbers" ? 'national' 
          OR "phone_numbers" ? 'raw')
    `);

    // Xóa function sau khi dùng
    await queryRunner.query(`DROP FUNCTION IF EXISTS transform_phones_object_to_array(jsonb)`);

    // Set default cho phone_numbers
    await queryRunner.query(
      `ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '[]'::jsonb`,
    );

    // 2. Tạo GIN index cho phone_numbers trong conversation
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_conversation_phone_numbers_gin" 
      ON "conversation" 
      USING GIN ("phone_numbers" jsonb_path_ops)
    `);

    // 3. Tạo index cụ thể cho international, national, raw trong conversation.phone_numbers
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

    console.log("✅ PhoneNumberVariants refactored to array format successfully!");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log(
      "⚡ Reverting PhoneNumberVariants to object format in conversation...",
    );

    // Xóa các index mới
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

    // Revert phone_numbers trong conversation về cấu trúc cũ
    await queryRunner.query(`
      ALTER TABLE "conversation" 
      ALTER COLUMN "phone_numbers" TYPE jsonb USING 
        CASE 
          WHEN "phone_numbers" IS NULL THEN '{"international":[],"national":[],"raw":[]}'::jsonb
          WHEN jsonb_typeof("phone_numbers") = 'array' THEN
            jsonb_build_object(
              'international', (
                SELECT jsonb_agg(elem->>'international')
                FROM jsonb_array_elements("phone_numbers") AS elem
              ),
              'national', (
                SELECT jsonb_agg(elem->>'national')
                FROM jsonb_array_elements("phone_numbers") AS elem
              ),
              'raw', (
                SELECT jsonb_agg(elem->>'raw')
                FROM jsonb_array_elements("phone_numbers") AS elem
              )
            )
          ELSE '{"international":[],"national":[],"raw":[]}'::jsonb
        END
    `);

    await queryRunner.query(
      `ALTER TABLE "conversation" ALTER COLUMN "phone_numbers" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`,
    );

    console.log("✅ Reverted PhoneNumberVariants to object format!");
  }
}

