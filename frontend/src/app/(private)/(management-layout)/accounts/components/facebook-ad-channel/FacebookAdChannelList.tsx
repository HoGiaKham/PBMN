"use client"

import Button from "@/components/common/button/Button"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import Modal from "@/components/common/modal/Modal"
import { ToastMessage } from "@/components/common/ToastMessage"
import { Account } from "@/features/account/types"
import { getAllAdChannels } from "@/features/channel/services/ad-channel-service"
import { AdChannel, AdChannelProviderEnum } from "@/features/channel/types"
import {
  connectFacebookAdAccounts,
  getFacebookAdAccounts,
} from "@/features/facebook/services/facebook-service"
import { FacebookAdAccount, FacebookAdAccountWithStatus } from "@/features/facebook/types"
import clsx from "clsx"
import { CircleCheckBig, CircleX, MonitorCog } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { forkJoin, from } from "rxjs"
import { toast } from "sonner"
import FacebookAdChannelWorkflow from "./FacebookAdChannelWorkflow"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"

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

      toast.custom(() => (
        <ToastMessage
          type="SYSTEM"
          status="success"
          title="Cập nhật kết nối tài khoản quảng cáo"
          content={`Đang đồng bộ dữ liệu chiến dịch theo thay đổi (${changes.toConnect.length} kết nối${changes.toDisconnect.length ? `, ${changes.toDisconnect.length} ngắt` : ""}).`}
        />
      ))
    } catch (error: any) {
      toast.custom(() => (
        <ToastMessage
          type="SYSTEM"
          status="failed"
          title="Cập nhật kết nối tài khoản quảng cáo"
          content={`Có lỗi khi áp dụng thay đổi. ${error.message || ""}`}
        />
      ))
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
        <h3 className="font-semibold text-lg">Tài khoản quảng cáo Facebook</h3>
        <div className="flex items-center gap-3">
          <Button type="button" onClick={handleView} disabled={!account?.id || saving}>
            Tải lại
          </Button>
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
        <table className="w-full min-w-[1000px] text-[0.9rem] text-slate-700">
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
              <tr
                onClick={() => toggleConnect(acc.id)}
                key={acc.id}
                className="font-medium hover:bg-slate-100 even:bg-slate-100"
              >
                <td className="px-3 py-2 text-center border-r border-b border-line">
                  <div className="flex items-center justify-center">
                    <ToggleSwitch
                      checked={!!acc.isConnected}
                      onChange={() => toggleConnect(acc.id)}
                    />
                  </div>
                </td>
                <td className="px-3 py-2 border-r border-b border-line">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      if (acc.adChannel) handleOpenModalWorkflow(acc.adChannel)
                    }}
                    disabled={!acc.adChannel || !acc.initialConnected}
                    className={clsx(
                      "min-w-max inline-flex items-center gap-2 pl-2.5 pr-3 py-1.5 text-[0.825rem] rounded font-semibold border transition-all",
                      "text-slate-700 border-line hover:border-primary hover:text-primary hover:bg-primary-bg",
                      "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-line disabled:hover:text-slate-700 disabled:hover:bg-transparent",
                    )}
                  >
                    <MonitorCog size={17} />
                    Cài đặt tài khoản
                  </button>
                </td>
                <td className="px-3 py-2 border-r border-b border-line">
                  <span className="font-bold text-[0.85rem]">{acc.name}</span>
                  <p className="mt-1 font-medium text-xs text-slate-700">ID: {acc.id}</p>
                </td>
                <td className="px-3 py-2 border-r border-b border-line">
                  {getAccountStatusLabel(acc.account_status)}
                </td>
                <td className="px-3 py-2 border-r border-b border-line">
                  {acc.business?.name ? (
                    <div className="w-full">
                      <p className="font-semibold text-[0.85rem] tracking-tight -mt-px">
                        {acc.business?.name}
                      </p>
                      <p className="mt-1 font-medium text-xs">ID: {acc.business?.id}</p>
                    </div>
                  ) : (
                    "-"
                  )}
                </td>
                {(
                  Object.keys(AD_ACCOUNT_TASK_INFO) as Array<keyof typeof AD_ACCOUNT_TASK_INFO>
                ).map((taskKey) => {
                  const has = acc?.user_tasks?.includes(taskKey)
                  const label = AD_ACCOUNT_TASK_INFO[taskKey].label

                  return (
                    <td
                      key={taskKey}
                      className={`border-b border-r border-line px-3 py-2`}
                      title={`${label}: ${has ? "Đã cấp" : "Chưa cấp"}`}
                    >
                      <div className="flex items-center justify-center">
                        {has ? (
                          <CircleCheckBig
                            className="h-[18px] w-[18px] text-green-800"
                            aria-hidden="true"
                          />
                        ) : (
                          <CircleX className="h-[20px] w-[20px] text-red-600" aria-hidden="true" />
                        )}
                      </div>
                    </td>
                  )
                })}
              </tr>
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

function getAccountStatusLabel(status: number) {
  const map: Record<number, { label: string; color: string }> = {
    1: {
      label: "Hoạt động",
      color: "bg-green-100 text-green-900 border-green-900",
    },
    2: {
      label: "Bị vô hiệu hóa",
      color: "bg-red-100 text-red-900 border-red-900",
    },
    3: {
      label: "Chưa thanh toán",
      color: "bg-yellow-100 text-yellow-900 border-yellow-900",
    },
    7: {
      label: "Chờ phê duyệt",
      color: "bg-blue-100 text-blue-900 border-blue-900",
    },
    101: {
      label: "Đã đóng",
      color: "bg-gray-100 text-gray-900 border-gray-900",
    },
  }

  const statusInfo = map[status] || {
    label: "Không xác định",
    color: "bg-gray-100 text-gray-500 border-gray-300",
  }

  return (
    <span
      className={`px-2.5 py-1 text-xs leading-none font-semibold rounded-full border ${statusInfo.color}`}
    >
      {statusInfo.label}
    </span>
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
