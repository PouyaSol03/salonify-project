import { useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'

export default function PaymentResult() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { resetBooking } = useAppStore()

  const status = searchParams.get('status')
  const refId = searchParams.get('ref_id')
  const amount = searchParams.get('amount')
  const bookingId = searchParams.get('booking_id')
  const error = searchParams.get('error')

  useEffect(() => {
    if (status === 'success') {
      // Clear wizard booking store states on successful checkout completion
      resetBooking()
    }
  }, [status, resetBooking])

  const formatPrice = (price: number) => {
    return price.toLocaleString('fa-IR')
  }

  const isSuccess = status === 'success'

  return (
    <div dir="rtl" className="min-h-[100dvh] bg-[#F8F9FA] text-right font-sans flex flex-col justify-between">
      {/* Header */}
      <header className="flex h-[80px] shrink-0 items-end justify-center border-b border-gray-100 px-4 pb-3 bg-white shadow-sm">
        <h1 className="text-center text-[18px] font-bold text-black">
          نتیجه پرداخت تراکنش
        </h1>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 max-w-md mx-auto w-full flex flex-col justify-center items-center py-8 space-y-6">
        
        {/* Status Illustration & Title */}
        <div className="flex flex-col items-center text-center space-y-4">
          {isSuccess ? (
            /* Success Animation/Icon */
            <div className="relative flex items-center justify-center">
              <div className="absolute w-24 h-24 bg-green-100 rounded-full animate-ping opacity-75" />
              <div className="relative w-20 h-20 bg-green-500 rounded-full flex items-center justify-center shadow-lg shadow-green-500/20">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            </div>
          ) : (
            /* Failure Icon */
            <div className="relative flex items-center justify-center">
              <div className="absolute w-24 h-24 bg-red-100 rounded-full animate-ping opacity-75" />
              <div className="relative w-20 h-20 bg-red-500 rounded-full flex items-center justify-center shadow-lg shadow-red-500/20">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <h2 className={`text-[20px] font-extrabold ${isSuccess ? 'text-green-600' : 'text-red-600'}`}>
              {isSuccess ? 'پرداخت با موفقیت انجام شد' : 'پرداخت ناموفق بود'}
            </h2>
            <p className="text-[13px] text-gray-500">
              {isSuccess 
                ? 'وقت ملاقات شما با موفقیت رزرو گردید.' 
                : error === 'cancelled' 
                  ? 'عملیات پرداخت توسط کاربر لغو گردید.' 
                  : 'متأسفانه پرداخت شما تأیید نشد یا خطایی رخ داد.'}
            </p>
          </div>
        </div>

        {/* Transaction Detail Card */}
        <div className="w-full bg-white rounded-2xl p-5 shadow-sm border border-gray-200/60 space-y-4">
          <h3 className="text-[13px] font-bold text-gray-400 pb-2 border-b border-gray-100">جزئیات تراکنش</h3>
          
          <div className="space-y-3 text-[13px]">
            {bookingId && (
              <div className="flex justify-between items-center">
                <span className="text-gray-500">کد رهگیری رزرو نوبت</span>
                <span className="font-extrabold text-gray-800 font-mono">#{bookingId}</span>
              </div>
            )}

            {isSuccess && amount && (
              <div className="flex justify-between items-center">
                <span className="text-gray-500">مبلغ پرداخت شده</span>
                <span className="font-extrabold text-green-600 font-mono" dir="ltr">
                  {formatPrice(Number(amount))} تومان
                </span>
              </div>
            )}

            {isSuccess && refId && (
              <div className="flex justify-between items-center">
                <span className="text-gray-500">شماره ارجاع بانک (RefID)</span>
                <span className="font-extrabold text-gray-800 font-mono">{refId}</span>
              </div>
            )}

            {!isSuccess && error && error !== 'cancelled' && (
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-gray-500">جزئیات خطا</span>
                <span className="font-medium text-red-500 bg-red-50 rounded-lg p-2 text-[12px] leading-relaxed">
                  {error}
                </span>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Sticky Actions */}
      <footer className="p-4 bg-white border-t border-gray-200 flex flex-col gap-3 max-w-md mx-auto w-full">
        {isSuccess ? (
          <>
            <button
              onClick={() => navigate('/bookings')}
              type="button"
              className="w-full h-12 rounded-xl bg-[#0055AF] text-white text-[15px] font-bold hover:bg-blue-700 active:scale-[0.98] transition shadow-md shadow-blue-500/10"
            >
              مشاهده نوبت‌های من
            </button>
            <button
              onClick={() => navigate('/home')}
              type="button"
              className="w-full h-12 rounded-xl border border-gray-300 text-gray-600 text-[15px] font-medium hover:bg-gray-50 active:scale-[0.98] transition"
            >
              بازگشت به صفحه اصلی
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => navigate('/home')}
              type="button"
              className="w-full h-12 rounded-xl bg-red-600 text-white text-[15px] font-bold hover:bg-red-700 active:scale-[0.98] transition shadow-md shadow-red-500/10"
            >
              تلاش مجدد و بازگشت
            </button>
            <button
              onClick={() => navigate('/home')}
              type="button"
              className="w-full h-12 rounded-xl border border-gray-300 text-gray-600 text-[15px] font-medium hover:bg-gray-50 active:scale-[0.98] transition"
            >
              بازگشت به خانه
            </button>
          </>
        )}
      </footer>
    </div>
  )
}
