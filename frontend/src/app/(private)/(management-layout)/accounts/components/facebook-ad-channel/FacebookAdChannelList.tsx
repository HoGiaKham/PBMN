'use client'

import Button from '@/components/ui/Button'
import { ToastMessage } from '@/components/ui/ToastMessage'
import { Account } from '@/features/account/types'
import { getAllAdChannels } from '@/features/channel/services/ad-channel-service'
import { AdChannel, AdChannelProviderEnum } from '@/features/channel/types'
import {
  connectFacebookAdAccounts,
  getFacebookAdAccounts,
} from '@/features/facebook/services/facebook-service'
import { FacebookAdAccount, FacebookAdAccountWithStatus } from '@/features/facebook/types'
import clsx from 'clsx'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { forkJoin, from } from 'rxjs'
import { toast } from 'sonner'

type FacebookAdChannelListProps = {
  account?: Account
}

export default function FacebookAdChannelList({ account }: FacebookAdChannelListProps) {
  const [adAccounts, setAdAccounts] = useState<FacebookAdAccountWithStatus[]>([])
  const [, setAdChannels] = useState<AdChannel[]>([])
  const [error, setError] = useState<string | null>(null)

  const handleView = useCallback(() => {
    if (!account) {
      setAdAccounts([])
      setAdChannels([])
      return
    }

    setError(null)
    const accessToken = account?.accountUsers?.[0]?.accessToken
    if (!accessToken) return

    const facebookPages$ = from(getFacebookAdAccounts(accessToken))
    const allAdChannels$ = from(getAllAdChannels({ accountId: account.id, isActive: true }))

    const sub = forkJoin([facebookPages$, allAdChannels$]).subscribe({
      next: ([accountsResponse, channelsResponse]) => {
        const fbAccounts: FacebookAdAccount[] = accountsResponse.data || []

        const rows: FacebookAdAccountWithStatus[] = fbAccounts.map((fbAccount) => {
          const matchedChannel = channelsResponse.find(
            (channel) =>
              channel.provider === AdChannelProviderEnum.FACEBOOK_AD &&
              channel.adProviderId === fbAccount.id,
          )
          const isConnected = !!matchedChannel
          return {
            ...fbAccount,
            isConnected,
            initialConnected: isConnected, // lưu trạng thái ban đầu để so diff
          }
        })

        setAdAccounts(rows)
        setAdChannels(channelsResponse || [])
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
      toast.message('Không có thay đổi nào cần áp dụng.')
      return
    }

    try {
      const res = await connectFacebookAdAccounts(account.id, changes.changed)
      if (!res.success) {
        throw new Error(res.message || 'Kết nối thất bại')
      }

      toast.custom(() => (
        <ToastMessage
          type="SYSTEM"
          status="success"
          title="Cập nhật kết nối tài khoản quảng cáo"
          content={`Đang đồng bộ dữ liệu chiến dịch theo thay đổi (${changes.toConnect.length} kết nối${changes.toDisconnect.length ? `, ${changes.toDisconnect.length} ngắt` : ''}).`}
        />
      ))

      // cập nhật lại initialConnected = isConnected (coi như sync xong UI)
      setAdAccounts((prev) => prev.map((x) => ({ ...x, initialConnected: !!x.isConnected })))
    } catch (error: any) {
      toast.custom(() => (
        <ToastMessage
          type="SYSTEM"
          status="failed"
          title="Cập nhật kết nối tài khoản quảng cáo"
          content={`Có lỗi khi áp dụng thay đổi. ${error.message || ''}`}
        />
      ))
    }
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex gap-3 justify-between items-center">
        <h3 className="font-semibold text-lg">Tài khoản quảng cáo Facebook</h3>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={handleApplyChanges}
            disabled={!account?.id || changes.changed.length === 0}
          >
            Áp dụng thay đổi
          </Button>
        </div>
      </div>

      <div className="max-h-[600px] custom-scrollbar overflow-x-auto overflow-y-auto border border-line rounded">
        <table className="w-full min-w-[1000px] text-[0.95rem]">
          <thead className="bg-gray-100 text-left sticky top-0 z-10">
            <tr>
              <th className="px-2 py-3 text-center min-w-[100px]"></th>
              <th className="px-2 py-3 min-w-[400px]">Tên tài khoản</th>
              <th className="px-2 py-3 min-w-[200px] text-center">Trạng thái</th>
              {/* <th className="px-2 py-3 min-w-[200px]">Chi tiêu</th> */}
              <th className="px-2 py-3 w-full">Quyền truy cập</th>
            </tr>
          </thead>
          <tbody>
            {adAccounts.map((acc) => (
              <tr key={acc.id} className="font-medium border-t border-line hover:bg-gray-50">
                <td className="px-2 py-4 text-center ">
                  <div className="flex items-center justify-center">
                    <label className="relative inline-flex items-center cursor-pointer mt-1">
                      <input
                        type="checkbox"
                        checked={acc.isConnected}
                        onChange={() => toggleConnect(acc.id)}
                        className="sr-only peer"
                      />
                      <div
                        className={clsx(
                          'w-9 h-5 bg-gray-300 rounded-full peer',
                          'peer-checked:bg-primary transition-colors duration-300',
                          'peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50',
                        )}
                      />
                      <div
                        className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full 
                             transition-all duration-300 peer-checked:translate-x-4 shadow"
                      />
                    </label>
                  </div>
                </td>
                <td className="px-2 py-4">
                  <span className="font-bold">{acc.name}</span>
                  <p className="mt-1 font-medium text-sm text-slate-700">ID: {acc.id}</p>
                  {acc.owner === account?.providerAccountId && (
                    <p className="text-sm text-slate-700 font-medium tracking-tight mt-1">
                      Tài khoản của bạn
                    </p>
                  )}
                  {acc.business?.name && (
                    <p className="text-sm text-slate-700 font-medium tracking-tight mt-1">
                      Doanh nghiệp: {acc.business?.name}
                    </p>
                  )}
                </td>
                <td className="px-2 py-4 text-center">
                  {getAccountStatusLabel(acc.account_status)}
                </td>
                {/* <td className="px-2 py-4">
                  {formatCurrency(acc.amount_spent)} {acc.currency}
                </td> */}
                <td className="px-2 py-4">
                  {!acc.user_tasks ||
                    (acc.user_tasks?.length > 0 && (
                      <div className="flex items-center flex-wrap gap-1">
                        {acc.user_tasks.map((task) => {
                          const info = AD_ACCOUNT_TASK_INFO[task] || {
                            label: task,
                            color: 'bg-gray-100 text-gray-600',
                          }
                          return (
                            <span
                              key={task}
                              className={`px-2 py-0.5 rounded text-[0.8rem] font-medium ${info.color}`}
                            >
                              {info.label}
                            </span>
                          )
                        })}
                      </div>
                    ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  )
}

function getAccountStatusLabel(status: number) {
  const map: Record<number, { label: string; color: string }> = {
    1: {
      label: 'Hoạt động',
      color: 'bg-green-100 text-green-900 border-green-900',
    },
    2: {
      label: 'Bị vô hiệu hóa',
      color: 'bg-red-100 text-red-900 border-red-900',
    },
    3: {
      label: 'Chưa thanh toán',
      color: 'bg-yellow-100 text-yellow-900 border-yellow-900',
    },
    7: {
      label: 'Chờ phê duyệt',
      color: 'bg-blue-100 text-blue-900 border-blue-900',
    },
    101: {
      label: 'Đã đóng',
      color: 'bg-gray-100 text-gray-900 border-gray-900',
    },
  }

  const statusInfo = map[status] || {
    label: 'Không xác định',
    color: 'bg-gray-100 text-gray-500 border-gray-300',
  }

  return (
    <span
      className={`px-2 py-1 text-xs leading-none font-semibold rounded-full border ${statusInfo.color}`}
    >
      {statusInfo.label}
    </span>
  )
}

export const AD_ACCOUNT_TASK_INFO: Record<string, { label: string; color: string }> = {
  MANAGE: {
    label: 'Quản lý tài khoản quảng cáo',
    color: 'bg-blue-100 text-blue-800',
  },
  ADVERTISE: {
    label: 'Chạy quảng cáo',
    color: 'bg-green-100 text-green-800',
  },
  ANALYZE: {
    label: 'Phân tích hiệu quả',
    color: 'bg-pink-100 text-pink-800',
  },
  DRAFT: {
    label: 'Tạo nháp',
    color: 'bg-yellow-100 text-yellow-800',
  },
}
