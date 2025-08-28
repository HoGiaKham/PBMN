import { User } from "@/features/user/types"

export interface LoginRequestDto {
  username: string
  password: string
}

export interface LoginResponseDto {
  accessToken: string
  refreshToken: string
  user: User
}
