export interface LadiPage {
  id: string
  link: string
  flowId: string
  name?: string
  description?: string
  isActive: boolean
  approved: boolean
  needApprove: boolean
  approveDate?: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateLadiPageDto {
  link: string
  flowId: string
  name?: string
  description?: string
  isActive?: boolean
}

export interface UpdateLadiPageDto extends Partial<CreateLadiPageDto> {}

export interface GetLadiPagesParams {
  search?: string
  isActive?: boolean
  flowId?: string
  approved?: boolean
  needApprove?: boolean
  page?: number
  limit?: number
}

