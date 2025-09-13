import FacebookCampaignStatusCard from "@/components/common/facebook-components/facebook-campaign/FacebookCampaignStatusCard"
import FacebookObjectiveSelector from "@/components/common/facebook-components/facebook-campaign/FacebookObjectiveSelector"
import { useTemplateCampaign } from "@/components/common/facebook-components/facebook-template-campaign/template-campaign.context"
import { CampaignStatus } from "@/features/facebook/types"
import { useMemo } from "react"

export default function FacebookTemplateCampaign() {
  const { campaign, patchCampaign } = useTemplateCampaign()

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
      
      <FacebookObjectiveSelector
        value={campaign.objective}
        onChange={(value) => patchCampaign({ objective: value })}
      />
    </section>
  )
}
