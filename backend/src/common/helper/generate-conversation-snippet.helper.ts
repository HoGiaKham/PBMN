/**
 * Helper function để tạo snippet cho conversation theo format của Facebook (Việt hóa)
 */
export function generateConversationSnippet(
  text: string | undefined | null,
  attachments: any,
  direction: "inbound" | "outbound",
  userName?: string,
): string {
  // Nếu có text, dùng text làm snippet
  if (text && text.trim()) {
    const prefix = direction === "outbound" ? "Bạn: " : "";
    const truncatedText =
      text.length > 200 ? text.substring(0, 200) + "..." : text;
    return prefix + truncatedText;
  }

  // Nếu không có text nhưng có attachments
  if (attachments?.data && attachments.data.length > 0) {
    const count = attachments.data.length;
    const firstType = attachments.data[0].type;

    // Xác định người gửi
    const sender = direction === "outbound" ? "Bạn" : userName || "Người dùng";

    // Xác định loại attachment
    let typeLabel = "";
    switch (firstType) {
      case "image":
        typeLabel = count > 1 ? `${count} ảnh` : "1 ảnh";
        break;
      case "video":
        typeLabel = count > 1 ? `${count} video` : "1 video";
        break;
      case "audio":
        typeLabel = count > 1 ? `${count} file âm thanh` : "1 file âm thanh";
        break;
      case "file":
        typeLabel = count > 1 ? `${count} file` : "1 file";
        break;
      case "sticker":
        return `${sender} đã gửi 1 sticker`;
      default:
        typeLabel = count > 1 ? `${count} file đính kèm` : "1 file đính kèm";
    }

    return `${sender} đã gửi ${typeLabel}`;
  }

  // Fallback
  return "";
}
