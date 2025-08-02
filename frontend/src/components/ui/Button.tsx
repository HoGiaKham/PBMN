import React from 'react';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
	variant?: 'primary' | 'secondary';
	children: React.ReactNode;
};

const variantClasses: Record<string, string> = {
	primary: 'bg-blue-600 text-white hover:bg-blue-700',
	secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
};

export default function Button({
	variant = 'primary',
	children,
	className = '',
	...props
}: ButtonProps) {
	const baseClass =
		'px-3.5 py-2 rounded-md font-medium transition-colors duration-200 focus:outline-none';

	const variantClass = variantClasses[variant] || '';

	return (
		<button className={`${baseClass} ${variantClass} ${className}`} {...props}>
			{children}
		</button>
	);
}
