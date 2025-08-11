'use client'

import { useEffect, useState } from 'react'
import { Account } from '@/features/account/types'
import { FacebookAdAccount } from '@/features/facebook/types'
import { connectFacebookAdAccounts, getFacebookAdAccounts } from '@/features/facebook/services/facebook-service'
import Button from '@/components/ui/Button'

type FacebookAccountModalProps = {
	account?: Account
}

export default function FacebookAdAccountModal({ account }: FacebookAccountModalProps) {
	const [adAccounts, setAdAccounts] = useState<FacebookAdAccount[]>([])
	const [selectedAdAccounts, setSelectedAdAccounts] = useState<FacebookAdAccount[]>([])

	useEffect(() => {
		const fetchAdsAccounts = async () => {

			if (!account) {
				setAdAccounts([])
				setSelectedAdAccounts([])
				return;
			}

			const accessToken = account?.accountUsers[0].accessToken
			if (!accessToken) return

			try {
				const result = await getFacebookAdAccounts(accessToken)
				setAdAccounts(result.data)
			} catch (error) {
				console.error('Failed to load ad accounts:', error)
			}
		}

		fetchAdsAccounts()
	}, [account])

	const toggleSelect = (acc: FacebookAdAccount) => {
		setSelectedAdAccounts((prev) => {
			if (prev.find(item => item.id === acc.id)) {
				return prev.filter((item) => item.id !== acc.id)
			}
			const data = prev.filter((item) => item.id !== acc.id)
			return [...data, acc]
		})
	}

	const handleConnect = async () => {
		console.log(account);

		if (!account?.id) return

		try {
			const response = await connectFacebookAdAccounts(account?.id, selectedAdAccounts)
			console.log(response)
			if (response.success) {
				setSelectedAdAccounts([])
			} else {

			}

		} catch (error) {
			console.log(error)
		}
	}

	return (
		<div className="w-full">
			<div className='mb-4 flex gap-3 justify-between items-center'>
				<h3 className='font-semibold text-lg'>
					Tài khoản quảng cáo Facebook
				</h3>
				<div className="flex items-center gap-3">
					<Button type='button' onClick={handleConnect}>
						Kết nối tài khoản
					</Button>
				</div>
			</div>

			<table className="w-full text-sm border border-gray-200 rounded overflow-hidden">
				<thead className="bg-gray-100 text-left">
					<tr>
						<th className="p-2">
							<input
								type="checkbox"
							// checked={selectedIds.length === adAccounts.length && adAccounts.length > 0}
							// onChange={toggleSelectAll}
							/>
						</th>
						<th className="p-2">Tên tài khoản</th>
						<th className="p-2">ID</th>
						<th className="p-2">Trạng thái</th>
						<th className="p-2">Tiền tệ</th>
						<th className="p-2">Chi tiêu</th>
					</tr>
				</thead>
				<tbody>
					{adAccounts.map((acc) => (
						<tr key={acc.id} className="font-medium border-t hover:bg-gray-50">
							<td className="p-2">
								<input
									type="checkbox"
									checked={selectedAdAccounts.includes(acc)}
									onChange={() => toggleSelect(acc)}
								/>
							</td>
							<td className="p-2">{acc.name}</td>
							<td className="p-2">{acc.id}</td>
							<td className="p-2">
								{getAccountStatusLabel(acc.account_status)}
							</td>
							<td className="p-2">{acc.currency}</td>
							<td className="p-2">{formatAmount(acc.amount_spent)} {acc.currency}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

// 👉 Helper để hiển thị trạng thái tài khoản
function getAccountStatusLabel(status: number): string {
	const map: Record<number, string> = {
		1: 'Hoạt động',
		2: 'Bị vô hiệu hóa',
		3: 'Chưa thanh toán',
		7: 'Chờ phê duyệt',
		101: 'Đã đóng',
	}
	return map[status] || 'Không xác định'
}

// 👉 Format số tiền (có thể cải tiến)
function formatAmount(value?: string): string {
	const number = parseFloat(value || '0')
	return number.toLocaleString('vi-VN')
}
