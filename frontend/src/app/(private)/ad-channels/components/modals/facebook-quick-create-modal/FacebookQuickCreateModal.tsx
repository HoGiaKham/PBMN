"use client"

import SidePanel from "@/components/common/modal/SidePanel"
import { LuHandCoins as HandCoins, LuX as X } from "react-icons/lu"
import { useMemo } from "react"
import FacebookQuickCreateForm from "./FacebookQuickCreateForm"

interface FacebookQuickCreateModalProps {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

export default function FacebookQuickCreateModal({
  isOpen,
  setIsOpen,
}: FacebookQuickCreateModalProps) {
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
        render: () => <FacebookQuickCreateForm />,
        remountOnSelect: true,
      },
    ],
    [],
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
