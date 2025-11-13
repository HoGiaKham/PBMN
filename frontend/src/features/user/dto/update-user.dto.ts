export interface UpdateUserRequestDto {
  password?: string
  repeatPassword?: string
  fullName?: string
  isActive?: boolean
  roleIds?: string[]
}
