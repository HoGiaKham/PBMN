"use client"

import React, { useState, useCallback, useMemo } from "react"
import { useQuery, useMutation } from "@tanstack/react-query"
import {
  buildProductVariants,
  getProductVariants,
  updateProductVariant,
  deleteProductVariant,
} from "@/features/products/services/product-variant-service"
import type {
  ProductVariant,
  CreateProductVariantsDto,
  UpdateProductVariantDto,
} from "@/features/products/types/product-variant.types"
import type { Product } from "@/features/products/types/product.types"
import Button from "@/components/common/button/Button"
import { showToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import BuildVariantsForm from "./BuildVariantsForm"
import type { AttributeFormData } from "./AttributeForm"
import VariantsList from "./VariantsList"

interface ProductVariantsModalProps {
  product: Product
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export default function ProductVariantsModal({
  product,
  isOpen,
  onClose,
  onSuccess,
}: ProductVariantsModalProps) {
  const [isBuildingVariants, setIsBuildingVariants] = useState(false)
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null)

  // Form state for building variants
  const [attributes, setAttributes] = useState<AttributeFormData[]>([])
  const [basePrice, setBasePrice] = useState<number | null>(null)
  const [baseStock, setBaseStock] = useState<number | null>(0)
  const [baseIsActive, setBaseIsActive] = useState(true)

  // Fetch variants
  const {
    data: variants = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["product-variants", product.id],
    queryFn: () => getProductVariants(product.id),
    enabled: isOpen,
  })

  // Build variants mutation
  const buildVariantsMutation = useMutation({
    mutationFn: (dto: Omit<CreateProductVariantsDto, "productId">) =>
      buildProductVariants(product.id, dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Tạo biến thể thành công",
        content: "Các biến thể đã được tạo thành công",
      })
      setIsBuildingVariants(false)
      setAttributes([])
      setBasePrice(null)
      setBaseStock(0)
      refetch()
      onSuccess?.()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Tạo biến thể thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Update variant mutation
  const updateVariantMutation = useMutation({
    mutationFn: ({ variantId, dto }: { variantId: string; dto: UpdateProductVariantDto }) =>
      updateProductVariant(product.id, variantId, dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Cập nhật biến thể thành công",
      })
      setEditingVariantId(null)
      refetch()
      onSuccess?.()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Cập nhật biến thể thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Delete variant mutation
  const deleteVariantMutation = useMutation({
    mutationFn: (variantId: string) => deleteProductVariant(product.id, variantId),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Xóa biến thể thành công",
      })
      refetch()
      onSuccess?.()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa biến thể thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  const handleAddAttribute = useCallback(() => {
    setAttributes((prev) => [
      ...prev,
      {
        code: "",
        name: "",
        values: [{ value: "" }],
      },
    ])
  }, [])

  const handleBuildVariants = useCallback(() => {
    if (!basePrice || basePrice <= 0) {
      showToast({
        status: "failed",
        title: "Giá không hợp lệ",
        content: "Vui lòng nhập giá lớn hơn 0",
      })
      return
    }

    if (attributes.length === 0) {
      showToast({
        status: "failed",
        title: "Chưa có thuộc tính",
        content: "Vui lòng thêm ít nhất một thuộc tính",
      })
      return
    }

    for (const attr of attributes) {
      if (!attr.code || !attr.name) {
        showToast({
          status: "failed",
          title: "Thông tin thuộc tính không đầy đủ",
          content: "Vui lòng nhập đầy đủ code và name cho tất cả thuộc tính",
        })
        return
      }

      if (attr.values.length === 0 || attr.values.some((v) => !v.value)) {
        showToast({
          status: "failed",
          title: "Giá trị thuộc tính không đầy đủ",
          content: "Vui lòng nhập ít nhất một giá trị cho mỗi thuộc tính",
        })
        return
      }
    }

    buildVariantsMutation.mutate({
      attributes: attributes.map((attr, index) => ({
        code: attr.code,
        name: attr.name,
        sortOrder: index,
        values: attr.values.map((val: { value: string }, valIndex: number) => ({
          value: val.value,
          sortOrder: valIndex,
        })),
      })),
      price: basePrice,
      stock: baseStock || 0,
      isActive: baseIsActive,
    })
  }, [attributes, basePrice, baseStock, baseIsActive, buildVariantsMutation])

  const handleUpdateVariant = useCallback(
    (variant: ProductVariant, updates: UpdateProductVariantDto) => {
      updateVariantMutation.mutate({ variantId: variant.id, dto: updates })
    },
    [updateVariantMutation],
  )

  const handleDeleteVariant = useCallback(
    (variant: ProductVariant) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa biến thể "${variant.sku}"?`)) {
        return
      }
      deleteVariantMutation.mutate(variant.id)
    },
    [deleteVariantMutation],
  )

  const handleToggleBuildingVariants = useCallback(() => {
    setIsBuildingVariants((prev) => !prev)
  }, [])

  const handleCancelBuilding = useCallback(() => {
    setIsBuildingVariants(false)
  }, [])

  const handleEditVariant = useCallback((variantId: string) => {
    setEditingVariantId(variantId)
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingVariantId(null)
  }, [])

  const modalTitle = useMemo(
    () => `Quản lý biến thể sản phẩm - ${product.name}`,
    [product.name],
  )

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={modalTitle}>
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col">
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Build Variants Section */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">Tạo biến thể mới</h3>
              <Button
                variant={isBuildingVariants ? "outline" : "primary"}
                onClick={handleToggleBuildingVariants}
              >
                {isBuildingVariants ? "Hủy" : "Tạo biến thể"}
              </Button>
            </div>

            {isBuildingVariants && (
              <BuildVariantsForm
                attributes={attributes}
                basePrice={basePrice}
                baseStock={baseStock}
                baseIsActive={baseIsActive}
                isPending={buildVariantsMutation.isPending}
                onAttributesChange={setAttributes}
                onBasePriceChange={setBasePrice}
                onBaseStockChange={setBaseStock}
                onBaseIsActiveChange={setBaseIsActive}
                onAddAttribute={handleAddAttribute}
                onBuild={handleBuildVariants}
                onCancel={handleCancelBuilding}
              />
            )}
          </div>

          {/* Variants List */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Danh sách biến thể ({variants.length})
            </h3>
            <VariantsList
              variants={variants}
              isLoading={isLoading}
              editingVariantId={editingVariantId}
              isUpdating={updateVariantMutation.isPending}
              onEdit={handleEditVariant}
              onCancelEdit={handleCancelEdit}
              onUpdate={handleUpdateVariant}
              onDelete={handleDeleteVariant}
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
