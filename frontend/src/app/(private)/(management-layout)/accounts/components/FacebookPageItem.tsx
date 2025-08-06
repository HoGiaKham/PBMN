import { FacebookPageWithStatus } from '@/features/facebook/types';
import { Check, Copy } from 'lucide-react';
import Image from 'next/image';
import React, { useState } from 'react';

export interface FacebookPageItemProps {
	page: FacebookPageWithStatus;
	selected: boolean;
	setSelectedChannels?: (page: FacebookPageWithStatus, checked: boolean) => void;
}

const FacebookPageItem: React.FC<FacebookPageItemProps> = ({
	page,
	selected,
	setSelectedChannels,
}) => {
	const [copiedField, setCopiedField] = useState<string | null>(null);

	const handleCopy = async (text: string, field: 'id' | 'token') => {
		try {
			await navigator.clipboard.writeText(text);
			setCopiedField(field);
			setTimeout(() => setCopiedField(null), 1500);
		} catch (err) {
			console.error('Copy failed', err);
		}
	};

	const handleCheck = (e: React.ChangeEvent<HTMLInputElement>) => {
		setSelectedChannels?.(page, e.target.checked);
	};

	return (
		<div className="w-full relative p-4 border border-gray-200 rounded-lg bg-gray-50 flex gap-4 items-start hover:shadow-sm transition">
			{/* Checkbox nằm góc trái trên cùng */}
			<input
				type="checkbox"
				onChange={handleCheck}
				checked={selected}
				className="absolute top-3 left-3 w-4 h-4"
			/>

			{/* Ảnh avatar */}
			{page.picture?.data?.url && (
				<Image
					src={page.picture.data.url}
					alt={`${page.name} avatar`}
					width={50}
					height={50}
					className="rounded-full object-cover mt-1 ml-2"
					unoptimized
				/>
			)}

			{/* Nội dung bên phải */}
			<div className="flex flex-col w-full pl-2">
				{/* Tên + trạng thái */}
				<div className="flex items-center justify-between">
					<div className="font-semibold text-lg">{page.name}</div>
					{page.isConnected && !page.tokenNeedsRefresh && (
						<span className="text-green-600 text-sm font-medium">Đã kết nối</span>
					)}
					{page.tokenNeedsRefresh && (
						<span className="text-yellow-600 text-sm font-medium">Cần làm mới token</span>
					)}
					{!page.isConnected && (
						<span className="text-gray-500 text-sm font-medium">Chưa kết nối</span>
					)}
				</div>

				{/* Trạng thái kích hoạt */}
				<div className="text-sm text-gray-600 mb-1">
					<span className="font-medium text-gray-700">Trạng thái:</span> {page.isActive ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
				</div>

				{/* Page ID */}
				<div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
					<div className="min-w-[100px]">ID:</div>
					<div>{page.id}</div>
					<button
						onClick={() => handleCopy(page.id, 'id')}
						className="text-blue-500 hover:text-blue-700"
						title="Copy Page ID"
					>
						{copiedField === 'id' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
					</button>
				</div>

				{/* Token */}
				<div className="flex items-center gap-2 mt-2 text-sm text-gray-600 font-medium">
					<div className="min-w-[100px]">Access Token:</div>
					<div className="relative max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap bg-white px-2 py-1 border border-gray-200 rounded text-xs">
						{page.access_token}
					</div>
					<button
						onClick={() => handleCopy(page.access_token, 'token')}
						className="text-blue-500 hover:text-blue-700"
						title="Copy Access Token"
					>
						{copiedField === 'token' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
					</button>
				</div>
			</div>
		</div>
	);
};

export default React.memo(FacebookPageItem);
