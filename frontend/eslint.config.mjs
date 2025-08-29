import { FlatCompat } from "@eslint/eslintrc"
import { fileURLToPath } from "url"
import { dirname } from "path"
import reactHooks from "eslint-plugin-react-hooks" // ⬅️ import plugin

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const compat = new FlatCompat({ baseDirectory: __dirname })

const config = [
  // Bỏ qua thư mục build
  { ignores: [".next/**", "node_modules/**", "dist/**", "coverage/**"] },

  // Kế thừa cấu hình Next + vô hiệu hóa rule xung đột với Prettier
  ...compat.extends("next/core-web-vitals", "next/typescript", "prettier"),

  // Rule tối thiểu riêng của dự án (tuỳ chọn)
  {
    plugins: {
      "react-hooks": reactHooks,
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "react-hooks/rules-of-hooks": "error", // ❗ bắt gọi hook trong if/loop/map/useMemo...
      "react-hooks/exhaustive-deps": "warn",
      // Có thể thêm rule khác tại đây khi thật sự cần
    },
  },
]

export default config
