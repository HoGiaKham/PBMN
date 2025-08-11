import { GetNotificationsDto } from "@/features/notification/dto/get-notifications.dto";
import { deleteNotification, markNotificationRead } from "@/features/notification/services/notification-service";
import { NotificationStatus } from "@/features/notification/types";
import { Notification } from "@/features/notification/types/notification.type";
import { useNotificationsQuery } from "@/hooks/queries/useNotificationsQuery";
import clsx from "clsx";
import { Ban, Bell, CircleCheckBig, Info, Loader, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type NotificationDropdownProps = {
	showAlert?: boolean;
};

export default function NotificationOffcanvas({ showAlert }: NotificationDropdownProps) {
	const [open, setOpen] = useState(false);

	const params: Partial<GetNotificationsDto> = useMemo(() => ({ page: 1, limit: 10 }), []);

	const { data, isLoading, isError, refetch, isFetching } = useNotificationsQuery(params);

	const items = data?.data ?? [];

	const hasUnread = useMemo(() => items.some((n: any) => !n.isRead), [items]);

	const handleToggleOpen = useCallback(() => {
		setOpen((prev) => {
			const next = !prev;
			if (next) refetch();
			return next;
		});
	}, [refetch]);

	const handleClose = useCallback(() => setOpen(false), []);

	useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [open]);

	useEffect(() => {
		if (open) {
			const original = document.body.style.overflow;
			document.body.style.overflow = "hidden";
			return () => {
				document.body.style.overflow = original;
			};
		}
	}, [open]);

	const firstFocusableRef = useRef<HTMLButtonElement | null>(null);
	useEffect(() => {
		if (open) firstFocusableRef.current?.focus();
	}, [open]);

	const handleMarkRead = useCallback(async (id: number, isRead: boolean) => {
		try {
			await markNotificationRead(id, { isRead: !isRead });
			refetch();
		} catch (e) {
			console.error(e);
		}
	}, [refetch]);

	const handleDelete = useCallback(async (id: number) => {
		try {
			await deleteNotification(id);
			refetch();
		} catch (e) {
			console.error(e);
		}
	}, [refetch]);


	return (
		<div className="relative">
			<button
				onClick={handleToggleOpen}
				className="relative rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow"
				aria-label="Notifications"
			>
				<Bell size={22} className="text-gray-700" />
				{(showAlert || hasUnread) && (
					<span className="absolute -top-[5px] -right-[5px] w-[12px] h-[12px]">
						<span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping"></span>
						<span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex rounded-full h-[10px] w-[10px] bg-red-600"></span>
					</span>
				)}
			</button>

			<div
				className={clsx(
					"fixed inset-0 z-50 transition-opacity duration-200",
					open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none",
					"bg-black/30"
				)}
				onClick={handleClose}
				aria-hidden="true"
			/>

			<aside
				role="dialog"
				aria-modal="true"
				aria-label="Bảng thông báo"
				className={clsx(
					"fixed right-0 top-0 h-dvh w-full max-w-[420px] z-[60] bg-white border-l border-line shadow-xl",
					"transition-transform duration-300 will-change-transform",
					open ? "translate-x-0" : "translate-x-full"
				)}
			>
				<div className="sticky top-0 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b border-line p-3 flex items-center justify-between">
					<div className="flex items-center gap-2">
						<span className="font-semibold text-lg">Thông báo</span>
						{isFetching && <span className="text-xs text-gray-500 font-medium">Đang tải...</span>}
					</div>
					<button
						ref={firstFocusableRef}
						onClick={handleClose}
						className="inline-flex items-center justify-center rounded-md border border-line w-8 h-8"
						aria-label="Đóng"
					>
						<X size={18} />
					</button>
				</div>

				<ul className="max-h-[calc(100dvh-56px)] overflow-y-auto custom-scrollbar">
					{isLoading && (
						<li className="px-4 py-6 text-sm text-gray-500 font-medium text-center">Đang tải danh sách...</li>
					)}
					{isError && !isLoading && (
						<li className="px-4 py-3 text-sm text-red-600">
							Có lỗi khi tải thông báo.
							<button onClick={() => refetch()} className="ml-2 text-blue-600 underline">Thử lại</button>
						</li>
					)}
					{!isLoading && !isError && items.length === 0 && (
						<li className="px-4 py-6 text-sm text-gray-500 font-medium text-center">Chưa có thông báo nào.</li>
					)}
					{!isLoading && !isError && items.map((n: Notification) => (
						<li key={n.id} className="px-4 py-5 text-sm border-b border-line cursor-pointer hover:bg-gray-50 group">
							<div className="flex items-start gap-4">
								<NotificationIcon status={n.status} />
								{/* <span className={clsx("mt-1 inline-block w-2 h-2 rounded-full", n.isRead ? "bg-gray-300" : "bg-blue-500")} title={n.isRead ? "Đã đọc" : "Chưa đọc"} /> */}
								<div className="flex-1 min-w-0">
									<div className="flex items-center justify-between gap-2">
										<p className={clsx("font-medium truncate", n.isRead ? "text-gray-600" : "text-gray-900")}>{n.title}</p>
										<span className="text-[11px] text-gray-400 shrink-0">{new Date(n.createdAt).toLocaleString()}</span>
									</div>
									<p className={clsx("mt-0.5 text-xs line-clamp-2", n.isRead ? "text-gray-500" : "text-gray-700")}>{n.content}</p>
									{/* <div className="mt-2 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition">
										<button className="text-xs text-blue-600 hover:underline" onClick={(e) => { e.stopPropagation(); handleMarkRead(n.id, n.isRead); }}>{n.isRead ? "Đánh dấu chưa đọc" : "Đánh dấu đã đọc"}</button>
										<button className="text-xs text-red-600 hover:underline" onClick={(e) => { e.stopPropagation(); handleDelete(n.id); }}>Xóa</button>
									</div> */}
								</div>
							</div>
						</li>
					))}
				</ul>
			</aside>
		</div>
	);
}

type NotificationIconProps = {
	status: NotificationStatus;
};

const NotificationIcon = ({ status }: NotificationIconProps) => {
	const baseWrapper = "w-[32px] h-[32px] rounded-md flex items-center justify-center";
	switch (status) {
		case "success":
			return (
				<div className={clsx(baseWrapper, "bg-green-100")}>
					<CircleCheckBig className="text-green-600" />
				</div>
			);
		case "done":
			return (
				<div className={clsx(baseWrapper, "bg-yellow-100")}>
					<CircleCheckBig className="text-yellow-600" />
				</div>
			);
		case "failed":
			return (
				<div className={clsx(baseWrapper, "bg-red-100")}>
					<Ban className="text-red-600" />
				</div>
			);
		case "processing":
			return (
				<div className={clsx(baseWrapper, "bg-blue-100")}>
					<Loader className="text-blue-600" />
				</div>
			);
		default:
			return (
				<div className={clsx(baseWrapper, "bg-primary-bg")}>
					<Info className="text-primary" size={20} />
				</div>
			);
	}
};