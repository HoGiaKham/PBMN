import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateUuidv7Function20251115094141_2025_11_15 implements MigrationInterface {
	name = "CreateUuidv7Function20251115094141_2025_11_15";

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Creating pgcrypto extension and uuidv7() function...");

		// Tạo extension pgcrypto nếu chưa có
		await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

		// Tạo function uuidv7()
		await queryRunner.query(`
			CREATE OR REPLACE FUNCTION uuidv7()
			RETURNS uuid
			LANGUAGE plpgsql
			AS $$
			DECLARE
				unix_ts_ms BIGINT;
				time_hex   TEXT;
				rand_bits  BYTEA;
				uuid_bytes BYTEA;
			BEGIN
				-- timestamp milliseconds
				unix_ts_ms := (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::BIGINT;

				-- 48-bit timestamp
				time_hex := lpad(to_hex(unix_ts_ms), 12, '0');

				-- 74-bit randomness (need 10 bytes → 80 bits)
				rand_bits := gen_random_bytes(10);

				-- Build UUIDv7:
				uuid_bytes :=
					decode(time_hex, 'hex') ||
					-- version = 0111
					set_byte(set_byte(substr(rand_bits, 1, 2), 0, get_byte(substr(rand_bits, 1, 2), 0) & 0x0F | 0x70), 1, get_byte(substr(rand_bits, 1, 2), 1));

				-- Combine remaining randomness (8 bytes)
				uuid_bytes := uuid_bytes || substr(rand_bits, 3);

				RETURN encode(uuid_bytes, 'hex')::uuid;
			END;
			$$;
		`);

		console.log("✅ pgcrypto extension and uuidv7() function created successfully!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Dropping uuidv7() function and pgcrypto extension...");

		// Xóa function uuidv7()
		await queryRunner.query(`DROP FUNCTION IF EXISTS uuidv7();`);

		// Lưu ý: Không xóa extension pgcrypto vì có thể được dùng bởi các function khác
		// Nếu muốn xóa hoàn toàn, uncomment dòng dưới:
		// await queryRunner.query(`DROP EXTENSION IF EXISTS pgcrypto CASCADE;`);

		console.log("✅ uuidv7() function dropped successfully!");
	}
}

