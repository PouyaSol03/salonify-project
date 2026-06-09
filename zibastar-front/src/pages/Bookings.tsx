/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import BottomNavigation from '../components/BottomNavigation'
import CustomerPageHeader from '../components/CustomerPageHeader'
import { LocationIcon, PhoneIcon, ScanIcon, ScissorsIcon } from '../components/CustomerIcons'
import { getBookings, updateBookingStatus } from '../lib/api'
import { formatPrice, gregorianToJalali } from '../lib/utils'

type BookingTab = 'active' | 'completed' | 'cancelled'

const tabs: { id: BookingTab; label: string }[] = [
  { id: 'active', label: 'فعال' },
  { id: 'completed', label: 'تکمیل شده' },
  { id: 'cancelled', label: 'لغو شده' },
]

interface LocalBooking {
  id: number
  orderCode: string
  salon: string
  salonAddress?: string
  salonPhone?: string
  services: string
  price?: number
  paidAmount?: number
  booking_date: string
  start_time: string
  status: 'active' | 'completed' | 'cancelled'
  specialistName?: string
}

interface ToggleProps {
  checked: boolean
  onChange: () => void
}

function Toggle({ checked, onChange }: ToggleProps) {
  return (
    <button
      aria-pressed={checked}
      className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-[#0055AF]' : 'bg-[#ADB5BD]'}`}
      onClick={onChange}
      type="button"
    >
      <span
        className={`absolute top-[3px] h-[18px] w-[18px] rounded-full bg-white transition ${
          checked ? 'right-[3px]' : 'right-[23px]'
        }`}
      />
    </button>
  )
}

function BookingDetails({ booking }: { booking: LocalBooking }) {
  return (
    <div className="space-y-3 text-[12px] text-[#343A40]">
      {booking.salonAddress ? (
        <p className="flex items-center gap-2">
          <LocationIcon className="shrink-0 text-[#767676]" size={17} />
          {booking.salonAddress}
        </p>
      ) : null}
      <p className="flex items-center gap-2">
        <ScissorsIcon className="shrink-0 text-[#767676]" size={17} />
        {booking.services}
      </p>
      <p className="flex items-center gap-2">
        <ScanIcon className="shrink-0 text-[#767676]" size={17} />
        کد سفارش: <span className="text-[#0055AF]" dir="ltr">{booking.orderCode}</span>
      </p>
      {booking.specialistName ? (
        <p className="flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#767676" strokeWidth="1.5">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          آرایشگر: <span className="text-gray-800">{booking.specialistName}</span>
        </p>
      ) : null}
      {booking.salonPhone ? (
        <p className="flex items-center gap-2">
          <PhoneIcon className="shrink-0 text-[#767676]" size={17} />
          <span dir="ltr">{booking.salonPhone}</span>
        </p>
      ) : null}
    </div>
  )
}

function BookingActions({ tab, onCancel }: { tab: BookingTab; onCancel: () => void }) {
  if (tab === 'active') {
    return (
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={onCancel}
          className="h-11 rounded-xl border border-[#0055AF] text-[13px] font-semibold text-[#0055AF] transition hover:bg-blue-50"
          type="button"
        >
          لغو کردن
        </button>
        <button className="h-11 rounded-xl bg-[#0055AF] text-[13px] font-semibold text-white cursor-not-allowed opacity-50" type="button" disabled>
          ویرایش
        </button>
      </div>
    )
  }

  return (
    <button className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-semibold text-white transition hover:bg-blue-700" type="button">
      {tab === 'completed' ? 'مشاهده رسید پرداخت' : 'رزرو مجدد'}
    </button>
  )
}

function BookingCard({ 
  booking, 
  reminder, 
  setReminder, 
  tab,
  onCancel
}: { 
  booking: LocalBooking;
  reminder: boolean; 
  setReminder: () => void; 
  tab: BookingTab;
  onCancel: () => void;
}) {
  return (
    <article className="rounded-2xl bg-[#F8F8F8] p-3 border border-[#E9ECEF]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-[#767676] flex items-center gap-1">
          <span>{gregorianToJalali(booking.booking_date)}</span>
          <span>- ساعت</span>
          <span>{booking.start_time}</span>
        </p>
        {tab === 'active' && (
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-[#343A40]">یادآوری</span>
            <Toggle checked={reminder} onChange={setReminder} />
          </div>
        )}
      </div>

      <div className="mt-4 flex gap-3">
        <div className="flex h-[92px] w-[92px] shrink-0 items-center justify-center rounded-xl bg-[#CCE4FF] text-[20px] font-bold text-[#0055AF]">
          {(booking.salon || 'سالن').slice(0, 2)}
        </div>
        <div className="min-w-0 pt-1 text-right">
          <h2 className="text-[14px] font-semibold text-[#343A40]">{booking.salon}</h2>
          {typeof booking.price === 'number' ? (
            <p className="mt-3 text-[13px] text-[#343A40] font-bold" dir="rtl">{formatPrice(booking.price)}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 text-right">
        <BookingDetails booking={booking} />
      </div>

      <div className="mt-5">
        <BookingActions tab={tab} onCancel={onCancel} />
      </div>
    </article>
  )
}

export default function Bookings() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [tab, setTab] = useState<BookingTab>('active')
  const [reminder, setReminder] = useState(true)
  const [bookings, setBookings] = useState<LocalBooking[]>([])
  const [showSuccessModal, setShowSuccessModal] = useState(false)

  useEffect(() => {
    const loadBookings = async () => {
      try {
        const apiBookings = await getBookings()
        const formattedApi: LocalBooking[] = apiBookings.map((b: any) => ({
          id: b.id,
          orderCode: `#HR${b.id}`,
          salon: b.salon,
          salonAddress: b.salon_address,
          salonPhone: b.salon_phone_number,
          services: b.service,
          price: b.service_price ? Number(b.service_price) : undefined,
          paidAmount: b.service_price ? Number(b.service_price) : undefined,
          booking_date: b.booking_date,
          start_time: b.start_time.substring(0, 5),
          status: b.status === 'CONFIRMED' || b.status === 'PENDING' ? 'active' : b.status === 'COMPLETED' ? 'completed' : b.status === 'CANCELLED' ? 'cancelled' : 'active',
          specialistName: b.staff?.user_phone || b.staff?.user || undefined,
        }))

        setBookings(formattedApi)
      } catch (err) {
        console.warn('API error fetching bookings:', err)
        setBookings([])
      }
    }

    loadBookings()
  }, [])

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      const timer = setTimeout(() => {
        setShowSuccessModal(true)
        setSearchParams({}, { replace: true })
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [searchParams, setSearchParams])

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await updateBookingStatus(bookingId, 'CANCELLED')
    } catch (err) {
      console.warn('API error cancelling booking:', err)
      return
    }

    setBookings((current) => current.map((b) => {
      if (b.id === bookingId) {
        return { ...b, status: 'cancelled' as const }
      }
      return b
    }))
  }

  const filteredBookings = bookings.filter((b) => {
    if (tab === 'active') return b.status === 'active'
    if (tab === 'completed') return b.status === 'completed'
    return b.status === 'cancelled'
  })

  return (
    <div className="min-h-screen bg-white pb-[104px]" dir="rtl">
      <CustomerPageHeader title="رزروهای من" />

      <nav aria-label="وضعیت رزرو" className="mx-auto flex max-w-md px-4">
        {tabs.map((item) => {
          const isActive = item.id === tab
          const activeColor = tab === 'cancelled' ? '#7749F8' : '#0055AF'

          return (
            <button
              className="h-12 flex-1 border-b-2 text-[13px] transition cursor-pointer"
              key={item.id}
              onClick={() => setTab(item.id)}
              style={{
                borderBottomColor: isActive ? activeColor : '#DEE2E6',
                color: isActive ? activeColor : '#767676',
              }}
              type="button"
            >
              {item.label}
            </button>
          )
        })}
      </nav>

      <main className="mx-auto max-w-md space-y-4 px-4 pb-5 pt-4">
        {filteredBookings.length > 0 ? (
          filteredBookings.map((b) => (
            <BookingCard
              key={b.id}
              booking={b}
              reminder={reminder}
              setReminder={() => setReminder((value) => !value)}
              tab={tab}
              onCancel={() => handleCancelBooking(b.id)}
            />
          ))
        ) : (
          <div className="py-20 text-center text-gray-500 text-[14px]">
            هیچ رزروی در این بخش وجود ندارد
          </div>
        )}
      </main>

      {/* Success Modal Confirmation */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 text-center shadow-2xl animate-fade-in border border-gray-100">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="text-[18px] font-bold text-gray-900 mb-2">پرداخت و رزرو با موفقیت انجام شد</h3>
            <p className="text-[13px] text-gray-500 leading-6 mb-6">کد سفارش و ساعت رزرو در بخش رزروهای فعال قرار گرفت. همچنین پیامک تایید برای شما ارسال خواهد شد.</p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full h-12 bg-[#0055AF] text-white rounded-xl text-[14px] font-semibold hover:bg-blue-700 transition"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}

      <BottomNavigation />
    </div>
  )
}
