"use client"

import { useEffect, useState } from "react"
import { createBlacklistPhone, updateBlacklistPhone } from "@/features/blacklist"
import type { BlacklistPhone } from "@/features/blacklist"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"

type BlacklistPhoneModalFormProps = {
  phone?: BlacklistPhone
  onClose: () => void
  onSuccess: () => void
}

export default function BlacklistPhoneModalForm({
  phone,
  onClose,
  onSuccess,
}: BlacklistPhoneModalFormProps) {
  const [phoneNumber, setPhoneNumber] = useState(phone?.phone || "")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (phone) {
      setPhoneNumber(phone.phone)
    } else {
      setPhoneNumber("")
    }
  }, [phone])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!phoneNumber.trim()) {
      alert("Vui lòng nhập số điện thoại")
      return
    }

    setIsSubmitting(true)
    try {
      if (phone) {
        await updateBlacklistPhone(phone.id, {
          phone: phoneNumber.trim(),
        })
      } else {
        await createBlacklistPhone({
          phone: phoneNumber.trim(),
        })
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      console.error("BlacklistPhone save failed:", error)
      alert(error.message || "Có lỗi xảy ra khi lưu số điện thoại")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-w-[500px] bg-white rounded-md w-full">
      <form onSubmit={handleSubmit} className="">
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Số điện thoại"
              value={phoneNumber}
              onChange={(v: string) => setPhoneNumber(v)}
              required
              placeholder="0901234567 hoặc +84901234567"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" className="px-6" disabled={isSubmitting}>
            {isSubmitting ? "Đang xử lý..." : phone ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
}

