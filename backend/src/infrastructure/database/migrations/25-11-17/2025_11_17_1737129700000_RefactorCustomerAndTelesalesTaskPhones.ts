import { MigrationInterface, QueryRunner } from "typeorm";

export class RefactorCustomerAndTelesalesTaskPhones1737129700000
  implements MigrationInterface
{
  name = "RefactorCustomerAndTelesalesTaskPhones1737129700000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log(
      "⚡ Refactoring Customer and TelesalesTask phones structure...",
    );

    // 1. Xóa index cũ cho psid trong customers
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_psid"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_eebfc9321b7465127b705fa0df"`,
    );

    // 2. Xóa column psid từ customers
    await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN IF EXISTS "psid"`);

    // 3. Thay đổi phones trong customers từ json sang jsonb và cấu trúc mới
    // Cấu trúc cũ: Array<{internationalNumber, formattedNumber}>
    // Cấu trúc mới: Array<{international, national}>
    // Bước 1: Convert sang jsonb trước (không transform)
    await queryRunner.query(`
      ALTER TABLE "customers" 
      ALTER COLUMN "phones" TYPE jsonb USING 
        CASE 
          WHEN "phones" IS NULL THEN '[]'::jsonb
          WHEN jsonb_typeof("phones"::jsonb) = 'array' THEN "phones"::jsonb
          ELSE '[]'::jsonb
        END
    `);

    // Bước 2: Transform data từ cấu trúc cũ sang mới bằng UPDATE
    await queryRunner.query(`
      UPDATE "customers"
      SET "phones" = COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'international', COALESCE(elem->>'internationalNumber', ''),
              'national', COALESCE(elem->>'formattedNumber', '')
            )
          )
          FROM jsonb_array_elements("phones") AS elem
        ),
        '[]'::jsonb
      )
      WHERE "phones" IS NOT NULL 
        AND jsonb_typeof("phones") = 'array'
        AND jsonb_array_length("phones") > 0
        AND EXISTS (
          SELECT 1 
          FROM jsonb_array_elements("phones") AS elem 
          WHERE elem ? 'internationalNumber' OR elem ? 'formattedNumber'
        )
    `);

    // Set default cho phones
    await queryRunner.query(
      `ALTER TABLE "customers" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`,
    );

    // 4. Thay đổi phones trong telesales_task từ object sang array
    // Cấu trúc cũ: {international: [], national: [], raw: []}
    // Cấu trúc mới: Array<{international, national, raw}>
    // Bước 1: Convert sang jsonb, giữ nguyên array nếu đã là array
    await queryRunner.query(`
      ALTER TABLE "telesales_task" 
      ALTER COLUMN "phones" TYPE jsonb USING 
        CASE 
          WHEN "phones" IS NULL THEN '[]'::jsonb
          WHEN jsonb_typeof("phones") = 'array' THEN "phones"
          WHEN jsonb_typeof("phones") = 'object' THEN "phones"::jsonb
          ELSE '[]'::jsonb
        END
    `);

    // Bước 2: Transform data từ object sang array bằng UPDATE với function
    // Tạo function để transform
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
      UPDATE "telesales_task"
      SET "phones" = transform_phones_object_to_array("phones")
      WHERE "phones" IS NOT NULL 
        AND jsonb_typeof("phones") = 'object'
        AND ("phones" ? 'international' 
          OR "phones" ? 'national' 
          OR "phones" ? 'raw')
    `);

    // Xóa function sau khi dùng
    await queryRunner.query(`DROP FUNCTION IF EXISTS transform_phones_object_to_array(jsonb)`);

    // Set default cho phones
    await queryRunner.query(
      `ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '[]'::jsonb`,
    );

    // 5. Tạo index cho source trong customers
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_customers_source" ON "customers" ("source")`,
    );

    // 6. Tạo GIN index cho phones trong customers để search nhanh trong JSONB array
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_phones_gin" 
      ON "customers" 
      USING GIN ("phones" jsonb_path_ops)
    `);

    // 7. Tạo GIN index cho phones trong telesales_task
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_telesales_task_phones_gin" 
      ON "telesales_task" 
      USING GIN ("phones" jsonb_path_ops)
    `);

    // 8. Tạo index cụ thể cho international và national trong customers.phones
    // Sử dụng expression index để tìm kiếm nhanh trong array
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_phones_international" 
      ON "customers" 
      USING GIN ((jsonb_path_query_array("phones", '$[*].international')))
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_customers_phones_national" 
      ON "customers" 
      USING GIN ((jsonb_path_query_array("phones", '$[*].national')))
    `);

    // 9. Tạo index cụ thể cho international, national, raw trong telesales_task.phones
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_telesales_task_phones_international" 
      ON "telesales_task" 
      USING GIN ((jsonb_path_query_array("phones", '$[*].international')))
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_telesales_task_phones_national" 
      ON "telesales_task" 
      USING GIN ((jsonb_path_query_array("phones", '$[*].national')))
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "idx_telesales_task_phones_raw" 
      ON "telesales_task" 
      USING GIN ((jsonb_path_query_array("phones", '$[*].raw')))
    `);

    console.log("✅ Customer and TelesalesTask phones refactored successfully!");
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log(
      "⚡ Reverting Customer and TelesalesTask phones structure...",
    );

    // Xóa các index mới
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_phones_raw"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_telesales_task_phones_raw"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_telesales_task_phones_national"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_telesales_task_phones_international"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_phones_national"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_phones_international"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_telesales_task_phones_gin"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_phones_gin"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."idx_customers_source"`,
    );

    // Revert phones trong telesales_task về cấu trúc cũ
    await queryRunner.query(`
      ALTER TABLE "telesales_task" 
      ALTER COLUMN "phones" TYPE jsonb USING 
        CASE 
          WHEN "phones" IS NULL THEN '{"international":[],"national":[],"raw":[]}'::jsonb
          WHEN jsonb_typeof("phones") = 'array' THEN
            jsonb_build_object(
              'international', (
                SELECT jsonb_agg(elem->>'international')
                FROM jsonb_array_elements("phones") AS elem
              ),
              'national', (
                SELECT jsonb_agg(elem->>'national')
                FROM jsonb_array_elements("phones") AS elem
              ),
              'raw', (
                SELECT jsonb_agg(elem->>'raw')
                FROM jsonb_array_elements("phones") AS elem
              )
            )
          ELSE '{"international":[],"national":[],"raw":[]}'::jsonb
        END
    `);

    await queryRunner.query(
      `ALTER TABLE "telesales_task" ALTER COLUMN "phones" SET DEFAULT '{"international":[],"national":[],"raw":[]}'::jsonb`,
    );

    // Revert phones trong customers về cấu trúc cũ
    await queryRunner.query(`
      ALTER TABLE "customers" 
      ALTER COLUMN "phones" TYPE json USING 
        CASE 
          WHEN "phones" IS NULL THEN '[]'::json
          WHEN jsonb_typeof("phones"::jsonb) = 'array' THEN
            (
              SELECT json_agg(
                json_build_object(
                  'internationalNumber', elem->>'international',
                  'formattedNumber', elem->>'national'
                )
              )
              FROM jsonb_array_elements("phones"::jsonb) AS elem
            )::json
          ELSE '[]'::json
        END
    `);

    // Thêm lại column psid
    await queryRunner.query(
      `ALTER TABLE "customers" ADD COLUMN IF NOT EXISTS "psid" character varying`,
    );

    // Thêm lại index cho psid
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "idx_customers_psid" ON "customers" ("psid")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_eebfc9321b7465127b705fa0df" ON "customers" ("source", "psid")`,
    );

    console.log("✅ Reverted Customer and TelesalesTask phones structure!");
  }
}

