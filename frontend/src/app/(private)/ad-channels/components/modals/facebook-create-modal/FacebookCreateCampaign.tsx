import { CreateFacebookCampaignDto } from '@/features/marketing/facebook-campaign/dto'

interface FacebookCreateCampaignProps {
  campaign: CreateFacebookCampaignDto | null
  setCampaign: React.Dispatch<React.SetStateAction<CreateFacebookCampaignDto | null>>
}

export default function FacebookCreateCampaign({
  campaign,
  setCampaign,
}: FacebookCreateCampaignProps) {
  return (
    <div>
      <div className="p-4 border-b border-line flex items-center justify-between gap-10">
        <div className="flex items-center gap-3">
          <span className="text-xl leading-none font-semibold pb-0.5">Tạo chiến dịch</span>
        </div>
      </div>
      <div className="p-4">{campaign?.name}</div>
    </div>
  )
}
