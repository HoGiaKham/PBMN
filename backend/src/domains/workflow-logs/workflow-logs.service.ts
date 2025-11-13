// src/shared/workflow-logs/workflow-logs.service.ts
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Equal } from "typeorm";
import { generateSnowflakeId } from "src/shared/utils/snowflake.util";
import { WorkflowAccountRun } from "./entities/workflow-account-run.entity";
import { WorkflowActionEvent } from "./entities/workflow-action-event.entity";
import { WorkflowAdEvent } from "./entities/workflow-ad-event.entity";
import { WorkflowBatch } from "./entities/workflow-batch.entity";
import { WorkflowRun } from "./entities/workflow-run.entity";
import {
  ActionEventResult,
  AdEventResult,
  AdEventType,
  WorkflowAccountRunStatus,
  WorkflowRunStatus,
} from "./types/enums/workflow-log.enums";

/** Ngữ cảnh tiện dụng khi ghi log từ BullMQ */
export interface WorkflowLogContext {
  batchId: string;
  workflowRunId: string;
  workflowAccountRunId?: string; // có khi log ở cấp workflow (chưa vào account)
  provider?: string; // 'facebook'
  accountId?: string; // ví dụ: 'act_123'
}

@Injectable()
export class WorkflowLogsService {
  /** Kích thước batch theo GIÂY (đọc từ ENV). Mặc định 600s = 10 phút. */
  private readonly intervalSec: number;

