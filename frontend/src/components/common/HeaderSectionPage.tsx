import { ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { JSX, ReactNode } from 'react';

interface HeaderSectionPageProps {
	icon: ReactNode;
	title: string;
	subTitle: string;
	children?: ReactNode;
	showBackButton?: boolean;
	labels?: string[],
}

export default function HeaderSectionPage({
	icon,
	title,
	subTitle,
	children,
	showBackButton,
	labels
}: HeaderSectionPageProps): JSX.Element {
	const router = useRouter();

	return (
		<div className="bg-[#F4F5F7] px-6 py-4 flex justify-between items-center">
			<div className="flex items-center space-x-4">
				<div
					className="text- w-[52px] h-[52px] flex items-center justify-center bg-white rounded-md"
					style={{ boxShadow: 'rgba(0, 0, 0, 0.24) 0px 3px 8px' }}
				>
					{icon}
				</div>
				<div>
					<h1 className="text-xl font-semibold mb-0.5">{title}</h1>

					<div className='flex items-center gap-2'>
						{
							showBackButton ? (
								<button onClick={() => router.back()} className="text-black hover:text-primary transition-colors font-medium">{subTitle}</button>
							) : (
								<p className="text-gray-500 font-medium">{subTitle}</p>
							)
						}
						{labels?.map((label, index) => (
							<div key={index} className='flex items-center gap-2'>
								<ChevronRight className='w-[19px] text-gray-500' />
								<p className="text-gray-500 font-medium">
									{label}
								</p>
							</div>
						))}
					</div>
				</div>
			</div>
			<div>
				{children}
			</div>
		</div >
	);
}
