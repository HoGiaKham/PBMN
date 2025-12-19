import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { Repository } from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { IJobHandler } from "../../../interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { NotificationByPermissionJob } from "../../../interfaces/notification-jobs";

@Injectable()
export class NotificationByPermissionHandler
  implements IJobHandler<NotificationByPermissionJob>
{
  private readonly logger = new Logger(NotificationByPermissionHandler.name);
  readonly key = JOBS.NOTIFICATION_BY_PERMISSION;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly notifyUserUseCase: NotifyUserUseCase,
  ) {}

  async handle(job: Job<NotificationByPermissionJob>): Promise<any> {
    const { permission, payload } = job.data;

    this.logger.log(
      `Processing notification by permission: ${permission}`,
    );

    try {
      // Query users có permission này
      // Join: User -> Role -> Permission và filter theo permission.action
      const users = await this.userRepository
        .createQueryBuilder("user")
        .innerJoin("user.roles", "role")
        .innerJoin("role.permissions", "permission")
        .where("user.isActive = :isActive", { isActive: true })
        .andWhere("user.deletedAt IS NULL")
        .andWhere("permission.action = :permission", { permission })
        .getMany();

      if (users.length === 0) {
        this.logger.warn(
          `No users found with permission: ${permission}`,
        );
        return {
          success: true,
          message: `No users found with permission: ${permission}`,
          notified: 0,
          failed: 0,
        };
      }

      this.logger.log(
        `Found ${users.length} users with permission: ${permission}`,
      );

      // Gửi thông báo đến từng user
      const results = await Promise.allSettled(
        users.map((user) =>
          this.notifyUserUseCase.execute(user.id, payload),
        ),
      );

      const success = results.filter((r) => r.status === "fulfilled").length;
      const failed = results.filter((r) => r.status === "rejected").length;

      if (failed > 0) {
        const errors = results
          .filter((r) => r.status === "rejected")
          .map((r) => (r as PromiseRejectedResult).reason?.message ?? "unknown");
        this.logger.error(
          `Failed to notify ${failed} users: ${JSON.stringify(errors)}`,
        );
      }

      this.logger.log(
        `Notification completed: ${success} succeeded, ${failed} failed`,
      );

      return {
        success: true,
        message: `Notified ${success} users with permission: ${permission}`,
        notified: success,
        failed,
        total: users.length,
      };
    } catch (error) {
      this.logger.error(
        `Error processing notification by permission: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }
}

