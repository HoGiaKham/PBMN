"use client"

import React, { useState, useCallback, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  getProductAttributes,
  createProductAttribute,
  updateProductAttribute,
  deleteProductAttribute,
} from "@/features/products/services/product-attribute-service"
import { getProductById } from "@/features/products"
import type {
  ProductAttribute,
  CreateProductAttributeDto,
  UpdateProductAttributeDto,
} from "@/features/products/types/product-variant.types"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { showToast } from "@/components/common/ToastMessage"
import { LuPackage, LuPlus, LuPencilLine, LuTrash2, LuX, LuChevronLeft } from "react-icons/lu"
import clsx from "clsx"
import StatusBadge from "@/components/common/StatusBadge"

export default function ProductAttributesPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params.id as string
  const { setHeaderSectionPage } = useManagementLayoutState()
  const queryClient = useQueryClient()
  const [isCreating, setIsCreating] = useState(false)
  const [editingAttributeId, setEditingAttributeId] = useState<string | null>(null)

  // Fetch product
  const { data: product } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProductById(productId),
    enabled: !!productId,
  })

  // Fetch attributes
  const {
    data: attributes = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["product-attributes", productId],
    queryFn: () => getProductAttributes(productId),
    enabled: !!productId,
  })

  // Create attribute mutation
  const createMutation = useMutation({
    mutationFn: (dto: CreateProductAttributeDto) => createProductAttribute(dto),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Tạo thuộc tính thành công",
      })
      setIsCreating(false)
      refetch()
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
  const updateMutation = useMutation({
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
      refetch()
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
  const deleteMutation = useMutation({
    mutationFn: (attributeId: string) => deleteProductAttribute(productId, attributeId),
    onSuccess: () => {
      showToast({
        status: "success",
        title: "Xóa thuộc tính thành công",
      })
      refetch()
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa thuộc tính thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý thuộc tính sản phẩm",
      subTitle: product?.name || "Đang tải...",
      icon: <LuPackage className="text-primary" />,
      actions: [
        {
          icon: <LuChevronLeft size={16} />,
          variant: "outline",
          label: "Quay lại",
          onClick: () => router.push("/products"),
        },
      ],
    })
  }, [setHeaderSectionPage, product, router])

  const handleDelete = useCallback(
    (attribute: ProductAttribute) => {
      if (
        !confirm(
          `Bạn có chắc chắn muốn xóa thuộc tính "${attribute.name}"? Tất cả giá trị thuộc tính sẽ bị xóa.`,
        )
      ) {
        return
      }
      deleteMutation.mutate(attribute.id)
    },
    [deleteMutation],
  )

  return (
    <div className="p-content">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Thuộc tính sản phẩm</h2>
          <p className="text-sm text-slate-500 mt-1">
            Quản lý các thuộc tính và giá trị để tạo biến thể sản phẩm
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setIsCreating(true)}
          disabled={isCreating}
        >
          <LuPlus size={16} className="mr-2" />
          Thêm thuộc tính
        </Button>
      </div>

      {/* Create Attribute Form */}
      {isCreating && (
        <CreateAttributeCard
          productId={productId}
          onSave={(dto) => {
            createMutation.mutate(dto)
          }}
          onCancel={() => setIsCreating(false)}
          isSaving={createMutation.isPending}
        />
      )}

      {/* Attributes List - Card Layout */}
      {isLoading ? (
        <div className="text-center py-12 text-slate-500">Đang tải...</div>
      ) : attributes.length === 0 ? (
        <div className="text-center py-12 text-slate-500">
          <p className="mb-2">Chưa có thuộc tính nào</p>
          <p className="text-sm">Hãy thêm thuộc tính đầu tiên để bắt đầu</p>
        </div>
      ) : (
        <div className="space-y-4">
          {attributes.map((attribute) => (
            <AttributeCard
              key={attribute.id}
              attribute={attribute}
              isEditing={editingAttributeId === attribute.id}
              onEdit={() => setEditingAttributeId(attribute.id)}
              onCancelEdit={() => setEditingAttributeId(null)}
              onUpdate={(dto) => updateMutation.mutate({ attributeId: attribute.id, dto })}
              onDelete={() => handleDelete(attribute)}
              isUpdating={updateMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CreateAttributeCardProps {
  productId: string
  onSave: (dto: CreateProductAttributeDto) => void
  onCancel: () => void
  isSaving: boolean
}

function CreateAttributeCard({
  productId,
  onSave,
  onCancel,
  isSaving,
}: CreateAttributeCardProps) {
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [values, setValues] = useState<Array<{ value: string }>>([{ value: "" }])

  const handleAddValue = () => {
    setValues([...values, { value: "" }])
  }

  const handleRemoveValue = (index: number) => {
    setValues(values.filter((_, i) => i !== index))
  }

  const handleSave = () => {
    if (!code.trim() || !name.trim()) {
      showToast({
        status: "failed",
        title: "Thông tin không đầy đủ",
        content: "Vui lòng nhập code và tên thuộc tính",
      })
      return
    }

    if (values.length === 0 || values.some((v) => !v.value.trim())) {
      showToast({
        status: "failed",
        title: "Giá trị không đầy đủ",
        content: "Vui lòng nhập ít nhất một giá trị",
      })
      return
    }

    onSave({
      productId,
      code: code.trim(),
      name: name.trim(),
      values: values.map((v, index) => ({
        value: v.value.trim(),
        sortOrder: index,
      })),
    })
  }

  return (
    <div className="border-2 border-blue-300 rounded-lg p-6 bg-blue-50/50 mb-4">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Thêm thuộc tính mới</h3>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <BaseTextInput
            label="Code *"
            value={code}
            onChange={(value) => setCode(value)}
            placeholder="vd: color"
          />
          <BaseTextInput
            label="Tên *"
            value={name}
            onChange={(value) => setName(value)}
            placeholder="vd: Màu sắc"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-slate-700">Giá trị *</label>
            <button
              onClick={handleAddValue}
              className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <LuPlus size={14} />
              Thêm giá trị
            </button>
          </div>
          <div className="space-y-2">
            {values.map((val, index) => (
              <div key={index} className="flex items-center gap-2">
                <BaseTextInput
                  value={val.value}
                  onChange={(value) => {
                    const newValues = [...values]
                    newValues[index].value = value
                    setValues(newValues)
                  }}
                  placeholder="vd: Đỏ"
                  className="flex-1"
                />
                {values.length > 1 && (
                  <button
                    onClick={() => handleRemoveValue(index)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <LuX size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel} disabled={isSaving}>
            Hủy
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Đang lưu..." : "Lưu"}
          </Button>
        </div>
      </div>
    </div>
  )
}

interface AttributeCardProps {
  attribute: ProductAttribute
  isEditing: boolean
  onEdit: () => void
  onCancelEdit: () => void
  onUpdate: (dto: UpdateProductAttributeDto) => void
  onDelete: () => void
  isUpdating: boolean
}

function AttributeCard({
  attribute,
  isEditing,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  isUpdating,
}: AttributeCardProps) {
  const [code, setCode] = useState(attribute.code)
  const [name, setName] = useState(attribute.name)
  const [values, setValues] = useState<Array<{ id?: string; value: string }>>(
    attribute.values?.map((v) => ({ id: v.id, value: v.value })) || [],
  )

  useEffect(() => {
    if (isEditing) {
      setCode(attribute.code)
      setName(attribute.name)
      setValues(attribute.values?.map((v) => ({ id: v.id, value: v.value })) || [])
    }
  }, [isEditing, attribute])

  const handleAddValue = () => {
    setValues([...values, { value: "" }])
  }

  const handleRemoveValue = (index: number) => {
    setValues(values.filter((_, i) => i !== index))
  }

  const handleSave = () => {
    if (!code.trim() || !name.trim()) {
      showToast({
        status: "failed",
        title: "Thông tin không đầy đủ",
        content: "Vui lòng nhập code và tên thuộc tính",
      })
      return
    }

    if (values.length === 0 || values.some((v) => !v.value.trim())) {
      showToast({
        status: "failed",
        title: "Giá trị không đầy đủ",
        content: "Vui lòng nhập ít nhất một giá trị",
      })
      return
    }

    onUpdate({
      code: code.trim(),
      name: name.trim(),
      values: values.map((v, index) => ({
        ...(v.id && { id: v.id }),
        value: v.value.trim(),
        sortOrder: index,
      })),
    })
  }

  return (
    <div className="border border-line rounded-lg p-6 bg-white hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          {isEditing ? (
            <div className="grid grid-cols-2 gap-4">
              <BaseTextInput
                label="Code *"
                value={code}
                onChange={(value) => setCode(value)}
                placeholder="vd: color"
              />
              <BaseTextInput
                label="Tên *"
                value={name}
                onChange={(value) => setName(value)}
                placeholder="vd: Màu sắc"
              />
            </div>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-semibold text-slate-900">{attribute.name}</h3>
                <span className="text-sm text-slate-500">({attribute.code})</span>
                <StatusBadge
                  variant={attribute.isArchived ? "inactive" : "active"}
                  label={attribute.isArchived ? "Đã lưu trữ" : "Hoạt động"}
                />
              </div>
              <div className="text-sm text-slate-500">
                Số lượng giá trị: {attribute.values?.length || 0}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 ml-4">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={onCancelEdit} disabled={isUpdating}>
                Hủy
              </Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={isUpdating}>
                {isUpdating ? "Đang lưu..." : "Lưu"}
              </Button>
            </>
          ) : (
            <>
              <button
                onClick={onEdit}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                title="Chỉnh sửa"
              >
                <LuPencilLine size={18} />
              </button>
              <button
                onClick={onDelete}
                className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Xóa"
              >
                <LuTrash2 size={18} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Values Section */}
      <div className="border-t border-line pt-4">
        {isEditing ? (
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700">Giá trị *</label>
              <button
                onClick={handleAddValue}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
              >
                <LuPlus size={14} />
                Thêm giá trị
              </button>
            </div>
            <div className="space-y-2">
              {values.map((val, index) => (
                <div key={index} className="flex items-center gap-2">
                  <BaseTextInput
                    value={val.value}
                    onChange={(value) => {
                      const newValues = [...values]
                      newValues[index].value = value
                      setValues(newValues)
                    }}
                    placeholder="vd: Đỏ"
                    className="flex-1"
                  />
                  {values.length > 1 && (
                    <button
                      onClick={() => handleRemoveValue(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <LuX size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Giá trị</label>
            <div className="flex flex-wrap gap-2">
              {attribute.values && attribute.values.length > 0 ? (
                attribute.values.map((value) => (
                  <span
                    key={value.id}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-md text-sm font-medium"
                  >
                    {value.value}
                  </span>
                ))
              ) : (
                <span className="text-sm text-slate-400">Chưa có giá trị</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

