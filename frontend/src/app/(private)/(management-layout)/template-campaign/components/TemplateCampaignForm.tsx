"use client"

import {
  TemplateCampaignProvider,
  useTemplateCampaign,
} from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import clsx from "clsx"
import { FolderKanban, LayoutDashboard, SquareKanban } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import FacebookTemplateAd from "./facebook-templates/FacebookTemplateAd"
import FacebookTemplateAdset from "./facebook-templates/FacebookTemplateAdset"
import FacebookTemplateCampaign from "./facebook-templates/FacebookTemplateCampaign"

const STEPS: { key: string; label: string; icon: React.ReactElement }[] = [
  { key: "campaign", label: "Chiến dịch", icon: <FolderKanban size={18} /> },
  { key: "adset", label: "Nhóm quảng cáo", icon: <LayoutDashboard size={18} /> },
  { key: "ad", label: "Quảng cáo", icon: <SquareKanban size={18} /> },
]

function TemplateCampaignFormInner({ selected }: { selected: TemplateCampaign }) {
  const [step, setStep] = useState<string>("campaign")
  const [submitting, setSubmitting] = useState(false)

  const { campaign, setCampaign, adset, setAdset, ad, setAd } = useTemplateCampaign()

  useEffect(() => {
    if (selected.config) {
      setCampaign(selected.config.campaign)
      setAdset(selected.config.adset)
      setAd(selected.config.ad)
    }
  }, [selected, setCampaign, setAdset, setAd])

  const canNext = useMemo(() => {
    if (step === "campaign") {
      return !!campaign?.name?.trim() && !!campaign?.objective
    }
    if (step === "adset") {
      return !!adset?.name?.trim() && Number(adset?.daily_budget) > 0
    }
    if (step === "ad") {
      return !!ad?.name?.trim()
    }
    return false
  }, [campaign, adset, ad, step])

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
    console.log(selected)
    console.log(campaign, adset, ad)
  }

  return (
    <form onSubmit={submit} className="relative max-h-[100vh] overflow-hidden flex flex-col">
      {/* Stepper */}
      <div className="p-4 w-full border-b border-line max-h-[153px]">
        <nav className="w-full h-full">
          <ol className="relative flex gap-0">
            {STEPS.map((s, idx) => {
              const active = step === s.key
              const currentIndex = STEPS.findIndex((x) => x.key === step)
              const done = currentIndex > idx
              const isLast = idx === STEPS.length - 1

              return (
                <li
                  key={s.key}
                  className={clsx("relative", isLast ? "min-w-[120px] max-w-[120px]" : "flex-1")}
                >
                  <button
                    type="button"
                    onClick={() => setStep(s.key)}
                    disabled={submitting}
                    aria-current={active ? "step" : undefined}
                    className="w-full group flex items-center gap-3 rounded-full pr-2 transition"
                  >
                    <div
                      className={clsx(
                        "relative flex h-[34px] w-[34px] items-center justify-center rounded-full transition",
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
                  <div className="pt-3 text-left">
                    <p className="text-[0.825rem] font-semibold text-slate-600 leading-none">
                      Step {idx + 1}
                    </p>
                    <div className="pt-3 flex items-center gap-1">
                      <p
                        className={clsx(
                          "select-none text-[0.95rem] font-bold leading-none",
                          active ? "text-primary" : "text-slate-900",
                        )}
                      >
                        {s.label}
                      </p>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-scroll custom-scrollbar p-4 py-5 min-h-[calc(100vh-220px)]">
        {!campaign && !adset && !ad ? (
          <div className="p-6 text-sm text-zinc-500">
            Chọn tài khoản quảng cáo trước để bắt đầu.
          </div>
        ) : (
          <>
            {step === "campaign" && <FacebookTemplateCampaign />}
            {step === "adset" && <FacebookTemplateAdset />}
            {step === "ad" && <FacebookTemplateAd />}
          </>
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

          {step !== "ad" && (
            <button
              type="button"
              onClick={onNext}
              disabled={!canNext || submitting}
              className={clsx(
                "rounded px-4 py-2 text-sm font-medium text-white",
                !canNext || submitting ? "bg-zinc-400" : "bg-primary hover:bg-primary-hover",
              )}
            >
              Tiếp tục
            </button>
          )}

          {step === "ad" && (
            <button
              type="submit"
              disabled={submitting}
              className={clsx(
                "rounded px-4 py-2 text-sm font-medium text-white transition",
                submitting ? "bg-primary" : "bg-primary hover:bg-primary-hover",
              )}
            >
              {submitting ? "Đang tạo..." : "Hoàn tất"}
            </button>
          )}
        </div>
      </div>
    </form>
  )
}

export default function TemplateCampaignForm({ selected }: { selected: TemplateCampaign }) {
  return (
    <TemplateCampaignProvider>
      <TemplateCampaignFormInner selected={selected} />
    </TemplateCampaignProvider>
  )
}
