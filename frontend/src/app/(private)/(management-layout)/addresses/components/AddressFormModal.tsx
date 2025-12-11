"use client"

import { useEffect, useState } from "react"
import {
  createProvince,
  updateProvince,
  createDistrict,
  updateDistrict,
  createWard,
  updateWard,
  getAllProvinces,
  getAllDistricts,
} from "@/features/address"
import type {
  Province,
  District,
  Ward,
  CreateProvinceDto,
  UpdateProvinceDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateWardDto,
  UpdateWardDto,
} from "@/features/address"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"

type AddressTabType = "provinces" | "districts" | "wards"

type AddressFormModalProps = {
  item?: Province | District | Ward
  type: AddressTabType
  onClose: () => void
  onSuccess: () => void
  selectedProvinceId?: string | null
  selectedDistrictId?: string | null
}

export default function AddressFormModal({
  item,
  type,
  onClose,
  onSuccess,
  selectedProvinceId,
  selectedDistrictId,
}: AddressFormModalProps) {
  const [name, setName] = useState(item?.name || "")
  const [code, setCode] = useState(item?.code || "")
  const [provinceId, setProvinceId] = useState<string | null>(
    (item as District)?.provinceId || selectedProvinceId || null,
  )
  const [districtId, setDistrictId] = useState<string | null>(
    (item as Ward)?.districtId || selectedDistrictId || null,
  )
  const [provinces, setProvinces] = useState<Province[]>([])
  const [districts, setDistricts] = useState<District[]>([])
  const [loading, setLoading] = useState(false)

  // Fetch provinces for district/ward forms
  useEffect(() => {
    if (type === "districts" || type === "wards") {
      const fetchProvinces = async () => {
        try {
          const result = await getAllProvinces()
          setProvinces(result)
        } catch (error) {
          console.error("Error fetching provinces:", error)
        }
      }
      fetchProvinces()
    }
  }, [type])

  // Fetch districts for ward form
  useEffect(() => {
    if (type === "wards" && provinceId) {
      const fetchDistricts = async () => {
        try {
          const result = await getAllDistricts(provinceId)
          setDistricts(result)
        } catch (error) {
          console.error("Error fetching districts:", error)
        }
      }
      fetchDistricts()
    } else {
      setDistricts([])
      if (type === "wards" && !provinceId) {
        setDistrictId(null)
      }
    }
  }, [type, provinceId])

  // Update districtId when provinceId changes and item is not set
  useEffect(() => {
    if (type === "wards" && !item && provinceId) {
      // If no item, reset districtId when province changes
      // But keep it if it's still valid
      const validDistrict = districts.find(
        (d) => d.id === districtId && d.provinceId === provinceId,
      )
      if (!validDistrict) {
        setDistrictId(null)
      }
    }
  }, [type, provinceId, districts, districtId, item])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (type === "provinces") {
        if (item) {
          const dto: UpdateProvinceDto = {
            name,
            code,
          }
          await updateProvince(item.id, dto)
          showToast({
            status: "success",
            title: "Cập nhật tỉnh/thành thành công",
          })
        } else {
          const dto: CreateProvinceDto = {
            name,
            code,
          }
          await createProvince(dto)
          showToast({
            status: "success",
            title: "Tạo tỉnh/thành thành công",
          })
        }
      } else if (type === "districts") {
        if (!provinceId) {
          showToast({
            status: "failed",
            title: "Vui lòng chọn tỉnh/thành",
          })
          setLoading(false)
          return
        }
        if (item) {
          const dto: UpdateDistrictDto = {
            name,
            code,
            provinceId,
          }
          await updateDistrict(item.id, dto)
          showToast({
            status: "success",
            title: "Cập nhật quận/huyện thành công",
          })
        } else {
          const dto: CreateDistrictDto = {
            name,
            code,
            provinceId,
          }
          await createDistrict(dto)
          showToast({
            status: "success",
            title: "Tạo quận/huyện thành công",
          })
        }
      } else if (type === "wards") {
        if (!districtId) {
          showToast({
            status: "failed",
            title: "Vui lòng chọn quận/huyện",
          })
          setLoading(false)
          return
        }
        if (item) {
          const dto: UpdateWardDto = {
            name,
            code,
            districtId,
          }
          await updateWard(item.id, dto)
          showToast({
            status: "success",
            title: "Cập nhật phường/xã thành công",
          })
        } else {
          const dto: CreateWardDto = {
            name,
            code,
            districtId,
          }
          await createWard(dto)
          showToast({
            status: "success",
            title: "Tạo phường/xã thành công",
          })
        }
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: error?.message || (item ? "Cập nhật thất bại" : "Tạo thất bại"),
      })
    } finally {
      setLoading(false)
    }
  }

  const getTitle = () => {
    if (type === "provinces") return "Tỉnh/Thành phố"
    if (type === "districts") return "Quận/Huyện"
    return "Phường/Xã"
  }

  return (
    <div className="min-w-[600px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label={`Tên ${getTitle()}`}
              value={name}
              onChange={(v: string) => setName(v)}
              required
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Mã"
              value={code}
              onChange={(v: string) => setCode(v)}
              placeholder="Mã địa chỉ (tùy chọn)"
            />
          </div>

          {type === "districts" && (
            <div className="mb-3">
              <DefaultSelectDropdown
                options={provinces}
                value={provinceId ? provinces.find((p) => p.id === provinceId) || null : null}
                onChange={(province) => setProvinceId(province ? province.id : null)}
                getLabel={(province) => province.name}
                getValue={(province) => province.id}
                label="Tỉnh/Thành phố"
                placeholder="Chọn tỉnh/thành..."
              />
            </div>
          )}

          {type === "wards" && (
            <>
              <div className="mb-3">
                <DefaultSelectDropdown
                  options={provinces}
                  value={provinceId ? provinces.find((p) => p.id === provinceId) || null : null}
                  onChange={(province) => {
                    setProvinceId(province ? province.id : null)
                    setDistrictId(null)
                  }}
                  getLabel={(province) => province.name}
                  getValue={(province) => province.id}
                  label="Tỉnh/Thành phố"
                  placeholder="Chọn tỉnh/thành..."
                />
              </div>
              <div className="mb-3">
                <DefaultSelectDropdown
                  options={districts}
                  value={districtId ? districts.find((d) => d.id === districtId) || null : null}
                  onChange={(district) => setDistrictId(district ? district.id : null)}
                  getLabel={(district) => district.name}
                  getValue={(district) => district.id}
                  label="Quận/Huyện"
                  placeholder="Chọn quận/huyện..."
                  disabled={!provinceId}
                />
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button
            type="button"
            variant="secondary"
            className="px-6"
            onClick={onClose}
            disabled={loading}
          >
            Hủy
          </Button>
          <Button type="submit" className="px-6" disabled={loading}>
            {loading ? "Đang lưu..." : item ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
