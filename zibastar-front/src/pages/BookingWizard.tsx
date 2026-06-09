/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import DatePicker, { DateObject } from 'react-multi-date-picker'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import { useAppStore } from '../store/useAppStore'
import { getSalonById, createBooking, startPayment, type Salon } from '../lib/api'
import { formatPrice, jalaliToGregorian, gregorianToJalali, gregorianToJalaliReadable } from '../lib/utils'

export default function BookingWizard() {
  const navigate = useNavigate()
  const { salonId } = useParams()
  const [salon, setSalon] = useState<Salon | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  
  // App store states
  const {
    bookingServices,
    setBookingServices,
    bookingSpecialist,
    setBookingSpecialist,
    bookingDate,
    setBookingDate,
    bookingTimeSlot,
    setBookingTimeSlot,
    paymentType,
    setPaymentType,
    setBookingSalon
  } = useAppStore()

  // Selected Jalali date state for DatePicker
  const [selectedJalaliDate, setSelectedJalaliDate] = useState<DateObject | null>(() => {
    if (bookingDate) {
      const jalaliStr = gregorianToJalali(bookingDate)
      return new DateObject({ date: jalaliStr, calendar: persian, locale: persian_fa })
    }
    return null
  })

  // Sync with store's bookingDate
  useEffect(() => {
    if (bookingDate) {
      const jalaliStr = gregorianToJalali(bookingDate)
      setSelectedJalaliDate(new DateObject({ date: jalaliStr, calendar: persian, locale: persian_fa }))
    } else {
      setSelectedJalaliDate(null)
    }
  }, [bookingDate])

  const handleJalaliDateChange = (date: DateObject | null) => {
    if (date) {
      setSelectedJalaliDate(date)
      // Convert selected date back to Gregorian (YYYY-MM-DD) for backend compatibility
      const jalaliStr = date.format("YYYY/MM/DD")
      const gregorianStr = jalaliToGregorian(jalaliStr)
      setBookingDate(gregorianStr)
      setBookingTimeSlot(null)
    } else {
      setSelectedJalaliDate(null)
      setBookingDate('')
      setBookingTimeSlot(null)
    }
  }

  useEffect(() => {
    if (localStorage.getItem('zibastar_authenticated') !== 'true') {
      navigate('/signin/user-type', { replace: true })
      return
    }

    const loadSalon = async () => {
      setIsLoading(true)
      setErrorMessage('')
      try {
        const data = await getSalonById(Number(salonId || 1))
        setSalon(data)
        setBookingSalon(data)
        setIsLoading(false)
      } catch (err) {
        console.error('Could not load salon from API', err)
        setSalon(null)
        setErrorMessage(err instanceof Error ? err.message : 'دریافت اطلاعات سالن ناموفق بود')
        setIsLoading(false)
      }
    }
    loadSalon()
  }, [salonId, navigate, setBookingSalon])

  // Get available slots for the selected date
  const availableSlots = useMemo(() => {
    if (!bookingDate || !salon?.working_days || bookingServices.length === 0) {
      return []
    }

    const selectedDay = salon.working_days.find((d: any) => d.date === bookingDate)
    if (!selectedDay || selectedDay.is_closed) return []

    const firstService = bookingServices[0]
    return selectedDay.time_slots.filter((slot: any) => !firstService || slot.service?.id === firstService.id)
  }, [bookingDate, salon, bookingServices])

  const handleToggleService = (service: any) => {
    const exists = bookingServices.some((s) => s.id === service.id)
    if (exists) {
      setBookingServices([])
      setBookingSpecialist(null)
      setBookingDate('')
      setBookingTimeSlot(null)
    } else {
      setBookingServices([service])
      setBookingSpecialist(null)
      setBookingDate('')
      setBookingTimeSlot(null)
    }
  }

  const handleSelectSpecialist = (staff: any) => {
    setBookingSpecialist(staff)
    setBookingDate('')
    setBookingTimeSlot(null)
  }

  const handleConfirmBooking = async () => {
    setIsSubmitting(true)
    setErrorMessage('')
    try {
      const selectedService = bookingServices[0]
      const duration = selectedService?.duration || '00:30:00'
      const startTime = bookingTimeSlot?.start_time || bookingTimeSlot?.start || '10:00'
      
      // Calculate end time
      const startParts = startTime.split(':').map(Number)
      const durParts = duration.split(':').map(Number)
      const endHour = startParts[0] + (durParts[0] || 0) + Math.floor((startParts[1] + (durParts[1] || 0)) / 60)
      const endMinute = (startParts[1] + (durParts[1] || 0)) % 60
      const endTime = `${endHour.toString().padStart(2, '0')}:${endMinute.toString().padStart(2, '0')}:00`

      const bookingData = {
        salon_id: salon!.id,
        staff_id: bookingSpecialist?.id === -1 ? undefined : bookingSpecialist?.id,
        service_id: selectedService.id,
        booking_date: bookingDate,
        start_time: startTime.includes(':') && startTime.split(':').length === 2 ? `${startTime}:00` : startTime,
        end_time: endTime,
        notes: `کارشناس انتخابی: ${bookingSpecialist?.name || bookingSpecialist?.user_phone || 'هر کارشناسی'}`
      }

      // 1. Post booking to backend API
      const bookingResult = await createBooking(bookingData)
      
      // 2. Initiate Payment
      const paymentResult = await startPayment({
        booking_id: bookingResult.id,
        amount_irt: paymentType === 'DEPOSIT' ? Math.min(totalPrice, 50000) : totalPrice,
        payment_type: paymentType
      })

      // 3. Redirect directly to Zarinpal StartPay gateway
      if (paymentResult.data.start_pay_url) {
        window.location.href = paymentResult.data.start_pay_url
      } else {
        throw new Error('دریافت لینک پرداخت ناموفق بود')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'خطایی در ارسال رزرو رخ داد')
    } finally {
      setIsSubmitting(false)
    }
  }

  const totalPrice = useMemo(() => {
    return bookingServices.reduce((sum, s) => sum + Number(s.price), 0)
  }, [bookingServices])

  // Map specialists from API and append "Any Specialist" fallback
  const specialists = useMemo(() => {
    const list = (salon?.staff || []).map((s: any) => ({
      id: s.id,
      name: s.user_phone,
      proficiency: s.proficiency_display || s.proficiency,
    }))
    
    list.unshift({
      id: -1,
      name: 'هر کارشناسی',
      proficiency: 'بدون اولویت تفاوتی ندارد',
    })
    return list
  }, [salon])

  // Calculate completion percentage
  const completionPercent = useMemo(() => {
    let score = 0
    if (bookingServices.length > 0) score += 25
    if (bookingSpecialist) score += 25
    if (bookingDate) score += 25
    if (bookingTimeSlot) score += 25
    return score
  }, [bookingServices, bookingSpecialist, bookingDate, bookingTimeSlot])

  if (isLoading) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
      </div>
    )
  }

  if (!salon) {
    return (
      <div dir="rtl" className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-white px-6 text-center">
        <p className="text-[14px] text-red-600">{errorMessage || 'سالن یافت نشد'}</p>
        <button type="button" onClick={() => navigate(-1)} className="h-11 rounded-xl bg-[#0055AF] px-6 text-[14px] font-semibold text-white">
          بازگشت
        </button>
      </div>
    )
  }

  const step2Unlocked = bookingServices.length > 0
  const step3Unlocked = step2Unlocked && bookingSpecialist != null
  const step4Unlocked = step3Unlocked && bookingDate !== '' && bookingTimeSlot != null

  return (
    <div dir="rtl" className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white">
      {/* Header */}
      <header className="relative flex h-[80px] shrink-0 items-end justify-center border-b border-gray-100 px-4 pb-3 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="absolute left-3 bottom-2.5 flex h-10 w-10 items-center justify-center rounded-full active:bg-black/5"
          aria-label="بازگشت"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M9.57 5.93L15.64 12L9.57 18.07" stroke="#111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="text-center text-[18px] font-bold text-black truncate w-[60%]">
          رزرو وقت {salon.name}
        </h1>
      </header>

      {/* Dynamic Completion progress */}
      <div className="w-full bg-slate-50 px-4 py-2.5 border-b border-gray-200/60 flex items-center justify-between shrink-0">
        <span className="text-[12px] text-gray-500 font-bold">میزان تکمیل اطلاعات نوبت</span>
        <div className="flex items-center gap-3 w-[60%] justify-end">
          <div className="w-full max-w-[120px] h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                completionPercent === 100 ? 'bg-green-500' : 'bg-[#0055AF]'
              }`}
              style={{ width: `${completionPercent}%` }}
            />
          </div>
          <span className={`text-[12px] font-black ${
            completionPercent === 100 ? 'text-green-600' : 'text-[#0055AF]'
          }`}>{completionPercent}%</span>
        </div>
      </div>

      {/* Main Single Page Scroll container */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-[#F8F9FA] pb-[100px] scrollbar-none">
        {errorMessage && (
          <div className="w-full rounded-[10px] border border-red-200 bg-red-50 p-3 text-[13px] text-red-600 text-right">
            {errorMessage}
          </div>
        )}

        {/* Step 1: Select Service */}
        <section className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-sm space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0055AF] text-white text-[12px] font-bold">۱</span>
            <h2 className="text-[14px] font-bold text-[#1E1E1E]">انتخاب خدمات سالن</h2>
          </div>

          <div className="flex flex-col gap-3">
            {(salon.services || []).map((service) => {
              const isSelected = bookingServices.some((s) => s.id === service.id)
              return (
                <button
                  key={service.id}
                  onClick={() => handleToggleService(service)}
                  type="button"
                  className={`flex justify-between items-center p-3 rounded-xl border transition ${
                    isSelected 
                      ? 'border-[#0055AF] bg-[#CCE4FF]/30' 
                      : 'border-[#ADB5BD]/40 bg-white hover:border-[#0055AF]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                      isSelected ? 'border-[#0055AF] bg-[#0055AF] text-white' : 'border-[#ADB5BD]'
                    }`}>
                      {isSelected && (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-[13px] font-bold text-[#343A40]">{service.name}</p>
                      <p className="text-[11px] text-[#767676]">{service.description || 'خدمات تخصصی سالن'}</p>
                    </div>
                  </div>
                  <p className="text-[13px] font-extrabold text-black" dir="rtl">{formatPrice(service.price)}</p>
                </button>
              )
            })}
            {(salon.services || []).length === 0 && (
              <p className="text-center py-6 text-gray-400 text-[12px]">خدماتی برای این سالن ثبت نشده است</p>
            )}
          </div>
        </section>

        {/* Step 2: Select Specialist */}
        <section className={`bg-white rounded-2xl p-4 border border-gray-200/80 shadow-sm space-y-3 transition-all ${
          !step2Unlocked ? 'opacity-50 select-none pointer-events-none bg-gray-50/50' : ''
        }`}>
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0055AF] text-white text-[12px] font-bold">۲</span>
            <h2 className="text-[14px] font-bold text-[#1E1E1E]">انتخاب آرایشگر / کارشناس</h2>
          </div>

          {!step2Unlocked ? (
            <div className="py-4 text-center text-gray-400 text-[13px] flex flex-col items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="mb-1 text-gray-400">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>لطفاً ابتدا از بخش اول، خدمت مورد نظر را انتخاب کنید</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {specialists.map((staff) => {
                const isSelected = bookingSpecialist?.id === staff.id
                return (
                  <button
                    key={staff.id}
                    onClick={() => handleSelectSpecialist(staff)}
                    type="button"
                    className={`flex flex-col items-center p-3 rounded-xl border bg-white transition ${
                      isSelected 
                        ? 'border-[#0055AF] bg-[#CCE4FF]/30 ring-1 ring-[#0055AF]' 
                        : 'border-gray-200'
                    }`}
                  >
                    <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#CCE4FF] text-[13px] font-bold text-[#0055AF]">
                      {(staff.name || '؟').slice(0, 2)}
                    </span>
                    <p className="text-[13px] font-bold text-[#343A40] truncate w-full text-center">{staff.name}</p>
                    <p className="text-[11px] text-[#767676] mt-0.5 text-center truncate w-full">{staff.proficiency}</p>
                  </button>
                )
              })}
            </div>
          )}
        </section>

        {/* Step 3: Date & Time */}
        <section className={`bg-white rounded-2xl p-4 border border-gray-200/80 shadow-sm space-y-3 transition-all ${
          !step3Unlocked ? 'opacity-50 select-none pointer-events-none bg-gray-50/50' : ''
        }`}>
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0055AF] text-white text-[12px] font-bold">۳</span>
            <h2 className="text-[14px] font-bold text-[#1E1E1E]">انتخاب تاریخ و زمان رزرو</h2>
          </div>

          {!step3Unlocked ? (
            <div className="py-4 text-center text-gray-400 text-[13px] flex flex-col items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="mb-1 text-gray-400">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>لطفاً ابتدا آرایشگر خود را انتخاب کنید</span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Jalali Calendar Picker */}
              <div className="space-y-2">
                <p className="text-[12px] text-gray-500 font-semibold text-right">انتخاب تاریخ نوبت (جلالی)</p>
                <div className="flex justify-center w-full py-2 bg-white rounded-2xl border border-gray-200/80 shadow-sm">
                  <DatePicker
                    calendar={persian}
                    locale={persian_fa}
                    value={selectedJalaliDate}
                    onChange={handleJalaliDateChange}
                    {...({ inline: true } as any)}
                  />
                </div>
              </div>

              {/* Time Slots Grid */}
              {bookingDate && (
                <div>
                  <p className="text-[12px] text-gray-500 mb-2 font-semibold">ساعت‌های قابل انتخاب</p>
                  <div className="grid grid-cols-3 gap-2">
                    {availableSlots.map((slot: any) => {
                      const isSelected = bookingTimeSlot?.id === slot.id
                      return (
                        <button
                          key={slot.id}
                          onClick={() => setBookingTimeSlot(slot)}
                          type="button"
                          className={`flex flex-col items-center justify-center py-2.5 rounded-xl border transition ${
                            isSelected 
                              ? 'border-[#0055AF] bg-[#CCE4FF]/35 text-[#0055AF] font-bold' 
                              : 'border-gray-200 bg-white text-[#343A40]'
                          }`}
                        >
                          <span className="text-[13px]" dir="rtl">{slot.start_time || slot.start}</span>
                          <span className="text-[10px] text-[#767676] mt-0.5">{slot.label || 'فعال'}</span>
                        </button>
                      )
                    })}
                    {availableSlots.length === 0 && (
                      <p className="text-center py-4 col-span-3 text-gray-400 text-[12px]">نوبت‌دهی برای این روز غیرفعال یا تکمیل است</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Step 4: Summary & Payment */}
        <section className={`bg-white rounded-2xl p-4 border border-gray-200/80 shadow-sm space-y-4 transition-all ${
          !step4Unlocked ? 'opacity-50 select-none pointer-events-none bg-gray-50/50' : ''
        }`}>
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0055AF] text-white text-[12px] font-bold">۴</span>
            <h2 className="text-[14px] font-bold text-[#1E1E1E]">تایید اطلاعات نوبت و پرداخت</h2>
          </div>

          {!step4Unlocked ? (
            <div className="py-4 text-center text-gray-400 text-[13px] flex flex-col items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="mb-1 text-gray-400">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              <span>لطفاً تاریخ و ساعت نوبت را انتخاب نمایید</span>
            </div>
          ) : (
            <div className="space-y-4 text-right">
              {/* Selections details */}
              <div className="rounded-xl bg-gray-50 p-3 space-y-2.5 text-[13px]">
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/40">
                  <span className="text-[#888888]">خدمت انتخابی:</span>
                  <span className="text-[#1E1E1E] font-bold">{bookingServices[0]?.name}</span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-gray-200/40">
                  <span className="text-[#888888]">آرایشگر:</span>
                  <span className="text-[#1E1E1E] font-bold">{bookingSpecialist?.name || bookingSpecialist?.user_phone}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#888888]">زمان رزرو:</span>
                  <div className="text-left font-bold text-[#1E1E1E] flex gap-1 items-center" dir="rtl">
                    <span>{gregorianToJalaliReadable(bookingDate)}</span>
                    <span className="text-[12px] font-normal mx-0.5 text-gray-500">- ساعت</span>
                    <span>{bookingTimeSlot?.start_time || bookingTimeSlot?.start}</span>
                  </div>
                </div>
              </div>

              {/* Payment selections */}
              <div className="space-y-3">
                <p className="text-[12px] font-bold text-gray-500">روش پرداخت</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPaymentType('FULL')}
                    type="button"
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition ${
                      paymentType === 'FULL' 
                        ? 'border-[#0055AF] bg-[#CCE4FF]/30 text-[#0055AF] font-bold' 
                        : 'border-gray-200 bg-white text-[#343A40]'
                    }`}
                  >
                    <span className="text-[13px]">پرداخت کامل</span>
                    <span className="text-[11px] text-[#767676] mt-0.5" dir="rtl">{formatPrice(totalPrice)}</span>
                  </button>

                  <button
                    onClick={() => setPaymentType('DEPOSIT')}
                    type="button"
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border transition ${
                      paymentType === 'DEPOSIT' 
                        ? 'border-[#0055AF] bg-[#CCE4FF]/30 text-[#0055AF] font-bold' 
                        : 'border-gray-200 bg-white text-[#343A40]'
                    }`}
                  >
                    <span className="text-[13px]">پرداخت بیعانه</span>
                    <span className="text-[11px] text-[#767676] mt-0.5" dir="rtl">{formatPrice(Math.min(totalPrice, 50000))}</span>
                  </button>
                </div>
                
                <div className="rounded-lg bg-blue-50/50 p-2.5 border border-blue-100/50 text-[11px] text-gray-500 leading-5">
                  {paymentType === 'DEPOSIT' 
                    ? 'مبلغ ۵۰,۰۰۰ تومان به عنوان بیعانه جهت رزرو صندلی پرداخت می‌شود و مابقی در سالن تسویه خواهد شد.'
                    : 'کل مبلغ خدمات به صورت آنلاین پرداخت و رزرو شما بلافاصله در سیستم ثبت می‌شود.'}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Sticky Bottom Actions */}
      <div className="absolute inset-x-0 bottom-0 border-t border-gray-200 bg-white px-4 pt-3 pb-5 flex justify-between items-center gap-4 shrink-0 shadow-[0_-4px_12px_rgba(0,0,0,0.03)] z-30">
        <div className="text-right">
          <p className="text-[11px] text-[#767676] font-bold">مجموع مبلغ خدمات</p>
          <p className="text-[16px] font-extrabold text-[#0055AF] mt-0.5" dir="rtl">{formatPrice(totalPrice)}</p>
        </div>

        <button
          type="button"
          onClick={handleConfirmBooking}
          disabled={!step4Unlocked || isSubmitting}
          className={`h-[48px] px-6 rounded-[12px] text-[15px] font-bold text-white active:scale-[0.98] transition-all ${
            step4Unlocked && !isSubmitting
              ? 'bg-[#0055AF] hover:bg-blue-700 shadow-md shadow-blue-500/10'
              : 'bg-gray-300 cursor-not-allowed text-gray-500'
          }`}
        >
          {isSubmitting ? 'در حال انتقال...' : !step4Unlocked ? 'تکمیل مراحل بالا' : 'انتقال به درگاه پرداخت'}
        </button>
      </div>
    </div>
  )
}
