"use client"

import FacebookAdStatusCard from "@/components/common/facebook-components/facebook-ad/FacebookAdStatusCard"
import FacebookCTASection from "@/components/common/facebook-components/facebook-cta/FacebookCTASection"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import {
  AdStatus,
  FacebookCallToActionType,
  type FacebookAd,
  type FacebookCallToAction,
} from "@/features/facebook/types"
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
  const isActive = useMemo(() => ad.status === AdStatus.ACTIVE, [ad.status])

  const defaultCTA: FacebookCallToAction = {
    type: FacebookCallToActionType.MESSAGE_PAGE,
    value: { app_destination: "MESSENGER" },
  }

  const [callToAction, setCallToAction] = useState<FacebookCallToAction>(
    ad.callToAction || defaultCTA,
  )

  return (
    <section className="space-y-4">
      {/* Trạng thái */}
      <FacebookAdStatusCard
        isActive={isActive}
        onToggle={(checked) => patchAd({ status: checked ? AdStatus.ACTIVE : AdStatus.PAUSED })}
      />
      <div className="w-1/2">
        <FacebookCTASection
          value={callToAction}
          onChange={(value) => {
            patchAd({ callToAction: value })
            setCallToAction(value)
          }}
        />
      </div>
    </section>
  )
}
