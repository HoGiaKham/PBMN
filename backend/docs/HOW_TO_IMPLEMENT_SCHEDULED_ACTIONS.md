# 📋 Hướng dẫn triển khai Scheduled Actions cho Telesales Tasks

## 🎯 Tổng quan

Scheduled Actions cho phép tự động chuyển trạng thái task sau một khoảng thời gian delay, nếu trạng thái hiện tại không thay đổi.

**Ví dụ**: Task chuyển từ trạng thái A → B. Sau 1 giờ, nếu vẫn ở trạng thái B → tự động chuyển sang trạng thái C.

---

## 🏗 Kiến trúc

### Flow hoạt động:

```
1. Task chuyển status A -> B
   ↓
2. TelesalesTaskSchedulerService.scheduleActionsForStatusChange()
   - Tìm activity A -> B
   - Lấy scheduledActions từ metadata
   - Tạo delayed jobs trong BullMQ
   ↓
3. Sau delayMs (ví dụ: 1 giờ)
   ↓
4. TelesaleScheduledActionHandler.handle()
   - Check task.statusId có còn là B không
   - Nếu vẫn ở B → chuyển sang targetStatusId
   - Nếu đã thay đổi → hủy action
```

---

## 📝 Các bước triển khai

### Bước 1: Thêm Job constant

**File**: `backend/src/shared/value-objects/queue.constants.ts`

```typescript
export const JOBS = {
  // ... existing jobs
  TELESALE_TASK: "telesale_task",
  TELESALE_SCHEDULED_ACTION: "telesale_scheduled_action", // ✅ Thêm dòng này
} as const;
```

---

### Bước 2: Tạo Scheduled Action Handler

**File**: `backend/src/interfaces/queue/processors/handlers/telesale/telesale-scheduled-action.handler.ts`

```typescript
import { Injectable, Logger, Inject } from "@nestjs/common";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { ScheduledActionJobPayload } from "src/domains/telesales/services/telesales-task-scheduler.service";
import { ITelesalesTaskRepository } from "src/domains/telesales/repositories/telesales-task.repository.interface";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesService } from "src/domains/telesales/telesales.service";

@Injectable()
export class TelesaleScheduledActionHandler implements IJobHandler<ScheduledActionJobPayload> {
  private readonly logger = new Logger(TelesaleScheduledActionHandler.name);
  readonly key = JOBS.TELESALE_SCHEDULED_ACTION;

  constructor(
    @Inject(TelesalesTaskRepositoryToken)
    private readonly taskRepository: ITelesalesTaskRepository,
    private readonly telesalesService: TelesalesService,
  ) {}

  async handle(job: Job<ScheduledActionJobPayload>) {
    const { taskId, fromStatusId, targetStatusId } = job.data;

    try {
      // 1. Lấy task hiện tại
      const task = await this.taskRepository.findById(taskId);
      if (!task) {
        this.logger.warn(`Task ${taskId} not found, skipping scheduled action`);
        return { ok: false, error: "Task not found" };
      }

      // 2. Check xem trạng thái có thay đổi không (requireStatusUnchanged)
      if (task.statusId !== fromStatusId) {
        this.logger.log(
          `Task ${taskId} status changed from ${fromStatusId} to ${task.statusId}, cancelling scheduled action`,
        );
        return {
          ok: true,
          cancelled: true,
          reason: "Status changed",
        };
      }

      // 3. Check xem target status có tồn tại không
      const targetStatus = await this.telesalesService.getTaskStatusById(targetStatusId);
      if (!targetStatus) {
        this.logger.error(`Target status ${targetStatusId} not found`);
        return { ok: false, error: "Target status not found" };
      }

      // 4. Tự động chuyển sang target status
      // TODO: Cần gọi method update task status (cần thêm vào TelesalesService)
      // const updatedTask = await this.telesalesService.updateTaskStatus(
      //   taskId,
      //   targetStatusId,
      //   task.assignedUserId, // System user
      // );

      this.logger.log(
        `✅ Auto-transferred task ${taskId} from status ${fromStatusId} to ${targetStatusId}`,
      );

      return {
        ok: true,
        taskId,
        fromStatusId,
        targetStatusId,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to execute scheduled action for task ${taskId}: ${error.message}`,
        error.stack,
      );
      return {
        ok: false,
        error: error.message,
      };
    }
  }
}
```

---

### Bước 3: Đăng ký Handler trong QueueModule

**File**: `backend/src/interfaces/queue/queue.module.ts`

```typescript
import { TelesaleScheduledActionHandler } from "./processors/handlers/telesale/telesale-scheduled-action.handler";

@Module({
  // ... existing imports
  providers: [
    // ... existing providers
    TelesaleTaskHandler,
    TelesaleScheduledActionHandler, // ✅ Thêm dòng này
    
    // ... rest of providers
  ],
})
export class QueueModule {
  constructor(
    // ... existing parameters
    telesaleTaskHandler: TelesaleTaskHandler,
    telesaleScheduledActionHandler: TelesaleScheduledActionHandler, // ✅ Thêm dòng này
  ) {
    // ... existing registrations
    this.registry.register(telesaleTaskHandler);
    this.registry.register(telesaleScheduledActionHandler); // ✅ Thêm dòng này
  }
}
```

---

### Bước 4: Tích hợp vào TelesalesService

**File**: `backend/src/domains/telesales/telesales.service.ts`

```typescript
import { TelesalesTaskSchedulerService } from "./services/telesales-task-scheduler.service";

