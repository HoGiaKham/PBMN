"use client"

import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getAllProductCategories, getProductAttributes, getProductById, updateProduct } from "@/features/products"
import { PRODUCT_ATTRIBUTES_KEY, PRODUCT_CATEGORIES_KEY, PRODUCTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useParams, useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"
import { LuChevronLeft, LuPackage } from "react-icons/lu"
import TabButton from "@/components/common/button/TabButton"
import ProductForm from "../components/ProductForm"
import ProductAttributeForm from "../components/ProductAttributeForm"
import ProductVariantForm from "../components/ProductVariantForm"
import ProductAccessoryForm from "../components/ProductAccessoryForm"

type TabKey = "attributes" | "variants" | "accessories"

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params.id as string
  const { setHeaderSectionPage } = useManagementLayoutState()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState<TabKey>("accessories")

  const { data: product, isLoading: isLoadingProduct } = useQuery({
    queryKey: [PRODUCTS_KEY, productId],
    queryFn: () => getProductById(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

  // Fetch categories
  const {
    data: categoriesData
  } = useQuery({
    queryKey: [PRODUCT_CATEGORIES_KEY],
    queryFn: () => getAllProductCategories({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  // Fetch attributes
  const {
    data: attributesData,
    refetch: refetchAttributes
  } = useQuery({
    queryKey: [PRODUCT_ATTRIBUTES_KEY, productId],
    queryFn: () => getProductAttributes(productId),
    ...queryClientParams,
    enabled: !!productId,
  })

  const categories = useMemo(() => categoriesData?.data || [], [categoriesData])
  const attributes = useMemo(() => attributesData || [], [attributesData])

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý sản phẩm",
      subTitle: "Chi tiết sản phẩm",
      icon: <LuPackage className="text-primary" size={20} />,
      actions: [
        {
          icon: <LuChevronLeft size={16} />,
          variant: "outline",
          label: "Quay lại",
          onClick: () => router.push("/products"),
        },
      ],
    })
  }, [setHeaderSectionPage])


  const handleSubmit = useCallback(async (productData: any) => {
    try {
      await updateProduct(productId, productData)
      queryClient.invalidateQueries({ queryKey: [PRODUCTS_KEY, productId] })
      showToast({
        status: "success",
        title: "Cập nhật sản phẩm thành công",
      })
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Cập nhật sản phẩm thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    }
  }, [productId, queryClient])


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
    <div className="w-full h-full p-content space-y-3">
      {/* Product Info */}
      <ProductForm
        product={product}
        categories={categories}
        onSubmit={handleSubmit}
        onCancel={() => { }}
      />

      {/* Tabs Section */}
      <div className="bg-white border-t border-line mx-[-0.75rem] h-full">
        {/* Tab Buttons */}
        <div className="bg-slate-50 flex gap-0 border-b border-line px-3 pt-3">
          <TabButton
            active={activeTab === "accessories"}
            onClick={() => setActiveTab("accessories")}
            label="Sản phẩm đi kèm"
          />
          <TabButton
            active={activeTab === "variants"}
            onClick={() => setActiveTab("variants")}
            label="Biến thể sản phẩm"
          />
          <TabButton
            active={activeTab === "attributes"}
            onClick={() => setActiveTab("attributes")}
            label="Thuộc tính sản phẩm"
          />
        </div>

        {/* Tab Content */}
        <div className="p-content">
          {activeTab === "accessories" && (
            <ProductAccessoryForm product={product} />
          )}
          {activeTab === "variants" && (
            <ProductVariantForm
              product={product}
              attributes={attributes}
            />
          )}
          {activeTab === "attributes" && (
            <ProductAttributeForm
              product={product}
              attributes={attributes}
            />
          )}
        </div>
      </div>
    </div>
  )
}

