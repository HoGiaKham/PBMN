import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateNormalizeVietnameseTextFunction1737129600000 implements MigrationInterface {
	name = "CreateNormalizeVietnameseTextFunction1737129600000";

	public async up(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Creating normalize_vietnamese_text function...");

		// Tạo function normalize_vietnamese_text để normalize text tiếng Việt
		// Function này sẽ:
		// 1. Chuyển về lowercase
		// 2. Normalize unicode (NFD) để tách dấu
		// 3. Loại bỏ dấu (diacritics)
		// 4. Thay thế đ/Đ thành d
		await queryRunner.query(`
			CREATE OR REPLACE FUNCTION public.normalize_vietnamese_text(input_text text)
			RETURNS text AS $$
			DECLARE
				result text;
			BEGIN
				-- Chuyển về lowercase trước để đơn giản hóa việc xử lý
				result := lower(input_text);
				
				-- Loại bỏ dấu bằng cách sử dụng TRANSLATE
				-- Bao gồm tất cả các ký tự tiếng Việt có dấu (đã lowercase)
				-- Mapping: a(17), e(11), i(5), o(17), u(11), y(5), d(1) = 67 ký tự
				result := translate(
					result,
					'áàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵđ',
					'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd'
				);
				
				-- Đảm bảo đ được thay thế thành d (nếu TRANSLATE chưa xử lý đúng)
				result := replace(result, 'đ', 'd');
				
				RETURN result;
			END;
			$$ LANGUAGE plpgsql IMMUTABLE;
		`);

		// Tạo comment cho function
		await queryRunner.query(`
			COMMENT ON FUNCTION public.normalize_vietnamese_text(text) IS 
			'Normalize Vietnamese text by removing diacritics and converting to lowercase. Example: "Nguyễn Văn A" -> "nguyen van a"';
		`);

		console.log("✅ normalize_vietnamese_text function created successfully!");
	}

	public async down(queryRunner: QueryRunner): Promise<void> {
		console.log("⚡ Dropping normalize_vietnamese_text function...");

		await queryRunner.query(`DROP FUNCTION IF EXISTS public.normalize_vietnamese_text(text);`);

		console.log("✅ normalize_vietnamese_text function dropped successfully!");
	}
}

