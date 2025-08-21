import Button from '@/components/ui/Button'
import { ToastMessage } from '@/components/ui/ToastMessage'
import { Account } from '@/features/account/types'
import { getAllChannels } from '@/features/channel/services/channel-service'
import { Channel, ChannelProviderEnum } from '@/features/channel/types'
import { ConnectFacebookPageDto } from '@/features/facebook/dto/connect-facebook-page.dto'
import {
  connectFacebookPages,
  getFacebookPages,
} from '@/features/facebook/services/facebook-service'
import { FacebookPage, FacebookPageWithStatus } from '@/features/facebook/types'
import { useCallback, useEffect, useState } from 'react'
import { forkJoin, from } from 'rxjs'
import { toast } from 'sonner'
import FacebookPageItem from './FacebookChanneltem'
import FacebookInvalidChannelItem from './FacebookInvalidChannelItem'

type FacebookChannelListProps = {
  account?: Account
}

export default function FacebookChannelList({ account }: FacebookChannelListProps) {
  const [pages, setPages] = useState<FacebookPageWithStatus[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [error, setError] = useState<string | null>(null)
  const [selectedChannels, setSelectedChannels] = useState<ConnectFacebookPageDto[]>([])

  const handleView = useCallback(() => {
    if (!account) {
      setPages([])
      setChannels([])
      setSelectedChannels([])
      return
    }

    setError(null)
    const accessToken = account?.accountUsers[0].accessToken
    if (!accessToken) return

    const facebookPages$ = from(getFacebookPages(accessToken))
    const allChannels$ = from(getAllChannels({ accountId: account.id }))

    forkJoin([facebookPages$, allChannels$]).subscribe({
      next: ([pagesResponse, channelsResponse]) => {
        const fbPages: FacebookPage[] = pagesResponse.data || []

        const pagesWithStatus: FacebookPageWithStatus[] = fbPages.map((fbPage) => {
          const matchedChannel = channelsResponse.find(
            (channel) =>
              channel.provider === ChannelProviderEnum.FACEBOOK && channel.providerId === fbPage.id,
          )

          const isConnected = !!matchedChannel
          return {
            ...fbPage,
            isConnected,
            isActive: matchedChannel?.accountChannels?.[0]?.isActive,
          }
        })

        setChannels(
          channelsResponse.filter(
            (channel) =>
              pagesResponse.data.findIndex((page) => page.id === channel.providerId) === -1,
          ),
        )
        setPages(pagesWithStatus)
      },
      error: (err) => {
        setPages([])
        setChannels([])
        setSelectedChannels([])
        setError('Lỗi khi lấy dữ liệu trang')
        console.error('❌ Lỗi khi lấy dữ liệu:', err)
      },
    })
  }, [account])

  useEffect(() => {
    handleView()
  }, [handleView])

  const handleConnectChannel = async () => {
    try {
      setError(null)
      const response = await connectFacebookPages(selectedChannels)
      if (response.success) {
        handleView()
        setSelectedChannels([])
      } else {
        toast.custom(
          () => <ToastMessage status={'failed'} type={'ERROR'} title={'Kết nối kênh thất bại'} />,
          {},
        )
      }
    } catch {
      toast.custom(
        () => <ToastMessage status={'failed'} type={'ERROR'} title={'Kết nối kênh thất bại'} />,
        {},
      )
    }
  }

  const handleSetSelectedChannels = useCallback(
    (page: FacebookPage, checked: boolean) => {
      if (!account?.id) return

      const dto: ConnectFacebookPageDto = {
        id: page.id,
        name: page.name,
        accessToken: page.access_token,
        category: page.category,
        pictureUrl: page.picture?.data?.url,
        accountId: account?.id,
        tasks: page.tasks
      }

      setSelectedChannels((prev) => {
        if (checked) {
          return prev.some((p) => p.id === dto.id) ? prev : [...prev, dto]
        }
        return prev.filter((p) => p.id !== dto.id)
      })
    },
    [account?.id],
  )

  const handleSelectAll = useCallback(() => {
    if (!account?.id) return

    const newSelected: ConnectFacebookPageDto[] = pages
      .filter((page) => !page.isConnected)
      .map((page) => ({
        id: page.id,
        name: page.name,
        accessToken: page.access_token,
        category: page.category,
        pictureUrl: page.picture?.data?.url,
        accountId: account.id,
      }))

    setSelectedChannels(newSelected)
  }, [account?.id, pages])

  return (
    <div className="w-full">
      <div className="mb-4 flex gap-3 justify-between items-center">
        <h3 className="font-semibold text-lg">Danh sách trang Facebook</h3>
        <div className="flex items-center gap-3">
          <Button type="button" onClick={handleConnectChannel}>
            Kết nối trang
          </Button>

          <Button type="button" className="hidden" variant="secondary" onClick={handleSelectAll}>
            Chọn tất cả
          </Button>
        </div>
      </div>
      {error && <div className="font-semibold py-5 text-center">{error}</div>}

      {channels.length > 0 && (
        <div className="w-full p-4 border border-line mb-4 rounded-md">
          <div className="italic font-semibold text-sm mb-3 text-red-800">
            * Trang được lưu trong hệ thống nhưng không được cung cấp quyền truy cập.
          </div>
          <div className="grid grid-cols-2 gap-4 w-full">
            {channels.map((channel) => (
              <FacebookInvalidChannelItem key={channel.id} channel={channel} />
            ))}
          </div>
        </div>
      )}

      <div className="max-h-[400px] custom-scrollbar overflow-x-auto overflow-y-auto border border-line rounded">
        <table className="w-full min-w-[1000px] text-[0.95rem]">
          <thead className="bg-gray-100 text-left sticky top-0 z-10">
            <tr>
              <th className="px-2 py-3 text-center min-w-[100px]">Kết nối</th>
              <th className="px-2 py-3 min-w-[400px]">Tài khoản</th>
              <th className="px-2 py-3 min-w-[200px]">Trạng thái</th>
              <th className="px-2 py-3 w-full">Quyền truy cập</th>
            </tr>
          </thead>
          <tbody>
            {pages.map((page) => (
              <FacebookPageItem
                key={page.id}
                page={page}
                setSelectedChannels={handleSetSelectedChannels}
                selected={selectedChannels.some((p) => p.id === page.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