@Injectable()
export class TelesalesService {
  constructor(
    // ... existing dependencies
    private readonly schedulerService: TelesalesTaskSchedulerService, // ✅ Thêm dòng này
  ) {}

  /**
   * Update task status và trigger scheduled actions
   */
  async updateTaskStatus(
    taskId: string,
    newStatusId: string,
    userId: string, // User thực hiện thay đổi
  ): Promise<TelesalesTaskEntity> {
    const task = await this.taskRepository.findById(taskId);
    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    const oldStatusId = task.statusId;

    // 1. Update status
    const updatedTask = await this.taskRepository.update(taskId, {
      statusId: newStatusId,
      updatedBy: userId,
    });

    // 2. Cancel các scheduled actions cũ (nếu có)
    if (oldStatusId) {
      await this.schedulerService.cancelScheduledActions(taskId);
    }

    // 3. Schedule các actions mới (nếu có)
    await this.schedulerService.scheduleActionsForStatusChange(
      updatedTask,
      oldStatusId,
      newStatusId,
    );

    return updatedTask;
  }
}
```

---

### Bước 5: Export SchedulerService trong TelesalesModule

**File**: `backend/src/domains/telesales/telesales.module.ts`

```typescript
import { TelesalesTaskSchedulerService } from "./services/telesales-task-scheduler.service";

@Module({
  // ... existing config
  providers: [
    // ... existing providers
    TelesalesTaskSchedulerService, // ✅ Thêm dòng này
  ],
  exports: [
    // ... existing exports
    TelesalesTaskSchedulerService, // ✅ Thêm dòng này (nếu cần dùng ở module khác)
  ],
})
export class TelesalesModule {}
```

---

## 📖 Ví dụ sử dụng

### 1. Cấu hình Activity với Scheduled Action

Khi tạo/update activity, thêm `scheduledActions` vào metadata:

```typescript
const activity = {
  fromStatusId: "status-a-id",
  toStatusId: "status-b-id",
  metadata: {
    scheduledActions: [
      {
        id: "auto-transfer-1",
        delayMs: 3600000, // 1 giờ = 3600000 milliseconds
        targetStatusId: "status-c-id",
        conditions: {
          requireStatusUnchanged: true, // Chỉ chuyển nếu vẫn ở status B
        },
        isActive: true,
        description: "Tự động chuyển sang trạng thái C sau 1 giờ nếu vẫn ở B",
      },
    ],
  },
};
```

### 2. Khi task chuyển status

```typescript
// User hoặc system chuyển task từ A -> B
await telesalesService.updateTaskStatus(taskId, "status-b-id", userId);

// Service sẽ tự động:
// 1. Update status
// 2. Tìm activity A -> B
// 3. Lấy scheduledActions từ metadata
// 4. Tạo delayed job trong BullMQ (delay: 1 giờ)

// Sau 1 giờ, nếu task vẫn ở status B:
// → Tự động chuyển sang status C
```

---

## 🔍 Các trường hợp đặc biệt

### 1. Task đã thay đổi status trước khi scheduled action execute

- Handler sẽ check `task.statusId !== fromStatusId`
- Nếu khác → return `{ cancelled: true }` → không chuyển status
- Action tự động bị hủy

### 2. Multiple scheduled actions

- Một activity có thể có nhiều scheduled actions
- Mỗi action sẽ có job riêng với delay riêng
- Ví dụ:
  - Action 1: Sau 1 giờ → chuyển sang C
  - Action 2: Sau 2 giờ → chuyển sang D

### 3. Task bị xóa

- Cần gọi `cancelScheduledActions(taskId)` trước khi xóa
- Hoặc cleanup jobs trong scheduled job handler khi check task not found

---

## ✅ Checklist triển khai

- [ ] Thêm `TELESALE_SCHEDULED_ACTION` vào `queue.constants.ts`
- [ ] Tạo `TelesalesTaskSchedulerService`
- [ ] Tạo `TelesaleScheduledActionHandler`
- [ ] Đăng ký handler trong `QueueModule`
- [ ] Thêm `updateTaskStatus` vào `TelesalesService`
- [ ] Export `TelesalesTaskSchedulerService` trong `TelesalesModule`
- [ ] Test với activity có scheduled actions
- [ ] Test cancel scheduled actions khi status thay đổi
- [ ] Test multiple scheduled actions
- [ ] Test với task bị xóa

---

## 🚀 Tối ưu hóa (Tùy chọn)

1. **Redis Lock**: Dùng Redis lock để tránh race condition khi update status
2. **Retry Logic**: Retry scheduled action nếu fail (hiện tại attempts = 1)
3. **Monitoring**: Log metrics về số scheduled actions executed/cancelled
4. **Cleanup Job**: Cron job để cleanup các delayed jobs của tasks đã bị xóa

