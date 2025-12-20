export enum TelesalesFlowDataType {
  HOTLINE = "hotline",
  LADI_PAGE = "ladi_page",
}

export enum ApproveStatus {
  PENDING = "pending",
  WAITING_APPROVAL = "waiting_approval",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export interface TelesalesFlowData {
  id: string
  userId: string // ID của user sở hữu data này
  user?: {
    id: string
    fullName: string
  } // Thông tin user sở hữu (từ join với User)
  name?: string // Tên nguồn dữ liệu (optional)
  metadata?: Record<string, any> // Metadata dạng JSON
  flowId?: string // ID của flow mà data này thuộc về
  type: TelesalesFlowDataType // Loại nguồn dữ liệu
  isActive: boolean // Trạng thái hoạt động
  approveStatus: ApproveStatus // Trạng thái phê duyệt
  approveDate?: string | null // Ngày phê duyệt
  approvedBy?: string | null // ID của user đã phê duyệt data này
  createdAt: string
  updatedAt: string
}

export interface CreateTelesalesFlowDataDto {
  name?: string
  metadata?: Record<string, any>
  flowId?: string
  type?: TelesalesFlowDataType
  isActive?: boolean
}

export interface UpdateTelesalesFlowDataDto extends Partial<CreateTelesalesFlowDataDto> {}

export interface GetTelesalesFlowDataParams {
  search?: string
  isActive?: boolean
  flowId?: string
  approveStatus?: ApproveStatus
  type?: string
  page?: number
  limit?: number
}


