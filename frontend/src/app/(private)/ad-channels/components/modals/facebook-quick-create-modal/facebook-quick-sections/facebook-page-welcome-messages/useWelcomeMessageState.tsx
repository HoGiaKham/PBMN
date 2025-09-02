import { useMemo, useState } from "react"
import {
  buildPageWelcomeMessage,
  CustomerActionValue,
  defaultCustomerActionValue,
  mapBtn,
  mapIce,
  mapQR,
  page_welcome_message,
  PageWelcomeMessageMode,
  SelectedImage,
} from "./type"

export function useWelcomeMessageState(): WelcomeMessageState {
  // Chế độ media_type cho Format
  const [mode, setMode] = useState<PageWelcomeMessageMode>(PageWelcomeMessageMode.TEXT_AND_IMAGE)

  // Lời mở đầu
  const [greetings, setGreetings] = useState<Record<PageWelcomeMessageMode, string>>({
    [PageWelcomeMessageMode.TEXT]: "",
    [PageWelcomeMessageMode.TEXT_AND_IMAGE]: "",
    [PageWelcomeMessageMode.TEXT_AND_VIDEO]: "",
  })

  // Format cho từng action
  const [actions, setActions] = useState<Record<PageWelcomeMessageMode, CustomerActionValue>>({
    [PageWelcomeMessageMode.TEXT]: defaultCustomerActionValue,
    [PageWelcomeMessageMode.TEXT_AND_IMAGE]: defaultCustomerActionValue,
    [PageWelcomeMessageMode.TEXT_AND_VIDEO]: defaultCustomerActionValue,
  })

  // Văn bản và hình ảnh
  const [selectedImage, setSelectedImage] = useState<SelectedImage>(null)
  const [imageTitle, setImageTitle] = useState<string>("")
  const [imageCaption, setImageCaption] = useState<string>("")

  // Tin nhắn trao đổi thêm
  const [reengagementText, setReengagementText] = useState<string>("")
  const [autoFollowUpText, setAutoFollowUpText] = useState<string>("")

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
    
    console.log(JSON.stringify(payload), JSON.stringify(page_welcome_message));

    // return { payload, json: JSON.stringify(payload) }
    return { payload, json: JSON.stringify(payload) }
  }

  return {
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
  }
}

export type WelcomeMessageState = {
  mode: PageWelcomeMessageMode
  setMode: (m: PageWelcomeMessageMode) => void

  greeting: string
  setGreeting: (v: string) => void

  action: CustomerActionValue
  setAction: (v: CustomerActionValue) => void
  setActionField: <K extends keyof CustomerActionValue>(
    key: K,
    value: CustomerActionValue[K],
  ) => void

  selectedImage: SelectedImage | null
  setSelectedImage: (v: SelectedImage | null) => void

  imageTitle: string
  setImageTitle: (v: string) => void

  imageCaption: string
  setImageCaption: (v: string) => void

  reengagementText: string
  setReengagementText: (v: string) => void

  autoFollowUpText: string
  setAutoFollowUpText: (v: string) => void

  canSave: boolean
  buildPayload: () => {
    payload: any
    json: string
  }
}
