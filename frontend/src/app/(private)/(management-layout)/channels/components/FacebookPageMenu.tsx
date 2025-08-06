import { useChannelsQuery } from '@/hooks/queries/useChannelsQuery';
import Link from 'next/link';


export default function FacebookPageMenu() {
	const { data, isLoading, refetch } = useChannelsQuery()



	return (
		<div className='grid grid-cols-4 gap-2'>
			{data?.map(item => (
				<Link
					key={item.id}
					href={`chat/${item.id}`}
				>
					{item.id}
					{item.providerId}
					{item.providerName}
				</Link>
			))}
		</div>
	)
}
