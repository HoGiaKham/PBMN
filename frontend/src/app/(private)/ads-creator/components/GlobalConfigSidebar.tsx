"use client"

import Button from "@/components/common/button/Button"
import { FacebookGenderRadios } from "@/components/common/facebook-components/facebook-gender/FacebookGenderRadios"
import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import {
  BASE_LABEL_CLASS,
  BaseTextarea,
  BaseTextInput,
  CurrencyInputVi,
  QuantityInputVi,
} from "@/components/common/form"
import DateTimePicker from "@/components/common/form/DateTimePicker"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import Modal from "@/components/common/modal/Modal"
import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import {
  DEVICE_PLATFORM_OPTIONS,
  DevicePlatform,
  FacebookLocation,
  FacebookLocationType,
} from "@/features/facebook/types"
import { AdCreatorGlobalConfig } from "@/features/marketing/ads-creator/dto"
import { PageWelcomeMessage } from "@/features/marketing/facebook-page-welcome-message/types"
import { TemplateCampaign } from "@/features/marketing/template-campaign/types"
import clsx from "clsx"
import { useEffect, useState } from "react"
import { TempTemplateCampaign } from "../page"

interface GlobalConfigSidebarProps {
  batches: number[]
  globalConfig: AdCreatorGlobalConfig
  setBatchId: React.Dispatch<React.SetStateAction<number | undefined>>
  setGlobalConfig: React.Dispatch<React.SetStateAction<AdCreatorGlobalConfig>>
  setTempTemplateCampaign: React.Dispatch<React.SetStateAction<TempTemplateCampaign>>
  templates: TemplateCampaign[]
  pageWelcomeMessages: PageWelcomeMessage[]
  allowedChannels: AllowedChannelDto[]
}

