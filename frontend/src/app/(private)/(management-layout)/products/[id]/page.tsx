"use client"

import React, { useState, useCallback, useMemo } from "react"
import { useParams, useRouter } from "next/navigation"
import { useQuery, useMutation } from "@tanstack/react-query"
import {
  buildProductVariants,
  getProductVariants,
  updateProductVariant,
  deleteProductVariant,
} from "@/features/products/services/product-variant-service"
import {
  getProductAttributes,
  createProductAttribute,
  updateProductAttribute,
  deleteProductAttribute,
} from "@/features/products/services/product-attribute-service"
import { getProductById } from "@/features/products"
import type {
  ProductVariant,
  ProductAttribute,
  CreateProductVariantsDto,
  UpdateProductVariantDto,
  CreateProductAttributeDto,
  UpdateProductAttributeDto,
} from "@/features/products/types/product-variant.types"
import type { Product } from "@/features/products/types/product.types"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { queryClientParams } from "@/lib/server"
import { showToast } from "@/components/common/ToastMessage"
import ProductViewMode from "../../components/ProductViewMode"
import BuildVariantsForm from "../../components/BuildVariantsForm"
import VariantsList from "../../components/VariantsList"
import VariantItem from "../../components/VariantItem"
import Button from "@/components/common/button/Button"
import { LuPackage, LuPencilLine, LuSettings, LuLayers } from "react-icons/lu"
import type { AttributeFormData } from "../../components/AttributeForm"

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params.id as string
  const { setHeaderSectionPage } = useManagementLayoutState()

  const [isBuildingVariants, setIsBuildingVariants] = useState(false)
  const [editingVariantId, setEditingVariantId] = useState<string | null>(null)
  const [isCreatingAttribute, setIsCreatingAttribute] = useState(false)
  const [editingAttributeId, setEditingAttributeId] = useState<string | null>(null)

  // Form state for building variants
  const [attributes, setAttributes] = useState<AttributeFormData[]>([])
  const [basePrice, setBasePrice] = useState<number | null>(null)
  const [baseStock, setBaseStock] = useState<number | null>(0)
  const [baseIsActive, setBaseIsActive] = useState(true)

  // Fetch product
  const { data: product, isLoading: isLoadingProduct } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProductById(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

  // Fetch variants
  const {
    data: variants = [],
    isLoading: isLoadingVariants,
    refetch: refetchVariants,
  } = useQuery({
    queryKey: ["product-variants", productId],
    queryFn: () => getProductVariants(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

  // Fetch attributes
  const {
    data: productAttributes = [],
    isLoading: isLoadingAttributes,
    refetch: refetchAttributes,
  } = useQuery({
    queryKey: ["product-attributes", productId],
    queryFn: () => getProductAttributes(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

  // Build variants mutation
  const buildVariantsMutation = useMutation({
    mutationFn: (dto: Omit<CreateProductVariantsDto, "productId">) =>
      buildProductVariants(productId, dto),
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
      refetchVariants()
      refetchAttributes()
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
      updateProductVariant(productId, variantId, dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Cập nhật biến thể thành công",
      })
      setEditingVariantId(null)
      refetchVariants()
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
    mutationFn: (variantId: string) => deleteProductVariant(productId, variantId),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Xóa biến thể thành công",
      })
      refetchVariants()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa biến thể thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Create attribute mutation
  const createAttributeMutation = useMutation({
    mutationFn: (dto: CreateProductAttributeDto) => createProductAttribute(dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Tạo thuộc tính thành công",
      })
      setIsCreatingAttribute(false)
      refetchAttributes()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Tạo thuộc tính thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Update attribute mutation
  const updateAttributeMutation = useMutation({
    mutationFn: ({
      attributeId,
      dto,
    }: {
      attributeId: string
      dto: UpdateProductAttributeDto
    }) => updateProductAttribute(productId, attributeId, dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Cập nhật thuộc tính thành công",
      })
      setEditingAttributeId(null)
      refetchAttributes()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Cập nhật thuộc tính thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Delete attribute mutation
  const deleteAttributeMutation = useMutation({
    mutationFn: (attributeId: string) => deleteProductAttribute(productId, attributeId),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Xóa thuộc tính thành công",
      })
      refetchAttributes()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa thuộc tính thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  // Header actions
  const headerActions = useMemo(() => {
    if (!product) return []
    return [
      {
        label: "Chỉnh sửa",
        onClick: () => router.push(`/products/${productId}/edit`),
        icon: <LuPencilLine size={19} />,
      },
    ]
  }, [product, productId, router])

  useEffect(() => {
    if (product) {
      setHeaderSectionPage({
        title: product.name,
        subTitle: "Chi tiết sản phẩm",
        icon: <LuPackage className="text-primary" />,
        actions: headerActions,
      })
    }
  }, [setHeaderSectionPage, product, headerActions])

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
      if (!confirm(`Bạn có chắc chắn muốn xóa biến thể "${variant.name || variant.sku}"?`)) {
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

  if (isLoadingProduct) {
    return (
      <div className="p-content">
        <div className="text-center py-8">Đang tải...</div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="p-content">
        <div className="text-center py-8">Không tìm thấy sản phẩm</div>
      </div>
    )
  }

  return (
    <div className="p-content space-y-6">
      {/* Product Info */}
      <div className="bg-white rounded-lg border border-line p-6">
        <ProductViewMode
          product={product}
          onEdit={() => router.push(`/products/${productId}/edit`)}
          onClose={() => router.push("/products")}
        />
      </div>

      {/* Attributes Section */}
      <div className="bg-white rounded-lg border border-line p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <LuSettings size={20} />
            Thuộc tính ({productAttributes.length})
          </h2>
          <Button
            variant="primary"
            onClick={() => router.push(`/products/${productId}/attributes`)}
          >
            Quản lý thuộc tính
          </Button>
        </div>
        {isLoadingAttributes ? (
          <div className="text-center py-4">Đang tải...</div>
        ) : productAttributes.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            Chưa có thuộc tính. Vui lòng tạo thuộc tính để có thể tạo biến thể.
          </div>
        ) : (
          <div className="space-y-3">
            {productAttributes.map((attr) => (
              <div key={attr.id} className="border border-line rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {attr.name} ({attr.code})
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {attr.values?.map((val) => (
                        <span
                          key={val.id}
                          className="px-2 py-1 bg-slate-100 text-slate-700 rounded text-sm"
                        >
                          {val.value}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variants Section */}
      <div className="bg-white rounded-lg border border-line p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <LuLayers size={20} />
            Biến thể ({variants.length})
          </h2>
          <Button
            variant={isBuildingVariants ? "outline" : "primary"}
            onClick={handleToggleBuildingVariants}
          >
            {isBuildingVariants ? "Hủy" : "Tạo biến thể"}
          </Button>
        </div>

        {isBuildingVariants && (
          <div className="mb-6">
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
          </div>
        )}

        {isLoadingVariants ? (
          <div className="text-center py-4">Đang tải...</div>
        ) : variants.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            Chưa có biến thể. Hãy tạo biến thể từ các thuộc tính.
          </div>
        ) : (
          <div className="space-y-3">
            {variants.map((variant) => (
              <VariantItem
                key={variant.id}
                variant={variant}
                isEditing={editingVariantId === variant.id}
                onEdit={() => handleEditVariant(variant.id)}
                onCancelEdit={handleCancelEdit}
                onUpdate={(updates) => handleUpdateVariant(variant, updates)}
                onDelete={() => handleDeleteVariant(variant)}
                isUpdating={updateVariantMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

