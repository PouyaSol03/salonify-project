import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import BottomNavigation from '../components/BottomNavigation'
import { getNextSplashRoute, isSplashCompleted } from '../components/FirstVisitGuard'
import SalonCard, { type SalonCardData } from '../components/SalonCard'
import { getAssetUrl, getSalons } from '../lib/api'

const womenServices = ['ناخن', 'میکاپ', 'رنگ مو', 'کوتاهی و براشینگ', 'پاکسازی پوست', 'کاشت مژه']
const menServices = ['اصلاح مو', 'سشوار و استایل', 'پاکسازی پوست', 'اصلاح ریش', 'گریم داماد']
const allServices = ['کوتاهی مو', 'رنگ مو', 'پاکسازی پوست', 'ناخن', 'میکاپ']

function SearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M11.5 21C16.75 21 21 16.75 21 11.5C21 6.25 16.75 2 11.5 2C6.25 2 2 6.25 2 11.5C2 16.75 6.25 21 11.5 21Z" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22 22L20 20" stroke="black" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function SortIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M3 7H21" stroke="#767676" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6 12H18" stroke="#767676" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 17H14" stroke="#767676" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M16 6.5H22" stroke="#0055AF" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M2 6.5H6" stroke="#0055AF" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M6.5 10C8.43 10 10 8.43 10 6.5C10 4.57 8.43 3 6.5 3C4.57 3 3 4.57 3 6.5C3 8.43 4.57 10 6.5 10Z" stroke="#0055AF" strokeWidth="1.5" />
      <path d="M18 17.5H22" stroke="#0055AF" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M2 17.5H8" stroke="#0055AF" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11.5 21C13.43 21 15 19.43 15 17.5C15 15.57 13.43 14 11.5 14C9.57 14 8 15.57 8 17.5C8 19.43 9.57 21 11.5 21Z" stroke="#0055AF" strokeWidth="1.5" />
    </svg>
  )
}

function CloseCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M8 14.67C11.68 14.67 14.67 11.68 14.67 8C14.67 4.32 11.68 1.33 8 1.33C4.32 1.33 1.33 4.32 1.33 8C1.33 11.68 4.32 14.67 8 14.67Z" fill="#0055AF" />
      <path d="M6.11 9.89L9.89 6.11" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M9.89 9.89L6.11 6.11" stroke="white" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

