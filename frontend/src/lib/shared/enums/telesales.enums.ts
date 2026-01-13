/**
 * Nguồn dữ liệu của task telesales
 */
export enum TelesalesTaskSourceType {
  FACEBOOK_PAGE = "facebook_page", // Từ Facebook Page
  FACEBOOK_POST = "facebook_post", // Từ Facebook Post
  HOTLINE = "hotline", // Từ Hotline
  LADI_PAGE = "ladi_page", // Từ Ladi Page
}

export const TelesalesTaskSourceTypeLabels = {
  [TelesalesTaskSourceType.FACEBOOK_PAGE]: "Trang Facebook",
  [TelesalesTaskSourceType.FACEBOOK_POST]: "Bài đăng Facebook",
  [TelesalesTaskSourceType.HOTLINE]: "Hotline",
  [TelesalesTaskSourceType.LADI_PAGE]: "Ladi Page",
}
