export function formatDate(
	inputDate: Date | string | number,
	pattern = 'HH:mm dd/MM/yyyy'
): string {
	const date = new Date(inputDate);
	if (isNaN(date.getTime())) return '';

	const pad = (n: number) => n.toString().padStart(2, '0');

	const map: Record<string, string> = {
		dd: pad(date.getDate()),
		MM: pad(date.getMonth() + 1),
		yyyy: date.getFullYear().toString(),
		HH: pad(date.getHours()),
		mm: pad(date.getMinutes()),
		ss: pad(date.getSeconds()),
	};

	return pattern.replace(/dd|MM|yyyy|HH|mm|ss/g, match => map[match]);
}