import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../store/useAppStore'
import { getCities } from '../lib/api'

interface CityPickerProps {
  isOpen: boolean
  onClose: () => void
}

export default function CityPicker({ isOpen, onClose }: CityPickerProps) {
  const { setCity } = useAppStore()
  const [query, setQuery] = useState('')
  const [cities, setCities] = useState<string[]>([])

  useEffect(() => {
    if (!isOpen) return

    const loadCities = async () => {
      try {
        const data = await getCities()
        setCities(data.map((city) => city.name))
      } catch {
        setCities([])
      }
    }

    loadCities()
  }, [isOpen])

  const filteredCities = useMemo(() => {
    const cleanQuery = query.trim()
    if (!cleanQuery) return cities
    return cities.filter((city) => city.includes(cleanQuery))
  }, [cities, query])

  const closeSheet = () => {
    setQuery('')
    onClose()
  }

  const selectCity = (city: string) => {
    setCity(city)
    localStorage.setItem('zibastar_city', city)
    closeSheet()
  }

  return (
    <div
      className={`absolute inset-0 z-20 h-full w-full overflow-hidden transition-[visibility] duration-300 ${
        isOpen ? 'visible' : 'invisible'
      }`}
    >
      <button
        type="button"
        aria-label="بستن انتخاب شهر"
        onClick={closeSheet}
        className={`absolute inset-0 bg-black/35 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="city-picker-title"
        className={`absolute inset-x-0 bottom-0 z-10 flex max-h-[76dvh] min-h-[62dvh] flex-col overflow-hidden rounded-t-[32px] bg-white shadow-[0_-16px_48px_rgba(0,0,0,0.18)] transition-transform duration-300 ease-out ${
          isOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="flex h-[56px] shrink-0 items-center justify-center bg-[#CCE4FF] px-4">
          <h1 id="city-picker-title" className="text-[14px] font-bold leading-[18px] text-black">
            شهر خود را انتخاب کنید
          </h1>
        </div>

        <div className="shrink-0 bg-white px-3 pb-4 pt-8">
          <label className="sr-only" htmlFor="city-search">
            جست و جو در شهر ها
          </label>
          <div className="flex h-[42px] items-center gap-3 rounded-[10px] border border-[#ADB5BD] px-4">
            <span className="relative block size-6 shrink-0" aria-hidden="true">
              <span className="absolute left-[3px] top-[3px] size-[18px] rounded-full border-[3px] border-black" />
              <span className="absolute left-[18px] top-[18px] h-[3px] w-[8px] rotate-45 rounded-full bg-black" />
            </span>
            <input
              id="city-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="جست و جو در شهر ها..."
              className="w-full bg-transparent text-right text-[16px] leading-5 text-black placeholder:text-[#ADB5BD] focus:outline-none"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-8">
          {filteredCities.length > 0 ? (
            <CityList cities={filteredCities} onSelect={selectCity} />
          ) : (
            <div className="px-4 py-12 text-center text-[14px] text-[#767676]">
              شهری برای نمایش وجود ندارد.
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

function CityList({
  cities,
  onSelect,
}: {
  cities: string[]
  onSelect: (city: string) => void
}) {
  return (
    <div>
      {cities.map((city) => (
        <button
          key={city}
          type="button"
          onClick={() => onSelect(city)}
          className="h-12 w-full border-b border-[#ABB5BE] px-3 text-right text-[16px] font-medium leading-[18px] text-[#767676] active:bg-[#F3F7FB]"
        >
          {city}
        </button>
      ))}
    </div>
  )
}
