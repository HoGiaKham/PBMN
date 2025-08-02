import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";

export type MenuItem = {
	label: string;
	href: string;
	icon?: ReactNode;
};

type SidebarMenuProps = {
	items: MenuItem[];
};

export default function SidebarMenu({ items }: SidebarMenuProps) {
	const pathname = usePathname();

	return (
		<nav className="space-y-1">
			{items.map((item) => {
				const isActive = pathname.startsWith(item.href);

				const baseClasses =
					"font-semibold text-[0.9rem] flex items-center gap-3 px-2.5 py-3 rounded-md transition-all";
				const activeClasses = "bg-blue-100 text-blue-700";
				const inactiveClasses = "text-gray-700 hover:text-blue-600 hover:bg-gray-100";

				return (
					<Link
						key={item.href}
						href={item.href}
						className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
					>
						{item.icon}
						<span className="leading-none relative top-[1px]">{item.label}</span>
					</Link>
				);
			})}
		</nav>
	);
}