export default function SalonList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedService = searchParams.get('service') || ''
  
  // Gender filters: ALL | WOMEN | MEN
  const [selectedGender, setSelectedGender] = useState<'ALL' | 'WOMEN' | 'MEN'>('ALL')
  const [searchValue, setSearchValue] = useState('')
  const [salons, setSalons] = useState<SalonCardData[]>([])
  const [isLoading, setIsLoading] = useState(false)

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
    const loadSalons = async () => {
      if (!isSplashCompleted() || localStorage.getItem('zibastar_authenticated') !== 'true') {
        return
      }

      setIsLoading(true)
      try {
        // Query both search, service and type filters
        const data = await getSalons({
          salon_type: selectedGender !== 'ALL' ? selectedGender : undefined,
          search: searchValue || undefined
        })
        setSalons(data.map((salon) => ({
          id: salon.id,
          image: getAssetUrl(salon.cover_image || salon.logo || salon.gallery?.[0]?.image),
          name: salon.name,
          location: salon.address || [salon.city_name, salon.province_name].filter(Boolean).join('، '),
          rating: salon.rating,
          followers: salon.follower_count || 0,
          startPrice: Number(salon.min_price || 0),
        })))
      } catch (err) {
        console.error(err)
        setSalons([])
      } finally {
        setIsLoading(false)
      }
    }

    loadSalons()
  }, [selectedGender, searchValue])

  const isAuthenticated = localStorage.getItem('zibastar_authenticated') === 'true'

  // Dynamic service filters based on selected gender
  const currentServiceFilters = useMemo(() => {
    if (selectedGender === 'WOMEN') return womenServices
    if (selectedGender === 'MEN') return menServices
    return allServices
  }, [selectedGender])

  // Filter by service tags (local search refinement)
  const filteredSalons = useMemo(() => {
    return salons
  }, [salons])

  const selectService = (service: string) => {
    setSearchParams({ service })
  }

  const clearService = () => {
    setSearchParams({})
  }

  const openSalonDetail = (salon: SalonCardData) => {
    navigate(`/salons/${salon.id}`)
  }

  if (!isSplashCompleted() || !isAuthenticated) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
      </div>
    )
  }

  return (
    <div dir="rtl" className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white">
      <header className="shrink-0 border-b border-[#E9ECEF] pt-11 pb-3">
        <h1 className="text-center text-[32px] font-bold leading-[44px] text-[#0055AF]">
          زیبا استار
        </h1>

        {/* Search bar */}
        <div className="mt-4 px-4">
          <label className="sr-only" htmlFor="salon-search">جستجوی سالن</label>
          <div className="flex h-[42px] items-center gap-3 rounded-[10px] border border-[#ADB5BD] bg-white px-4 focus-within:border-[#0055AF]">
            <SearchIcon />
            <input
              id="salon-search"
              type="search"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="جستجوی سالن..."
              className="min-w-0 flex-1 bg-transparent text-right text-[15px] leading-5 text-black placeholder:text-[#ADB5BD] focus:outline-none"
            />
          </div>
        </div>

        {/* Gender Category Filter Tabs */}
        <div className="mt-3 px-4 flex gap-2">
          <button
            onClick={() => { setSelectedGender('ALL'); clearService(); }}
            className={`flex-1 py-1.5 text-[12px] font-bold rounded-lg transition-colors border ${selectedGender === 'ALL' ? 'bg-[#0055AF] border-[#0055AF] text-white' : 'bg-white border-[#E9ECEF] text-[#495057]'}`}
          >
            همه سالن‌ها
          </button>
          <button
            onClick={() => { setSelectedGender('WOMEN'); clearService(); }}
            className={`flex-1 py-1.5 text-[12px] font-bold rounded-lg transition-colors border ${selectedGender === 'WOMEN' ? 'bg-pink-600 border-pink-600 text-white' : 'bg-white border-[#E9ECEF] text-[#495057]'}`}
          >
            بانوان
          </button>
          <button
            onClick={() => { setSelectedGender('MEN'); clearService(); }}
            className={`flex-1 py-1.5 text-[12px] font-bold rounded-lg transition-colors border ${selectedGender === 'MEN' ? 'bg-blue-800 border-blue-800 text-white' : 'bg-white border-[#E9ECEF] text-[#495057]'}`}
          >
            آقایان
          </button>
        </div>

        {/* Horizontal filters */}
        <div className="mt-3 flex h-10 items-center gap-2 overflow-x-auto px-4 scrollbar-none">
          <button
            type="button"
            className="flex h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#0055AF] bg-[#CCE4FF] px-3 text-[12px] font-semibold leading-[18px] text-[#0055AF] [&_svg]:h-5 [&_svg]:w-5"
          >
            <SettingsIcon />
            {selectedService ? '۱ فیلتر' : 'فیلتر'}
          </button>

          {selectedService && (
            <button
              type="button"
              onClick={clearService}
              className="flex h-[34px] shrink-0 items-center gap-2 rounded-lg border border-[#0055AF] bg-[#CCE4FF] px-3 text-[12px] font-semibold leading-[18px] text-[#0055AF]"
            >
              <CloseCircleIcon />
              {selectedService}
            </button>
          )}

          <button
            type="button"
            className="h-[34px] shrink-0 rounded-lg bg-[#E9ECEF] text-[#495057] px-3 text-[12px] font-semibold leading-[18px]"
          >
            قیمت
          </button>

          <button
            type="button"
            className="h-[34px] shrink-0 rounded-lg bg-[#E9ECEF] text-[#495057] px-3 text-[12px] font-semibold leading-[18px]"
          >
            منطقه
          </button>

          <button
            type="button"
            className="flex h-[34px] shrink-0 items-center gap-2 rounded-lg bg-[#E9ECEF] text-[#495057] px-3 text-[12px] font-semibold leading-[18px] [&_svg]:h-5 [&_svg]:w-5"
          >
            گران‌ترین
            <SortIcon />
          </button>

          {!selectedService && currentServiceFilters.map((service) => (
            <button
              key={service}
              type="button"
              onClick={() => selectService(service)}
              className="h-[34px] shrink-0 rounded-lg bg-[#E9ECEF] text-[#495057] px-3 text-[12px] font-semibold leading-[18px] transition hover:bg-gray-200"
            >
              {service}
            </button>
          ))}
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 pt-5 pb-[116px]">
        <div className="flex flex-col gap-4">
          {isLoading ? (
            <div className="flex justify-center py-20">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
            </div>
          ) : filteredSalons.length > 0 ? (
            filteredSalons.map((salon) => (
              <SalonCard
                key={salon.id}
                image={salon.image}
                name={salon.name}
                location={salon.location}
                rating={salon.rating}
                followers={salon.followers}
                startPrice={salon.startPrice}
                onCardClick={() => openSalonDetail(salon)}
                onBookingClick={() => navigate(`/salons/${salon.id}/book`)}
              />
            ))
          ) : (
            <div className="py-20 text-center text-[14px] font-medium text-[#767676]">
              سالنی با این مشخصات پیدا نشد
            </div>
          )}
        </div>
      </main>

      <BottomNavigation />
    </div>
  )
}
