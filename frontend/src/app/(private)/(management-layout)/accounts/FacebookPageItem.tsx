import React, { useState } from 'react';
import Image from 'next/image';
import { Copy, Check } from 'lucide-react';
import { FacebookPage } from '@/features/facebook/types';

export interface FacebookPageItemProps {
	page: FacebookPage;
	setSelectedChannels?: (page: FacebookPage, checked: boolean) => void;
}

const FacebookPageItem: React.FC<FacebookPageItemProps> = ({
	page,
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
		<div className="p-4 border rounded bg-gray-50 flex gap-4 items-start relative">
			<input
				type="checkbox"
				onChange={handleCheck}
				className="absolute top-2 left-2 w-4 h-4"
			/>

			{page.picture?.data?.url && (
				<Image
					src={page.picture.data.url}
					alt={`${page.name} avatar`}
					width={50}
					height={50}
					className="rounded-full object-cover"
					unoptimized
				/>
			)}

			<div className="flex flex-col w-full pl-6">
				<div className="font-semibold text-lg">{page.name}</div>
				{page.category && (
					<div className="text-sm text-gray-600 mb-1 font-medium">
						Category: {page.category}
					</div>
				)}

				<div className="flex items-center gap-2 text-sm text-gray-600 font-medium">
					ID: {page.id}
					<button
						onClick={() => handleCopy(page.id, 'id')}
						className="text-blue-500 hover:text-blue-700"
						title="Copy Page ID"
					>
						{copiedField === 'id' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
					</button>
				</div>

				<div className="flex items-center gap-2 mt-2 text-sm text-gray-600 font-medium">
					<div className="min-w-[100px]">Access Token:</div>
					<div className="relative max-w-[300px] overflow-hidden text-ellipsis whitespace-nowrap bg-white px-2 py-1 border rounded text-xs">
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
