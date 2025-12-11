"use client"

import { useMemo } from "react"
import FacebookCustomerActionButtons from "./FacebookCustomerActionButtons"
import FacebookCustomerActionFAQ from "./FacebookCustomerActionFAQ"
import FacebookCustomerActionQuickReplies from "./FacebookCustomerActionQuickReplies"
import { CustomerAction } from "./type"
import type { WelcomeMessageState } from "./useWelcomeMessageState"

type Props = {
  state: WelcomeMessageState
}

export default function FacebookCustomerAction({ state }: Props) {
  const { action, setAction, setActionField } = state
  const { customerAction } = action
  const view = useMemo(() => customerAction, [customerAction])

  return (
    <div className="w-full">
      <div className="space-y-4">
        {view === CustomerAction.ICE_BREAKERS && (
          <FacebookCustomerActionFAQ
            value={action}
            onChange={setAction}
            onChangeField={setActionField}
          />
        )}

        {view === CustomerAction.QUICK_REPLIES && (
          <FacebookCustomerActionQuickReplies
            value={action}
            onChange={setAction}
            onChangeField={setActionField}
          />
        )}

        {view === CustomerAction.BUTTONS && (
          <FacebookCustomerActionButtons
            value={action}
            onChange={setAction}
            onChangeField={setActionField}
          />
        )}
      </div>
    </div>
  )
}
