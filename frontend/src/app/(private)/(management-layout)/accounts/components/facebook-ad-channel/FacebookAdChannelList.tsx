"use client"

import Button from "@/components/common/button/Button"
import Modal from "@/components/common/modal/Modal"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { showToast, ToastMessage } from "@/components/common/ToastMessage"
import { Account } from "@/features/account/types"
import { getAllAdChannels } from "@/features/channel/services/ad-channel-service"
import { AdChannel, AdChannelProviderEnum } from "@/features/channel/types"
import {
  connectFacebookAdAccounts,
  getFacebookAdAccounts,
} from "@/features/facebook/services/facebook-service"
import { FacebookAdAccount, FacebookAdAccountWithStatus } from "@/features/facebook/types"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { useCallback, useEffect, useMemo, useState } from "react"
import { forkJoin, from } from "rxjs"
import { toast } from "sonner"
import FacebookAdChannelItem from "./FacebookAdChannelItem"
import FacebookAdChannelWorkflow from "./FacebookAdChannelWorkflow"

type FacebookAdChannelListProps = {
  account?: Account
}

export default function FacebookAdChannelList({ account }: FacebookAdChannelListProps) {
  const [adAccounts, setAdAccounts] = useState<
    (FacebookAdAccountWithStatus & { adChannel?: AdChannel })[]
  >([])
  const [openModalWorkflow, setOpenModalWorkflow] = useState<boolean>(false)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)
  const [saving, setSaving] = useState<boolean>(false)
  const loading = useDelayedLoading(saving, 800)
  const [error, setError] = useState<string | null>(null)

  const handleView = useCallback(() => {
    if (!account) {
      setAdAccounts([])
      return
    }

    setError(null)
    const accessToken = account?.accountUsers?.[0]?.accessToken
    if (!accessToken) return
    setSaving(true)

    const facebookPages$ = from(getFacebookAdAccounts(accessToken))
    const allAdChannels$ = from(getAllAdChannels({ accountId: account.id, isActive: true }))

    const sub = forkJoin([facebookPages$, allAdChannels$]).subscribe({
      next: ([accountsResponse, channelsResponse]) => {
        const fbAccounts: FacebookAdAccount[] = accountsResponse.data || []

        const rows: (FacebookAdAccountWithStatus & { adChannel?: AdChannel })[] = fbAccounts.map(
          (fbAccount) => {
            const matchedChannel = channelsResponse.find(
              (channel) =>
                channel.provider === AdChannelProviderEnum.FACEBOOK_AD &&
                channel.adProviderId === fbAccount.id,
            )
            const isConnected = !!matchedChannel
            return {
              ...fbAccount,
              isConnected,
              initialConnected: isConnected,
              adChannel: matchedChannel,
            }
          },
        )

        setAdAccounts(rows)
        setSaving(false)
      },
      error: (err: any) => {
        setError(`Lỗi khi lấy dữ liệu tài khoản quảng cáo: ${err.message}`)
      },
    })

    return () => sub.unsubscribe()
  }, [account])

  useEffect(() => {
    handleView()
  }, [handleView])

  // toggle: chỉ đổi isConnected của item được click
  const toggleConnect = (accId: string) => {
    setAdAccounts((prev) =>
      prev.map((it) => (it.id === accId ? { ...it, isConnected: !it.isConnected } : it)),
    )
  }

  // tính diff để gửi lên API
  const changes = useMemo(() => {
    const changed = adAccounts.filter((a) => a.isConnected !== a.initialConnected)
    const toConnect = changed.filter((a) => a.isConnected && !a.initialConnected)
    const toDisconnect = changed.filter((a) => !a.isConnected && a.initialConnected)
    return { changed, toConnect, toDisconnect }
  }, [adAccounts])

  const handleApplyChanges = async () => {
    if (!account?.id) return
    if (changes.changed.length === 0) {
      toast.message("Không có thay đổi nào cần áp dụng.")
      return
    }

    setSaving(true)

    try {
      const res = await connectFacebookAdAccounts(account.id, changes.changed)
      if (!res.success) {
        throw new Error(res.message || "Kết nối thất bại")
      }

      setAdAccounts((prev) =>
        prev.map((it) => {
          const changed = changes.changed.find((c) => c.id === it.id)
          if (changed) {
            return { ...it, initialConnected: it.isConnected }
          }
          return it
        }),
      )

      showToast({
        status: "success",
        type: "SYSTEM",
        title: "Cập nhật kết nối tài khoản quảng cáo",
        content: `Đang đồng bộ dữ liệu chiến dịch theo thay đổi (${changes.toConnect.length} kết nối${changes.toDisconnect.length ? `, ${changes.toDisconnect.length} ngắt` : ""})`,
      })
    } catch (error: any) {
      showToast({
        status: "failed",
        type: "SYSTEM",
        title: "Cập nhật kết nối tài khoản quảng cáo",
        content: `Có lỗi khi áp dụng thay đổi. ${error.message || ""}`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleOpenModalWorkflow = useCallback((adChannel: AdChannel) => {
    setSelectedAdChannel(adChannel)
    setOpenModalWorkflow(true)
  }, [])

  return (
    <div className="w-full">
      <div className="mb-3 flex gap-3 justify-between items-center">
        <h3 className="font-semibold text-md">Tài khoản quảng cáo Facebook</h3>
        <div className="flex items-center gap-3">
          {/* <Button type="button" onClick={handleView} disabled={!account?.id || saving}>
            Tải lại
          </Button> */}
          <Button
            type="button"
            onClick={handleApplyChanges}
            disabled={!account?.id || changes.changed.length === 0 || saving}
          >
            Áp dụng thay đổi
          </Button>
        </div>
      </div>

      <div className="max-h-[700px] custom-scrollbar overflow-scroll border border-line rounded relative">
        <TableLoadingOverlay show={loading} text="Đang tải dữ liệu" />
        <table className="w-full min-w-[1000px] text-[0.825rem] text-slate-700">
          <thead className="bg-slate-100 text-left sticky top-0 z-10">
            <tr>
              <th
                scope="col"
                rowSpan={2}
                className="px-3 py-2 border-r border-b border-line text-center min-w-max"
              ></th>
              <th
                scope="col"
                rowSpan={2}
                className="px-3 py-2 border-r border-b border-line min-w-[100px] max-w-max"
              >
                Hành động
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="px-3 py-2 border-r border-b border-line min-w-[500px]"
              >
                Tài khoản
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="px-3 py-2 border-r border-b border-line min-w-[150px]"
              >
                Trạng thái
              </th>
              <th
                scope="col"
                rowSpan={2}
                className="px-3 py-2 border-r border-b border-line min-w-[220px]"
              >
                Doanh nghiệp <br />
                (Business Manager)
              </th>

              <th
                colSpan={Object.keys(AD_ACCOUNT_TASK_INFO).length}
                className="px-3 py-2 border-r border-b border-line w-full min-w-[600px] text-center font-semibold"
              >
                Quyền truy cập
              </th>
            </tr>
            <tr className="text-[0.85rem]">
              {Object.keys(AD_ACCOUNT_TASK_INFO).map((key) => (
                <th key={key} className="border-r border-b border-line px-3 py-2 text-center">
                  {AD_ACCOUNT_TASK_INFO[key].label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {adAccounts.map((acc) => (
              <FacebookAdChannelItem
                key={acc.id}
                acc={acc}
                accountAccessToken={account?.accountUsers?.[0]?.accessToken}
                onToggleConnect={toggleConnect}
                onOpenWorkflow={handleOpenModalWorkflow}
              />
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        title="Cài đặt tài khoản"
        isOpen={openModalWorkflow}
        onClose={() => {
          setSelectedAdChannel(null)
          setOpenModalWorkflow(false)
        }}
      >
        {selectedAdChannel && <FacebookAdChannelWorkflow adChannel={selectedAdChannel} />}
      </Modal>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  )
}

export const AD_ACCOUNT_TASK_INFO: Record<string, { label: string; color: string }> = {
  MANAGE: {
    label: "Quản lý tài khoản quảng cáo",
    color: "bg-blue-100 text-blue-800",
  },
  ADVERTISE: {
    label: "Chạy quảng cáo",
    color: "bg-green-100 text-green-800",
  },
  ANALYZE: {
    label: "Phân tích hiệu quả",
    color: "bg-pink-100 text-pink-800",
  },
  DRAFT: {
    label: "Tạo nháp",
    color: "bg-yellow-100 text-yellow-800",
  },
}
