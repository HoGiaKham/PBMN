import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Xoá bảng webhook_log khỏi core database
 * vì bảng này đã được tách sang webhook database riêng.
 */
export class DropWebhookLogTable1764315000000 implements MigrationInterface {
  name = "DropWebhookLogTable1764315000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "webhook_log"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "webhook_log" (
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "id" uuid NOT NULL DEFAULT uuidv7(),
        "source" character varying(100) NOT NULL,
        "event" character varying(100),
        "payload" json NOT NULL,
        "metadata" json,
        CONSTRAINT "PK_5164958b17361a85955a433d958" PRIMARY KEY ("id")
      )
    `);
  }
}