export default function GlobalConfigSidebar({
  batches,
  setBatchId,
  globalConfig,
  setGlobalConfig,
  setTempTemplateCampaign,
  templates,
  pageWelcomeMessages,
  allowedChannels,
}: GlobalConfigSidebarProps) {
  const [selectedTemplateCampaign, setSelectedTemplateCampaign] = useState<TemplateCampaign | null>(
    globalConfig.templateCampaign ?? null,
  )
  const [selectedPageWelcomeMessage, setSelectedPageWelcomeMessage] =
    useState<PageWelcomeMessage | null>(globalConfig.pageWelcomeMessage ?? null)
  const [openModal, setOpenModal] = useState(false)

  // local states cho modal
  const [localAdChannel, setLocalAdChannel] = useState<AllowedChannelDto | null>(null)
  const [localTitle, setLocalTitle] = useState(globalConfig.title ?? "")
  const [localDescription, setLocalDescription] = useState(globalConfig.linkDescription ?? "")
  const [localMessage, setLocalMessage] = useState(globalConfig.message ?? "")
  const [localTimeStart, setLocalTimeStart] = useState<Date | undefined>(globalConfig.timeStart)
  const [genders, setGenders] = useState<number[]>([0])
  const [selectedDestination, setSelectedDestination] = useState<DevicePlatform | "all">("all")
  const [includedLocations, setIncludedLocations] = useState<FacebookLocation[]>([])
  const [excludedLocations, setExcludedLocations] = useState<FacebookLocation[]>([])

  const [enableRandomAge, setEnableRandomAge] = useState(globalConfig.enableRandomAge ?? false)
  const [ageMinFrom, setAgeMinFrom] = useState<number | undefined>(globalConfig.ageMinFrom)
  const [ageMinTo, setAgeMinTo] = useState<number | undefined>(globalConfig.ageMinTo)
  const [ageMaxFrom, setAgeMaxFrom] = useState<number | undefined>(globalConfig.ageMaxFrom)
  const [ageMaxTo, setAgeMaxTo] = useState<number | undefined>(globalConfig.ageMaxTo)
  const [enableRandomBudget, setEnableRandomBudget] = useState(
    globalConfig.enableRandomBudget ?? false,
  )
  const [budgetFrom, setBudgetFrom] = useState<number | undefined>(globalConfig.budgetFrom)
  const [budgetTo, setBudgetTo] = useState<number | undefined>(globalConfig.budgetTo)

  useEffect(() => {
    const adset = selectedTemplateCampaign?.config?.adset

    if (!adset) return
    const { targeting, daily_budget } = adset

    // budget
    if (daily_budget && Number(daily_budget)) {
      setBudgetFrom(Number(daily_budget))
      setBudgetTo(Number(daily_budget))
    }

    // targeting
    if (targeting) {
      const { age_max, age_min, genders, device_platforms, geo_locations, excluded_geo_locations } =
        targeting

      setAgeMaxFrom(age_max)
      setAgeMaxTo(age_max)
      setAgeMinFrom(age_min)
      setAgeMinTo(age_min)
      setGenders(genders ?? [0])
      setSelectedDestination(device_platforms?.[0] ?? "all")

      const included = [
        ...(geo_locations?.countries ?? []).map((c) => ({
          key: c,
          type: FacebookLocationType.COUNTRY,
          country_code: c,
          name: c,
        })),
        ...(geo_locations?.regions ?? []).map((r) => ({
          key: r.key,
          type: FacebookLocationType.REGION,
          name: r.name ?? r.key,
        })),
        ...(geo_locations?.cities ?? []).map((c) => ({
          key: c.key,
          type: FacebookLocationType.CITY,
          name: c.name ?? c.key,
        })),
      ]

      const excluded = [
        ...(excluded_geo_locations?.countries ?? []).map((c) => ({
          key: c,
          type: FacebookLocationType.COUNTRY,
          country_code: c,
          name: c,
        })),
        ...(excluded_geo_locations?.regions ?? []).map((r) => ({
          key: r.key,
          type: FacebookLocationType.REGION,
          name: r.name ?? r.key,
        })),
        ...(excluded_geo_locations?.cities ?? []).map((c) => ({
          key: c.key,
          type: FacebookLocationType.CITY,
          name: c.name ?? c.key,
        })),
      ]

      setIncludedLocations(included)
      setExcludedLocations(excluded)

      setTempTemplateCampaign({
        excludedLocations: excluded,
        includedLocations: included,
      })
    }

    handleApply()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTemplateCampaign])

  useEffect(() => {
    setTempTemplateCampaign({
      includedLocations,
      excludedLocations,
    })
  }, [setTempTemplateCampaign, includedLocations, excludedLocations])

  const handleApply = () => {
    setGlobalConfig((prev) => ({
      ...prev,
      title: localTitle,
      linkDescription: localDescription,
      message: localMessage,
      timeStart: localTimeStart,
      templateCampaign: selectedTemplateCampaign ?? undefined,
      pageWelcomeMessage: selectedPageWelcomeMessage ?? undefined,
      enableRandomAge,
      ageMinFrom: enableRandomAge ? ageMinFrom : undefined,
      ageMinTo: enableRandomAge ? ageMinTo : undefined,
      ageMaxFrom: enableRandomAge ? ageMaxFrom : undefined,
      ageMaxTo: enableRandomAge ? ageMaxTo : undefined,
      enableRandomBudget,
      budgetFrom: enableRandomBudget ? budgetFrom : undefined,
      budgetTo: enableRandomBudget ? budgetTo : undefined,
      genders: genders,
      devicePlatform: selectedDestination === "all" ? undefined : selectedDestination,
    }))
    setOpenModal(false)
  }

  return (
    <div className="relative w-[400px] h-screen-minus-header">
      <div className="fixed bottom-0 w-[400px] h-screen-minus-header bg-white border-l border-line z-[1]">
        <div className="w-full space-y-3 p-content">
          <h3 className="font-bold">Cấu hình chung</h3>
          <DefaultSelectDropdown
            label="Mẫu chiến dịch"
            options={templates}
            value={selectedTemplateCampaign}
            onChange={(data) => {
              setSelectedTemplateCampaign(data)
              setGlobalConfig((prev) => ({ ...prev, templateCampaign: data }))
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />
          <DefaultSelectDropdown
            options={allowedChannels}
            value={localAdChannel}
            onChange={(data) => {
              setLocalAdChannel(data)
              setGlobalConfig((prev) => ({ ...prev, pageId: data.channel.providerId }))
            }}
            label="Trang Facebook"
            getLabel={(opt) =>
              opt.accountChannel.businessName
                ? `${opt.channel.providerName} • ${opt.accountChannel.businessName}`
                : opt.channel.providerName
            }
            getValue={(opt) => opt}
            closeAfterSelect
          />
          <DefaultSelectDropdown
            label="Tin nhắn mẫu"
            options={pageWelcomeMessages}
            value={selectedPageWelcomeMessage}
            onChange={(data) => {
              setSelectedPageWelcomeMessage(data)
              setGlobalConfig((prev) => ({ ...prev, pageWelcomeMessage: data }))
            }}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt}
          />

          <div className="flex items-center justify-center">
            <Button
              variant="primary"
              type="button"
              onClick={() => setOpenModal(true)}
              disabled={!selectedTemplateCampaign}
            >
              Mở cấu hình chi tiết
            </Button>
          </div>
          <Modal isOpen={openModal} onClose={handleApply} title="Cấu hình chung">
            <div className="px-4 w-[70vw] h-[80vh] overflow-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-0 h-full">
                {/* Col 1 */}
                <div className="py-4 col-span-1 space-y-4 pr-4">
                  <div className="col-span-1">
                    <BaseTextInput label="Tiêu đề" value={localTitle} onChange={setLocalTitle} />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-3">
                      <BaseTextarea
                        label="Mô tả"
                        rows={3}
                        value={localDescription}
                        onChange={setLocalDescription}
                      />
                    </div>
                    <div className="col-span-3">
                      <BaseTextarea
                        label="Văn bản chính"
                        value={localMessage}
                        onChange={setLocalMessage}
                        rows={3}
                      />
                    </div>
                  </div>
                  <div>
                    <div className={clsx(BASE_LABEL_CLASS, "mb-1")}>Thiết bị</div>
                    <SelectDropdown<DevicePlatform | "all">
                      label="Thiết bị"
                      options={DEVICE_PLATFORM_OPTIONS}
                      value={selectedDestination}
                      onChange={(value) => setSelectedDestination(value)}
                      placeholder="Chọn loại thiết bị"
                    />
                  </div>
                  <DateTimePicker
                    label="Thời gian chạy"
                    value={globalConfig.timeStart}
                    defaultValue={localTimeStart}
                    onChange={(value) => setLocalTimeStart(value ?? undefined)}
                  />
                  <FacebookGenderRadios
                    value={{ genders: genders }}
                    onChange={(value) => {
                      setGenders(value.genders)
                    }}
                  />
                </div>

                {/* Col 2 */}
                <div className="py-4 col-span-1 space-y-5 pl-4 border-l border-line h-full">
                  {/* Giới hạn độ tuổi */}
                  <div className="space-y-4">
                    <ToggleSwitch
                      label="Cấu hình độ tuổi ngẫu nhiên"
                      checked={enableRandomAge}
                      onChange={(checked) => setEnableRandomAge(checked)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <QuantityInputVi
                        label="Độ tuổi nhỏ nhất từ"
                        min={13}
                        max={65}
                        value={ageMinFrom ?? null}
                        onChange={(val) => setAgeMinFrom(Number(val))}
                        disabled={!enableRandomAge}
                      />
                      <QuantityInputVi
                        label="Độ tuổi nhỏ nhất đến"
                        min={13}
                        max={65}
                        value={ageMinTo ?? null}
                        onChange={(val) => setAgeMinTo(Number(val))}
                        disabled={!enableRandomAge}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <QuantityInputVi
                        label="Độ tuổi lớn nhất từ"
                        min={13}
                        max={65}
                        value={ageMaxFrom ?? null}
                        onChange={(val) => setAgeMaxFrom(Number(val))}
                        disabled={!enableRandomAge}
                      />
                      <QuantityInputVi
                        label="Độ tuổi lớn nhất đến"
                        min={13}
                        max={65}
                        value={ageMaxTo ?? null}
                        onChange={(val) => setAgeMaxTo(Number(val))}
                        disabled={!enableRandomAge}
                      />
                    </div>
                  </div>

                  {/* Random Budget */}
                  <div className="space-y-4">
                    <ToggleSwitch
                      label="Cấu hình ngân sách ngẫu nhiên"
                      checked={enableRandomBudget}
                      onChange={(checked) => setEnableRandomBudget(checked)}
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <CurrencyInputVi
                        label="Ngân sách thấp nhất"
                        value={budgetFrom ?? 0}
                        onChange={(val) => setBudgetFrom(Number(val))}
                        disabled={!enableRandomBudget}
                      />
                      <CurrencyInputVi
                        label="Ngân sách cao nhất"
                        value={budgetTo ?? 0}
                        onChange={(val) => setBudgetTo(Number(val))}
                        disabled={!enableRandomBudget}
                      />
                    </div>
                  </div>

                  {/* Vị trí quảng cáo */}
                  <FacebookGeoLocationComponent
                    includedLocations={includedLocations}
                    excludedLocations={excludedLocations}
                    onChangeLocations={({ include, exclude }) => {
                      setIncludedLocations(include)
                      setExcludedLocations(exclude)
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex p-4 border-t border-line justify-end gap-2">
              <Button variant="secondary" type="button" onClick={handleApply}>
                Đóng
              </Button>
            </div>
          </Modal>
        </div>
        {batches.length > 0 && (
          <div className="p-content border-t border-line">
            <div className="text-[0.9rem] font-semibold mb-2">Lịch sử xử lý</div>
            <div className="grid grid-cols-2 gap-2">
              {batches.map((batch) => (
                <button
                  key={batch}
                  onClick={() => setBatchId(batch)}
                  className="hover:border-primary transition-colors flex justify-center items-center text-[0.8rem] font-semibold text-slate-700 border border-line px-2 py-2 rounded"
                >
                  Yêu cầu đăng quảng cáo
                  <br /> #{batch}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
