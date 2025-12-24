import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateConversationEntity1765942453750 implements MigrationInterface {
    name = 'UpdateConversationEntity1765942453750'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "flow_id" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" ADD "need_approve" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`CREATE INDEX "IDX_caa9f31f04d8d07e5f8e8c5011" ON "ladi_pages" ("flow_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_1ba3a1bd2cbdcf124a9054a0c4" ON "ladi_pages" ("link", "flow_id") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_1ba3a1bd2cbdcf124a9054a0c4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_caa9f31f04d8d07e5f8e8c5011"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "need_approve"`);
        await queryRunner.query(`ALTER TABLE "ladi_pages" DROP COLUMN "flow_id"`);
    }

}
