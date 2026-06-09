import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { sendOtp, verifyOtp } from '../lib/api'

export default function OTPCode() {
  const navigate = useNavigate()
  const { phoneNumber, setIsAuthenticated, setAccessToken } = useAppStore()
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [resendTimer, setResendTimer] = useState(120)
  const [canResend, setCanResend] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  // Countdown timer for resend
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
      return () => clearTimeout(timer)
    } else {
      setCanResend(true)
    }
  }, [resendTimer])

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '') // Only digits
    if (value.length <= 6) {
      setOtp(value)
      setError('')
    }
  }

  const handleResend = async () => {
    if (!canResend) return
    try {
      await sendOtp(phoneNumber || localStorage.getItem('zibastar_phone') || '')
      setResendTimer(120)
      setCanResend(false)
      setOtp('')
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP request failed')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (otp.length !== 6) {
      setError('لطفاً کد ۶ رقمی را وارد کنید')
      return
    }

    try {
      setIsVerifying(true)
      const storedPhone = phoneNumber || localStorage.getItem('zibastar_phone') || ''
      const result = await verifyOtp(storedPhone, otp)
      if (!result.access_token) {
        throw new Error(result.message || 'OTP verification failed')
      }
      setAccessToken(result.access_token)
      setIsAuthenticated(true)
      localStorage.setItem('zibastar_access_token', result.access_token)
      if (result.refresh_token) {
        localStorage.setItem('zibastar_refresh_token', result.refresh_token)
      }
      localStorage.setItem('zibastar_authenticated', 'true')
      if (result.user_type) {
        localStorage.setItem('zibastar_backend_user_type', result.user_type)
      }
      const selectedUserType = localStorage.getItem('zibastar_user_type')
      const backendUserType = result.user_type || result.user?.user_type
      if (selectedUserType === 'salon' || backendUserType === 'SALON_ADMIN' || backendUserType === 'SALON_STAFF') {
        navigate('/salon-owner')
      } else {
        navigate('/home')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed')
    } finally {
      setIsVerifying(false)
    }
  }

  const isComplete = otp.length === 6

  // Format timer as MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section */}
      <div className="bg-[#D8ECF8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/signinflow/1.png"
          alt="Sign In Flow"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full h-[50vh] flex flex-col justify-center items-center px-4 gap-20">
        {/* Header */}
        <div className="px-6 pt-8 pb-6">
          <span className="text-[#6C757D] font-bold leading-[18px]">
            کد ارسال شده به شماره{' '}
            <span className="font-semibold text-black" style={{ direction: 'ltr', display: 'inline-block' }}>
              {phoneNumber || localStorage.getItem('zibastar_phone') || 'شماره ثبت نشده'}
            </span>
            {' '}را وارد کنید
          </span>
        </div>
        {/* OTP Input Form */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
          <div className="w-full flex flex-col justify-start items-start gap-2">
            {/* Title */}
            <label className="text-[14px] font-semibold text-[#374151] text-right w-full">
              کد تأیید
            </label>

            {/* OTP Input */}
            <div className={`relative w-full flex items-center border ${error ? 'border-red-400' : 'border-[#ADB5BD]'} rounded-[10px] overflow-hidden bg-white pr-4 pl-2 py-1 min-h-[50px]`}>
              <input
                type="tel"
                name="otp"
                value={otp}
                onChange={handleOtpChange}
                placeholder="کد ۶ رقمی را وارد کنید"
                maxLength={6}
                autoComplete="one-time-code"
                dir={otp ? 'ltr' : 'rtl'}
                className={`flex-1 py-3 text-[14px] placeholder:text-gray-400 focus:outline-none bg-transparent ${otp ? 'text-left font-mono tracking-[0.25em]' : 'text-right'}`}
              />
              <button
                type="button"
                onClick={handleResend}
                disabled={!canResend}
                className={`px-4 h-full rounded-lg flex justify-center items-center text-[14px] font-medium transition-colors ${canResend
                  ? 'bg-[#0055AF] text-white'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  }`}
              >
                {canResend ? 'ارسال مجدد' : formatTime(resendTimer)}
              </button>
            </div>

            {error && (
              <p className="text-[13px] text-red-500 text-right w-full">{error}</p>
            )}
          </div>

          <div className="w-full flex flex-row-reverse justify-between items-center gap-5">
            {/* Submit Button */}
            <button
              type="submit"
              disabled={!isComplete || isVerifying}
              className={`w-full text-white text-[16px] font-semibold py-3 px-6 rounded-[10px] transition-all ${isComplete
                ? 'bg-[#0055AF] active:opacity-90'
                : 'bg-[#93C5FD] cursor-not-allowed'
                }`}
            >
              {isVerifying ? 'در حال تایید...' : 'تأیید و ورود'}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={!canResend}
              className={`w-full text-[16px] font-semibold py-3 px-6 rounded-[10px] transition-all ${canResend
                ? 'bg-[#0055AF] text-white active:opacity-90'
                : 'bg-[#93C5FD] text-white cursor-not-allowed'
                }`}
            >
              {canResend ? 'ارسال مجدد' : formatTime(resendTimer)}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
