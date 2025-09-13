import FacebookCampaignStatusCard from "@/components/common/facebook-components/facebook-campaign/FacebookCampaignStatusCard"
import FacebookObjectiveSection from "@/components/common/facebook-components/facebook-campaign/FacebookObjectiveSection"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import {
  CampaignStatus,
  OUTCOME_DESTINATION_OPTIMIZATION,
  OUTCOME_DESTINATION_OPTIONS,
} from "@/features/facebook/types"
import { useMemo } from "react"

export default function FacebookTemplateCampaign() {
  const { campaign, patchCampaign, patchAdset } = useTemplateCampaign()

  const isActive = useMemo(() => campaign?.status === CampaignStatus.ACTIVE, [campaign?.status])

  if (!campaign) return null

  return (
    <section className="space-y-4">
      <FacebookCampaignStatusCard
        isActive={isActive}
        onToggle={(checked) =>
          patchCampaign({
            status: checked ? CampaignStatus.ACTIVE : CampaignStatus.PAUSED,
          })
        }
      />

      <FacebookObjectiveSection
        value={campaign.objective}
        onChange={(value) => {
          patchCampaign({ objective: value })
          const destination_type = OUTCOME_DESTINATION_OPTIONS[value]?.[0]?.value
          const optimization_goal =
            OUTCOME_DESTINATION_OPTIMIZATION[value][destination_type]?.[0]?.value
          patchAdset({ destination_type, optimization_goal })
        }}
      />
    </section>
  )
}
