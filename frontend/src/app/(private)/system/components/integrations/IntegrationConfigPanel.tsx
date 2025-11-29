"use client"

import { useMemo, useState } from "react"
import { IntegrationOption } from "./types"
import {
  type IntegrationConfig,
  type CreateIntegrationConfigDto,
  type UpdateIntegrationConfigDto,
  fetchProviderConfig,
} from "@/features/integration-config/services/integration-config.service"
import Modal from "@/components/common/modal/Modal"
import { IntegrationProvider, getIntegrationType } from "@/lib/shared/enums/integration.enums"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { LuTrash2, LuCopy } from "react-icons/lu"

interface IntegrationConfigPanelProps {
  integration: IntegrationOption
  configs: IntegrationConfig[]
  isLoading: boolean
  onCreate: (dto: CreateIntegrationConfigDto) => Promise<void>
  onUpdate: (id: string, dto: UpdateIntegrationConfigDto) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onToggleConfig: (config: IntegrationConfig, isActive: boolean) => Promise<void>
}

type ModalMode = "create" | "edit"

export default function IntegrationConfigPanel({
  integration,
  configs,
  isLoading,
  onCreate,
  onUpdate,
  onDelete,
  onToggleConfig,
}: IntegrationConfigPanelProps) {
  const providerConfigs = useMemo(
    () => configs.filter((config) => config.provider === integration.provider),
    [configs, integration.provider],
  )

  const [modalMode, setModalMode] = useState<ModalMode>("create")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedConfig, setSelectedConfig] = useState<IntegrationConfig | null>(null)
  const [formValues, setFormValues] = useState({
    name: integration.name,
    token: "",
    partnerCode: "",
    shopIds: [] as string[],
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isFetchingShops, setIsFetchingShops] = useState(false)
  const [ghnShops, setGhnShops] = useState<Array<{ id: string; name: string; phone?: string; address?: string }>>([])

  const openCreateModal = () => {
    setModalMode("create")
    setSelectedConfig(null)
    setFormValues({
      name: integration.name,
      token: "",
      partnerCode: "",
      shopIds: [],
    })
    setGhnShops([])
    setIsModalOpen(true)
  }

  const openEditModal = (config: IntegrationConfig) => {
    setModalMode("edit")
    setSelectedConfig(config)
    setFormValues({
      name: config.name,
      token: config.config.token || "",
      partnerCode: config.config.partnerCode || config.config.clientSource || "",
      shopIds: Array.isArray(config.config.shopIds) ? config.config.shopIds : [],
    })
    setGhnShops([])
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setIsSubmitting(false)
  }

  const updateFormValues = (values: Partial<typeof formValues>) => {
    setFormValues((prev) => ({ ...prev, ...values }))
  }

  const handleSave = async () => {
    if (!formValues.token) {
      alert("Vui lòng nhập token hợp lệ")
      return
    }
    setIsSubmitting(true)
    try {
      const configPayload: Record<string, any> = {
        token: formValues.token,
      }

      if (integration.provider === IntegrationProvider.GHN) {
        configPayload.shopIds = formValues.shopIds
      } else if (integration.provider === IntegrationProvider.GHTK) {
        configPayload.partnerCode = formValues.partnerCode
      }

      if (modalMode === "edit" && selectedConfig) {
        await onUpdate(selectedConfig.id, {
          name: formValues.name,
          config: {
            ...selectedConfig.config,
            ...configPayload,
          },
        })
      } else {
        await onCreate({
          provider: integration.provider,
          type: getIntegrationType(integration.provider),
          name: formValues.name,
          config: configPayload,
          isActive: true,
        })
      }
      closeModal()
    } catch (error) {
      console.error(error)
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (config: IntegrationConfig) => {
    if (!confirm(`Xóa cấu hình ${config.name}?`)) return
    await onDelete(config.id)
  }

  const handleFetchGhnShops = async () => {
    if (integration.provider !== IntegrationProvider.GHN) return
    if (!formValues.token) {
      alert("Vui lòng nhập token GHN trước")
      return
    }
    setIsFetchingShops(true)
    try {
      const response = await fetchProviderConfig(IntegrationProvider.GHN, formValues.token)
      if (response?.shops) {
        setGhnShops(response.shops)
      } else {
        setGhnShops([])
      }
    } catch (error: any) {
      alert(error?.message || "Không thể lấy danh sách shop GHN")
    } finally {
      setIsFetchingShops(false)
    }
  }

  const toggleShopSelection = (shopId: string, checked: boolean) => {
    updateFormValues({
      shopIds: checked
        ? Array.from(new Set([...formValues.shopIds, shopId]))
        : formValues.shopIds.filter((id) => id !== shopId),
    })
  }

  const renderProviderSpecificFields = () => {
    if (integration.provider === IntegrationProvider.GHN) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-md border border-line px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-primary/40 disabled:opacity-60"
              onClick={handleFetchGhnShops}
              disabled={isFetchingShops || !formValues.token}
            >
              {isFetchingShops ? "Đang tải danh sách shop..." : "Lấy danh sách shop"}
            </button>
            {formValues.shopIds.length > 0 && (
              <span className="text-xs text-slate-500">
                Đã chọn {formValues.shopIds.length} shop
              </span>
            )}
          </div>
          {ghnShops.length > 0 ? (
            <div className="max-h-48 overflow-auto rounded border border-dashed border-line p-2 space-y-2">
              {ghnShops.map((shop) => (
                <label key={shop.id} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
                    checked={formValues.shopIds.includes(shop.id)}
                    onChange={(event) => toggleShopSelection(shop.id, event.target.checked)}
                  />
                  <div>
                    <p className="font-semibold">{shop.name}</p>
                    <p className="text-xs text-slate-500">
                      {shop.phone ? `${shop.phone} • ` : ""}
                      {shop.address}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              {isFetchingShops
                ? "Đang tải shop..."
                : "Chưa có danh sách shop. Vui lòng nhập token và bấm “Lấy danh sách shop”."}
            </p>
          )}
        </div>
      )
    }

    if (integration.provider === IntegrationProvider.GHTK) {
      return (
        <div className="space-y-1.5">
          <label className="text-xs font-medium uppercase tracking-wide text-gray-500">
            Mã khách hàng / Partner Code
          </label>
          <input
            value={formValues.partnerCode}
            onChange={(event) => updateFormValues({ partnerCode: event.target.value })}
            placeholder="Nhập mã khách hàng do GHTK cung cấp"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      )
    }

    return null
  }

  const handleCopyToken = async (config: IntegrationConfig) => {
    const token = config.config.token
    if (!token) {
      alert("Cấu hình chưa có token để sao chép")
      return
    }
    try {
      await navigator.clipboard.writeText(token)
    } catch (error) {
      console.error("Failed to copy token", error)
      alert("Không thể sao chép token")
    }
  }

  const renderConfigCard = (config: IntegrationConfig) => {
    const hasToken = typeof config.config.token === "string" && config.config.token.length > 0

    return (
      <div
        key={config.id}
        className="group rounded-md border border-line bg-slate-50 p-4 transition hover:border-primary/40 cursor-pointer h-40 flex flex-col justify-between"
        onClick={() => openEditModal(config)}
      >
        <div
          className="flex items-center justify-between"
          onClick={(event) => event.stopPropagation()}
        >
          <ToggleSwitch
            id={`config-toggle-${config.id}`}
            checked={config.isActive}
            onChange={(nextValue) => onToggleConfig(config, nextValue)}
          />
          <button
            type="button"
            className="rounded-full p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
            onClick={(event) => {
              event.stopPropagation()
              handleDelete(config)
            }}
            aria-label="Xóa cấu hình"
          >
            <LuTrash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-slate-900">{config.name}</p>
          <div className="flex items-center gap-2">
            <input
              type="password"
              readOnly
              value={hasToken ? "********" : ""}
              placeholder={hasToken ? "" : "Chưa có token"}
              className="flex-1 rounded-df border border-line px-3 py-2 text-sm outline-none bg-white cursor-pointer"
            />
            <button
              type="button"
              className="rounded-md border border-line px-2 py-1 text-xs font-medium text-slate-600 hover:border-primary hover:text-primary transition"
              onClick={(event) => {
                event.stopPropagation()
                handleCopyToken(config)
              }}
              disabled={!hasToken}
            >
              <span className="flex items-center gap-1">
                <LuCopy className="h-3.5 w-3.5" />
                Sao chép
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <p className="text-base font-semibold text-slate-900">Thiết lập {integration.name}</p>
        <p className="text-sm text-slate-500">
          Điền token để kích hoạt kết nối. Bạn có thể thêm nhiều tài khoản cho cùng một nhà cung cấp.
        </p>
      </header>

      <div className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-slate-500">Đang tải cấu hình...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {providerConfigs.map(renderConfigCard)}
            <button
              type="button"
              className="rounded-md border-2 border-dashed border-line text-[0.775rem] font-semibold text-slate-600 hover:border-primary hover:text-primary transition h-40 flex flex-col items-center justify-center text-center"
              onClick={openCreateModal}
            >
              Thêm cấu hình {integration.name}
            </button>
          </div>
        )}
      </div>

      <Modal
        title={
          modalMode === "edit"
            ? `Cập nhật ${integration.name}`
            : `Thêm cấu hình ${integration.name}`
        }
        isOpen={isModalOpen}
        onClose={closeModal}
      >
        <div className="w-[50vw] h-[50vh] space-y-4 p-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Tên hiển thị
            </label>
            <input
              value={formValues.name}
              onChange={(event) => updateFormValues({ name: event.target.value })}
              placeholder={integration.name}
              className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">Token *</label>
            <input
              value={formValues.token}
              onChange={(event) => updateFormValues({ token: event.target.value })}
              placeholder="Nhập token từ nhà cung cấp"
              className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {renderProviderSpecificFields()}

        </div>
        <div className="flex gap-2 p-4 border-t border-line">
          <button
            type="button"
            className="flex-1 rounded-[6px] bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
            onClick={handleSave}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang lưu..." : modalMode === "edit" ? "Cập nhật" : "Thêm mới"}
          </button>
          <button
            type="button"
            className="rounded-[6px] border border-line px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-primary/40"
            onClick={closeModal}
          >
            Hủy
          </button>
        </div>
      </Modal>
    </div>
  )
}

