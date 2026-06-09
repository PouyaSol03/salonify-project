import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { sendOtp } from '../lib/api'

export default function PhoneNumber() {
  const navigate = useNavigate()
  const { setPhoneNumber } = useAppStore()
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [isSending, setIsSending] = useState(false)

  const validatePhone = (value: string) => {
    // Iranian phone number validation (starts with 09 and 11 digits total)
    const phoneRegex = /^09\d{9}$/
    return phoneRegex.test(value)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone) {
      setError('لطفاً شماره موبایل را وارد کنید')
      return
    }
    if (!validatePhone(phone)) {
      setError('شماره موبایل نامعتبر است')
      return
    }

    try {
      setIsSending(true)
      await sendOtp(phone)
      setPhoneNumber(phone)
      localStorage.setItem('zibastar_phone', phone)
      navigate('/signin/otp')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP request failed')
    } finally {
      setIsSending(false)
    }
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '') // Only digits
    if (value.length <= 11) {
      setPhone(value)
      setError('')
    }
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section with rounded bottom corners */}
      <div className="bg-[#D8ECF8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/signinflow/1.png"
          alt="Sign In Flow 2"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full h-[50vh] flex flex-col justify-center items-center px-4 gap-20">
        {/* Header */}
        <div className="px-6 pt-8 pb-6">
          <span className="text-[#6C757D] font-bold leading-[18px]">لطفا شماره موبایل خود را وارد کنید</span>
        </div>
        {/* Phone Input Form */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
          <div className="w-full flex flex-col justify-start items-start gap-2">
            {/* Title */}
            <label className="text-[14px] font-semibold text-[#374151] text-right w-full">
              شماره موبایل
            </label>

            {/* Input with button inside */}
            <div className={`relative w-full flex items-center border ${error ? 'border-red-400' : 'border-[#ADB5BD]'} rounded-[10px] overflow-hidden bg-white pr-4 pl-2 py-1 min-h-[50px]`}>
              <input
                type="tel"
                name="phone"
                value={phone}
                onChange={handlePhoneChange}
                placeholder="شماره موبایل خود را وارد کنید"
                autoComplete="tel"
                dir={phone ? 'ltr' : 'rtl'}
                className={`flex-1 px-4 py-3 text-[14px] placeholder:text-gray-400 focus:outline-none bg-transparent ${phone ? 'text-left font-mono tracking-widest' : 'text-right'}`}
              />
              <button
                type="button"
                className="bg-[#0055AF] text-white h-full px-4 rounded-lg flex justify-center items-center text-[14px] font-medium border border-[#D1D5DB] hover:bg-blue-700 transition-colors"
              >
                تایید
              </button>
            </div>

            {error && (
              <p className="text-[13px] text-red-500 text-right w-full">{error}</p>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!phone || isSending}
            className={`w-full text-white text-[16px] font-semibold py-3 px-6 rounded-[10px] transition-all ${phone
              ? 'bg-[#0055AF] active:opacity-90'
              : 'bg-[#93C5FD] cursor-not-allowed'
              }`}
          >
            {isSending ? 'در حال ارسال...' : 'ارسال کد'}
          </button>
        </form>
      </div>
    </div>
  )
}
