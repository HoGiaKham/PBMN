import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateChatMessageReply1765875589276 implements MigrationInterface {
    name = 'UpdateChatMessageReply1765875589276'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" ADD "reply_to" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message" DROP COLUMN "reply_to"`);
    }

}
