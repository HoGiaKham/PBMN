"use client"

import { useEffect, useState } from "react"
import { createProduct, updateProduct, getAllProductCategories, ProductCategory } from "@/features/products"
import { Product, CreateProductDto } from "@/features/products/types/product.types"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { FloatInputVi } from "@/components/common/form/NumberInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { showToast } from "@/components/common/ToastMessage"

type ProductFormModalProps = {
  product?: Product
  onClose: () => void
  onSuccess: () => void
}

export default function ProductFormModal({ product, onClose, onSuccess }: ProductFormModalProps) {
  const [name, setName] = useState(product?.name || "")
  const [quantity, setQuantity] = useState<number | null>(product?.quantity ?? 0)
  const [price, setPrice] = useState<number | null>(product?.price ?? null)
  const [taxName, setTaxName] = useState(product?.taxName || "")
  const [categoryId, setCategoryId] = useState<string | null>(product?.categoryId || null)
  const [isActive, setIsActive] = useState<boolean>(product?.isActive ?? true)
  const [unit, setUnit] = useState(product?.unit || "")
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const result = await getAllProductCategories({ page: 1, limit: 1000 })
        setCategories(result.data)
      } catch (error) {
        console.error("Error fetching categories:", error)
      }
    }
    fetchCategories()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const dto: CreateProductDto = {
        name,
        quantity: quantity ?? 0,
        price: price ?? 0,
        isActive,
        ...(taxName && { taxName }),
        ...(categoryId && { categoryId }),
        ...(unit && { unit }),
      }

      if (product) {
        await updateProduct(product.id, dto)
        showToast({
          status: "success",
          title: "Cập nhật sản phẩm thành công",
        })
      } else {
        await createProduct(dto)
        showToast({
          status: "success",
          title: "Tạo sản phẩm thành công",
        })
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: error?.message || (product ? "Cập nhật thất bại" : "Tạo thất bại"),
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-w-[600px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm"
              value={name}
              onChange={(v: string) => setName(v)}
              required
            />
          </div>

          <div className="mb-3">
            <DefaultSelectDropdown
              options={categories}
              value={categoryId}
              onChange={(cat) => setCategoryId(cat ? cat.id : null)}
              getLabel={(cat) => cat.name}
              getValue={(cat) => cat.id}
              label="Danh mục"
              placeholder="Chọn danh mục..."
              allowClear
              clearLabel="Không có danh mục"
            />
          </div>

          <div className="mb-3">
            <QuantityInputVi
              label="Số lượng"
              value={quantity}
              onChange={(v) => setQuantity(v)}
              placeholder="0"
            />
          </div>

          <div className="mb-3">
            <FloatInputVi
              label="Giá (VND)"
              value={price}
              onChange={(v) => setPrice(v)}
              placeholder="0"
              required
              right={<span className="text-slate-500">₫</span>}
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm theo thuế"
              value={taxName}
              onChange={(v: string) => setTaxName(v)}
              placeholder="Tùy chọn"
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Đơn vị"
              value={unit}
              onChange={(v: string) => setUnit(v)}
              placeholder="Ví dụ: Lít, Kg, Chai..."
            />
          </div>

          <div className="mb-5 flex items-center gap-3">
            <ToggleSwitch
              id="isActive"
              name="isActive"
              checked={isActive}
              onChange={(val: boolean) => setIsActive(val)}
              label="Trạng thái hoạt động"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose} disabled={loading}>
            Hủy
          </Button>
          <Button type="submit" className="px-6" disabled={loading}>
            {loading ? "Đang lưu..." : product ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}

