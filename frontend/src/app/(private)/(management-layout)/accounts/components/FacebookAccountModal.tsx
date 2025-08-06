import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { getAllChannels } from '@/features/channel/services/channel-service'
import { connectFacebookPages, getFacebookPages } from '@/features/facebook/services/facebook-service'
import { FacebookPage, FacebookPageWithStatus } from '@/features/facebook/types'
import { ConnectFacebookPageDto } from '@/features/facebook/dto/connect-facebook-page.dto'
import { useCallback, useEffect, useState } from 'react'
import { forkJoin, from } from 'rxjs'
import FacebookPageItem from './FacebookPageItem'

type FacebookAccountModalProps = {
	account?: Account,
	onClose: () => void
}

export default function FacebookAccountModal({ account }: FacebookAccountModalProps) {
	const [pages, setPages] = useState<FacebookPageWithStatus[]>([])
	const [selectedChannels, setSelectedChannels] = useState<ConnectFacebookPageDto[]>([])

	const handleView = useCallback(() => {
		const accessToken = account?.accountUsers[0].accessToken;
		if (!accessToken) return;

		const facebookPages$ = from(getFacebookPages(accessToken));
		const allChannels$ = from(getAllChannels());

		forkJoin([facebookPages$, allChannels$]).subscribe({
			next: ([pagesResponse, channelsResponse]) => {
				const fbPages: FacebookPage[] = pagesResponse.data || []

				const pagesWithStatus: FacebookPageWithStatus[] = fbPages.map((fbPage) => {
					const matchedChannel = channelsResponse.find(
						(channel) =>
							channel.provider === 'facebook' &&
							channel.providerId === fbPage.id
					)

					const isConnected = !!matchedChannel
					const storedToken = matchedChannel?.accountChannels?.[0]?.accessToken
					const tokenNeedsRefresh = storedToken !== undefined ? storedToken !== fbPage.access_token : undefined

					console.log(matchedChannel?.accountChannels?.[0]?.accessToken,
						storedToken !== undefined ? storedToken !== fbPage.access_token : undefined
						, fbPage.access_token
					);



					return {
						...fbPage,
						isConnected,
						tokenNeedsRefresh,
						isActive: matchedChannel?.accountChannels?.[0]?.isActive
					}
				})

				setPages(pagesWithStatus)
			},
			error: (err) => {
				console.error('❌ Lỗi khi lấy dữ liệu:', err)
			},
		})
	}, [account]);

	useEffect(() => {
		handleView()
	}, [handleView])

	const handleConnectChannel = async () => {
		try {
			const response = await connectFacebookPages(selectedChannels);
			console.log(response);
		} catch (error) {
			console.log(error);
		}
	}

	const handleSetSelectedChannels = useCallback(
		(page: FacebookPage, checked: boolean) => {
			if (!account?.id) return;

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
			.filter((page) => !page.isConnected || page.tokenNeedsRefresh)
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
		<div className="w-[1200px]">
			<div className='mb-4'>
				<Button type='button' onClick={handleConnectChannel}>
					Kết nối trang
				</Button>

				<Button type="button" variant="secondary" onClick={handleSelectAll}>
					Chọn tất cả
				</Button>
			</div>
			<div className='grid grid-cols-2 gap-4 w-full'>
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


