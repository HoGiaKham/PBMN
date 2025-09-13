"use client"

import FacebookAdStatusCard from "@/components/common/facebook-components/facebook-ad/FacebookAdStatusCard"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { BASE_LABEL_CLASS } from "@/components/common/form"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { AdStatus, FacebookAd } from "@/features/facebook/types"
import { AdCreationMode } from "@/lib/shared/enums"
import { creationOptions } from "@/lib/shared/options"
import clsx from "clsx"
import { Clock3 } from "lucide-react"
import { useMemo, useState } from "react"

export default function FacebookTemplateAd() {
  const { ad, patchAd } = useTemplateCampaign()
  if (!ad) return null
  return <FacebookQuickCreateAdInner ad={ad} patchAd={patchAd} />
}

type InnerProps = {
  ad: FacebookAd
  patchAd: (p: Partial<FacebookAd>) => void
}

function FacebookQuickCreateAdInner({ ad, patchAd }: InnerProps) {
  const [mode, setMode] = useState<AdCreationMode>(AdCreationMode.CREATE_NEW)

  const isActive = useMemo(() => ad.status === AdStatus.ACTIVE, [ad.status])

  return (
    <section className="space-y-4">
      {/* Trạng thái */}
      <FacebookAdStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchAd({ status: checked ? AdStatus.ACTIVE : AdStatus.PAUSED })
        }
      />

      {/* Tên quảng cáo */}
      <div className="w-1/2">
        <BaseTextInput
          label="Tên quảng cáo"
          placeholder="Nhập tên..."
          value={ad.name ?? ""}
          onChange={(v) => patchAd({ name: v })}
        />
      </div>

      {/* Cách tạo */}
      <div className="w-1/2">
        <p className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết lập quảng cáo</p>
        <SelectDropdown<AdCreationMode>
          label="Thiết lập quảng cáo"
          options={creationOptions}
          value={mode}
          onChange={(val) => setMode(val)}
          placeholder="Chọn cách tạo"
          buttonClassName="py-2.5"
        />
      </div>
    </section>
  )
}
