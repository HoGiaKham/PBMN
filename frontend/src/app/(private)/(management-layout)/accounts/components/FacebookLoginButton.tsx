import Image from "next/image"

export function FacebookLoginButton() {
	const handleLogin = () => {
		window.location.href = '/api/auth/facebook'
	}

	return (
		<button
			type='button'
			onClick={handleLogin}
			className="flex items-center text-[0.925rem] h-[44px] gap-3 px-4 py-2 bg-primary hover:bg-primary-hover border border-line text-white rounded-df font-medium transition"
		>
			<Image
				src="https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/facebook-app-round-white-icon.png"
				alt="Facebook"
				width={19}
				height={19}
				unoptimized
			/>
			<span className='leading-none'>
				Đăng nhập bằng Facebook
			</span>
		</button>
	)
}

