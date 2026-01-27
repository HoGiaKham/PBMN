"use client"

import { useState } from "react"
import { createProductCategory, updateProductCategory } from "@/features/products"
import type {
  ProductCategory,
  CreateProductCategoryDto,
} from "@/features/products/types/product-category.types"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { showToast } from "@/components/common/ToastMessage"

type ProductCategoryFormModalProps = {
  productCategory?: ProductCategory
  onClose: () => void
  onSuccess: () => void
}

export default function ProductCategoryFormModal({
  productCategory,
  onClose,
  onSuccess,
}: ProductCategoryFormModalProps) {
  const [name, setName] = useState(productCategory?.name || "")
  const [description, setDescription] = useState(productCategory?.description || "")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const dto: CreateProductCategoryDto = {
        name,
        ...(description && { description }),
      }

      if (productCategory) {
        await updateProductCategory(productCategory.id, dto)
        showToast({
          status: "success",
          title: "Cập nhật danh mục sản phẩm thành công",
        })
      } else {
        await createProductCategory(dto)
        showToast({
          status: "success",
          title: "Tạo danh mục sản phẩm thành công",
        })
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: error?.message || (productCategory ? "Cập nhật thất bại" : "Tạo thất bại"),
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
              label="Tên danh mục"
              value={name}
              onChange={(v: string) => setName(v)}
              required
            />
          </div>

          <div className="mb-5">
            <BaseTextInput
              label="Mô tả"
              value={description}
              onChange={(v: string) => setDescription(v)}
              placeholder="Tùy chọn"
            />
          </div>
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
            {loading ? "Đang lưu..." : productCategory ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}
