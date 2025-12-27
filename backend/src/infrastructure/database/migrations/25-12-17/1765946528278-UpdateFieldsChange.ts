import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFieldsChange1765946528278 implements MigrationInterface {
    name = 'UpdateFieldsChange1765946528278'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_caa9f31f04d8d07e5f8e8c5011"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1ba3a1bd2cbdcf124a9054a0c4"`);
        await queryRunner.query(`CREATE TABLE "blacklist_phone" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "id" uuid NOT NULL DEFAULT uuidv7(), "phone" character varying(20) NOT NULL, "created_by" uuid, "updated_by" uuid, CONSTRAINT "PK_4739dba245e25436ff68ba678a5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_blacklist_phone_created_at" ON "blacklist_phone" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_blacklist_phone_updated_by" ON "blacklist_phone" ("updated_by") `);
        await queryRunner.query(`CREATE INDEX "idx_blacklist_phone_created_by" ON "blacklist_phone" ("created_by") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_blacklist_phone_phone" ON "blacklist_phone" ("phone") `);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "approved" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "approve_date" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`
            ALTER TABLE "conversation"
            ALTER COLUMN "referral"
            TYPE jsonb
            USING referral::jsonb
          `);

        await queryRunner.query(`
            ALTER TABLE "conversation"
            ALTER COLUMN "referral"
            SET DEFAULT '[]'::jsonb
          `);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ALTER COLUMN "flow_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ALTER COLUMN "is_active" SET DEFAULT false`);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_created_at" ON "ladi_pages" ("created_at") `);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_need_approve" ON "ladi_pages" ("need_approve") `);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_approved" ON "ladi_pages" ("approved") `);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_is_active" ON "ladi_pages" ("is_active") `);
        await queryRunner.query(`CREATE INDEX "idx_ladi_pages_flow_id" ON "ladi_pages" ("flow_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_ladi_pages_link_flow_id" ON "ladi_pages" ("link", "flow_id") `);
        await queryRunner.query(`ALTER TABLE "blacklist_phone" ADD CONSTRAINT "FK_3df49e23e191f3038cb94328b6b" FOREIGN KEY ("created_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "blacklist_phone" ADD CONSTRAINT "FK_ec0b6a15b810e02a591e3424af3" FOREIGN KEY ("updated_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "blacklist_phone" DROP CONSTRAINT "FK_ec0b6a15b810e02a591e3424af3"`);
        await queryRunner.query(`ALTER TABLE "blacklist_phone" DROP CONSTRAINT "FK_3df49e23e191f3038cb94328b6b"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_link_flow_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_flow_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_is_active"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_approved"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_need_approve"`);
        await queryRunner.query(`DROP INDEX "public"."idx_ladi_pages_created_at"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ALTER COLUMN "is_active" SET DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ALTER COLUMN "flow_id" SET NOT NULL`);
        await queryRunner.query(`
            ALTER TABLE "conversation"
            ALTER COLUMN "referral"
            DROP DEFAULT
          `);

        await queryRunner.query(`
            ALTER TABLE "conversation"
            ALTER COLUMN "referral"
            TYPE json
            USING referral::json
          `);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "approve_date"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "approved"`);
        await queryRunner.query(`DROP INDEX "public"."idx_blacklist_phone_phone"`);
        await queryRunner.query(`DROP INDEX "public"."idx_blacklist_phone_created_by"`);
        await queryRunner.query(`DROP INDEX "public"."idx_blacklist_phone_updated_by"`);
        await queryRunner.query(`DROP INDEX "public"."idx_blacklist_phone_created_at"`);
        await queryRunner.query(`DROP TABLE "blacklist_phone"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_1ba3a1bd2cbdcf124a9054a0c4" ON "ladi_pages" ("flow_id", "link") `);
        await queryRunner.query(`CREATE INDEX "IDX_caa9f31f04d8d07e5f8e8c5011" ON "ladi_pages" ("flow_id") `);
    }

}
