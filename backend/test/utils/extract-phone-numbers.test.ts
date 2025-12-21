import {
	extractPhoneNumbers,
	extractPhoneNumbersWithVariants,
	ensurePhoneNumberVariants,
	mergePhoneNumberVariants,
	type PhoneNumberVariants,
} from "../../src/common/helper/handle-phone-number.helper";

/**
 * Test cases for phone number extraction
 * Add new test cases here when you encounter edge cases in production
 */
interface TestCase {
  input: string;
  expectedPhones: string[]; // Expected international format (+84...)
  description: string;
}

const testCases: TestCase[] = [
  // Basic formats
  {
    input: "Số điện thoại: 0987654321",
    expectedPhones: ["+84987654321"],
    description: "Basic 0xxxxxxxxx format",
  },
  {
    input: "Liên hệ: +84987654321",
    expectedPhones: ["+84987654321"],
    description: "International format with +84",
  },
  {
    input: "Phone: 84987654321",
    expectedPhones: ["+84987654321"],
    description: "International format without +",
  },

  // With spaces
  {
    input: "Số: 0987 654 321",
    expectedPhones: ["+84987654321"],
    description: "Phone with spaces: 0xxx xxx xxx",
  },
  {
    input: "Call: +84 987 654 321",
    expectedPhones: ["+84987654321"],
    description: "International format with spaces",
  },
  {
    input: "083 687 1535",
    expectedPhones: ["+84836871535"],
    description: "Phone number 083 687 1535 with spaces",
  },

  // Without prefix (9-10 digits starting with 3-9)
  {
    input: "Số: 987654321",
    expectedPhones: ["+84987654321"],
    description: "9 digits without prefix starting with 9",
  },
  {
    input: "Phone: 9876543210",
    expectedPhones: ["+849876543210"],
    description: "10 digits without prefix",
  },
  {
    input: "Call: 312345678",
    expectedPhones: ["+84312345678"],
    description: "9 digits starting with 3",
  },

  // Without prefix with spaces
  {
    input: "Số: 987 654 321",
    expectedPhones: ["+84987654321"],
    description: "9 digits with spaces, no prefix",
  },
  {
    input: "Phone: 312 345 678",
    expectedPhones: ["+84312345678"],
    description: "9 digits with spaces starting with 3",
  },

  // Edge cases with dots and special characters
  {
    input: "dt .0989 215799",
    expectedPhones: ["+84989215799"],
    description: "Phone with dot before 0 and spaces",
  },
  {
    input: "Số: .0987654321",
    expectedPhones: ["+84987654321"],
    description: "Phone with dot before 0",
  },
  {
    input: "Call: 0.987.654.321",
    expectedPhones: ["+84987654321"],
    description: "Phone with dots between digits",
  },
  {
    input: "Phone: 0-987-654-321",
    expectedPhones: ["+84987654321"],
    description: "Phone with dashes",
  },
  {
    input: "038*851630",
    expectedPhones: ["+8438851630"],
    description: "Phone with asterisk separator",
  },
  {
    input: "Số: 038*851630",
    expectedPhones: ["+8438851630"],
    description: "Phone with asterisk in context",
  },
  {
    input: "038-851.630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dash and dot mixed",
  },
  {
    input: "038_851_630",
    expectedPhones: ["+8438851630"],
    description: "Phone with underscores",
  },
  {
    input: "038-851 630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dash and space mixed",
  },
  {
    input: "038.851-630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dot and dash mixed",
  },
  {
    input: "038_851.630",
    expectedPhones: ["+8438851630"],
    description: "Phone with underscore and dot mixed",
  },
  {
    input: "038-851_630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dash and underscore mixed",
  },
  {
    input: "038 851-630",
    expectedPhones: ["+8438851630"],
    description: "Phone with space and dash mixed",
  },
  {
    input: "038.851 630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dot and space mixed",
  },
  {
    input: "038_851 630",
    expectedPhones: ["+8438851630"],
    description: "Phone with underscore and space mixed",
  },
  {
    input: "038-851.630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dash and dot all mixed (9 digits)",
  },
  {
    input: "038_851-630",
    expectedPhones: ["+8438851630"],
    description: "Phone with underscore and dash all mixed (9 digits)",
  },
  {
    input: "0987-654.321",
    expectedPhones: ["+84987654321"],
    description: "10-digit phone with dash and dot mixed",
  },
  {
    input: "Số: 038-851.630",
    expectedPhones: ["+8438851630"],
    description: "Phone with dash and dot in context",
  },
  {
    input: "Liên hệ: 038_851 630",
    expectedPhones: ["+8438851630"],
    description: "Phone with underscore and space in context",
  },

  // Multiple phones in one message
  {
    input: "Số 1: 0987654321, Số 2: 0912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Multiple phone numbers",
  },
  {
    input: "dt .0989 215799 và 0912345678",
    expectedPhones: ["+84989215799", "+84912345678"],
    description: "Multiple phones including one with dot",
  },

  // Real-world message formats
  {
    input: "Vui lòng liên hệ số 0987654321 để được hỗ trợ",
    expectedPhones: ["+84987654321"],
    description: "Phone in Vietnamese sentence",
  },
  {
    input: "Contact: dt .0989 215799 for support",
    expectedPhones: ["+84989215799"],
    description: "Phone with 'dt' prefix and dot",
  },
  {
    input: "SĐT: .0989 215799",
    expectedPhones: ["+84989215799"],
    description: "Phone with SĐT prefix and dot",
  },

  // Edge cases
  {
    input: "",
    expectedPhones: [],
    description: "Empty string",
  },
  {
    input: "No phone here",
    expectedPhones: [],
    description: "Text without phone numbers",
  },
  {
    input: "123456789", // Too short, doesn't start with 3-9
    expectedPhones: [],
    description: "Invalid phone format (too short)",
  },
  {
    input: "01234567", // Too short
    expectedPhones: [],
    description: "Invalid phone format (8 digits)",
  },

  // Complex real-world messages
  {
    input: "Xin chào! Tôi muốn đặt hàng. Số điện thoại của tôi là 0987654321. Vui lòng gọi lại cho tôi nhé!",
    expectedPhones: ["+84987654321"],
    description: "Long Vietnamese message with phone in middle",
  },
  {
    input: "Liên hệ: 0912345678 hoặc 0987654321 hoặc dt .0989 215799 để được tư vấn",
    expectedPhones: ["+84912345678", "+84987654321", "+84989215799"],
    description: "Multiple phones with different formats in one message",
  },
  {
    input: "SĐT: .0989 215799\nEmail: test@example.com\nĐịa chỉ: 123 ABC Street",
    expectedPhones: ["+84989215799"],
    description: "Phone with other contact information",
  },
  {
    input: "📞 0987654321 hoặc gọi 0912345678 để đặt hàng ngay! 🛒",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Message with emoji and multiple phones",
  },
  {
    input: "Danh sách số điện thoại:\n1. 0987654321\n2. 0912345678\n3. dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Phone numbers in numbered list",
  },
  {
    input: "Số điện thoại của tôi: 0987 654 321 và số của bạn tôi là 0912 345 678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Multiple phones with spaces in Vietnamese context",
  },
  {
    input: "Call me at +84 987 654 321 or text to 0912345678. Also try dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Mixed English and Vietnamese with multiple formats",
  },
  {
    input: "Để đặt hàng vui lòng liên hệ:\n- Hotline: 0987654321\n- Zalo: 0912345678\n- SĐT: .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Phone numbers in bullet list with labels",
  },
  {
    input: "Tôi cần hỗ trợ! Số của tôi là 0987654321. Vui lòng gọi lại sớm nhất có thể. Cảm ơn!",
    expectedPhones: ["+84987654321"],
    description: "Urgent message with phone number",
  },
  {
    input: "Phone: 0987654321, 0912345678, dt .0989 215799 - chọn 1 trong 3 số này",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Multiple phones separated by commas",
  },
  {
    input: "Số điện thoại cũ: 0987654321\nSố mới: 0912345678\nSố dự phòng: dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Multiple phones with labels on separate lines",
  },
  {
    input: "Vui lòng gọi cho tôi theo số 0-987-654-321 hoặc 0.912.345.678 hoặc dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Multiple phones with different separators (dash, dot, space)",
  },
  {
    input: "📱 0987654321 | 📞 0912345678 | 💬 dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Multiple phones with emoji separators",
  },
  {
    input: "Tôi muốn đặt hàng sản phẩm ABC. Số điện thoại: 0987654321. Địa chỉ giao hàng: 123 XYZ Street, Quận 1, TP.HCM",
    expectedPhones: ["+84987654321"],
    description: "Order message with phone and address",
  },
  {
    input: "Contact info:\nPhone 1: 0987654321\nPhone 2: 0912345678\nBackup: dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "English contact info with multiple phones",
  },
  {
    input: "Số điện thoại của tôi là 0987654321. Nếu không liên hệ được thì thử số 0912345678 hoặc dt .0989 215799 nhé!",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Long Vietnamese message with multiple phones and context",
  },
  {
    input: "Để được tư vấn miễn phí, vui lòng gọi: 0987654321 (giờ hành chính) hoặc 0912345678 (24/7) hoặc dt .0989 215799",
    expectedPhones: ["+84987654321", "+84912345678", "+84989215799"],
    description: "Support message with multiple phones and time info",
  },
  {
    input: "SĐT: .0989 215799 - Đây là số chính. Nếu không được thì gọi 0987654321 hoặc 0912345678",
    expectedPhones: ["+84989215799", "+84987654321", "+84912345678"],
    description: "Primary and backup phone numbers with context",
  },

  // Complex cases with multiple spaces and user input errors
  {
    input: "09    123  456  789",
    expectedPhones: ["+849123456789"],
    description: "Phone with multiple consecutive spaces (user error)",
  },
  {
    input: "083    687    1535",
    expectedPhones: ["+84836871535"],
    description: "Phone 083 687 1535 with multiple spaces",
  },
  {
    input: "0987  654  321",
    expectedPhones: ["+84987654321"],
    description: "Phone with multiple spaces between groups",
  },
  {
    input: "Số: 09  12  34  56  78",
    expectedPhones: ["+84912345678"],
    description: "Phone with spaces between every 2 digits",
  },
  {
    input: "Call: 0 9 8 7 6 5 4 3 2 1",
    expectedPhones: ["+84987654321"],
    description: "Phone with space between each digit",
  },
  {
    input: "Phone: 083 687 1535 và 0912345678",
    expectedPhones: ["+84836871535", "+84912345678"],
    description: "Multiple phones including 083 687 1535",
  },
  {
    input: "SĐT: 09    123    456    789",
    expectedPhones: ["+849123456789"],
    description: "Phone with many spaces (user accidentally pressed space multiple times)",
  },
  {
    input: "Liên hệ: 0987     6543     21",
    expectedPhones: ["+84987654321"],
    description: "Phone with irregular spacing",
  },
  {
    input: "Số điện thoại: 0 9 8 7 6 5 4 3 2 1",
    expectedPhones: ["+84987654321"],
    description: "10-digit phone with space between each digit",
  },
  {
    input: "083  687  1535",
    expectedPhones: ["+84836871535"],
    description: "083 687 1535 with double spaces",
  },
  {
    input: "Call me: 09   123   456   789",
    expectedPhones: ["+849123456789"],
    description: "Phone with triple spaces between groups",
  },
  {
    input: "Số: 0987    654    321",
    expectedPhones: ["+84987654321"],
    description: "Phone with 4 spaces between groups",
  },
  {
    input: "Phone 1: 083 687 1535, Phone 2: 09  12  34  56  78",
    expectedPhones: ["+84836871535", "+84912345678"],
    description: "Multiple phones with different spacing patterns",
  },
  {
    input: "Contact: 0 8 3 6 8 7 1 5 3 5",
    expectedPhones: ["+84836871535"],
    description: "083 687 1535 with space between each digit",
  },
  {
    input: "SĐT: 09    123    456    789    (số chính)",
    expectedPhones: ["+849123456789"],
    description: "Phone with many spaces and additional text",
  },
  {
    input: "Gọi: 0987  6543  21 hoặc 083  687  1535",
    expectedPhones: ["+84987654321", "+84836871535"],
    description: "Multiple phones with double spaces",
  },

  // Cases with letter O replacing zero (0)
  {
    input: "O339611394",
    expectedPhones: ["+84339611394"],
    description: "Phone starting with letter O instead of zero",
  },
  {
    input: "Số: O339611394",
    expectedPhones: ["+84339611394"],
    description: "Phone with letter O in context",
  },
  {
    input: "Liên hệ: O987654321",
    expectedPhones: ["+84987654321"],
    description: "10-digit phone with letter O instead of zero",
  },
  {
    input: "O987 654 321",
    expectedPhones: ["+84987654321"],
    description: "Phone with letter O and spaces",
  },
  {
    input: "SĐT: O989 215799",
    expectedPhones: ["+84989215799"],
    description: "Phone with letter O and spaces (format like 0989 215799)",
  },
  {
    input: "O83 687 1535",
    expectedPhones: ["+84836871535"],
    description: "Phone 083 687 1535 with letter O instead of zero",
  },
  {
    input: "O38-851.630",
    expectedPhones: ["+8438851630"],
    description: "Phone with letter O and mixed separators",
  },
  {
    input: "Số 1: O987654321, Số 2: 0912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Multiple phones, one with letter O and one with zero",
  },
  {
    input: "dt .O989 215799",
    expectedPhones: ["+84989215799"],
    description: "Phone with letter O, dot prefix and spaces",
  },
  {
    input: "O987654321 hoặc O912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Multiple phones both with letter O",
  },
  {
    input: "Vui lòng gọi O987654321 để được hỗ trợ",
    expectedPhones: ["+84987654321"],
    description: "Phone with letter O in Vietnamese sentence",
  },
  {
    input: "Contact: O987 654 321 or call 0912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Mixed formats with letter O and zero in English context",
  },
  {
    input: "O987-654-321",
    expectedPhones: ["+84987654321"],
    description: "Phone with letter O and dashes",
  },
  {
    input: "O987.654.321",
    expectedPhones: ["+84987654321"],
    description: "Phone with letter O and dots",
  },
  {
    input: "O987_654_321",
    expectedPhones: ["+84987654321"],
    description: "Phone with letter O and underscores",
  },
  {
    input: "Số điện thoại của tôi: O987654321. Nếu không được thì thử O912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Long message with multiple phones using letter O",
  },
  {
    input: "O83  687  1535",
    expectedPhones: ["+84836871535"],
    description: "Phone 083 687 1535 with letter O and multiple spaces",
  },
  {
    input: "📞 O987654321 hoặc O912345678",
    expectedPhones: ["+84987654321", "+84912345678"],
    description: "Message with emoji and phones using letter O",
  },
  {
    input: "O83344o838",
    expectedPhones: ["+84833440838"],
    description: "Phone with uppercase O and lowercase o replacing zeros",
  },
  {
    input: "Số: O83344o838",
    expectedPhones: ["+84833440838"],
    description: "Phone with mixed case O/o in context",
  },
  {
    input: "Liên hệ: O83344o838 để được hỗ trợ",
    expectedPhones: ["+84833440838"],
    description: "Phone with mixed case O/o in Vietnamese sentence",
  },
];

