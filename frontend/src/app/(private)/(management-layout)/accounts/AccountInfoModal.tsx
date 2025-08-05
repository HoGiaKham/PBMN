import Button from '@/components/ui/Button'
import { Account } from '@/features/account/types'
import { connectFacebookPages, getFacebookPages } from '@/features/facebook/services/facebookService'
import { FacebookPage } from '@/features/facebook/types'
import { ConnectFacebookPageDto } from '@/features/facebook/types/connect-facebook-page.dto'
import { useCallback, useEffect, useState } from 'react'
import FacebookPageItem from './FacebookPageItem'

type AccountInfoModalProps = {
	account?: Account,
	onClose: () => void
}

export default function AccountInfoModal({ account }: AccountInfoModalProps) {
	const [pages, setPages] = useState<FacebookPage[]>([])
	const [selectedChannels, setSelectedChannels] = useState<ConnectFacebookPageDto[]>([])

	const handleView = useCallback(async () => {
		try {
			if (!account?.accessToken) return
			const response = await getFacebookPages(account.accessToken)
			console.log(response)

			setPages(response.data || [])
		} catch (error) {
			console.error('Lỗi khi lấy trang Facebook:', error)
		}
	}, [account?.accessToken])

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

	return (
		<div className="min-w-[500px]">
			<div className='mb-4'>
				<Button type='button' onClick={handleConnectChannel}>
					Kết nối trang
				</Button>
			</div>
			<div className='flex flex-col'>
				{pages?.map(page => (
					<FacebookPageItem
						key={page.id}
						page={page}
						setSelectedChannels={handleSetSelectedChannels}
					/>
				))}
			</div>
		</div >
	)
}