  constructor(
    @InjectRepository(WorkflowBatch)
    private readonly batchRepo: Repository<WorkflowBatch>,
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {
    // Đọc ENV: WORKFLOW_BATCH_SEC (giây). Mặc định 600 (10 phút).
    const raw = Number(process.env.WORKFLOW_BATCH_SEC ?? 600);
    // ràng buộc an toàn: >= 5s để tránh 0 hoặc NaN
    this.intervalSec = Number.isFinite(raw) && raw >= 5 ? Math.floor(raw) : 600;
  }

  // ========= BATCH =========

  /**
   * Làm tròn xuống mốc gần nhất theo intervalSec (UTC).
   * Ví dụ: intervalSec=600s → 02:43:12Z -> 02:40:00Z
   */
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

  /** Lấy hoặc tạo batch hiện tại theo intervalSec */
  async getOrCreateBatch(now = new Date()): Promise<WorkflowBatch> {
    const batchKey = this.makeBatchKeyLocal(now);
    const windowStart = this.roundToNSecLocal(now);
    const windowEnd = new Date(windowStart.getTime() + this.intervalSec * 1000);
    const businessDate = windowStart.toISOString().slice(0, 10);

    await this.batchRepo
      .createQueryBuilder()
      .insert()
      .into(WorkflowBatch)
      .values({
        id: generateSnowflakeId(),
        batchKey,
        businessDate,
        windowStart,
        windowEnd,
      })
      .orIgnore() // tránh lỗi Duplicate entry
      .execute();

    return await this.batchRepo.findOneOrFail({ where: { batchKey } });
  }

  /** Thử “đóng” workflow run khi tất cả account run đã xong */
  async tryFinalizeWorkflowRun(workflowRunId: string): Promise<void> {
    const [running, failed] = await Promise.all([
      this.accRepo.count({
        where: {
          workflowRunId: Equal(workflowRunId),
          status: Equal(WorkflowAccountRunStatus.RUNNING),
        },
      }),
      this.accRepo.count({
        where: {
          workflowRunId: Equal(workflowRunId),
          status: Equal(WorkflowAccountRunStatus.FAILED),
        },
      }),
    ]);

    if (running === 0) {
      await this.runRepo.update(workflowRunId, {
        status:
          failed > 0 ? WorkflowRunStatus.FAILED : WorkflowRunStatus.COMPLETED,
        finishedAt: new Date(),
      });
    }
  }

  // ========= WORKFLOW RUN =========

  async startWorkflowRun(
    batchId: string,
    workflowId: string,
    workflowName: string,
    meta?: Record<string, any>,
  ): Promise<WorkflowRun> {
    const run = this.runRepo.create({
      batchId,
      workflowId,
      workflowName,
      startedAt: new Date(),
      status: WorkflowRunStatus.RUNNING,
      meta,
    });
    return this.runRepo.save(run);
  }

  async finishWorkflowRun(
    runId: string,
    status: WorkflowRunStatus.COMPLETED | WorkflowRunStatus.FAILED,
    meta?: Record<string, any>,
  ): Promise<void> {
    await this.runRepo.update(runId, {
      status,
      finishedAt: new Date(),
      ...(meta ? { meta } : {}),
    });
  }

  // ========= ACCOUNT RUN =========

  async startWorkflowAccountRun(
    batchId: string,
    workflowRunId: string,
    provider: string,
    accountId: string,
    meta?: Record<string, any>,
  ): Promise<WorkflowAccountRun> {
    const ar = this.accRepo.create({
      batchId,
      workflowRunId,
      provider,
      accountId,
      startedAt: new Date(),
      status: WorkflowAccountRunStatus.RUNNING,
      meta,
    });
    return this.accRepo.save(ar);
  }

  async finishWorkflowAccountRun(
    workflowAccountRunId: string,
    status:
      | WorkflowAccountRunStatus.COMPLETED
      | WorkflowAccountRunStatus.FAILED,
    meta?: Record<string, any>,
  ): Promise<void> {
    await this.accRepo.update(workflowAccountRunId, {
      status,
      finishedAt: new Date(),
      ...(meta ? { meta } : {}),
    });
  }

  // ========= AD EVENTS =========

  /** Ghi FETCH cho danh sách ads (bulk) */
  async adsFetched(
    ctx: WorkflowLogContext,
    ads: Array<{ adId: string; data?: any }>,
  ): Promise<void> {
    if (!ads?.length) return;
    const rows = ads.map((a) =>
      this.adRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: a.adId,
        eventType: AdEventType.FETCH,
        result: AdEventResult.OK,
        data: a.data,
        eventAt: new Date(),
      }),
    );
    await this.adRepo.save(rows);
  }

  /** Ghi VALIDATE cho 1 ad */
  async adValidated(
    ctx: WorkflowLogContext,
    adId: string,
    pass: boolean,
    options?: { reason?: string; ruleId?: string; data?: any },
  ): Promise<void> {
    const row = this.adRepo.create({
      batchId: ctx.batchId,
      workflowRunId: ctx.workflowRunId,
      workflowAccountRunId: ctx.workflowAccountRunId!,
      adId,
      eventType: AdEventType.VALIDATE,
      result: pass ? AdEventResult.PASS : AdEventResult.FAIL,
      reason: options?.reason,
      ruleId: options?.ruleId,
      data: options?.data,
      eventAt: new Date(),
    });
    await this.adRepo.save(row);
  }

  /** Ghi VALIDATE cho nhiều ad (bulk) */
  async adsValidated(
    ctx: WorkflowLogContext,
    items: Array<{
      adId: string;
      pass: boolean;
      reason?: string;
      ruleId?: string;
      data?: any;
    }>,
  ): Promise<void> {
    if (!items?.length) return;
    const now = new Date();
    const rows = items.map((i) =>
      this.adRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: i.adId,
        eventType: AdEventType.VALIDATE,
        result: i.pass ? AdEventResult.PASS : AdEventResult.FAIL,
        reason: i.reason,
        ruleId: i.ruleId,
        data: i.data,
        eventAt: now,
      }),
    );
    await this.adRepo.save(rows);
  }

  // ========= ACTION EVENTS =========

  /** Ghi ACTION 1 ad */
  async actionRun(
    ctx: WorkflowLogContext,
    adId: string,
    action: string,
    ok: boolean,
    options?: { reason?: string; data?: any },
  ): Promise<void> {
    const row = this.actionRepo.create({
      batchId: ctx.batchId,
      workflowRunId: ctx.workflowRunId,
      workflowAccountRunId: ctx.workflowAccountRunId!,
      adId,
      action,
      result: ok ? ActionEventResult.SUCCESS : ActionEventResult.FAILED,
      reason: options?.reason,
      data: options?.data,
      actionAt: new Date(),
    });
    await this.actionRepo.save(row);
  }

  /** Ghi nhiều ACTION (bulk) */
  async actionsRun(
    ctx: WorkflowLogContext,
    items: Array<{
      adId: string;
      action: string;
      ok: boolean;
      reason?: string;
      data?: any;
    }>,
  ): Promise<void> {
    if (!items?.length) return;
    const now = new Date();
    const rows = items.map((i) =>
      this.actionRepo.create({
        batchId: ctx.batchId,
        workflowRunId: ctx.workflowRunId,
        workflowAccountRunId: ctx.workflowAccountRunId!,
        adId: i.adId,
        action: i.action,
        result: i.ok ? ActionEventResult.SUCCESS : ActionEventResult.FAILED,
        reason: i.reason,
        data: i.data,
        actionAt: now,
      }),
    );
    await this.actionRepo.save(rows);
  }

  // ========= Tiện ích truy vấn nhanh (phục vụ màn hình/diagnostic) =========

  /** Tổng hợp pass/fail theo account trong 1 batch */
  async summaryByAccount(
    batchId: string,
    provider: string,
    accountId: string,
  ): Promise<{
    fetched: number;
    pass: number;
    fail: number;
    acted: number;
    workflowAccountRunId?: string;
  }> {
    const acc = await this.accRepo.findOne({
      where: { batchId, provider, accountId },
      order: { startedAt: "DESC" },
    });
    if (!acc) return { fetched: 0, pass: 0, fail: 0, acted: 0 };

    const [fetched, pass, fail, acted] = await Promise.all([
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.FETCH),
        },
      }),
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.VALIDATE),
          result: Equal(AdEventResult.PASS),
        },
      }),
      this.adRepo.count({
        where: {
          workflowAccountRunId: acc.id,
          eventType: Equal(AdEventType.VALIDATE),
          result: Equal(AdEventResult.FAIL),
        },
      }),
      this.actionRepo.count({
        where: { workflowAccountRunId: acc.id },
      }),
    ]);

    return { fetched, pass, fail, acted, workflowAccountRunId: acc.id };
  }

  // ========= Expose tiện ích ==========

  /** Trả về kích thước batch (giây) để tiện debug/giám sát */
  getBatchIntervalSec(): number {
    return this.intervalSec;
  }
}
