/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getNextSplashRoute, isSplashCompleted } from '../components/FirstVisitGuard'
import { getAssetUrl, getSalonById, type Salon } from '../lib/api'

type DetailTab = 'about' | 'services'

const tabs: Array<{ id: DetailTab; label: string }> = [
  { id: 'about', label: 'درباره آرایشگاه' },
  { id: 'services', label: 'خدمات' },
]

function formatNumber(value: number) {
  return value.toLocaleString('fa-IR')
}

function formatPrice(value: number) {
  return `${formatNumber(value)} تومان`
}

function BackIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M9.57 5.93L15.64 12L9.57 18.07" stroke="#111" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12.62 20.81C12.28 20.93 11.72 20.93 11.38 20.81C8.48 19.82 2 15.69 2 8.69C2 5.6 4.49 3.1 7.56 3.1C9.38 3.1 10.99 3.98 12 5.34C13.01 3.98 14.63 3.1 16.44 3.1C19.51 3.1 22 5.6 22 8.69C22 15.69 15.52 19.82 12.62 20.81Z" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StarIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M7.36 2.36C7.69 1.7 8.31 1.7 8.64 2.36L9.79 4.66C9.93 4.93 10.29 5.2 10.59 5.25L12.67 5.6C13.38 5.72 13.85 6.04 14 6.51C14.15 6.97 13.95 7.51 13.44 8.02L11.83 9.64C11.59 9.88 11.45 10.34 11.53 10.67L11.99 12.67C12.18 13.51 12.06 14.13 11.65 14.43C11.24 14.73 10.61 14.66 9.87 14.23L7.92 13.07C7.61 12.89 7.11 12.89 6.8 13.07L4.85 14.23C4.11 14.66 3.48 14.73 3.07 14.43C2.66 14.13 2.54 13.51 2.73 12.67L3.19 10.67C3.27 10.34 3.13 9.88 2.89 9.64L1.28 8.02C0.77 7.51 0.57 6.97 0.72 6.51C0.87 6.04 1.34 5.72 2.05 5.6L4.13 5.25C4.43 5.2 4.79 4.93 4.93 4.66L7.36 2.36Z" fill="#FFC107" />
    </svg>
  )
}

function PhoneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21.97 18.33C21.97 18.69 21.89 19.06 21.72 19.42C21.55 19.78 21.33 20.12 21.04 20.44C20.55 20.98 20.01 21.37 19.4 21.62C18.8 21.87 18.15 22 17.45 22C16.43 22 15.34 21.76 14.19 21.27C13.04 20.78 11.89 20.12 10.75 19.29C9.6 18.45 8.51 17.52 7.47 16.49C6.44 15.45 5.51 14.36 4.68 13.22C3.86 12.08 3.2 10.94 2.72 9.81C2.24 8.67 2 7.58 2 6.54C2 5.86 2.12 5.21 2.36 4.61C2.6 4 2.98 3.44 3.51 2.94C4.15 2.31 4.85 2 5.59 2C5.87 2 6.15 2.06 6.4 2.18C6.66 2.3 6.89 2.48 7.07 2.74L9.39 6.01C9.57 6.26 9.7 6.49 9.79 6.71C9.88 6.92 9.93 7.13 9.93 7.32C9.93 7.56 9.86 7.8 9.72 8.03C9.59 8.26 9.4 8.5 9.16 8.74L8.4 9.53C8.29 9.64 8.24 9.77 8.24 9.93C8.24 10.01 8.25 10.08 8.27 10.16C8.3 10.24 8.33 10.3 8.35 10.36C8.53 10.69 8.84 11.12 9.28 11.64C9.73 12.16 10.21 12.69 10.73 13.22C11.27 13.75 11.79 14.24 12.32 14.69C12.84 15.13 13.27 15.43 13.61 15.61C13.66 15.63 13.72 15.66 13.79 15.69C13.87 15.72 13.95 15.73 14.04 15.73C14.21 15.73 14.34 15.67 14.45 15.56L15.21 14.81C15.46 14.56 15.7 14.37 15.93 14.25C16.16 14.11 16.39 14.04 16.64 14.04C16.83 14.04 17.03 14.08 17.25 14.17C17.47 14.26 17.7 14.39 17.95 14.56L21.26 16.91C21.52 17.09 21.7 17.3 21.81 17.55C21.91 17.8 21.97 18.05 21.97 18.33Z" stroke="#0055AF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function LocationIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 13.43C13.72 13.43 15.11 12.04 15.11 10.32C15.11 8.6 13.72 7.21 12 7.21C10.28 7.21 8.89 8.6 8.89 10.32C8.89 12.04 10.28 13.43 12 13.43Z" stroke="#0055AF" strokeWidth="1.5" />
      <path d="M3.62 8.49C5.59 -0.16 18.42 -0.15 20.38 8.5C21.53 13.58 18.37 17.88 15.6 20.54C13.59 22.48 10.41 22.48 8.39 20.54C5.63 17.88 2.47 13.57 3.62 8.49Z" stroke="#0055AF" strokeWidth="1.5" />
    </svg>
  )
}

function AboutTab({ salon }: { salon: Salon }) {
  return (
    <section className="rounded-[12px] bg-white p-2 text-right text-[15px] leading-8 text-black">
      <p>
        {salon.description || 'توضیحاتی برای این سالن ثبت نشده است.'}
      </p>
    </section>
  )
}

