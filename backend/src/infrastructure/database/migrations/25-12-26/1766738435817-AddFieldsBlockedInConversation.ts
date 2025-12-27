import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFieldsBlockedInConversation1766738435817 implements MigrationInterface {
    name = 'AddFieldsBlockedInConversation1766738435817'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "conversation" ADD "is_blocked" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "conversation" DROP COLUMN "is_blocked"`);
    }

}
