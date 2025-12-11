"use client"

import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import type { CreateIntegrationConfigDto, IntegrationConfig } from "@/features/integration-config"
import {
  createIntegrationConfig,
  deleteIntegrationConfig,
  getIntegrationConfigs,
  toggleProviderIntegrations,
  updateIntegrationConfig,
} from "@/features/integration-config/services/integration-config.service"
import { IntegrationProvider, getIntegrationType } from "@/lib/shared/enums/integration.enums"
import Image from "next/image"
import { useCallback, useEffect, useMemo, useState } from "react"
import IntegrationConfigPanel from "./integrations/IntegrationConfigPanel"
import type { IntegrationOption } from "./integrations/types"

const integrationOptions: IntegrationOption[] = [
  {
    id: "ghn",
    name: "Giao Hàng Nhanh",
    initials: "GHN",
    logo: "/images/logo-ghn.png",
    description:
      "Đồng bộ trạng thái đơn giao hàng, in vận đơn trực tiếp và kiểm soát phí ship trong dashboard.",
    tags: ["Vận chuyển"],
    provider: IntegrationProvider.GHN,
  },
  {
    id: "ghtk",
    name: "Giao Hàng Tiết Kiệm",
    initials: "GHTK",
    logo: "/images/logo-ghtk.webp",
    description:
      "Kết nối tài khoản để nhận cập nhật thời gian thực, quản lý hoàn trả và soát đối soát COD.",
    tags: ["Vận chuyển"],
    provider: IntegrationProvider.GHTK,
  },
  {
    id: "viettel_post",
    name: "Viettel Post",
    initials: "VTP",
    logo: "/images/logo-viettel-post.webp",
    description:
      "Tự động tạo mã vận đơn, cấu hình điểm lấy hàng, token và thông tin người gửi chỉ một lần.",
    tags: ["Vận chuyển"],
    provider: IntegrationProvider.VIETTEL_POST,
  },
  {
    id: "spx",
    name: "Shopee Express",
    initials: "SPX",
    logo: "/images/logo-spx.jpeg",
    description:
      "Kết nối với Shopee Express để quản lý vận đơn, theo dõi trạng thái giao hàng và in mã vận đơn.",
    tags: ["Vận chuyển"],
    provider: IntegrationProvider.SPX,
  },
  {
    id: "misa",
    name: "MISA",
    initials: "MS",
    logo: "/images/logo-misa.png",
    description:
      "Đẩy chứng từ bán hàng sang MISA để kế toán cân đối tồn kho, doanh thu và công nợ.",
    tags: ["Kế toán"],
    provider: IntegrationProvider.MISA,
  },
]

type ProviderStatusMap = Partial<Record<IntegrationProvider, boolean>>

