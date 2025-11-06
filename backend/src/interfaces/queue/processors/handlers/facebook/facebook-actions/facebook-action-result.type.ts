/**
 * Kết quả từ Facebook Action Executor
 * - Nếu success: true → chỉ cần có description
 * - Nếu success: false → phải có isError: true và errors array
 */
export type FacebookActionResult =
  | {
      success: true;
      description?: string;
    }
  | {
      success: false;
      isError: true;
      errors: Array<{
        type: string;
        message: string;
        stack?: string;
        details?: any;
      }>;
      description?: string;
    };
