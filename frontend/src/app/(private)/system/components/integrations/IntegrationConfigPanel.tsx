"use client"

import { useMemo, useState } from "react"
import type { IntegrationOption } from "./types"
import Modal from "@/components/common/modal/Modal"
import { IntegrationProvider, getIntegrationType } from "@/lib/shared/enums/integration.enums"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { LuTrash2, LuCopy } from "react-icons/lu"
import type {
  CreateIntegrationConfigDto,
  IntegrationConfig,
  UpdateIntegrationConfigDto,
} from "@/features/integration-config"
import { showErrorToast } from "@/components/common/ToastMessage"
import IntegrationMisa from "./IntegrationMisa"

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
  const [formValues, setFormValues] = useState<{
    name: string
    token?: string
    username?: string
    password?: string
    partnerCode?: string
    taxCode?: string
  }>({
    name: integration.name,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const openCreateModal = () => {
    setModalMode("create")
    setSelectedConfig(null)
    setFormValues({
      name: integration.name,
    })
    setIsModalOpen(true)
  }

  const openEditModal = (config: IntegrationConfig) => {
    setModalMode("edit")
    setSelectedConfig(config)
    setFormValues({
      name: config.name,
      token: config.config.token || "",
      username: config.config.username || "",
      password: config.config.password || "",
      partnerCode: config.config.partnerCode || "",
    })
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
    setIsSubmitting(true)

    try {
      const configPayload: Record<string, any> = {
        token: formValues.token,
      }

      if (integration.provider === IntegrationProvider.GHTK) {
        configPayload.partnerCode = formValues.partnerCode
      }

      if (integration.provider === IntegrationProvider.VIETTEL_POST) {
        configPayload.username = formValues.username
        configPayload.password = formValues.password
      }

      if (integration.provider === IntegrationProvider.MISA) {
        configPayload.username = formValues.username
        configPayload.password = formValues.password
        configPayload.taxCode = formValues.taxCode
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
    } catch (error: any) {
      showErrorToast({
        title: "Lỗi khi lưu cấu hình",
        content: (error?.message as unknown as string) || "Đã có lỗi xảy ra",
      })
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (config: IntegrationConfig) => {
    if (!confirm(`Xóa cấu hình ${config.name}?`)) return
    await onDelete(config.id)
  }

  const renderProviderSpecificFields = () => {
    if (integration.provider === IntegrationProvider.GHTK) {
      return (
        <>
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Token *
            </label>
            <input
              value={formValues.token}
              onChange={(event) => updateFormValues({ token: event.target.value })}
              placeholder="Nhập token từ nhà cung cấp"
              className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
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
        </>
      )
    }

    if (integration.provider === IntegrationProvider.VIETTEL_POST) {
      return (
        <>
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Username *
            </label>
          </div>
          <input
            value={formValues.username}
            onChange={(event) => updateFormValues({ username: event.target.value })}
            placeholder="Nhập username từ Viettel Post"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <div className="space-y-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Password *
            </label>
          </div>
          <input
            value={formValues.password}
            onChange={(event) => updateFormValues({ password: event.target.value })}
            placeholder="Nhập password từ Viettel Post"
            className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </>
      )
    }

    if (integration.provider === IntegrationProvider.MISA) {
      return <IntegrationMisa formValues={formValues} updateFormValues={updateFormValues} />
    }

    return (
      <div className="space-y-1.5">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Token *
        </label>
        <input
          value={formValues.token}
          onChange={(event) => updateFormValues({ token: event.target.value })}
          placeholder="Nhập token từ nhà cung cấp"
          className="w-full rounded-df border border-line px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>
    )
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

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <p className="text-base font-semibold text-slate-900">Thiết lập {integration.name}</p>
        <p className="text-sm text-slate-500">
          Điền token để kích hoạt kết nối. Bạn có thể thêm nhiều tài khoản cho cùng một nhà cung
          cấp.
        </p>
      </header>

      <div className="space-y-3">
        {isLoading ? (
          <p className="text-sm text-slate-500">Đang tải cấu hình...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {providerConfigs.map((config) => {
              const hasToken =
                typeof config.config.token === "string" && config.config.token.length > 0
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
            })}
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