/**
 * Run all test cases
 * @returns true if all tests passed, false otherwise
 */
function runTests(): boolean {
  console.log("⚡ Testing extractPhoneNumbers function...");

  let failedCount = 0;
  const failures: Array<{ testCase: TestCase; actual: string[] }> = [];

  for (const testCase of testCases) {
    try {
      const actual = extractPhoneNumbers(testCase.input);
      // Use Set to remove duplicates (one input can match multiple patterns)
      const actualUnique = Array.from(new Set(actual)).sort();
      const expectedUnique = Array.from(new Set(testCase.expectedPhones)).sort();

      // Compare arrays
      const isEqual =
        actualUnique.length === expectedUnique.length &&
        actualUnique.every((val, idx) => val === expectedUnique[idx]);

      if (!isEqual) {
        failedCount++;
        failures.push({ testCase, actual });
        console.log(`❌ FAIL: ${testCase.description}`);
        console.log(`   Input: "${testCase.input}"`);
        console.log(`   Expected: [${expectedUnique.join(", ")}]`);
        console.log(`   Actual: [${actualUnique.join(", ")}]\n`);
      }
    } catch (error) {
      failedCount++;
      failures.push({ testCase, actual: [] });
      console.log(`❌ ERROR: ${testCase.description}`);
      console.log(`   Input: "${testCase.input}"`);
      console.log(`   Error: ${error}\n`);
    }
  }

  // Summary
  if (failedCount > 0) {
    console.log("=".repeat(60));
    console.log(`❌ Failed test cases (${failedCount}/${testCases.length}):\n`);
    failures.forEach(({ testCase, actual }) => {
      const actualUnique = Array.from(new Set(actual)).sort();
      const expectedUnique = Array.from(new Set(testCase.expectedPhones)).sort();
      console.log(`   ${testCase.description}`);
      console.log(`   Input: "${testCase.input}"`);
      console.log(`   Expected: [${expectedUnique.join(", ")}]`);
      console.log(`   Actual: [${actualUnique.join(", ")}]\n`);
    });
    console.log("=".repeat(60) + "\n");
    return false;
  } else {
    console.log(`✅ All ${testCases.length} test cases passed!\n`);
    return true;
  }
}

