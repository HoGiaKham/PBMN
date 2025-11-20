import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTextUtilityFunctions20251115094144 implements MigrationInterface {
	name = "CreateTextUtilityFunctions20251115094144";

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Creating text utility functions (remove_accents, slugify, generate_unique_code)...");

		// 1. Tạo function remove_accents
		await queryRunner.query(`
			CREATE OR REPLACE FUNCTION public.remove_accents(input_text text)
			RETURNS text AS $$
			BEGIN
				RETURN translate(
					lower(input_text),
					'áàảãạăắằẳẵặâấầẩẫậđéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ',
					'aaaaaaaaaaaaaaaaadeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuuyyyyy'
				);
			END;
			$$ LANGUAGE plpgsql IMMUTABLE;
		`);

		// 2. Tạo function slugify
		await queryRunner.query(`
			CREATE OR REPLACE FUNCTION public.slugify(input_text text)
			RETURNS text AS $$
			DECLARE
				txt text;
			BEGIN
				-- 1. Bỏ dấu tiếng Việt
				txt := public.remove_accents(input_text);

				-- 2. Thay ký tự không phải chữ/số thành "-"
				txt := regexp_replace(txt, '[^a-zA-Z0-9]+', '-', 'g');

				-- 3. Xóa "-" dư thừa ở đầu/cuối
				txt := regexp_replace(txt, '^-+|-+$', '', 'g');

				-- 4. Gộp nhiều "-" liên tiếp thành 1
				txt := regexp_replace(txt, '-+', '-', 'g');

				RETURN txt;
			END;
			$$ LANGUAGE plpgsql IMMUTABLE;
		`);

		// 3. Tạo function generate_unique_code
		await queryRunner.query(`
			CREATE OR REPLACE FUNCTION public.generate_unique_code(base_text text)
			RETURNS text AS $$
			DECLARE
				slug text;
				suffix text;
			BEGIN
				slug := public.slugify(base_text);

				-- random suffix 6 ký tự
				suffix := substring(md5(random()::text) for 6);

				RETURN slug || '-' || suffix;
			END;
			$$ LANGUAGE plpgsql STABLE;
		`);

		console.log("✅ Text utility functions created successfully!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Dropping text utility functions...");

		// Xóa các functions theo thứ tự ngược lại (vì có dependency)
		await queryRunner.query(`DROP FUNCTION IF EXISTS public.generate_unique_code(text);`);
		await queryRunner.query(`DROP FUNCTION IF EXISTS public.slugify(text);`);
		await queryRunner.query(`DROP FUNCTION IF EXISTS public.remove_accents(text);`);

		console.log("✅ Text utility functions dropped successfully!");
	}
}

