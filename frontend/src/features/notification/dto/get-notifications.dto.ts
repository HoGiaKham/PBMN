import { NotificationStatus, NotificationType } from "../types";

export interface GetNotificationsDto {
	page?: number;              // Trang hiện tại (default: 1)
	limit?: number;             // Số lượng bản ghi mỗi trang (default: 20)
	isRead?: boolean;           // Lọc theo đã đọc/chưa đọc
	type?: NotificationType;    // Loại thông báo
	status?: NotificationStatus;// Trạng thái xử lý
	search?: string;            // Từ khóa tìm kiếm trong title/content
}