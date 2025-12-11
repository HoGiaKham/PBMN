"use client"

import { showToast } from "@/components/common/ToastMessage"
import { createQuickAds } from "@/features/marketing/facebook-ad/services/facebook-ad.service"
import clsx from "clsx"
import {
  LuFolderKanban as FolderKanban,
  LuLayoutDashboard as LayoutDashboard,
  LuSquareKanban as SquareKanban,
} from "react-icons/lu"
import { useMemo, useState } from "react"
import FacebookQuickCreateAd from "./facebook-quick-steps/FacebookQuickCreateAd"
import FacebookQuickCreateAdset from "./facebook-quick-steps/FacebookQuickCreateAdset"
import FacebookQuickCreateCampaign from "./facebook-quick-steps/FacebookQuickCreateCampaign"
import {
  NotificationProvider,
  type Status,
  type StepKey,
  useNotification,
} from "./notification.context"
import { QuickAdsProvider, useQuickAds } from "./quick-ads.context"

const STATUS_LABELS: Record<Status, { text: string; className: string }> = {
  idle: {
    text: "Chưa bắt đầu",
    className: "text-slate-600 bg-slate-100",
  },
  loading: {
    text: "Đang xác thực",
    className: "text-yellow-900 bg-yellow-100",
  },
  validated: {
    text: "Đang khởi tạo",
    className: "text-blue-900 bg-blue-100",
  },
  success: {
    text: "Hoàn tất",
    className: "text-green-900 bg-green-100",
  },
  error: {
    text: "Thất bại",
    className: "text-red-900 bg-red-50",
  },
}

const STEPS: { key: StepKey; label: string; icon: React.ReactElement }[] = [
  {
    key: "campaign",
    label: "Chiến dịch",
    icon: <FolderKanban size={18} />,
  },
  {
    key: "adset",
    label: "Nhóm quảng cáo",
    icon: <LayoutDashboard size={18} />,
  },
  {
    key: "ad",
    label: "Quảng cáo",
    icon: <SquareKanban size={18} />,
  },
]

