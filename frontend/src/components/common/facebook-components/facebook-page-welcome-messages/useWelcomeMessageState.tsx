import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useMemo, useState } from "react"
import {
  buildPageWelcomeMessage,
  CustomerActionValue,
  defaultCustomerActionValue,
  mapBtn,
  mapIce,
  mapQR,
  PageWelcomeMessageMode,
  SelectedImage,
} from "./type"
import { parseWelcomeMessageToState } from "./parseWelcomeMessageToState"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"

export function useWelcomeMessageState({ form }: { form: QuickAdsDto }): WelcomeMessageState {
  const parsed = parseWelcomeMessageToState(
    form?.ad?.creative?.object_story_spec?.video_data?.page_welcome_message,
  )

  const [selected, setSelected] = useState<PageWelcomeMessage | null>(null)
  const [mode, setMode] = useState<PageWelcomeMessageMode>(
    parsed?.mode ?? PageWelcomeMessageMode.TEXT_AND_IMAGE,
  )

  const [greetings, setGreetings] = useState<Record<PageWelcomeMessageMode, string>>(
    parsed?.greetings ?? {
      [PageWelcomeMessageMode.TEXT]: "",
      [PageWelcomeMessageMode.TEXT_AND_IMAGE]: "",
      [PageWelcomeMessageMode.TEXT_AND_VIDEO]: "",
    },
  )

  const [actions, setActions] = useState<Record<PageWelcomeMessageMode, CustomerActionValue>>(
    parsed?.actions ?? {
      [PageWelcomeMessageMode.TEXT]: defaultCustomerActionValue,
      [PageWelcomeMessageMode.TEXT_AND_IMAGE]: defaultCustomerActionValue,
      [PageWelcomeMessageMode.TEXT_AND_VIDEO]: defaultCustomerActionValue,
    },
  )

  const [selectedImage, setSelectedImage] = useState(parsed?.selectedImage ?? null)
  const [imageTitle, setImageTitle] = useState(parsed?.imageTitle ?? "")
  const [imageCaption, setImageCaption] = useState(parsed?.imageCaption ?? "")
  const [reengagementText, setReengagementText] = useState(parsed?.reengagementText ?? "")
  const [autoFollowUpText, setAutoFollowUpText] = useState(parsed?.autoFollowUpText ?? "")

  // Lời mở đầu theo action
  const greeting = greetings[mode]
  const setGreeting = (v: string) => {
    setGreetings((prev) => ({ ...prev, [mode]: v }))
  }

  // Action đang được active theo mode
  const action = actions[mode]
  const setAction = (v: CustomerActionValue) => {
    setActions((prev) => ({ ...prev, [mode]: v }))
  }
  const setActionField = <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => {
    setActions((prev) => ({
      ...prev,
      [mode]: {
        ...prev[mode],
        [key]: value,
      },
    }))
  }

  const canSave = useMemo(() => (greeting?.trim()?.length ?? 0) > 0, [greeting])

  // Build payload (luôn đủ 3 format; greeting áp dụng theo media_type)
  const buildPayload = () => {
    const mapAction = (a: CustomerActionValue) => ({
      ice: mapIce(a.iceBreakers),
      qr: mapQR(a.quickReplies),
      btn: mapBtn(a.buttons),
    })

    // map theo từng mode để build đủ 3 format
    const mapped = {
      [PageWelcomeMessageMode.TEXT]: mapAction(actions[PageWelcomeMessageMode.TEXT]),
      [PageWelcomeMessageMode.TEXT_AND_IMAGE]: mapAction(
        actions[PageWelcomeMessageMode.TEXT_AND_IMAGE],
      ),
      [PageWelcomeMessageMode.TEXT_AND_VIDEO]: mapAction(
        actions[PageWelcomeMessageMode.TEXT_AND_VIDEO],
      ),
    }

    const payload = buildPageWelcomeMessage({
      greeting,
      mediaType: mode,
      action: action.customerAction,

      // TEXT
      textIceBreakers: mapped[PageWelcomeMessageMode.TEXT].ice,
      textQuickReplies: mapped[PageWelcomeMessageMode.TEXT].qr,
      textButtons: mapped[PageWelcomeMessageMode.TEXT].btn,

      // IMAGE
      imageHash: selectedImage?.hash,
      imageTitle,
      imageCaption,
      imageIceBreakers: mapped[PageWelcomeMessageMode.TEXT_AND_IMAGE].ice,
      imageQuickReplies: mapped[PageWelcomeMessageMode.TEXT_AND_IMAGE].qr,
      imageButtons: mapped[PageWelcomeMessageMode.TEXT_AND_IMAGE].btn,

      // VIDEO
      videoIceBreakers: mapped[PageWelcomeMessageMode.TEXT_AND_VIDEO].ice,
      videoQuickReplies: mapped[PageWelcomeMessageMode.TEXT_AND_VIDEO].qr,

      // nâng cao
      reengagementText,
      includeProductsInReengagement: true,
      autoFollowUpText,
    })

    return { payload, json: JSON.stringify(payload) }
  }

  const refetch = (newJson?: string) => {
    const newParsed = parseWelcomeMessageToState(newJson)
    if (!newParsed) return
    setMode(newParsed.mode ?? PageWelcomeMessageMode.TEXT_AND_IMAGE)
    setGreetings(newParsed.greetings)
    setActions(newParsed.actions)
    setSelectedImage(newParsed.selectedImage ?? null)
    setImageTitle(newParsed.imageTitle ?? "")
    setImageCaption(newParsed.imageCaption ?? "")
    setReengagementText(newParsed.reengagementText ?? "")
    setAutoFollowUpText(newParsed.autoFollowUpText ?? "")
  }

  return {
    selected,
    setSelected,

    mode,
    setMode,
    greeting,
    setGreeting,

    action,
    setAction,
    setActionField,

    selectedImage,
    setSelectedImage,
    imageTitle,
    setImageTitle,
    imageCaption,
    setImageCaption,

    reengagementText,
    setReengagementText,
    autoFollowUpText,
    setAutoFollowUpText,

    canSave,
    buildPayload,
    refetch,
  }
}

export type WelcomeMessageState = {
  selected: PageWelcomeMessage | null
  setSelected: React.Dispatch<React.SetStateAction<PageWelcomeMessage | null>>

  mode: PageWelcomeMessageMode
  setMode: React.Dispatch<React.SetStateAction<PageWelcomeMessageMode>>

  selectedImage: SelectedImage | null
  setSelectedImage: React.Dispatch<React.SetStateAction<SelectedImage | null>>

  imageTitle: string
  setImageTitle: React.Dispatch<React.SetStateAction<string>>

  imageCaption: string
  setImageCaption: React.Dispatch<React.SetStateAction<string>>

  reengagementText: string
  setReengagementText: React.Dispatch<React.SetStateAction<string>>

  autoFollowUpText: string
  setAutoFollowUpText: React.Dispatch<React.SetStateAction<string>>

  greeting: string
  setGreeting: (v: string) => void

  action: CustomerActionValue
  setAction: (v: CustomerActionValue) => void
  setActionField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void

  canSave: boolean
  buildPayload: () => {
    payload: any
    json: string
  }
  refetch: (newJson?: string) => void
}
