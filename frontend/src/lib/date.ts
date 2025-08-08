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

export function formatMessageTime(sentAt: string | number | Date): string {
	const date = new Date(sentAt);
	const now = new Date();

	const diffMs = now.getTime() - date.getTime();
	const diffSeconds = Math.floor(diffMs / 1000);
	const diffMinutes = Math.floor(diffSeconds / 60);
	const diffHours = Math.floor(diffMinutes / 60);
	const diffDays = Math.floor(diffHours / 24);

	if (diffSeconds < 60) {
		return 'just now';
	}
	if (diffMinutes < 60) {
		return `${diffMinutes} minute${diffMinutes > 1 ? 's' : ''} ago`;
	}
	if (diffHours < 24) {
		return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
	}
	if (diffDays < 7) {
		return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
	}

	// Nếu muốn giờ và ngày cụ thể
	return date.toLocaleString([], {
		hour: '2-digit',
		minute: '2-digit',
		day: '2-digit',
		month: '2-digit',
		year: 'numeric',
	});
}
