'use client';

import { useEffect, useState } from 'react';
import { Account } from '@/features/account/types';
import { FacebookAdAccount } from '@/features/facebook/types';
import { getFacebookAdAccounts } from '@/features/facebook/services/facebook-service';
import Button from '@/components/ui/Button';

type FacebookAccountModalProps = {
	account?: Account;
	onClose: () => void;
};

export default function FacebookAdAccountModal({ account, onClose }: FacebookAccountModalProps) {
	const [adAccounts, setAdAccounts] = useState<FacebookAdAccount[]>([]);
	const [selectedIds, setSelectedIds] = useState<string[]>([]);

	useEffect(() => {
		const fetchAdsAccounts = async () => {
			const accessToken = account?.accountUsers[0].accessToken;
			if (!accessToken) return;

			try {
				const result = await getFacebookAdAccounts(accessToken);
				setAdAccounts(result.data);
			} catch (error) {
				console.error('Failed to load ad accounts:', error);
			}
		};

		fetchAdsAccounts();
	}, [account]);

	const toggleSelect = (id: string) => {
		setSelectedIds((prev) =>
			prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
		);
	};

	const toggleSelectAll = () => {
		if (selectedIds.length === adAccounts.length) {
			setSelectedIds([]);
		} else {
			setSelectedIds(adAccounts.map((acc) => acc.id));
		}
	};

	return (
		<div className="w-full">
			<div className='mb-4 flex gap-3 justify-between items-center'>
				<h3 className='font-semibold text-lg'>
					Tài khoản quảng cáo Facebook
				</h3>
				<div className="flex items-center gap-3">
					<Button type='button' >
						Kết nối tài khoản
					</Button>

					<Button type="button" variant="secondary"  >
						Chọn tất cả
					</Button>
				</div>
			</div>

			<table className="w-full text-sm border border-gray-200 rounded overflow-hidden">
				<thead className="bg-gray-100 text-left">
					<tr>
						<th className="p-2">
							<input
								type="checkbox"
								checked={selectedIds.length === adAccounts.length && adAccounts.length > 0}
								onChange={toggleSelectAll}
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
									checked={selectedIds.includes(acc.id)}
									onChange={() => toggleSelect(acc.id)}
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
	);
}

// 👉 Helper để hiển thị trạng thái tài khoản
function getAccountStatusLabel(status: number): string {
	const map: Record<number, string> = {
		1: 'Hoạt động',
		2: 'Bị vô hiệu hóa',
		3: 'Chưa thanh toán',
		7: 'Chờ phê duyệt',
		101: 'Đã đóng',
	};
	return map[status] || 'Không xác định';
}

// 👉 Format số tiền (có thể cải tiến)
function formatAmount(value?: string): string {
	const number = parseFloat(value || '0');
	return number.toLocaleString('vi-VN');
}
