import { useChannelsQuery } from '@/hooks/queries/useChannelsQuery';
import Image from 'next/image';
import Link from 'next/link';


export default function FacebookPageMenu() {
	const { data } = useChannelsQuery({ isActive: true });

	return (
		<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
			{data?.map(item => (
				<Link
					key={item.id}
					href={`chat/${item.id}`}
					className="block bg-white shadow-md hover:shadow-lg transition-shadow rounded-lg p-4 border border-line hover:border-blue-400"
				>
					<div className="font-semibold text-lg text-blue-600 mb-2">
						<Image
							src={item.providerPicture || './default-image.png'}
							alt={`${item.accountId} avatar`}
							width={50}
							height={50}
							unoptimized
						/>
					</div>
					<div className="font-semibold text-lg text-blue-600 mb-2">{item.providerName}</div>
					<div className="text-sm text-gray-500">ID: {item.id}</div>
					<div className="text-sm text-gray-500">Provider ID: {item.providerId}</div>
				</Link>
			))}
		</div>
	)
}
