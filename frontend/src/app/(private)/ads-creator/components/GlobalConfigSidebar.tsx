"use client"

import { BaseTextarea, BaseTextInput } from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import { useEffect, useState } from "react"
import Modal from "@/components/common/modal/Modal"
import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import { FacebookAdset } from "@/features/facebook/types"
import Button from "@/components/common/button/Button"
import { AdCreatorGlobalConfig } from "@/features/marketing/ads-creator/dto"

interface GlobalConfigSidebarProps {
  globalConfig: AdCreatorGlobalConfig
  setGlobalConfig: React.Dispatch<React.SetStateAction<AdCreatorGlobalConfig>>
  templates: TemplateCampaign[]
  pageWelcomeMessages: PageWelcomeMessage[]
}

export default function GlobalConfigSidebar({
  globalConfig,
  setGlobalConfig,
  templates,
  pageWelcomeMessages,
}: GlobalConfigSidebarProps) {
  const [selectedTemplateCampaign, setSelectedTemplateCampaign] = useState<TemplateCampaign | null>(
    globalConfig.templateCampaign ?? null,
  )
  const [selectedPageWelcomeMessage, setSelectedPageWelcomeMessage] =
    useState<PageWelcomeMessage | null>(globalConfig.pageWelcomeMessage ?? null)
  const [openModal, setOpenModal] = useState(false)

  // local states cho modal
  const [localTitle, setLocalTitle] = useState(globalConfig.title ?? "")
  const [localDescription, setLocalDescription] = useState(globalConfig.linkDescription ?? "")
  const [localMessage, setLocalMessage] = useState(globalConfig.message ?? "")
  const [localTimeStart, setLocalTimeStart] = useState<Date | undefined>(globalConfig.timeStart)
  const [adset, setAdset] = useState<FacebookAdset>({
    targeting: {
      geo_locations: {
        countries: ["VN"]
      }
    }
  })

  const handleApply = () => {
    setGlobalConfig((prev) => ({
      ...prev,
      title: localTitle,
      linkDescription: localDescription,
      message: localMessage,
      timeStart: localTimeStart,
      templateCampaign: selectedTemplateCampaign ?? undefined,
      pageWelcomeMessage: selectedPageWelcomeMessage ?? undefined,
    }))
    setOpenModal(false)
  }

  useEffect(() => {

  }, [])

  return (
    <div className="relative w-[400px] h-screen-minus-header">
      <div className="fixed bottom-0 w-[400px] h-screen-minus-header bg-white border-l border-line">
        <div className="w-full h-full space-y-3 p-content">
          <h3 className="font-bold">Cấu hình chung</h3>
          <DefaultSelectDropdown
            label="Mẫu chiến dịch"
            options={templates}
            value={selectedTemplateCampaign}
            onChange={(data) => {
              setSelectedTemplateCampaign(data)
              setGlobalConfig(prev => ({ ...prev, templateCampaign: data }))
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />
          <DefaultSelectDropdown
            label="Tin nhắn mẫu"
            options={pageWelcomeMessages}
            value={selectedPageWelcomeMessage}
            onChange={(data) => {
              setSelectedPageWelcomeMessage(data)
              setGlobalConfig(prev => ({ ...prev, pageWelcomeMessage: data }))
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />

          <div className="flex items-center justify-center">
            <Button variant="primary" type="button" onClick={() => setOpenModal(true)}>
              Mở cấu hình chi tiết
            </Button>
          </div>

          <Modal isOpen={openModal} onClose={() => setOpenModal(false)} title="Cấu hình chung">
            <div className="p-4 w-[65vw] h-[70vh] overflow-auto custom-scrollbar space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <BaseTextInput label="Tiêu đề" value={localTitle} onChange={setLocalTitle} />
                <BaseTextInput label="Mô tả" value={localDescription} onChange={setLocalDescription} />
                <DateTimePicker
                  label="Thời gian chạy"
                  value={globalConfig.timeStart}
                  defaultValue={localTimeStart}
                  onChange={(value) => setLocalTimeStart(value ?? undefined)}
                />
              </div>
              <div className="grid grid-cols-[2fr_1fr] gap-3">
                <BaseTextarea label="Nội dung" value={localMessage} onChange={setLocalMessage} />
              </div>
              <div className="grid grid-cols-[2fr_1fr] gap-3">
                <FacebookGeoLocationComponent
                  adset={adset}
                  onChangeAdset={(value) => {
                    setAdset(prev => ({
                      ...prev,
                      ...value
                    }))
                  }}
                />
              </div>
            </div>
            <div className="flex p-4 border-t border-line justify-end">
              <Button variant="secondary" type="button" onClick={handleApply}>
                Áp dụng thay đổi
              </Button>
            </div>
          </Modal>
        </div>
      </div>
    </div>
  )
}
