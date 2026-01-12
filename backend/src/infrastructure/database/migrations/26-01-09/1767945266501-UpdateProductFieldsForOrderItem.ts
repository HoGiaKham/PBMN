import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProductFieldsForOrderItem1767945266501 implements MigrationInterface {
    name = 'UpdateProductFieldsForOrderItem1767945266501'

    public async up(queryRunner: QueryRunner): Promise<void> {

        // 1. Drop FK cũ nếu có
        await queryRunner.query(`
      ALTER TABLE "order_items" 
      DROP CONSTRAINT IF EXISTS "FK_9263386c35b6b242540f9493b00"
    `);

        // 2. Convert column type từ varchar -> uuid, GIỮ NGUYÊN DATA
        await queryRunner.query(`
      ALTER TABLE "order_items"
      ALTER COLUMN "product_id" TYPE uuid
      USING "product_id"::uuid
    `);

        // 3. Add lại foreign key
        await queryRunner.query(`
      ALTER TABLE "order_items"
      ADD CONSTRAINT "FK_9263386c35b6b242540f9493b00"
      FOREIGN KEY ("product_id") REFERENCES "product"("id")
      ON DELETE SET NULL
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {

        // Drop FK
        await queryRunner.query(`
      ALTER TABLE "order_items" 
      DROP CONSTRAINT IF EXISTS "FK_9263386c35b6b242540f9493b00"
    `);

        // Convert ngược uuid -> varchar
        await queryRunner.query(`
      ALTER TABLE "order_items"
      ALTER COLUMN "product_id" TYPE character varying
      USING "product_id"::text
    `);
    }
}
