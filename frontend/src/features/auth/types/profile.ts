export interface AuthenticatedUser {
  id: number
  username: string
  fullName: string
  roles: string[]
  permissions: string[]
}
