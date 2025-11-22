
export interface LoginRequestDto {
  username: string
  password: string
}

export interface LoginResponseDto {
  message: string
  expiresInMs?: number // Expiration time in milliseconds (from backend JWT_EXPIRES_IN_MS)
}