function FacebookQuickCreateFormInner() {
  const [step, setStep] = useState<StepKey>("ad")
  const [submitting, setSubmitting] = useState(false)

  const { statuses, setLoading, setStatus } = useNotification()
  const { form } = useQuickAds()

  const canNext = useMemo(() => {
    if (!form) return false
    if (step === "campaign") return !!form.campaign?.name?.trim() && !!form.campaign?.objective
    if (step === "adset") return !!form.adset?.name?.trim() && Number(form.adset?.daily_budget) > 0
    return true
  }, [form, step])

  const onNext = () => {
    const i = STEPS.findIndex((s) => s.key === step)
    if (i < STEPS.length - 1) setStep(STEPS[i + 1].key)
  }
  const onPrev = () => {
    const i = STEPS.findIndex((s) => s.key === step)
    if (i > 0) setStep(STEPS[i - 1].key)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form || submitting) return
    setSubmitting(true)
    setLoading("campaign")
    setLoading("adset")
    setLoading("ad")
    try {
      const res = await createQuickAds(form)
      console.log("QuickAds result:", res)
      if (res.success) {
        setStatus("ad", "success")
        showToast({
          status: "success",
          title: "Tạo quảng cáo thành công",
        })
      } else {
        setStatus("ad", "error")
        showToast({
          status: "failed",
          title: "Tạo quảng cáo thất bại",
        })
      }
    } catch (err: any) {
      console.error(err)
      showToast({
        status: "failed",
        title: "Tạo quảng cáo thất bại",
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative max-h-[100vh] overflow-hidden flex flex-col">
      {/* Stepper */}
      <div className="p-4 w-full border-b border-line max-h-[160px]">
        <nav className="w-full h-full">
          <ol className="relative flex gap-0">
            {STEPS.map((s, idx) => {
              const active = step === s.key
              const currentIndex = STEPS.findIndex((x) => x.key === step)
              const done = currentIndex > idx
              const isLast = idx === STEPS.length - 1
              const status = statuses[s.key]

              return (
                <li
                  key={s.key}
                  className={clsx("relative", isLast ? "min-w-[200px] max-w-[200px]" : "flex-1")}
                >
                  <button
                    type="button"
                    onClick={() => setStep(s.key)}
                    disabled={!canNext || submitting}
                    aria-current={active ? "step" : undefined}
                    aria-disabled={!canNext || submitting}
                    className={clsx(
                      "w-full group flex items-center gap-3 rounded-full pr-2 transition",
                    )}
                  >
                    <div
                      className={clsx(
                        "relative select-none flex h-[34px] w-[34px] shrink-0 leading-none items-center justify-center rounded-full text-base font-bold transition",
                        active && "bg-primary text-white",
                        !active && !done && "bg-zinc-100 text-zinc-600",
                        done && "bg-primary text-white",
                      )}
                    >
                      {s.icon}
                    </div>
                    {!isLast && (
                      <div
                        className={clsx(
                          "absolute left-[34px] mx-2 right-0 h-[4px] rounded-full",
                          done ? "bg-primary" : "bg-zinc-100",
                        )}
                      ></div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(s.key)}
                    disabled={!canNext || submitting}
                    aria-current={active ? "step" : undefined}
                    aria-disabled={!canNext || submitting}
                    className="outline-none pt-3 inline-block text-left"
                  >
                    <p className="text-[0.825rem] font-semibold text-slate-600 leading-none">
                      Step {idx + 1}
                    </p>
                    <div className="pt-3 flex items-center gap-3">
                      <p
                        className={clsx(
                          "select-none text-[0.95rem] font-bold leading-none",
                          active ? "text-primary" : "text-slate-900",
                        )}
                      >
                        {s.label}
                      </p>
                      <div
                        className={clsx(
                          "inline-flex items-center gap-1 text-[0.75rem] rounded-full px-2 py-0.5 font-semibold",
                          form?.[s.key]?.id
                            ? "bg-primary-bg text-primary"
                            : "bg-success-bg text-success",
                        )}
                      >
                        {form?.[s.key]?.id ? (
                          <span>Cập nhật: {form?.[s.key]?.id}</span>
                        ) : (
                          <span>Tạo mới</span>
                        )}
                      </div>
                    </div>
                    <p
                      className={clsx(
                        "mt-2.5 select-none text-[0.825rem] px-2.5 py-1 duration-300 transition-all ease-in-out border font-bold tracking-tight leading-none max-w-max",
                        STATUS_LABELS[status].className,
                      )}
                    >
                      {STATUS_LABELS[status].text}
                    </p>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-scroll custom-scrollbar p-4 py-5 min-h-[calc(100vh-227px)]">
        {!form ? (
          <div className="p-6 text-sm text-zinc-500">
            Chọn tài khoản quảng cáo trước để bắt đầu.
          </div>
        ) : (
          <div className="">
            <div hidden={step !== "campaign"}>
              <FacebookQuickCreateCampaign />
            </div>

            <div hidden={step !== "adset"}>
              <FacebookQuickCreateAdset />
            </div>

            <div hidden={step !== "ad"}>
              <FacebookQuickCreateAd />
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-line bg-slate-100">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onPrev}
            disabled={step === "campaign" || submitting}
            className={clsx(
              "rounded border border-line px-4 py-2 text-sm",
              step === "campaign" || submitting
                ? "cursor-not-allowed opacity-70"
                : "hover:bg-zinc-50",
            )}
          >
            Quay lại
          </button>

          <button
            type="button"
            hidden={step === "ad"}
            onClick={(e) => {
              e.preventDefault()
              onNext()
            }}
            disabled={!canNext || submitting}
            className={clsx(
              "rounded px-4 py-2 text-sm font-medium text-white",
              !canNext || submitting ? "bg-zinc-400" : "bg-primary hover:bg-primary-hover",
            )}
          >
            Tiếp tục
          </button>
          <button
            type="submit"
            hidden={step !== "ad"}
            disabled={submitting}
            onClick={submit}
            className={clsx(
              "rounded px-4 py-2 text-sm font-medium text-white transition",
              submitting ? "bg-primary" : "bg-primary hover:bg-primary-hover",
            )}
          >
            {submitting ? "Đang tạo..." : "Hoàn tất"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function FacebookQuickCreateForm() {
  return (
    <QuickAdsProvider>
      <NotificationProvider>
        <FacebookQuickCreateFormInner />
      </NotificationProvider>
    </QuickAdsProvider>
  )
}