/**
 * Test full conversation flow: extract -> merge with existing -> check result
 * This simulates the real flow in facebook-message.executor.ts
 */
interface ConversationTestCase {
  messageText: string;
  existingPhoneNumbers?: PhoneNumberVariants | null;
  expectedExtracted: {
    variants: PhoneNumberVariants;
    normalized: string[];
  };
  expectedMerged: PhoneNumberVariants;
  expectedNewPhones: string[];
  description: string;
}

const conversationTestCases: ConversationTestCase[] = [
  {
    messageText: "dt .0989 215799",
    existingPhoneNumbers: null,
    expectedExtracted: {
      variants: [
        {
          international: "+84989215799",
          national: "0989215799",
          raw: "0989 215799",
        },
      ],
      normalized: ["+84989215799"],
    },
    expectedMerged: [
      {
        international: "+84989215799",
        national: "0989215799",
        raw: "0989 215799",
      },
    ],
    expectedNewPhones: ["+84989215799"],
    description: "Extract phone from message with dot, no existing phones",
  },
  {
    messageText: "Số điện thoại: 0987654321",
    existingPhoneNumbers: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
    ],
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987654321",
        },
      ],
      normalized: ["+84987654321"],
    },
    expectedMerged: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
    ],
    expectedNewPhones: ["+84987654321"],
    description: "Extract new phone, merge with existing",
  },
  {
    messageText: "dt .0989 215799 và 0912345678",
    existingPhoneNumbers: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
    ],
    expectedExtracted: {
      variants: [
        {
          international: "+84989215799",
          national: "0989215799",
          raw: "0989 215799",
        },
        {
          international: "+84912345678",
          national: "0912345678",
          raw: "0912345678",
        },
      ],
      normalized: ["+84989215799", "+84912345678"],
    },
    expectedMerged: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
      {
        international: "+84989215799",
        national: "0989215799",
        raw: "0989 215799",
      },
    ],
    expectedNewPhones: ["+84989215799"],
    description: "Extract multiple phones, one new and one existing",
  },
  {
    messageText: "Số: 0987 654 321",
    existingPhoneNumbers: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
    ],
    // Multiple patterns can match the same phone, resulting in multiple variants with different raw formats
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987 654 321",
        },
        // Note: May have additional variants from other patterns (e.g., "987 654 321")
      ],
      normalized: ["+84987654321"],
    },
    // mergePhoneNumberVariants keeps all variants if raw is different (based on all 3 fields)
    // Expected: existing (1) + extracted variants (2+) = 3+ total
    expectedMerged: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987 654 321",
      },
      // May have additional variants from other patterns
    ],
    expectedNewPhones: [],
    description: "Extract duplicate phone (already exists, but different raw format)",
  },
  {
    messageText: "Xin chào! Tôi muốn đặt hàng. Số điện thoại của tôi là 0987654321. Vui lòng gọi lại cho tôi nhé!",
    existingPhoneNumbers: null,
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987654321",
        },
      ],
      normalized: ["+84987654321"],
    },
    expectedMerged: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
    ],
    expectedNewPhones: ["+84987654321"],
    description: "Long Vietnamese order message with phone",
  },
  {
    messageText: "Liên hệ: 0912345678 hoặc 0987654321 hoặc dt .0989 215799 để được tư vấn",
    existingPhoneNumbers: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
    ],
    expectedExtracted: {
      variants: [
        {
          international: "+84912345678",
          national: "0912345678",
          raw: "0912345678",
        },
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987654321",
        },
        {
          international: "+84989215799",
          national: "0989215799",
          raw: "0989 215799",
        },
      ],
      normalized: ["+84912345678", "+84987654321", "+84989215799"],
    },
    expectedMerged: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
      {
        international: "+84989215799",
        national: "0989215799",
        raw: "0989 215799",
      },
    ],
    expectedNewPhones: ["+84987654321", "+84989215799"],
    description: "Multiple phones with different formats, one existing",
  },
  {
    messageText: "📞 0987654321 hoặc gọi 0912345678 để đặt hàng ngay! 🛒",
    existingPhoneNumbers: null,
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987654321",
        },
        {
          international: "+84912345678",
          national: "0912345678",
          raw: "0912345678",
        },
      ],
      normalized: ["+84987654321", "+84912345678"],
    },
    expectedMerged: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
    ],
    expectedNewPhones: ["+84987654321", "+84912345678"],
    description: "Message with emoji and multiple phones",
  },
  {
    messageText: "Danh sách số điện thoại:\n1. 0987654321\n2. 0912345678\n3. dt .0989 215799",
    existingPhoneNumbers: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
    ],
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987654321",
        },
        {
          international: "+84912345678",
          national: "0912345678",
          raw: "0912345678",
        },
        {
          international: "+84989215799",
          national: "0989215799",
          raw: "0989 215799",
        },
      ],
      normalized: ["+84987654321", "+84912345678", "+84989215799"],
    },
    expectedMerged: [
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987654321",
      },
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
      {
        international: "+84989215799",
        national: "0989215799",
        raw: "0989 215799",
      },
    ],
    expectedNewPhones: ["+84912345678", "+84989215799"],
    description: "Phone numbers in numbered list, one existing",
  },
  {
    messageText: "Số điện thoại của tôi là 0987 654 321. Nếu không liên hệ được thì thử số 0912345678 hoặc dt .0989 215799 nhé!",
    existingPhoneNumbers: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
    ],
    expectedExtracted: {
      variants: [
        {
          international: "+84987654321",
          national: "0987654321",
          raw: "0987 654 321",
        },
        {
          international: "+84912345678",
          national: "0912345678",
          raw: "0912345678",
        },
        {
          international: "+84989215799",
          national: "0989215799",
          raw: "0989 215799",
        },
      ],
      normalized: ["+84987654321", "+84912345678", "+84989215799"],
    },
    expectedMerged: [
      {
        international: "+84912345678",
        national: "0912345678",
        raw: "0912345678",
      },
      {
        international: "+84987654321",
        national: "0987654321",
        raw: "0987 654 321",
      },
      {
        international: "+84989215799",
        national: "0989215799",
        raw: "0989 215799",
      },
    ],
    expectedNewPhones: ["+84987654321", "+84989215799"],
    description: "Long Vietnamese message with multiple phones and context, one existing",
  },
];

