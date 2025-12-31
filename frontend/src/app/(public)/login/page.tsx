"use client"

import { getProfile, login } from "@/features/auth/services/auth-service"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { setPermissions, setRoles } from "@/lib/shared/permissions-storage"
import { loadRuntimeConfig } from "@/lib/shared/loadRuntimeConfig"
import { LuLock as Lock, LuUser as User } from "react-icons/lu"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useEffect } from "react"

export default function LoginPage() {
  const router = useRouter()
  const { setCurrentUser } = useAuthStore()
  const [ready, setReady] = useState(false)
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    loadRuntimeConfig()
      .catch((err) => {
        console.error(err)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (!ready) return <div data-gated="true" />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError("")

    try {
      await login({ username, password })
      const res = await getProfile()
      if (res.id) {
        setCurrentUser(res)
        // Store permissions and roles in localStorage for frontend access
        // Roles and permissions are also in JWT token, but localStorage is faster for client-side checks
        if (res.permissions && Array.isArray(res.permissions)) {
          setPermissions(res.permissions)
        }
        if (res.roles && Array.isArray(res.roles)) {
          setRoles(res.roles)
        }
        // Redirect to home page after successful login
        router.push("/home")
      } else {
        setCurrentUser(null)
        setError("Đăng nhập thất bại")
      }
    } catch {
      setError("Đăng nhập thất bại")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-black flex flex-col lg:flex-row gap-2.5 overflow-hidden h-screen p-2.5">
      <div
        className="hidden lg:flex lg:w-[58%] relative rounded-md px-10 py-15 h-full max-h-full flex flex-col justify-end items-center text-center bg-cover bg-no-repeat bg-center"
        style={{
          backgroundImage: "url(/images/background-login.jpg)",
        }}
      >
        <div className="bg-[rgba(0,0,0,0.4)] w-full h-full absolute top-0 left-0 rounded-md"></div>
        <div className="relative z-[1]">
          <h1 className="text-4xl font-extrabold text-white mb-6 leading-snug">
            One Platform to Power
            <br />
            All Your Digital Growth
          </h1>
          <p className="text-gray-300 font-medium">
            SocialFlow centralizes your advertising data across multiple platforms into a single,
            easy-to-use dashboard. Track performance, optimize campaigns, and make smarter decisions
            - all in real time.
          </p>
        </div>
      </div>
      
      <div className="bg-[#fff] p-6 lg:p-10 flex-1 flex-col relative flex justify-center items-center h-full max-h-full rounded-md pb-[12vh] lg:pb-0">
        
        <div className="absolute top-[1.5vh] left-1/2 -translate-x-1/2 lg:left-5 lg:translate-x-0 w-[170px] h-[85px] lg:top-2.5">
          <Image src="/images/logo.png" alt="Logo" fill sizes="170px" className="object-contain" />
        </div>

        <div className="absolute bottom-[2.5vh] left-0 right-0 px-8 font-medium text-[0.8rem] flex flex-col-reverse lg:flex-row justify-between items-center gap-4 lg:gap-0 lg:bottom-5">
          <p className="text-slate-600 font-semibold text-center w-full lg:w-auto lg:text-left leading-tight text-[0.75rem] lg:text-[0.8rem]">
            © 2025 CÔNG TY TNHH TMDV
            <br className="block lg:hidden" />
             XNK PHÂN BÓN MIỀN NAM
          </p>

          <div className="w-full lg:w-auto flex justify-between lg:justify-end gap-0 lg:gap-6 border-b border-slate-200 pb-3 mb-1 lg:border-none lg:pb-0 lg:mb-0">
            <Link
              href={"/terms-of-service"}
              target="_blank"
              className="text-slate-600 hover:text-primary transition-colors font-semibold py-1"
            >
              Terms
            </Link>
            <Link
              href={"/privacy-policy"}
              target="_blank"
              className="text-slate-600 hover:text-primary transition-colors font-semibold py-1"
            >
              Privacy
            </Link>
            <Link
              href={"/data-deletion"}
              target="_blank"
              className="text-slate-600 hover:text-primary transition-colors font-semibold py-1"
            >
              Data Removal
            </Link>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="w-full max-w-[520px]">
          <div className="flex mb-[2.5vh] lg:mb-5 items-center space-x-2">
            <p className="w-10 h-10 flex items-center justify-center bg-[#DDEBE1] rounded-md">
              <Image
                src="/images/small-logo.png"
                alt="Company Logo"
                width={20}
                height={20}
                className="object-contain"
                sizes="20px"
              />
            </p>
            <p className="font-poppins font-semibold text-[#1F2937] text-[20px] tracking-tight leading-none">
              SocialFlow
            </p>
          </div>

          <h1 className="text-4xl font-bold mb-[2vh] lg:mb-4">Welcome back!</h1>
          
          <p className="mb-[3vh] lg:mb-6 font-medium text-gray-500 text-[0.95rem]">
            Start unlocking insights and managing everything in one place.
          </p>

          {error && <p className="text-red-500 text-sm mb-[2vh] lg:mb-4">{error}</p>}

          <div className="mb-[1.5vh] lg:mb-3 flex items-center bg-slate-100 rounded-df">
            <div className="h-[50px] w-[50px] flex items-center justify-center">
              <User size={21} className="text-slate-900" />
            </div>
            <input
              autoFocus
              type="text"
              id="username"
              placeholder="Tài khoản"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isSubmitting}
              className="text-[0.9rem] h-[46px] !outline-none flex-1 font-medium text-slate-900 pr-4 tracking-[-0.25px] leading-[1.25rem] placeholder:leading-[1.5rem] placeholder:tracking-tight placeholder-slate-700 bg-transparent"
              required
            />
          </div>

          <div className="mb-[2.5vh] lg:mb-5 flex items-center bg-slate-100 rounded-df">
            <div className="h-[50px] w-[50px] flex items-center justify-center">
              <Lock size={19} className="text-slate-900" />
            </div>
            <input
              type="password"
              id="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isSubmitting}
              className="text-[0.9rem] h-[46px] !outline-none flex-1 font-medium text-slate-900 pr-4 tracking-[-0.25px] leading-[1.25rem] placeholder:leading-[1.5rem] placeholder-slate-700 bg-transparent"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`cursor-pointer w-full font-bold bg-primary text-white py-3 rounded-full transition ${isSubmitting ? "opacity-60 cursor-not-allowed" : "hover:bg-primary-hover"}`}
          >
            {isSubmitting ? (
              <div className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8z"
                  />
                </svg>
                Đang đăng nhập...
              </div>
            ) : (
              "Đăng nhập"
            )}
          </button>
        </form>
      </div>
    </div>
  )
}