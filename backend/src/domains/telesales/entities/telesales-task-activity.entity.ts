import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesTaskStatusEntity } from "./telesales-task-status.entity";
import { UserGroupType } from "src/shared/enums/user-group.enums";
import { TelesalesActionEntity } from "./telesales-action.entity";

/**
 * Scheduled Action - Hành động tự động được lên lịch
 * Khi chuyển từ trạng thái này sang trạng thái khác, sau một khoảng thời gian delay,
 * nếu trạng thái không thay đổi thì tự động chuyển sang trạng thái mục tiêu
 */
export interface ScheduledAction {
  /**
   * ID duy nhất của scheduled action (UUID hoặc string)
   */
  id: string;

  /**
   * Thời gian delay trước khi thực hiện action (milliseconds)
   * Ví dụ: 3600000 = 1 giờ
   */
  delayMs: number;

  /**
   * ID trạng thái mục tiêu để chuyển đến sau khi delay
   */
  targetStatusId: string;

  /**
   * Điều kiện bổ sung để thực hiện action
   * Nếu không có điều kiện, action sẽ được thực hiện sau delay
   */
  conditions?: {
    /**
     * Chỉ thực hiện nếu trạng thái hiện tại vẫn là target status (sau khi chuyển)
     * Mặc định: true (chỉ thực hiện nếu không thay đổi trạng thái trong khoảng delay)
     */
    requireStatusUnchanged?: boolean;

    /**
     * Các điều kiện khác (có thể mở rộng sau)
     */
    [key: string]: any;
  };

  /**
   * Có kích hoạt action này hay không
   * Mặc định: true
   */
  isActive?: boolean;

  /**
   * Mô tả cho action này (để dễ hiểu và debug)
   */
  description?: string;
}

export interface ActivityBehaviorMetadata {
  type: "complete" | "scheduler";
  description?: string;
}

export interface TelesalesTaskActivityMetadata {
  /**
   * Giới hạn loại nhóm được phép xử lý trạng thái này.
   * Nếu không cấu hình, tất cả nhóm đều có thể thực hiện.
   */
  allowedGroupTypes?: UserGroupType[];

  /**
   * Định nghĩa hành vi bổ sung cho activity (ví dụ: đánh dấu hoàn tất, kích hoạt scheduler).
   */
  behavior?: ActivityBehaviorMetadata;

  /**
   * Danh sách các hành động tự động được lên lịch
   * Khi chuyển từ trạng thái A sang trạng thái B, sau delayMs,
   * nếu trạng thái B không thay đổi thì tự động chuyển sang targetStatusId
   *
   * Ví dụ: Từ trạng thái A -> B, sau 1 giờ nếu vẫn ở B thì chuyển sang C
   * {
   *   id: "action-1",
   *   delayMs: 3600000, // 1 giờ
   *   targetStatusId: "status-c-id",
   *   requireStatusUnchanged: true,
   *   description: "Tự động chuyển sang trạng thái C sau 1 giờ"
   * }
   */
  scheduledActions?: ScheduledAction[];
}

/**
 * Entity cho Telesales Task Activity (Workflow Configuration)
 * Cấu hình các trạng thái có thể chuyển đổi từ trạng thái hiện tại
 */
@Entity("telesales_task_activity")
@Index("idx_telesales_task_activity_from_status_id", ["fromStatusId"]) // Index cho query theo fromStatus
@Index("idx_telesales_task_activity_from_to_status", ["fromStatusId", "toStatusId"]) // Chỉ đánh index để tối ưu query, không ràng buộc unique
export class TelesalesTaskActivityEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "from_status_id", nullable: true })
  fromStatusId: string | null; // Trạng thái hiện tại (nullable cho activity bắt đầu)

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: true,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "from_status_id" })
  fromStatus?: TelesalesTaskStatusEntity | null;

  @Column({ type: "uuid", name: "to_status_id" })
  toStatusId: string; // Trạng thái có thể chuyển đến

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "to_status_id" })
  toStatus: TelesalesTaskStatusEntity;

  @Column({ type: "uuid", name: "action_id" })
  actionId: string; // Hành động được phép thực hiện từ trạng thái hiện tại

  @ManyToOne(() => TelesalesActionEntity, {
    nullable: false,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "action_id" })
  action: TelesalesActionEntity;

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Có kích hoạt hay không

  /**
   * Metadata bổ sung cho action (cấu hình xử lý dữ liệu phức tạp)
   *
   * LƯU Ý VỀ NAMING CONVENTION:
   * - Database columns: snake_case (from_status_id, is_active)
   *   → TypeORM tự động map sang camelCase trong Entity (fromStatusId, isActive)
   *   → Không ảnh hưởng đến JSONB metadata
   *
   * - Metadata JSON: camelCase (initialRules, allowedGroupTypes, scheduledActions)
   *   → JSONB lưu trữ JSON thuần, không bị ảnh hưởng bởi naming strategy
   *   → Giữ camelCase để nhất quán với TypeScript/JavaScript convention
   *   → Frontend/Backend đều dùng camelCase cho JSON
   *
   * → KHÔNG CÓ VẤN ĐỀ: Naming convention tách biệt giữa columns và metadata JSON
   * → Đây là best practice: snake_case cho DB columns, camelCase cho JSON
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: TelesalesTaskActivityMetadata | null;
}
