/**
 * Kết quả từ Facebook Action Executor
 * - Nếu success: true → chỉ cần có description
 * - Nếu success: false → phải có isError: true và errors array
 * - metadata: object có thể mở rộng để track các thông tin như retry attempts, timing, etc.
 */
export type FacebookActionResult =
  | {
      success: true;
      description?: string;
      metadata?: Record<string, any>;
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
      metadata?: Record<string, any>;
    };