function runConversationTests() {
  console.log("\n⚡ Testing full conversation flow (extract -> merge -> check)...");

  let failedCount = 0;
  const failures: Array<{ testCase: ConversationTestCase; error: string }> = [];

  for (const testCase of conversationTestCases) {
    try {
      // Step 1: Extract phone numbers from message (like facebook-message.executor.ts line 706-707)
      const { variants: extractedPhoneVariants, normalized: normalizedPhones } =
        extractPhoneNumbersWithVariants(testCase.messageText);

      // Step 2: Get existing phone numbers (like line 717-719)
      const existingPhoneNumbers = ensurePhoneNumberVariants(
        testCase.existingPhoneNumbers,
      );

      // Step 3: Find new phone numbers (like line 722-727)
      const existingSet = new Set(
        existingPhoneNumbers.map((p) => p.international).filter(Boolean),
      );
      const newPhoneNumbers = normalizedPhones.filter(
        (phone) => !existingSet.has(phone),
      );

      // Step 4: Merge phone numbers (like line 730-733)
      const mergedPhoneNumbers = mergePhoneNumberVariants(
        existingPhoneNumbers,
        extractedPhoneVariants,
      );

      // Validate extracted result (order doesn't matter, just check all expected variants exist)
      // Note: extractedPhoneVariants may have more variants than expected (multiple patterns can match)
      const extractedMatch = testCase.expectedExtracted.variants.every((expected) => {
        return extractedPhoneVariants.some(
          (v) =>
            v.international === expected.international &&
            v.national === expected.national &&
            v.raw === expected.raw,
        );
      });

      const normalizedMatch =
        Array.from(new Set(normalizedPhones)).sort().join(",") ===
        Array.from(new Set(testCase.expectedExtracted.normalized)).sort().join(",");

      // Validate merged result (order doesn't matter, check all expected phones exist)
      // Note: mergedPhoneNumbers may have more variants than expected (multiple patterns can match)
      // We check that all expected variants exist in the merged result
      const mergedMatch = testCase.expectedMerged.every((expected) => {
        return mergedPhoneNumbers.some(
          (v) =>
            v.international === expected.international &&
            v.national === expected.national &&
            v.raw === expected.raw,
        );
      });

      // Validate new phones
      const newPhonesMatch =
        Array.from(new Set(newPhoneNumbers)).sort().join(",") ===
        Array.from(new Set(testCase.expectedNewPhones)).sort().join(",");

      if (!(extractedMatch && normalizedMatch && mergedMatch && newPhonesMatch)) {
        failedCount++;
        const errors: string[] = [];
        if (!extractedMatch) errors.push("extracted variants mismatch");
        if (!normalizedMatch) errors.push("normalized phones mismatch");
        if (!mergedMatch) errors.push("merged phones mismatch");
        if (!newPhonesMatch) errors.push("new phones mismatch");
        failures.push({ testCase, error: errors.join(", ") });
        console.log(`❌ FAIL: ${testCase.description}`);
        console.log(`   Message: "${testCase.messageText}"`);
        console.log(`   Errors: ${errors.join(", ")}\n`);
      }
    } catch (error) {
      failedCount++;
      failures.push({ testCase, error: `ERROR: ${error}` });
      console.log(`❌ ERROR: ${testCase.description}`);
      console.log(`   Message: "${testCase.messageText}"`);
      console.log(`   Error: ${error}\n`);
    }
  }

  // Summary
  if (failedCount > 0) {
    console.log("=".repeat(60));
    console.log(`❌ Failed conversation test cases (${failedCount}/${conversationTestCases.length}):\n`);
    failures.forEach(({ testCase, error }) => {
      console.log(`   ${testCase.description}`);
      console.log(`   Message: "${testCase.messageText}"`);
      console.log(`   Error: ${error}\n`);
    });
    console.log("=".repeat(60) + "\n");
    return false;
  } else {
    console.log(`✅ All ${conversationTestCases.length} conversation flow test cases passed!\n`);
    return true;
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const basicTestsPassed = runTests();
  const conversationTestsPassed = runConversationTests();
  process.exit(basicTestsPassed && conversationTestsPassed ? 0 : 1);
}

