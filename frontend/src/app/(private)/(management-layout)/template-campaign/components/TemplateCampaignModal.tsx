"use client"

import FacebookTemplateCampaignForm from "@/app/(private)/(management-layout)/template-campaign/components/TemplateCampaignForm"
import SidePanel from "@/components/common/modal/SidePanel"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { HandCoins, X } from "lucide-react"
import { useMemo } from "react"

interface TemplateCampaignModalProps {
  selected?: TemplateCampaign
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

export default function TemplateCampaignModal({
  selected,
  isOpen,
  setIsOpen,
}: TemplateCampaignModalProps) {
  const actions = useMemo(
    () => [
      {
        id: "close",
        ariaLabel: "Close",
        tooltip: "Close",
        icon: <X size={21} />,
        onClick: ({ close }: { close: () => void }) => {
          close()
          return true
        },
      },
      {
        id: "fb-form",
        ariaLabel: "Facebook quick create",
        tooltip: "Facebook quick create",
        icon: <HandCoins size={20} />,
        render: () => selected && <FacebookTemplateCampaignForm selected={selected} />,
        remountOnSelect: true,
      },
    ],
    [selected],
  )

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      initialActionId="fb-form"
      actions={actions}
      width="2xl:w-[70vw] md:w-[100vw]"
      panelDurationMs={500}
      overlayDurationMs={300}
    />
  )
}
