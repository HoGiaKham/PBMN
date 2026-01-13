"use client"

import Button from "@/components/common/button/Button"
import { BASE_LABEL_CLASS, BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { FloatInputVi, QuantityInputVi } from "@/components/common/form/NumberInput"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import type { ProductCategory } from "@/features/products"
import type { Product } from "@/features/products/types/product.types"
import { memo, useCallback, useEffect, useState } from "react"
import ProductDimensionsForm from "./ProductDimensionsForm"

interface ProductFormProps {
  product?: Product
  categories: ProductCategory[]
  onSubmit: (product: Product) => void
  onCancel: () => void
}

const ProductForm = memo(function ProductForm({ product, categories, onSubmit }: ProductFormProps) {
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [quantity, setQuantity] = useState<number | null>(0)
  const [price, setPrice] = useState<number | null>(null)
  const [taxName, setTaxName] = useState("")
  const [taxPercent, setTaxPercent] = useState<number | null>(null)
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [isActive, setIsActive] = useState<boolean>(true)
  const [unit, setUnit] = useState("")
  const [weight, setWeight] = useState<number | null>(null)
  const [length, setLength] = useState<number | null>(null)
  const [width, setWidth] = useState<number | null>(null)
  const [height, setHeight] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (product) {
      setName(product.name || "")
      setCode(product.code || "")
      setQuantity(product.quantity ?? 0)
      setPrice(product.price ?? null)
      setTaxName(product.taxName || "")
      setTaxPercent(product.taxPercent ?? 0)
      setCategoryId(product.categoryId || null)
      setIsActive(product.isActive ?? true)
      setUnit(product.unit || "")
      setWeight(product.weight ?? null)
      setLength(product.length ?? null)
      setWidth(product.width ?? null)
      setHeight(product.height ?? null)
    }
  }, [product])

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      console.log(code)
      onSubmit({
        name,
        code: code,
        quantity: quantity ?? 0,
        price: price ?? 0,
        taxName: taxName || undefined,
        taxPercent: taxPercent || undefined,
        categoryId: categoryId || undefined,
        isActive,
        unit: unit || undefined,
        weight: weight || undefined,
        length: length || undefined,
        width: width || undefined,
        height: height || undefined,
      } as unknown as Product)
    },
    [
      name,
      code,
      quantity,
      price,
      taxName,
      categoryId,
      isActive,
      unit,
      weight,
      length,
      width,
      height,
      onSubmit,
    ],
  )

  return (
    <div className="bg-white rounded-df border border-line">
      <form onSubmit={handleSubmit}>
        <div className="rounded-t-df bg-slate-50 flex items-center justify-between gap-3 border-b border-line p-3">
          <ToggleSwitch
            id="isActive"
            name="isActive"
            checked={isActive}
            onChange={(value: boolean) => setIsActive(value)}
            label="Trạng thái hoạt động"
          />
          <div className="flex justify-end gap-3">
            <Button type="submit" size="sm" disabled={loading}>
              {loading ? "Đang lưu..." : product ? "Lưu sản phẩm" : "Tạo mới"}
            </Button>
          </div>
        </div>
        <div className="p-3">
          <div className="grid grid-cols-2 gap-5 mt-3">
            <div>
              <h4 className="text-sm font-semibold text-slate-700 mb-2">Thông tin sản phẩm</h4>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <BaseTextInput
                    label="Tên sản phẩm"
                    value={name}
                    onChange={(value: string) => setName(value)}
                    required
                  />
                </div>

                <div>
                  <BaseTextInput
                    label="Mã sản phẩm"
                    value={code}
                    onChange={(value: string) => setCode(value)}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="categoryId" className={BASE_LABEL_CLASS}>
                    Danh mục
                  </label>
                  <DefaultSelectDropdown
                    options={categories}
                    value={categoryId}
                    onChange={(value) => setCategoryId(value?.id || null)}
                    getLabel={(cat) => cat.name}
                    getValue={(cat) => cat.id}
                    label="Danh mục"
                    placeholder="Chọn danh mục..."
                    clearLabel="Không có danh mục"
                  />
                </div>
                <div>
                  <QuantityInputVi
                    label="Số lượng"
                    value={quantity}
                    onChange={(value: number | null) => setQuantity(value)}
                    placeholder="0"
                    disabled={true}
                  />
                </div>

                <div>
                  <FloatInputVi
                    label="Giá (VND)"
                    value={price}
                    onChange={(value: number | null) => setPrice(value)}
                    placeholder="0"
                    required
                    right={<span className="text-slate-500">₫</span>}
                  />
                </div>

                <div>
                  <label className={BASE_LABEL_CLASS}>Thuế</label>
                  <input
                    type="number"
                    value={taxPercent || 0}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                    placeholder="0"
                    className="w-full px-1.5 py-2 text-sm border border-line rounded outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <BaseTextInput
                    label="Tên sản phẩm theo thuế"
                    value={taxName}
                    onChange={(value: string) => setTaxName(value)}
                    placeholder="Tùy chọn"
                  />
                </div>

                <div>
                  <BaseTextInput
                    label="Đơn vị"
                    value={unit}
                    onChange={(value: string) => setUnit(value)}
                    placeholder="Ví dụ: Lít, Kg, Chai..."
                  />
                </div>
              </div>
            </div>

            <div>
              <ProductDimensionsForm
                weight={weight}
                length={length}
                width={width}
                height={height}
                onWeightChange={(value: number | null) => setWeight(value)}
                onLengthChange={(value: number | null) => setLength(value)}
                onWidthChange={(value: number | null) => setWidth(value)}
                onHeightChange={(value: number | null) => setHeight(value)}
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  )
})

export default ProductForm
