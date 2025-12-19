export interface LadiPage {
  id: string
  link: string
  flowId?: string // ID của flow mà link này thuộc về (optional)
  userId: string // ID của user sở hữu trang này
  user?: {
    id: string
    fullName: string
  } // Thông tin user sở hữu (từ join với User)
  name?: string // Tên trang (optional)
  description?: string // Mô tả trang (optional)
  isActive: boolean // Trạng thái hoạt động
  approved: boolean // Đã được phê duyệt bởi quản lý
  needApprove: boolean // Cần phê duyệt
  approveDate?: string | null // Ngày phê duyệt
  approvedBy?: string | null // ID của user đã phê duyệt trang này
  createdAt: string
  updatedAt: string
}

export interface CreateLadiPageDto {
  link: string
  flowId?: string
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

