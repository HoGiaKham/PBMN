"use client"

import {
  TemplateCampaignProvider,
  useTemplateCampaign,
} from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { BASE_LABEL_CLASS, inputClass } from "@/components/common/form"
import { showToast } from "@/components/common/ToastMessage"
import { createOrUpdateTemplateCampaign } from "@/features/marketing/template-campaign/services/template-campaign.service"
import type { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import clsx from "clsx"
import { JsonEditor } from "json-edit-react"
import {
  LuBug as Bug,
  LuFolderKanban as FolderKanban,
  LuLayoutDashboard as LayoutDashboard,
  LuSquareKanban as SquareKanban,
} from "react-icons/lu"
import { useEffect, useMemo, useState } from "react"
import FacebookTemplateAd from "./facebook-templates/FacebookTemplateAd"
import FacebookTemplateAdset from "./facebook-templates/FacebookTemplateAdset"
import FacebookTemplateCampaign from "./facebook-templates/FacebookTemplateCampaign"

const STEPS: { key: string; label: string; icon: React.ReactElement }[] = [
  { key: "campaign", label: "Chiến dịch", icon: <FolderKanban size={18} /> },
  { key: "adset", label: "Nhóm quảng cáo", icon: <LayoutDashboard size={18} /> },
  { key: "ad", label: "Quảng cáo", icon: <SquareKanban size={18} /> },
  { key: "debug", label: "Kiểm tra", icon: <Bug size={18} /> },
]

function TemplateCampaignFormInner({
  selected,
  onSave,
}: {
  selected?: TemplateCampaign
  onSave: (template: TemplateCampaign) => void
}) {
  const [step, setStep] = useState<string>("campaign")
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState(selected?.name || "")
  const { campaign, setCampaign, adset, setAdset, ad, setAd } = useTemplateCampaign()

  useEffect(() => {
    if (selected?.config) {
      setCampaign(selected.config.campaign)
      setAdset(selected.config.adset)
      setAd(selected.config.ad)
    }
    setName(selected?.name || "")
  }, [selected, setCampaign, setAdset, setAd])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name?.trim()) {
      alert("Vui lòng nhập tên")
      return
    }
    setSubmitting(true)
    try {
      const result = await createOrUpdateTemplateCampaign({
        id: selected?.id ?? undefined,
        name: name,
        config: {
          campaign: campaign || {},
          adset: adset || {},
          ad: ad || {},
        },
      })

      onSave(result)

      showToast({
        status: "success",
        title: "Lưu mẫu chiến dịch thành công.",
      })
    } catch {
      showToast({
        status: "failed",
        title: "Lưu mẫu chiến dịch thất bại.",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleChangeJson = (props: any): any => {
    const { ad, adset, campaign } = props.newData
    setCampaign(campaign)
    setAdset(adset)
    setAd(ad)
    return true
  }
  const data = useMemo(() => ({ campaign, adset, ad }), [campaign, adset, ad])

  return (
    <form onSubmit={submit} className="relative max-h-[100vh] overflow-hidden flex flex-col">
      {/* Stepper */}
      <div className="p-4 w-full border-b border-line h-[120px]">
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
      <div className="flex-1 overflow-y-scroll custom-scrollbar min-h-[calc(100vh-190px)]">
        <div className="p-4 py-5">
          {!campaign && !adset && !ad ? (
            <div className="p-6 text-sm text-zinc-500">
              Chọn tài khoản quảng cáo trước để bắt đầu.
            </div>
          ) : (
            <>
              {step === "campaign" && <FacebookTemplateCampaign />}
              {step === "adset" && <FacebookTemplateAdset />}
              {step === "ad" && <FacebookTemplateAd />}
              {step === "debug" && (
                <div className="max-h-[calc(100vh-230px)]">
                  <div className="mb-4">
                    <label className={clsx(BASE_LABEL_CLASS, "mb-1")}>Tên template</label>
                    <input
                      id="name"
                      name="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass()}
                    />
                  </div>

                  <div className="border border-line bg-slate-50 p-2 rounded-df">
                    <JsonEditor
                      data={data}
                      enableClipboard={false}
                      onUpdate={(props) => handleChangeJson(props as any)}
                      className="max-h-[calc(100vh-350px)] !bg-slate-50 !text-[0.8rem] !font-roboto overflow-auto custom-scrollbar !max-w-full"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-line bg-slate-100 h-[70px]">
        <div className="flex items-center justify-between">
          <button
            type="button"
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
            type="submit"
            disabled={submitting}
            className={clsx(
              "rounded px-4 py-2 text-sm font-medium text-white transition",
              submitting ? "bg-primary" : "bg-primary hover:bg-primary-hover",
            )}
          >
            {submitting ? "Đang lưu..." : "Hoàn tất"}
          </button>
        </div>
      </div>
    </form>
  )
}

export default function TemplateCampaignForm({
  selected,
  onSave,
}: {
  selected?: TemplateCampaign
  onSave: (template: TemplateCampaign) => void
}) {
  return (
    <TemplateCampaignProvider>
      <TemplateCampaignFormInner selected={selected} onSave={onSave} />
    </TemplateCampaignProvider>
  )
}
