export class HttpResult {
  success: boolean;
  message: string;
  data?: any;
  errorCode?: string;
  statusCode?: number;
  details?: any;
  timestamp?: string;
}
