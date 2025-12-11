"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import {
  LuMapPin as MapPin,
  LuRotateCcw as RotateCcw,
  LuCirclePlus as CirclePlus,
} from "react-icons/lu"
import clsx from "clsx"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { AddressType, getAddressMappingsPaginated } from "@/features/address"
import type { FindMappingsParams } from "@/features/address"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import ProviderMappingsTab from "./components/ProviderMappingsTab"
import ProvincesTab from "./components/ProvincesTab"
import DistrictsTab from "./components/DistrictsTab"
import WardsTab from "./components/WardsTab"

type AddressTabType = "provinces" | "districts" | "wards" | "mappings"

export default function AddressesPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setHeaderSectionPage } = useManagementLayoutState()

  // Read from URL params
  const activeTab = (searchParams.get("tab") as AddressTabType) || "provinces"
  const page = parseInt(searchParams.get("page") || "1", 10)
  const search = searchParams.get("search") || ""
  const provinceSearch = searchParams.get("provinceSearch") || ""
  const districtSearch = searchParams.get("districtSearch") || ""
  const provider = searchParams.get("provider") as IntegrationProvider | null
  const addressType = searchParams.get("addressType") as AddressType | null
  const mappingPage = parseInt(searchParams.get("mappingPage") || "1", 10)
  const mappingSearch = searchParams.get("mappingSearch") || ""

  // Update URL params
  const updateParams = useCallback(
    (updates: Record<string, string | number | null>) => {
      const params = new URLSearchParams(searchParams.toString())

      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === 0) {
          params.delete(key)
        } else {
          params.set(key, String(value))
        }
      })

      router.push(`?${params.toString()}`, { scroll: false })
    },
    [router, searchParams],
  )

  const handleTabChange = useCallback(
    (tab: AddressTabType) => {
      const updates: Record<string, string | number | null> = {
        tab,
        page: 1,
        search: null,
      }

      if (tab === "provinces") {
        updates.provinceSearch = null
        updates.districtSearch = null
      } else if (tab === "districts") {
        updates.districtSearch = null
      } else if (tab === "mappings") {
        updates.mappingPage = 1
        updates.mappingSearch = null
        updates.provinceSearch = null
        updates.districtSearch = null
      }

      updateParams(updates)
    },
    [updateParams],
  )

  const handlePageChange = useCallback(
    (newPage: number) => {
      updateParams({ page: newPage })
    },
    [updateParams],
  )

  const handleNavigateToDistrictsWithName = useCallback(
    (provinceName: string) => {
      updateParams({
        tab: "districts",
        provinceSearch: provinceName,
        page: 1,
        search: null,
        districtSearch: null,
      })
    },
    [updateParams],
  )

  const handleNavigateToWards = useCallback(
    (districtId: string, districtName: string, provinceName?: string) => {
      const updates: Record<string, string | number | null> = {
        tab: "wards",
        districtSearch: districtName,
        page: 1,
        search: null,
      }
      if (provinceName) {
        updates.provinceSearch = provinceName
      }
      updateParams(updates)
    },
    [updateParams],
  )

  // Fetch mappings for mappings tab
  const {
    data: mappingsPaginated,
    isLoading: isMappingsLoading,
    refetch: refetchMappings,
  } = useQuery({
    queryKey: [
      "addresses",
      "mappings",
      "paginated",
      mappingPage,
      mappingSearch,
      provider,
      addressType,
    ],
    queryFn: () => {
      const params: FindMappingsParams = {
        page: mappingPage,
        limit: 20,
        search: mappingSearch || undefined,
        provider: provider || undefined,
        addressType: addressType || undefined,
      }
      return getAddressMappingsPaginated(params)
    },
    enabled: activeTab === "mappings",
    ...queryClientParams,
  })

  const [createTrigger, setCreateTrigger] = useState(0)

  const handleCreate = useCallback(() => {
    setCreateTrigger((prev) => prev + 1)
  }, [])

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý địa chỉ",
      subTitle: "Quản lý tỉnh/thành, quận/huyện, phường/xã",
      icon: <MapPin className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            if (activeTab === "mappings") {
              refetchMappings()
            }
            // Other tabs handle their own refetch
          },
        },
        {
          label:
            activeTab === "provinces"
              ? "Tạo tỉnh/thành"
              : activeTab === "districts"
                ? "Tạo quận/huyện"
                : activeTab === "wards"
                  ? "Tạo phường/xã"
                  : "",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
  }, [setHeaderSectionPage, activeTab, refetchMappings, handleCreate])

  return (
    <section>
      {/* Tabs */}
      <div className="pt-4 pb-3 border-b border-line bg-white px-content">
        <div className="flex gap-2 items-center flex-wrap">
          <button
            onClick={() => handleTabChange("provinces")}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              activeTab === "provinces"
                ? "bg-blue-800 text-white shadow shadow-blue-700/20 hover:bg-blue-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900",
            )}
          >
            <span className="align-middle">Tỉnh/Thành phố</span>
          </button>
          <button
            onClick={() => handleTabChange("districts")}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              activeTab === "districts"
                ? "bg-blue-800 text-white shadow shadow-blue-700/20 hover:bg-blue-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900",
            )}
          >
            <span className="align-middle">Quận/Huyện</span>
          </button>
          <button
            onClick={() => handleTabChange("wards")}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              activeTab === "wards"
                ? "bg-blue-800 text-white shadow shadow-blue-700/20 hover:bg-blue-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900",
            )}
          >
            <span className="align-middle">Phường/Xã</span>
          </button>
          <button
            onClick={() => handleTabChange("mappings")}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              activeTab === "mappings"
                ? "bg-blue-800 text-white shadow shadow-blue-700/20 hover:bg-blue-700"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900",
            )}
          >
            <span className="align-middle">Provider Mappings</span>
          </button>
        </div>
      </div>

      <div className="p-content">
        {activeTab === "provinces" && (
          <ProvincesTab
            page={page}
            search={search}
            onPageChange={handlePageChange}
            onSearchChange={(value) => updateParams({ search: value || null, page: 1 })}
            onNavigateToDistricts={(provinceId, provinceName) => {
              handleNavigateToDistrictsWithName(provinceName)
            }}
            createTrigger={activeTab === "provinces" ? createTrigger : 0}
          />
        )}
        {activeTab === "districts" && (
          <DistrictsTab
            page={page}
            search={search}
            provinceSearch={provinceSearch}
            onPageChange={handlePageChange}
            onSearchChange={(value) => updateParams({ search: value || null, page: 1 })}
            onProvinceSearchChange={(value) =>
              updateParams({ provinceSearch: value || null, page: 1 })
            }
            onNavigateToWards={handleNavigateToWards}
            createTrigger={activeTab === "districts" ? createTrigger : 0}
          />
        )}
        {activeTab === "wards" && (
          <WardsTab
            page={page}
            search={search}
            provinceSearch={provinceSearch}
            districtSearch={districtSearch}
            onPageChange={handlePageChange}
            onSearchChange={(value) => updateParams({ search: value || null, page: 1 })}
            onProvinceSearchChange={(value) =>
              updateParams({ provinceSearch: value || null, page: 1 })
            }
            onDistrictSearchChange={(value) =>
              updateParams({ districtSearch: value || null, page: 1 })
            }
            createTrigger={activeTab === "wards" ? createTrigger : 0}
          />
        )}
        {activeTab === "mappings" && (
          <>
            <div className="mb-3 flex gap-3 items-center flex-wrap">
              <DefaultSelectDropdown
                label="Provider"
                options={[
                  {
                    value: IntegrationProvider.GHN,
                    label: getProviderName(IntegrationProvider.GHN),
                  },
                  {
                    value: IntegrationProvider.GHTK,
                    label: getProviderName(IntegrationProvider.GHTK),
                  },
                  {
                    value: IntegrationProvider.VIETTEL_POST,
                    label: getProviderName(IntegrationProvider.VIETTEL_POST),
                  },
                  {
                    value: IntegrationProvider.MISA,
                    label: getProviderName(IntegrationProvider.MISA),
                  },
                ]}
                value={provider || null}
                onChange={(opt) => {
                  updateParams({ provider: opt ? opt.value : null, mappingPage: 1 })
                }}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                allowClear
                clearLabel="Tất cả"
                className="w-[200px]"
              />
              <DefaultSelectDropdown
                label="Loại địa chỉ"
                options={[
                  { value: AddressType.PROVINCE, label: "Tỉnh/Thành" },
                  { value: AddressType.DISTRICT, label: "Quận/Huyện" },
                  { value: AddressType.WARD, label: "Phường/Xã" },
                ]}
                value={addressType || null}
                onChange={(opt) => {
                  updateParams({ addressType: opt ? opt.value : null, mappingPage: 1 })
                }}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                allowClear
                clearLabel="Tất cả"
                className="w-[180px]"
              />
              <SearchInput
                className="w-[320px]"
                placeholder="Tìm kiếm mapping..."
                defaultValue={mappingSearch}
                onChange={(value) => {
                  updateParams({ mappingSearch: value || null, mappingPage: 1 })
                }}
                debounceDelay={300}
              />
            </div>
            <ProviderMappingsTab
              data={mappingsPaginated?.data || []}
              loading={isMappingsLoading}
              page={mappingPage}
              limit={mappingsPaginated?.limit || 20}
              totalItems={mappingsPaginated?.total || 0}
              onPageChange={(newPage) => updateParams({ mappingPage: newPage })}
              onEdit={(mapping) => {
                // Find the address item for this mapping
                // For now, just show a message
                alert(`Edit mapping for ${mapping.providerAddressId}`)
              }}
              onDelete={(mapping) => {
                if (confirm(`Bạn có chắc chắn muốn xóa mapping này?`)) {
                  // TODO: Implement delete mapping
                  alert(`Delete mapping for ${mapping.providerAddressId}`)
                }
              }}
            />
          </>
        )}
      </div>
    </section>
  )
}
