"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createProduct, getAllProductCategories } from "@/features/products"
import type { ProductCategory } from "@/features/products"
import type { CreateProductDto, Product } from "@/features/products/types/product.types"
import { showToast } from "@/components/common/ToastMessage"
import ProductFormMode from "../components/ProductForm"
import { LuPackage as Package } from "react-icons/lu"
import type { Route } from "next"

export default function CreateProductPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [categories, setCategories] = useState<ProductCategory[]>([])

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
    <div>
      {/* Header Section */}
      <div className="bg-white border-b border-gray-100 px-content pt-content pb-4">
        <div className="flex items-center gap-3">
          <Package className="text-primary" size={24} />
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Tạo sản phẩm mới</h1>
            <p className="text-sm text-gray-600">Thêm sản phẩm mới vào hệ thống</p>
          </div>
        </div>
      </div>

      <div className="p-content">
        <ProductFormMode
          product={undefined}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </div>
    </div>
  )
}
