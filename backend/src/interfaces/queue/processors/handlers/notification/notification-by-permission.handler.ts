import { Injectable } from "@nestjs/common";
import { Job } from "bullmq";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { FindUsersByPermissionUseCase } from "src/domains/users/application/use-cases/find-users-by-permission.usecase";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { NotificationByPermissionJob } from "../../../interfaces/notification-jobs";

@Injectable()
export class NotificationByPermissionHandler
  implements IJobHandler<NotificationByPermissionJob> {
  readonly key = JOBS.NOTIFICATION_BY_PERMISSION;

  constructor(
    private readonly findUsersByPermissionUseCase: FindUsersByPermissionUseCase,
    private readonly notifyUserUseCase: NotifyUserUseCase,
  ) { }

  async handle(job: Job<NotificationByPermissionJob>): Promise<any> {
    const { permission, payload } = job.data;

    try {
      // Query users có permission này thông qua use case
      const users = await this.findUsersByPermissionUseCase.execute(permission);

      if (users.length === 0) {
        return {
          success: true,
          message: `No users found with permission: ${permission}`,
          notified: 0,
          failed: 0,
        };
      }

      // Gửi thông báo đến từng user
      const results = await Promise.allSettled(
        users.map((user) =>
          this.notifyUserUseCase.execute(user.id, payload),
        ),
      );

      const success = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;


      return {
        success: true,
        message: `Notified ${success} users with permission: ${permission}`,
        notified: success,
        failed,
        total: users.length,
      };
    } catch (error) {
      return {
        success: false,
        message: `Error processing notification by permission: ${error.message}`,
        notified: 0,
        failed: 0,
      };
    }
  }
}

