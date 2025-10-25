"use client"

import clsx from "clsx"
import { LuClock3 as Clock3 } from "react-icons/lu"
import ToggleSwitch from "../../form/ToggleSwitch"

type Props = {
  isActive: boolean
  onToggle: (checked: boolean) => void
}

export default function FacebookCampaignStatusCard({ isActive, onToggle }: Props) {
  return (
    <div className="w-1/2 flex items-center justify-between p-2.5 border border-line rounded-df bg-slate-50">
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-[36px] h-[36px] bg-primary text-white rounded-df">
          <Clock3 size={18} />
        </div>
        <div className="flex flex-col">
          <p
            className={clsx(
              "text-sm font-semibold inline-block transition-colors",
              isActive ? "text-primary" : "text-slate-600",
            )}
          >
            {isActive ? "Chiến dịch đang bật" : "Chiến dịch đang tắt"}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {isActive
              ? "Ngân sách sẽ được phân phối cho tất cả nhóm quảng cáo trong chiến dịch này."
              : "Chiến dịch đang tạm dừng, nhóm quảng cáo bên trong sẽ không tiêu ngân sách."}
          </p>
        </div>
      </div>

      <ToggleSwitch checked={isActive} onChange={onToggle} />
    </div>
  )
}
