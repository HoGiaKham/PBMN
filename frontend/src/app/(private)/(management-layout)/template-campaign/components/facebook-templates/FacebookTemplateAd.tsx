"use client"

import FacebookAdStatusCard from "@/components/common/facebook-components/facebook-ad/FacebookAdStatusCard"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { AdStatus, FacebookAd } from "@/features/facebook/types"
import { AdCreationMode } from "@/lib/shared/enums"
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

  return (
    <section className="space-y-4">
      {/* Trạng thái */}
      <FacebookAdStatusCard
        isActive={isActive}
        onToggle={(checked) => patchAd({ status: checked ? AdStatus.ACTIVE : AdStatus.PAUSED })}
      />

    </section>
  )
}
