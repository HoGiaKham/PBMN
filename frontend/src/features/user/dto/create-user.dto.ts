export interface CreateUserRequestDto {
  username: string
  password: string
  repeatPassword: string
  fullName?: string
  isActive?: boolean
  roleIds?: string[]
}
