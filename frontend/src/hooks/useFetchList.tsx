import { useEffect, useState, useCallback } from 'react'

type FetcherFn<T> = () => Promise<T[]>

export function useFetchList<T>(fetcher: FetcherFn<T>) {
	const [data, setData] = useState<T[]>([])
	const [loading, setLoading] = useState(false)
	const [error, setError] = useState<Error | null>(null)

	const fetchData = useCallback(async () => {
		setLoading(true)
		setError(null)
		try {
			const result = await fetcher()
			setData(result)
		} catch (err) {
			setError(err as Error)
			setData([])
		} finally {
			setLoading(false)
		}
	}, [fetcher])

	useEffect(() => {
		fetchData()
	}, [fetchData])

	return { data, loading, error, refetch: fetchData }
}
