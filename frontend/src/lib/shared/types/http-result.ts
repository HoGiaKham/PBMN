export interface HttpResult<T = any> {
  success: boolean
  message?: string
  data?: T
}
