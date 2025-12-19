import { Injectable } from "@nestjs/common";

/**
 * Helper service: Generate slug từ tag name
 * Tách ra service riêng để có thể reuse và test dễ dàng
 */
@Injectable()
export class TagSlugService {
  /**
   * Generate slug từ tag name
   * VD: "VIP" -> "vip", "Quan trọng" -> "quan-trong"
   */
  generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize("NFD") // Normalize unicode
      .replace(/[\u0300-\u036f]/g, "") // Remove diacritics
      .replace(/đ/g, "d") // Replace đ
      .replace(/[^a-z0-9\s-]/g, "") // Remove special chars
      .trim()
      .replace(/\s+/g, "-") // Replace spaces with -
      .replace(/-+/g, "-"); // Remove duplicate -
  }

  /**
   * Tìm hoặc tạo global_key cho tag name
   * Nếu đã có tag với name giống nhau -> dùng chung global_key
   * Nếu chưa có -> tạo global_key mới từ slug
   */
  async findOrCreateGlobalKey(name: string): Promise<string> {
    const slug = this.generateSlug(name);
    // Hiện tại chỉ return slug, có thể mở rộng sau để check existing tags
    return slug;
  }
}
