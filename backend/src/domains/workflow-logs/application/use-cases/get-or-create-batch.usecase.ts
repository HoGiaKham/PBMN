import { InjectRepository } from "@nestjs/typeorm";
import { Injectable } from "@nestjs/common";
import { Repository } from "typeorm";
import { WorkflowBatch } from "../../domain/entities/workflow-batch.entity";

/**
 * Use case: Lấy hoặc tạo batch hiện tại theo intervalSec
 */
@Injectable()
export class GetOrCreateBatchUseCase {
  /** Kích thước batch theo GIÂY (đọc từ ENV). Mặc định 600s = 10 phút. */
  private readonly intervalSec: number;

  constructor(
    @InjectRepository(WorkflowBatch)
    private readonly batchRepo: Repository<WorkflowBatch>,
  ) {
    // Đọc ENV: WORKFLOW_BATCH_SEC (giây). Mặc định 600 (10 phút).
    const raw = Number(process.env.WORKFLOW_BATCH_SEC ?? 600);
    // ràng buộc an toàn: >= 5s để tránh 0 hoặc NaN
    this.intervalSec = Number.isFinite(raw) && raw >= 5 ? Math.floor(raw) : 600;
  }

  async execute(now = new Date()): Promise<WorkflowBatch> {
    const batchKey = this.makeBatchKeyLocal(now);
    const windowStart = this.roundToNSecLocal(now);
    const windowEnd = new Date(windowStart.getTime() + this.intervalSec * 1000);
    const businessDate = windowStart.toISOString().slice(0, 10);

    await this.batchRepo
      .createQueryBuilder()
      .insert()
      .into(WorkflowBatch)
      .values({
        batchKey,
        businessDate,
        windowStart,
        windowEnd,
      })
      .orIgnore() // tránh lỗi Duplicate entry
      .execute();

    return await this.batchRepo.findOneOrFail({ where: { batchKey } });
  }

  getBatchIntervalSec(): number {
    return this.intervalSec;
  }

  private roundToNSecLocal(d = new Date()): Date {
    const x = new Date(d.getTime());
    // tổng giây LOCAL trong ngày
    const total = x.getHours() * 3600 + x.getMinutes() * 60 + x.getSeconds();
    const rounded = total - (total % this.intervalSec);

    const hh = Math.floor(rounded / 3600);
    const mm = Math.floor((rounded % 3600) / 60);
    const ss = rounded % 60;

    // set LOCAL
    x.setHours(hh, mm, ss, 0);
    return x;
  }

  private formatLocalYMD(dt: Date): string {
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  /** yyyy-mm-dd_HH:MM theo LOCAL timezone */
  private makeBatchKeyLocal(date = new Date()): string {
    const base = this.roundToNSecLocal(date);
    const dateStr = this.formatLocalYMD(base);
    const hm =
      String(base.getHours()).padStart(2, "0") +
      ":" +
      String(base.getMinutes()).padStart(2, "0");
    return `${dateStr}_${hm}`;
  }
}
