import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import BottomNavigation from '../components/BottomNavigation'
import { getNextSplashRoute, isSplashCompleted } from '../components/FirstVisitGuard'

const serviceAssets = {
  makeup: 'https://www.figma.com/api/mcp/asset/e478a838-b9f7-4b3a-8f52-05876de0c20c',
  hairColor: 'https://www.figma.com/api/mcp/asset/2677762a-68e8-4bfd-b577-4996cc11e69c',
  haircut: 'https://www.figma.com/api/mcp/asset/ba7da495-c655-43b1-adb1-d32b19288f1c',
  facial: 'https://www.figma.com/api/mcp/asset/80f2e97d-002a-44d7-980e-68537f1f7977',
  nails: 'https://www.figma.com/api/mcp/asset/80366d27-2800-40f8-bd91-90f5ec1302eb',
  styling: 'https://www.figma.com/api/mcp/asset/313e5af9-4034-4543-9713-9734e8678def',
  promoPerson: 'https://www.figma.com/api/mcp/asset/064476cf-f443-4b9f-b4b5-da2663de2538',
}

const services = [
  { label: 'میکاپ', image: serviceAssets.makeup },
  { label: 'رنگ مو', image: serviceAssets.hairColor },
  { label: 'اصلاح و کوتاهی', image: serviceAssets.haircut },
  { label: 'فیشیال و پاکسازی', image: serviceAssets.facial },
  { label: 'ناخن', image: serviceAssets.nails },
  { label: 'شینیون و براشینگ', image: serviceAssets.styling },
]

function CardIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M2 8.5H22" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 16.25H11" stroke="white" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M4.5 5.5H19.5C20.33 5.5 21 6.17 21 7V17C21 17.83 20.33 18.5 19.5 18.5H4.5C3.67 18.5 3 17.83 3 17V7C3 6.17 3.67 5.5 4.5 5.5Z"
        stroke="white"
        strokeWidth="2"
      />
    </svg>
  )
}

function ShoppingBagIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 8.5H17L18.2 20H5.8L7 8.5Z" fill="white" />
      <path
        d="M9 8.5V7C9 5.34 10.34 4 12 4C13.66 4 15 5.34 15 7V8.5"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function Home() {
  const navigate = useNavigate()

  useEffect(() => {
    if (!isSplashCompleted()) {
      navigate(getNextSplashRoute(), { replace: true })
      return
    }

    if (localStorage.getItem('zibastar_authenticated') !== 'true') {
      navigate('/signin/user-type', { replace: true })
    }
  }, [navigate])

  const isAuthenticated = localStorage.getItem('zibastar_authenticated') === 'true'

  if (!isSplashCompleted() || !isAuthenticated) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
      </div>
    )
  }

  const openSalonList = (service: string) => {
    navigate(`/salons?service=${encodeURIComponent(service)}`)
  }

  return (
    <div dir="rtl" className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white">
      {/* Title Header */}
      <header className="shrink-0 px-4 pt-12 pb-2">
        <h1 className="text-center text-[32px] font-black leading-none text-[#0055AF] tracking-wider">
          زیبا استار
        </h1>
        <p className="text-center text-[15px] font-medium text-[#495057] mt-3">
          بهترین سالن خود را انتخاب کنید.
        </p>

        {/* Search Input Bar */}
        <div className="mt-5 flex gap-3">
          <div className="flex-1 flex h-[48px] items-center gap-3 rounded-[12px] border border-[#ADB5BD]/70 bg-white px-4 shadow-sm focus-within:border-[#0055AF] transition-all">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6C757D" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="جستجوی سالن..."
              className="w-full bg-transparent text-right text-[15px] leading-5 text-black placeholder:text-[#ADB5BD] focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigate(`/salons?search=${encodeURIComponent(e.currentTarget.value)}`)
                }
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => navigate('/salons')}
            className="flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px] border border-[#ADB5BD]/70 bg-white text-gray-700 hover:bg-gray-50 active:scale-95 shadow-sm transition-all"
            aria-label="فیلترها"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-[120px] scrollbar-none">
        {/* Banner Quick Actions */}
        <div className="grid grid-cols-2 gap-4 mt-2">
          <button
            type="button"
            onClick={() => navigate('/salons?feature=installments')}
            className="flex h-14 items-center justify-center gap-3 rounded-[16px] bg-gradient-to-b from-[#74BDF1] to-[#2A6FCA] text-[15px] font-bold text-white shadow-md active:opacity-90 active:scale-[0.98] transition-all"
          >
            <CardIcon />
            پرداخت اقساطی
          </button>

          <button
            type="button"
            onClick={() => navigate('/salons?feature=shop')}
            className="flex h-14 items-center justify-center gap-2 rounded-[16px] bg-gradient-to-b from-[#8F98FF] to-[#5B60DE] text-[15px] font-bold text-white shadow-md active:opacity-90 active:scale-[0.98] transition-all"
          >
            <ShoppingBagIcon />
            فروشگاه زیبا استار
          </button>
        </div>

        {/* Categories Service Grid */}
        <section className="mt-8 grid grid-cols-3 gap-x-[20px] gap-y-5">
          {services.map((service) => (
            <button
              key={service.label}
              type="button"
              onClick={() => openSalonList(service.label)}
              className="flex min-w-0 flex-col items-center gap-2 active:opacity-85 hover:scale-[1.02] transition-transform"
            >
              <span className="flex h-20 w-full items-center justify-center overflow-hidden rounded-[20px] bg-[#CCE4FF]/60 hover:bg-[#CCE4FF]/90 transition-colors">
                <img
                  src={service.image}
                  alt={service.label}
                  className="h-[64px] w-[64px] object-contain"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              </span>
              <span className="min-h-5 text-center text-[13px] font-bold leading-5 text-[#343A40]">
                {service.label}
              </span>
            </button>
          ))}
        </section>

        {/* Promo Installment Banner */}
        <section className="mt-[40px]">
          <button
            type="button"
            onClick={() => navigate('/salons?feature=installments')}
            className="relative h-[160px] w-full overflow-hidden rounded-[24px] bg-[#1F253C] text-right active:opacity-95 shadow-md flex items-center justify-end"
          >
            <img
              src={serviceAssets.promoPerson}
              alt=""
              className="absolute left-[-15px] bottom-[-20px] z-10 h-[190px] max-w-none object-contain"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />

            <div className="absolute inset-0 bg-gradient-to-l from-[#1F253C] via-[#1F253C]/90 to-transparent rounded-[24px]" />

            <div className="relative z-20 pl-4 pr-5 flex flex-col items-end text-right justify-center h-full w-[65%] text-white gap-2">
              <span className="text-[17px] font-extrabold text-gray-200">دیگه نگران هزینه‌ها نباش!</span>
              <span className="bg-white text-[#4361D0] font-black text-[18px] px-3.5 py-1 rounded-[8px] transform -rotate-2 shadow-md">
                پرداخت اقساطی
              </span>
              <span className="text-[17px] font-extrabold text-gray-200">تو راهه!</span>
            </div>
          </button>

          <div className="mt-3 flex items-center justify-center gap-[6px]">
            <span className="h-2 w-2 rounded-full bg-[#0055AF]" />
            <span className="h-2 w-2 rounded-full bg-[#D9D9D9]" />
            <span className="h-2 w-2 rounded-full bg-[#D9D9D9]" />
          </div>
        </section>
      </main>

      <BottomNavigation />
    </div>
  )
}
