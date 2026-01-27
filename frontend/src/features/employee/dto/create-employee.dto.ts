export interface CreateEmployeeDto {
  code: string
  fullName: string
  email?: string
  phone?: string
  address?: string
  isActive?: boolean
}
