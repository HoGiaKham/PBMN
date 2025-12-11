"use client"

import { OBJECTIVE_OPTIONS, type CampaignObjective } from "@/features/facebook/types"
import clsx from "clsx"
import {
  LuBriefcase,
  LuFilter,
  LuMegaphone,
  LuMousePointer,
  LuSmartphone,
  LuThumbsUp,
} from "react-icons/lu"

const OUTCOME_ICONS = {
  OUTCOME_TRAFFIC: <LuMousePointer size={16} />,
  OUTCOME_ENGAGEMENT: <LuThumbsUp size={16} />,
  OUTCOME_AWARENESS: <LuMegaphone size={16} />,
  OUTCOME_LEADS: <LuFilter size={16} />,
  OUTCOME_APP_PROMOTION: <LuSmartphone size={16} />,
  OUTCOME_SALES: <LuBriefcase size={16} />,
} satisfies Record<CampaignObjective, React.ReactElement>

interface FacebookObjectiveSectionProps {
  value?: CampaignObjective
  onChange: (objective: CampaignObjective) => void
  disabled?: boolean
}

export default function FacebookObjectiveSection({
  value,
  onChange,
  disabled = false,
}: FacebookObjectiveSectionProps) {
  return (
    <div
      className={clsx(
        "grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5 p-4 border border-line rounded-df",
        disabled && "opacity-60 pointer-events-none select-none",
      )}
    >
      {OBJECTIVE_OPTIONS.map((o) => (
        <label
          key={o.value}
          className={clsx(
            "group cursor-pointer flex items-center gap-2.5 rounded-df transition",
            !disabled && "hover:text-primary",
          )}
        >
          <input
            type="radio"
            name="objective"
            value={o.value}
            checked={value === o.value}
            disabled={disabled}
            onChange={() => onChange(o.value as CampaignObjective)}
            className="h-4 w-4 cursor-pointer disabled:cursor-not-allowed"
          />
          <p
            className={clsx(
              "transition w-[40px] h-[40px] flex items-center justify-center bg-[#efefef] rounded text-slate-700 select-none",
              value === o.value && "bg-primary text-white",
              !disabled && "group-hover:bg-primary group-hover:text-white",
            )}
          >
            {OUTCOME_ICONS[o.value]}
          </p>
          <p className="text-slate-700 text-[0.9rem] leading-none select-none">{o.label}</p>
        </label>
      ))}
    </div>
  )
}
