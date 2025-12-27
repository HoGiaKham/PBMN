"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createProduct, getAllProductCategories } from "@/features/products"
import type { ProductCategory } from "@/features/products"
import type { CreateProductDto, Product } from "@/features/products/types/product.types"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import ProductFormMode from "../components/ProductForm"
import { LuPackage as Package } from "react-icons/lu"
import type { Route } from "next"

export default function CreateProductPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const router = useRouter()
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

  useEffect(() => {
    setHeaderSectionPage({
      title: "Tạo sản phẩm mới",
      subTitle: "Thêm sản phẩm mới vào hệ thống",
      icon: <Package className="text-primary" />,
    })
  }, [setHeaderSectionPage])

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
    async (product: Product) => {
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

        const product = await createProduct(dto)
        showToast({
          status: "success",
          title: "Tạo sản phẩm thành công",
        })
        router.push(`/products/${product.id}` as Route)
      } catch (error: any) {
        showToast({
          status: "failed",
          title: error?.message || "Tạo thất bại",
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
      router,
    ],
  )

  const handleCancel = useCallback(() => {
    router.back()
  }, [router])

  return (
    <div className="p-content">
      <ProductFormMode
        product={undefined}
        categories={categories}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
      />
    </div>
  )
}

