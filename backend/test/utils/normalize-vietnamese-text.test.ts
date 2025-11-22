import "reflect-metadata";
import { DataSource } from "typeorm";

/* ---------------- CONFIG DATABASE ---------------- */
const AppDataSource = new DataSource({
	type: "postgres",
	host: process.env.DB_HOST ?? "localhost",
	port: Number(process.env.DB_PORT) || 5432,
	username: process.env.DB_USERNAME ?? "postgres",
	password: process.env.DB_PASSWORD ?? "admin",
	database: process.env.DB_NAME ?? "socialflow",
});

/* ---------------- TEST CASES ---------------- */
interface TestCase {
	input: string;
	expected: string;
	description: string;
}

const testCases: TestCase[] = [
	// Basic cases
	{ input: "Nguyễn Văn A", expected: "nguyen van a", description: "Basic Vietnamese name" },
	{ input: "Dương Thị", expected: "duong thi", description: "Name with Dương" },
	{ input: "Đỗ Thị B", expected: "do thi b", description: "Name with Đỗ" },
	{ input: "Trần Văn C", expected: "tran van c", description: "Name with Trần" },

	// Search cases - should match
	{ input: "duong", expected: "duong", description: "Search term duong" },
	{ input: "duong thi", expected: "duong thi", description: "Search term duong thi" },
	{ input: "nguyen", expected: "nguyen", description: "Search term nguyen" },
	{ input: "nguyen van", expected: "nguyen van", description: "Search term nguyen van" },

	// Edge cases
	{ input: "", expected: "", description: "Empty string" },
	{ input: "ABC", expected: "abc", description: "English only" },
	{ input: "123", expected: "123", description: "Numbers only" },
	{ input: "Nguyễn123", expected: "nguyen123", description: "Mixed Vietnamese and numbers" },
	{ input: "  Nguyễn  Văn  ", expected: "  nguyen  van  ", description: "With spaces" },

	// All Vietnamese vowels with tones
	{ input: "áàảãạ", expected: "aaaaa", description: "A with all tones" },
	{ input: "ăắằẳẵặ", expected: "aaaaaa", description: "Ă with all tones" },
	{ input: "âấầẩẫậ", expected: "aaaaaa", description: "Â with all tones" },
	{ input: "éèẻẽẹ", expected: "eeeee", description: "E with all tones" },
	{ input: "êếềểễệ", expected: "eeeeee", description: "Ê with all tones" },
	{ input: "íìỉĩị", expected: "iiiii", description: "I with all tones" },
	{ input: "óòỏõọ", expected: "ooooo", description: "O with all tones" },
	{ input: "ôốồổỗộ", expected: "oooooo", description: "Ô with all tones" },
	{ input: "ơớờởỡợ", expected: "oooooo", description: "Ơ with all tones" },
	{ input: "úùủũụ", expected: "uuuuu", description: "U with all tones" },
	{ input: "ưứừửữự", expected: "uuuuuu", description: "Ư with all tones" },
	{ input: "ýỳỷỹỵ", expected: "yyyyy", description: "Y with all tones" },
	{ input: "đ", expected: "d", description: "Đ lowercase" },
	{ input: "Đ", expected: "d", description: "Đ uppercase" },

	// Real-world examples
	{ input: "Nguyễn Thị Hương", expected: "nguyen thi huong", description: "Full Vietnamese name" },
	{ input: "Lê Văn Đức", expected: "le van duc", description: "Name with Đ" },
	{ input: "Phạm Thị Mai", expected: "pham thi mai", description: "Name with Phạm" },
	{ input: "Hoàng Văn Nam", expected: "hoang van nam", description: "Name with Hoàng" },
	{ input: "Nguyễn Phương Phương", expected: "nguyen phuong phuong", description: "Name with repeated Phương" },
];

/* --------------------- TEST SCRIPT --------------------- */

const run = async () => {
	await AppDataSource.initialize();

	const qr = AppDataSource.createQueryRunner();

	try {
		console.log("⚡ Testing normalize_vietnamese_text function...\n");

		let passedCount = 0;
		let failedCount = 0;
		const failures: Array<{ testCase: TestCase; actual: string }> = [];

		for (const testCase of testCases) {
			try {
				// Call database function
				const result = await qr.query(
					`SELECT public.normalize_vietnamese_text($1) as result`,
					[testCase.input],
				);
				const actual = result[0]?.result || "";

				if (actual === testCase.expected) {
					passedCount++;
					console.log(`✅ PASS: ${testCase.description}`);
					console.log(`   Input: "${testCase.input}" -> Output: "${actual}"\n`);
				} else {
					failedCount++;
					failures.push({ testCase, actual });
					console.log(`❌ FAIL: ${testCase.description}`);
					console.log(`   Input: "${testCase.input}"`);
					console.log(`   Expected: "${testCase.expected}"`);
					console.log(`   Actual: "${actual}"\n`);
				}
			} catch (error) {
				failedCount++;
				failures.push({ testCase, actual: `ERROR: ${error}` });
				console.log(`❌ ERROR: ${testCase.description}`);
				console.log(`   Input: "${testCase.input}"`);
				console.log(`   Error: ${error}\n`);
			}
		}

		// Summary
		console.log("=".repeat(60));
		console.log(`📊 Test Summary:`);
		console.log(`   Total: ${testCases.length}`);
		console.log(`   Passed: ${passedCount}`);
		console.log(`   Failed: ${failedCount}`);
		console.log("=".repeat(60) + "\n");

		if (failedCount > 0) {
			console.log("❌ Failed test cases:\n");
			failures.forEach(({ testCase, actual }) => {
				console.log(`   ${testCase.description}`);
				console.log(`   Input: "${testCase.input}"`);
				console.log(`   Expected: "${testCase.expected}"`);
				console.log(`   Actual: "${actual}"\n`);
			});
			process.exit(1);
		} else {
			console.log("✅ All test cases passed!\n");
			process.exit(0);
		}
	} catch (e) {
		console.error("❌ TEST FAILED:", e);
		process.exit(1);
	} finally {
		await qr.release();
		await AppDataSource.destroy();
	}
};

run();

