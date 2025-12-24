"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter, useParams } from "next/navigation"
import { updateProduct, getProductById, getAllProductCategories } from "@/features/products"
import type { ProductCategory, Product } from "@/features/products"
import type { CreateProductDto } from "@/features/products/types/product.types"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import ProductFormMode from "../../components/ProductFormMode"
import { LuPackage as Package } from "react-icons/lu"

export default function EditProductPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string

  const [name, setName] = useState("")
  const [quantity, setQuantity] = useState<number | null>(0)
  const [price, setPrice] = useState<number | null>(null)
  const [taxName, setTaxName] = useState("")
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [isActive, setIsActive] = useState<boolean>(true)
  const [unit, setUnit] = useState("")
  const [weight, setWeight] = useState<number | null>(null)
  const [length, setLength] = useState<number | null>(null)
  const [width, setWidth] = useState<number | null>(null)
  const [height, setHeight] = useState<number | null>(null)
  const [categories, setCategories] = useState<ProductCategory[]>([])
  const [loading, setLoading] = useState(false)

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProductById(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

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
    }
  }, [product])

  useEffect(() => {
    setHeaderSectionPage({
      title: product ? `Chỉnh sửa: ${product.name}` : "Chỉnh sửa sản phẩm",
      subTitle: "Cập nhật thông tin sản phẩm",
      icon: <Package className="text-primary" />,
    })
  }, [setHeaderSectionPage, product])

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

        await updateProduct(productId, dto)
        showToast({
          status: "success",
          title: "Cập nhật sản phẩm thành công",
        })
        router.push(`/products/${productId}`)
      } catch (error: any) {
        showToast({
          status: "failed",
          title: error?.message || "Cập nhật thất bại",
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
      productId,
      router,
    ],
  )

  const handleCancel = useCallback(() => {
    router.push(`/products/${productId}`)
  }, [router, productId])

  if (isLoading) {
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
    <div className="p-content">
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
    </div>
  )
}

