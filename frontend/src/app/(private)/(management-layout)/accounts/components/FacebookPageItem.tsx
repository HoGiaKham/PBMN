import { FacebookPageWithStatus } from '@/features/facebook/types';
import clsx from 'clsx';
import Image from 'next/image';
import React, { useState } from 'react';

export interface FacebookPageItemProps {
	page: FacebookPageWithStatus;
	selected: boolean;
	setSelectedChannels?: (page: FacebookPageWithStatus, checked: boolean) => void;
}

const FacebookPageItem: React.FC<FacebookPageItemProps> = ({ page, selected, setSelectedChannels }) => {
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

	return (
		<div
			onClick={() => setSelectedChannels?.(page, !selected)}
			className={clsx(
				'flex gap-3 w-full relative p-2.5 border rounded-md bg-gray-50 hover:shadow-sm transition cursor-pointer',
				selected ? 'shadow border-primary' : 'border-line'
			)}
		>
			{/* (Hidden) Checkbox để giữ logic cũ nếu cần */}
			<input
				type="checkbox"
				checked={selected}
				readOnly
				className="hidden"
			/>

			{/* Badge trạng thái */}

			{page.picture?.data?.url && (
				<Image
					src={page.picture.data.url}
					alt={`${page.name} avatar`}
					width={50}
					height={50}
					className="max-w-[50px] max-h-[50px] rounded-md object-cover"
					unoptimized
				/>
			)}
			<div className="flex-1">
				<div className="font-semibold text-base">{page.name}</div>
				<div className="flex gap-8 items-center">
					<div
						className={clsx(
							'flex items-center gap-1.5 min-w-max text-sm font-semibold mt-1',
							page.isActive ? 'text-green-900' : 'text-red-800'
						)}
					>
						<p className={clsx(
							'w-[6px] h-[6px] rounded-full relative top-[-1px]',
							page.isActive ? 'bg-green-900' : 'bg-red-800'
						)}></p>
						<span>
							{page.isActive ? 'Đã kích hoạt' : 'Chưa kích hoạt'}
						</span>
					</div>
					<div
						className={clsx(
							'flex items-center gap-1.5 min-w-max text-sm font-semibold mt-1',
							page.isConnected ? 'text-green-900' : 'text-red-800'
						)}
					>
						<p className={clsx(
							'w-[6px] h-[6px] rounded-full relative top-[-1px]',
							page.isConnected ? 'bg-green-900' : 'bg-red-800'
						)}></p>
						<span>
							{page.isConnected ? 'Kênh đã lưu' : 'Kênh mới'}
						</span>
					</div>
				</div>
			</div>


			{/* <div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
						<div className="min-w-[100px]">ID:</div>
						<div>{page.id}</div>
						<button
							onClick={(e) => {
								e.stopPropagation(); // Ngăn click lan ra ngoài
								handleCopy(page.id, 'id');
							}}
							className="text-blue-500 hover:text-blue-700"
							title="Copy Page ID"
						>
							{copiedField === 'id' ? (
								<Check className="w-4 h-4" />
							) : (
								<Copy className="w-4 h-4" />
							)}
						</button>
					</div>

					<div className="flex items-center gap-2 mt-2 text-sm text-gray-600 font-medium">
						<div className="min-w-[100px]">Access Token:</div>
						<div className="relative max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap bg-white px-2 py-1 border border-gray-200 rounded text-xs">
							{page.access_token}
						</div>
						<button
							onClick={(e) => {
								e.stopPropagation(); // Ngăn click lan ra ngoài
								handleCopy(page.access_token, 'token');
							}}
							className="text-blue-500 hover:text-blue-700"
							title="Copy Access Token"
						>
							{copiedField === 'token' ? (
								<Check className="w-4 h-4" />
							) : (
								<Copy className="w-4 h-4" />
							)}
						</button>
					</div> */}
		</div>

	);
};

export default React.memo(FacebookPageItem);