export default function IntegrationsTab() {
  const [activeIntegration, setActiveIntegration] = useState<IntegrationOption | null>(
    integrationOptions[0],
  )
  const [configs, setConfigs] = useState<IntegrationConfig[]>([])
  const [providerStatus, setProviderStatus] = useState<ProviderStatusMap>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isToggling, setIsToggling] = useState<ProviderStatusMap>({})

  const loadConfigs = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getIntegrationConfigs()
      setConfigs(data)
      setProviderStatus(buildProviderStatus(data))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadConfigs()
  }, [loadConfigs])

  const buildProviderStatus = (data: IntegrationConfig[]): ProviderStatusMap => {
    const map: ProviderStatusMap = {}
    for (const option of integrationOptions) {
      const configsByProvider = data.filter((item) => item.provider === option.provider)
      map[option.provider] = configsByProvider.some((item) => item.isActive)
    }
    return map
  }

  const handleProviderToggle = async (provider: IntegrationProvider, nextValue: boolean) => {
    setIsToggling((prev) => ({ ...prev, [provider]: true }))
    try {
      await toggleProviderIntegrations(provider, nextValue)
      setProviderStatus((prev) => ({ ...prev, [provider]: nextValue }))
      setConfigs((prev) =>
        prev.map((config) =>
          config.provider === provider ? { ...config, isActive: nextValue } : config,
        ),
      )
    } catch (error) {
      console.error("Failed to toggle provider", error)
    } finally {
      setIsToggling((prev) => ({ ...prev, [provider]: false }))
    }
  }

  const handleCreateConfig = async (dto: CreateIntegrationConfigDto) => {
    const created = await createIntegrationConfig({
      ...dto,
      type: dto.type || getIntegrationType(dto.provider),
    })
    setConfigs((prev) => [...prev, created])
    setProviderStatus((prev) => ({ ...prev, [created.provider]: created.isActive }))
  }

  const handleUpdateConfig = async (
    id: string,
    payload: { name?: string; config?: Record<string, any> },
  ) => {
    const updated = await updateIntegrationConfig(id, payload)
    setConfigs((prev) => prev.map((config) => (config.id === id ? updated : config)))
    setProviderStatus((prev) => ({ ...prev, [updated.provider]: updated.isActive }))
  }

  const handleDeleteConfig = async (id: string) => {
    await deleteIntegrationConfig(id)
    setConfigs((prev) => {
      const next = prev.filter((config) => config.id !== id)
      setProviderStatus(buildProviderStatus(next))
      return next
    })
  }

  const handleToggleConfig = async (config: IntegrationConfig, nextValue: boolean) => {
    const updated = await updateIntegrationConfig(config.id, { isActive: nextValue })
    setConfigs((prev) => prev.map((item) => (item.id === config.id ? updated : item)))
    setProviderStatus((prev) => ({ ...prev, [config.provider]: nextValue }))
  }

  const providerConfigs = useMemo(() => configs, [configs])

  return (
    <section className="space-y-4">
      <header className="space-y-2 pt-3 text-left">
        <p className="text-lg font-semibold text-slate-900">Kết nối ứng dụng bên ngoài</p>
        <p className="text-sm text-slate-500">
          Chọn nhà cung cấp để đồng bộ đơn hàng, vận hành và kế toán. Mỗi ứng dụng có thể cấu hình
          nhiều tài khoản khác nhau.
        </p>
      </header>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-fit grid gap-3 lg:grid-cols-2">
          {integrationOptions.map((integration) => {
            const isSelected = activeIntegration?.id === integration.id
            const isActive = providerStatus[integration.provider] ?? false
            return (
              <article
                key={integration.id}
                onClick={() => setActiveIntegration(integration)}
                className={`relative max-h-fit cursor-pointer rounded-md border bg-white p-3 transition ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/25"
                    : "border-line hover:border-primary/30"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-white border border-line overflow-hidden">
                    <Image
                      src={integration.logo}
                      alt={integration.name}
                      width={48}
                      height={48}
                      className="object-contain"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-base font-semibold text-slate-900 select-none">
                      {integration.name}
                    </p>
                    <p className="text-sm text-slate-500">{integration.description}</p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[0.725rem] text-slate-400 select-none">
                    {integration.tags.join("")}
                  </span>
                  <div
                    className="flex items-center gap-2 text-xs text-slate-600"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <ToggleSwitch
                      id={`provider-toggle-${integration.id}`}
                      checked={isActive}
                      disabled={isToggling[integration.provider]}
                      onChange={(nextValue) =>
                        handleProviderToggle(integration.provider, nextValue)
                      }
                    />
                  </div>
                </div>
              </article>
            )
          })}
        </div>

        <aside className="rounded-md border border-line bg-white p-4">
          {activeIntegration ? (
            <IntegrationConfigPanel
              integration={activeIntegration}
              configs={providerConfigs}
              isLoading={isLoading}
              onCreate={handleCreateConfig}
              onUpdate={handleUpdateConfig}
              onDelete={handleDeleteConfig}
              onToggleConfig={handleToggleConfig}
            />
          ) : (
            <div className="flex h-full flex-col justify-center gap-1 text-center text-sm text-slate-500">
              <p className="font-medium text-slate-700">Chọn ứng dụng để bắt đầu cấu hình</p>
              <p className="text-xs text-slate-400">
                Bạn có thể thêm nhiều tài khoản cho cùng một nhà cung cấp.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}