function ServicesTab({ salon }: { salon: Salon }) {
  const actualServices = salon.services || []

  if (actualServices.length > 0) {
    return (
      <section className="flex flex-col gap-4">
        <div className="rounded-[12px] bg-white p-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h3 className="text-right text-[16px] font-semibold leading-[30px] text-black">خدمات سالن</h3>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {actualServices.map((service: any) => (
              <div key={service.id || service.name} className="flex items-center justify-between rounded-[10px] border border-[#D8D8D8] bg-[#F8F8F8] px-3 py-2">
                <span className="text-[14px] leading-6 text-black">{formatPrice(Number(service.price))}</span>
                <div className="flex flex-col text-right">
                  <span className="text-[15px] font-semibold leading-6 text-black">{service.name}</span>
                  {service.description && (
                    <span className="text-[12px] text-[#767676]">{service.description}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="rounded-[12px] bg-white p-4 text-center text-[14px] leading-6 text-[#767676]">
      خدماتی برای این سالن ثبت نشده است.
    </section>
  )
}

export default function SalonDetail() {
  const navigate = useNavigate()
  const { salonId } = useParams()
  const [salon, setSalon] = useState<Salon | null>(null)
  const [activeTab, setActiveTab] = useState<DetailTab>('about')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (!isSplashCompleted()) {
      navigate(getNextSplashRoute(), { replace: true })
      return
    }

    if (localStorage.getItem('zibastar_authenticated') !== 'true') {
      navigate('/signin/user-type', { replace: true })
    }
  }, [navigate])

  useEffect(() => {
    const loadSalon = async () => {
      if (!isSplashCompleted() || localStorage.getItem('zibastar_authenticated') !== 'true') {
        return
      }

      setIsLoading(true)
      const data = await getSalonById(Number(salonId || 1))
      setSalon(data)
      setIsLoading(false)
    }

    loadSalon()
  }, [salonId])

  const coverImage = useMemo(() => {
    if (!salon) return ''
    return getAssetUrl(salon.cover_image || salon.logo || salon.gallery?.[0]?.image)
  }, [salon])

  const isAuthenticated = localStorage.getItem('zibastar_authenticated') === 'true'

  if (!isSplashCompleted() || !isAuthenticated || isLoading || !salon) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
      </div>
    )
  }

  return (
    <div dir="rtl" className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white">
      <header className="relative flex h-[93px] shrink-0 items-end justify-center border-b border-[#E9ECEF] px-4 pb-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="absolute left-4 bottom-4 flex h-10 w-10 items-center justify-center rounded-full active:bg-black/5"
          aria-label="بازگشت"
        >
          <BackIcon />
        </button>
        <h1 className="text-center text-[18px] font-semibold leading-8 text-black">
          {salon.name}
        </h1>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-[116px]">
        <section className="rounded-[16px] border border-[#D8D8D8] bg-[#F8F8F8] p-2">
          <div className="relative h-[199px] overflow-hidden rounded-[12px]">
            {coverImage ? (
              <img src={coverImage} alt={salon.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#CCE4FF] px-4 text-center text-[24px] font-bold text-[#0055AF]">
                {salon.name}
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />

            {typeof salon.rating === 'number' ? (
              <div className="absolute left-2 top-2 flex h-8 items-center gap-1 rounded-[10px] bg-black/50 px-2 text-white">
                <StarIcon />
                <span className="text-[14px] font-bold leading-5">{salon.rating.toFixed(1)}</span>
              </div>
            ) : null}

            <button
              type="button"
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-[10px] bg-black/50"
              aria-label="ذخیره سالن"
            >
              <HeartIcon />
            </button>

            <h2 className="absolute inset-x-3 bottom-3 text-right text-[20px] font-semibold leading-8 text-white">
              {salon.name}
            </h2>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                if (salon.phone_number) {
                  window.location.href = `tel:${salon.phone_number}`
                }
              }}
              className="flex h-12 items-center justify-center gap-2 rounded-[10px] border border-[#0055AF] bg-[#CCE4FF] text-[15px] font-semibold leading-6 text-[#0055AF] active:opacity-90 transition hover:bg-[#b8d9ff]"
            >
              تماس با سالن
              <PhoneIcon />
            </button>

            <button
              type="button"
              className="flex h-12 items-center justify-center gap-2 rounded-[10px] border border-[#0055AF] bg-[#CCE4FF] text-[15px] font-semibold leading-6 text-[#0055AF] active:opacity-90 transition hover:bg-[#b8d9ff]"
            >
              موقعیت مکانی
              <LocationIcon />
            </button>
          </div>

          {salon.address ? (
            <p className="mt-3 text-right text-[13px] leading-6 text-[#767676]">{salon.address}</p>
          ) : null}

          <div className="mt-4 grid grid-cols-3 gap-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-10 rounded-[10px] text-[13px] font-semibold leading-5 transition-colors ${
                    isActive
                      ? 'border border-[#0055AF] bg-[#0055AF] text-white'
                      : 'border border-[#ADB5BD] bg-white text-[#767676]'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="mt-4">
            {activeTab === 'about' ? <AboutTab salon={salon} /> : null}
            {activeTab === 'services' ? <ServicesTab salon={salon} /> : null}
          </div>
        </section>
      </main>

      <div className="absolute inset-x-0 bottom-0 border-t border-[#D8D8D8] bg-white px-4 pt-3 pb-5">
        <button
          type="button"
          onClick={() => navigate(`/salons/${salonId}/book`)}
          className="h-[50px] w-full rounded-[10px] bg-[#0055AF] text-[16px] font-semibold leading-[18px] text-white active:opacity-90 transition hover:bg-[#00448f]"
        >
          رزرو وقت آنلاین
        </button>
      </div>
    </div>
  )
}
