export class HttpResult<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errorCode?: string;
  statusCode?: number;
  details?: any;
  timestamp?: string;
}
