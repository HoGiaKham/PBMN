import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { getAllChannels } from '@/features/channel/services/channel-service'
import { connectFacebookPages, getFacebookPages } from '@/features/facebook/services/facebook-service'
import { FacebookPage, FacebookPageWithStatus } from '@/features/facebook/types'
import { ConnectFacebookPageDto } from '@/features/facebook/dto/connect-facebook-page.dto'
import { useCallback, useEffect, useState } from 'react'
import { forkJoin, from } from 'rxjs'
import FacebookPageItem from './FacebookPageItem'
import { ChannelProviderEnum } from '@/features/channel/types'
import { toast } from 'sonner'

type FacebookAccountModalProps = {
	account?: Account
}

export default function FacebookAccountModal({ account }: FacebookAccountModalProps) {
	const [pages, setPages] = useState<FacebookPageWithStatus[]>([])
	const [error, setError] = useState<string | null>(null)
	const [selectedChannels, setSelectedChannels] = useState<ConnectFacebookPageDto[]>([])

	const handleView = useCallback(() => {

		if (!account) {
			setPages([])
			setSelectedChannels([])
			return;
		}

		setError(null)
		const accessToken = account?.accountUsers[0].accessToken
		if (!accessToken) return

		const facebookPages$ = from(getFacebookPages(accessToken))
		const allChannels$ = from(getAllChannels())

		forkJoin([facebookPages$, allChannels$]).subscribe({
			next: ([pagesResponse, channelsResponse]) => {
				const fbPages: FacebookPage[] = pagesResponse.data || []

				const pagesWithStatus: FacebookPageWithStatus[] = fbPages.map((fbPage) => {
					const matchedChannel = channelsResponse.find(
						(channel) =>
							channel.provider === ChannelProviderEnum.FACEBOOK &&
							channel.providerId === fbPage.id
					)

					const isConnected = !!matchedChannel
					return {
						...fbPage,
						isConnected,
						isActive: matchedChannel?.accountChannels?.[0]?.isActive
					}
				})

				setPages(pagesWithStatus)
			},
			error: (err) => {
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
				toast.success(response.message || 'Kết nối thành công', { duration: 3000 })
			} else {
				toast.error(response.message || 'Kết nối thất bại', { duration: 3000 })
			}
		} catch (error: any) {
			toast.error(error.message || 'Kết nối thất bại', { duration: 3000 })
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
			}

			setSelectedChannels((prev) => {
				if (checked) {
					return prev.some((p) => p.id === dto.id) ? prev : [...prev, dto]
				}
				return prev.filter((p) => p.id !== dto.id)
			})
		},
		[account?.id]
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
			<div className='mb-4 flex gap-3 justify-between items-center'>
				<h3 className='font-semibold text-lg'>
					Danh sách trang Facebook
				</h3>
				<div className="flex items-center gap-3">
					<Button type='button' onClick={handleConnectChannel}>
						Kết nối trang
					</Button>

					<Button type="button" variant="secondary" onClick={handleSelectAll}>
						Chọn tất cả
					</Button>
				</div>
			</div>
			{error &&
				<div className='font-semibold py-5 text-center'>
					{error}
				</div>
			}
			<div className='grid grid-cols-3 gap-4 w-full'>
				{pages?.map(page => (
					<FacebookPageItem
						key={page.id}
						page={page}
						setSelectedChannels={handleSetSelectedChannels}
						selected={selectedChannels.some(p => p.id === page.id)}
					/>
				))}
			</div>
		</div >
	)
}


