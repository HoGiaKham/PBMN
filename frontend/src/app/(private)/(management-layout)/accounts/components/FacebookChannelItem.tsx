import { Channel } from '@/features/channel/types';
import Image from 'next/image';
import React from 'react';

export interface FacebookChannelItemProps {
	channel: Channel;
}

const FacebookChannelItem: React.FC<FacebookChannelItemProps> = ({ channel }) => {

	return (
		<div className='flex gap-3 w-full relative p-2.5 border rounded-md bg-gray-50 border-line'>
			{channel.providerPicture && (
				<Image
					src={channel.providerPicture}
					alt={`${channel.providerName} avatar`}
					width={50}
					height={50}
					className="max-w-[50px] max-h-[50px] rounded-md object-cover"
					unoptimized
				/>
			)}
			<div className="flex-1">
				<div className="font-semibold text-base">{channel.providerName}</div>
				<div>
				</div>
			</div>
		</div>

	);
};

export default React.memo(FacebookChannelItem);
