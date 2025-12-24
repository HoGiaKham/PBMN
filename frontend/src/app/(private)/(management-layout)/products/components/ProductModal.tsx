"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { createProduct, updateProduct, getAllProductCategories } from "@/features/products"
import type { ProductCategory } from "@/features/products"
import type { Product, CreateProductDto } from "@/features/products/types/product.types"
import { showToast } from "@/components/common/ToastMessage"
import ProductViewMode from "./ProductViewMode"
import ProductFormMode from "./ProductFormMode"

type ProductModalProps = {
  product?: Product
  mode?: "view" | "edit" | "create"
  onClose: () => void
  onSuccess?: () => void
  onModeChange?: (mode: "view" | "edit" | "create") => void
}

export default function ProductModal({
  product,
  mode = product ? "view" : "create",
  onClose,
  onSuccess,
  onModeChange,
}: ProductModalProps) {
  const [currentMode, setCurrentMode] = useState<"view" | "edit" | "create">(mode)
  const [name, setName] = useState(product?.name || "")
  const [quantity, setQuantity] = useState<number | null>(product?.quantity ?? 0)
  const [price, setPrice] = useState<number | null>(product?.price ?? null)
  const [taxName, setTaxName] = useState(product?.taxName || "")
  const [categoryId, setCategoryId] = useState<string | null>(product?.categoryId || null)
  const [isActive, setIsActive] = useState<boolean>(product?.isActive ?? true)
  const [unit, setUnit] = useState(product?.unit || "")
  const [weight, setWeight] = useState<number | null>(product?.weight ?? null)
  const [length, setLength] = useState<number | null>(product?.length ?? null)
  const [width, setWidth] = useState<number | null>(product?.width ?? null)
  const [height, setHeight] = useState<number | null>(product?.height ?? null)
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [loading, setLoading] = useState(false)

  // Sync mode from props
  useEffect(() => {
    setCurrentMode(mode)
  }, [mode])

  // Sync product data when product changes
  useEffect(() => {
    if (product) {
      setName(product.name || "")
      setQuantity(product.quantity ?? 0)
      setPrice(product.price ?? null)
      setTaxName(product.taxName || "")
      setCategoryId(product.categoryId || null)
      setIsActive(product.isActive ?? true)
      setUnit(product.unit || "")
      setWeight(product.weight ?? null)
      setLength(product.length ?? null)
      setWidth(product.width ?? null)
      setHeight(product.height ?? null)
    } else {
      // Reset form for create mode
      setName("")
      setQuantity(0)
      setPrice(null)
      setTaxName("")
      setCategoryId(null)
      setIsActive(true)
      setUnit("")
      setWeight(null)
      setLength(null)
      setWidth(null)
      setHeight(null)
    }
  }, [product])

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

  const handleModeChange = useCallback(
    (newMode: "view" | "edit" | "create") => {
      setCurrentMode(newMode)
      onModeChange?.(newMode)
    },
    [onModeChange],
  )

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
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
          ...(weight !== null && weight !== undefined && { weight }),
          ...(length !== null && length !== undefined && { length }),
          ...(width !== null && width !== undefined && { width }),
          ...(height !== null && height !== undefined && { height }),
        }

        if (product) {
          await updateProduct(product.id, dto)
          showToast({
            status: "success",
            title: "Cập nhật sản phẩm thành công",
          })
          handleModeChange("view")
        } else {
          await createProduct(dto)
          showToast({
            status: "success",
            title: "Tạo sản phẩm thành công",
          })
          onClose()
        }

        onSuccess?.()
      } catch (error: any) {
        showToast({
          status: "failed",
          title: error?.message || (product ? "Cập nhật thất bại" : "Tạo thất bại"),
        })
      } finally {
        setLoading(false)
      }
    },
    [
      name,
      quantity,
      price,
      isActive,
      taxName,
      categoryId,
      unit,
      weight,
      length,
      width,
      height,
      product,
      handleModeChange,
      onClose,
      onSuccess,
    ],
  )

  const handleCancel = useCallback(() => {
    if (product) {
      handleModeChange("view")
    } else {
      onClose()
    }
  }, [product, handleModeChange, onClose])

  const handleEdit = useCallback(() => {
    handleModeChange("edit")
  }, [handleModeChange])

  // View Mode - Display only
  if (currentMode === "view" && product) {
    return <ProductViewMode product={product} onEdit={handleEdit} onClose={onClose} />
  }

  // Edit/Create Mode - Form
  return (
    <ProductFormMode
      product={product}
      name={name}
      quantity={quantity}
      price={price}
      taxName={taxName}
      categoryId={categoryId}
      isActive={isActive}
      unit={unit}
      weight={weight}
      length={length}
      width={width}
      height={height}
      categories={categories}
      loading={loading}
      onNameChange={setName}
      onQuantityChange={setQuantity}
      onPriceChange={setPrice}
      onTaxNameChange={setTaxName}
      onCategoryIdChange={setCategoryId}
      onIsActiveChange={setIsActive}
      onUnitChange={setUnit}
      onWeightChange={setWeight}
      onLengthChange={setLength}
      onWidthChange={setWidth}
      onHeightChange={setHeight}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
    />
  )
}
