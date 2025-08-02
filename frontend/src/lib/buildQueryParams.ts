export default function buildQueryParams<T extends Record<string, any>>(params: T): URLSearchParams {
	const filteredEntries = Object.entries(params).filter(
		([_, value]) => value !== undefined && value !== null
	);

	const stringifiedEntries = filteredEntries.map(([key, value]) => [key, String(value)]);

	return new URLSearchParams(stringifiedEntries as [string, string][]);
}
