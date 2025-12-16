/**
 * Helper function để tạo snippet cho reply message
 * Snippet này sẽ được hiển thị trong reply preview (ngắn gọn hơn conversation snippet)
 */
export function generateReplySnippet(
  message: { message?: string | null; attachments?: any } | null,
): string {
  if (!message) {
    return "";
  }

  // Nếu có text, truncate ngắn hơn (khoảng 50-80 ký tự)
  if (message.message && message.message.trim()) {
    const maxLength = 80;
    return message.message.length > maxLength
      ? message.message.substring(0, maxLength) + "..."
      : message.message;
  }

  // Nếu không có text nhưng có attachments
  if (message.attachments?.data && message.attachments.data.length > 0) {
    const count = message.attachments.data.length;
    const firstType = message.attachments.data[0].type;

    // Xác định loại attachment
    let typeLabel = "";
    switch (firstType) {
      case "image":
        typeLabel = count > 1 ? `${count} ảnh` : "Ảnh";
        break;
      case "video":
        typeLabel = count > 1 ? `${count} video` : "Video";
        break;
      case "audio":
        typeLabel = count > 1 ? `${count} file âm thanh` : "File âm thanh";
        break;
      case "file":
        typeLabel = count > 1 ? `${count} file` : "File";
        break;
      case "sticker":
        return "Sticker";
      default:
        typeLabel = count > 1 ? `${count} file đính kèm` : "File đính kèm";
    }

    return typeLabel;
  }

  // Fallback
  return "";
}

