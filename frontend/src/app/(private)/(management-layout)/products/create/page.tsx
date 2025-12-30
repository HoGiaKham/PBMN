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
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<ProductCategory[]>([])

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
    async (item: Product) => {
      setLoading(true)

      try {
        const dto: CreateProductDto = {
          name: item.name,
          quantity: item.quantity ?? 0,
          price: item.price ?? 0,
          isActive: item.isActive ?? true,
          taxName: item.taxName || undefined,
          categoryId: item.categoryId || undefined,
          unit: item.unit || undefined,
          weight: item.weight || undefined,
          length: item.length || undefined,
          width: item.width || undefined,
          height: item.height || undefined,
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
    [router],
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

