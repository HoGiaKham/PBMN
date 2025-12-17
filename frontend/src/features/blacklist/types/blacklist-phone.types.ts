export interface BlacklistPhone {
  id: string
  phone: string
  createdBy?: string | null
  updatedBy?: string | null
  createdAt: string
  updatedAt: string
  creator?: {
    id: string
    username: string
    fullName: string
  } | null
  updater?: {
    id: string
    username: string
    fullName: string
  } | null
}

export interface CreateBlacklistPhoneDto {
  phone: string
  createdBy?: string
}

export interface UpdateBlacklistPhoneDto extends Partial<CreateBlacklistPhoneDto> {
  updatedBy?: string
}

export interface GetBlacklistPhonesParams {
  search?: string
  page?: number
  limit?: number
}

