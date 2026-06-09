import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import DatePicker from 'react-multi-date-picker'
import persian from 'react-date-object/calendars/persian'
import persian_fa from 'react-date-object/locales/persian_fa'
import {
  createSalon,
  createSalonService,
  createSalonStaff,
  createSalonTimeSlot,
  createSalonWorkingDay,
  getBookings,
  getCities,
  getMySalon,
  getOwnerSalonPayments,
  getSalonAnalytics,
  getSalonDocuments,
  updateBookingStatus,
  updateMySalon,
  uploadSalonDocument,
  type Booking,
  type Salon,
  type SalonAnalytics,
  type SalonVerificationDocument,
} from '../lib/api'
import { formatPrice, gregorianToJalali, jalaliToGregorian } from '../lib/utils'

const inputClassName =
  'h-11 w-full rounded-xl border border-[#D7DEE8] bg-white px-3 text-[13px] text-[#1E1E1E] outline-none transition focus:border-[#0055AF] focus:ring-2 focus:ring-[#CCE4FF]'

const textAreaClassName =
  'min-h-20 w-full rounded-xl border border-[#D7DEE8] bg-white px-3 py-2 text-[13px] leading-6 text-[#1E1E1E] outline-none transition focus:border-[#0055AF] focus:ring-2 focus:ring-[#CCE4FF]'

const cardClassName = 'rounded-2xl border border-[#E9ECEF] bg-white p-4 shadow-sm'

const proficiencies = [
  ['BRUSHING AND HAIR CUT', 'کوتاهی و براشینگ'],
  ['HAIR COLOR', 'رنگ مو'],
  ['KERATIN AND HAIR PROTEIN', 'کراتین و پروتئین مو'],
  ['NAIL', 'ناخن'],
  ['FACE WAXING', 'اصلاح صورت'],
  ['WAXING', 'وکس صورت و بدن'],
  ['MAKE UP', 'میکاپ'],
  ['EYELASH IMPLANTATION', 'کاشت مژه'],
] as const

const ownerTabs = [
  { id: 'home', label: 'خانه' },
  { id: 'bookings', label: 'رزروها' },
  { id: 'services', label: 'خدمات' },
  { id: 'payments', label: 'پرداخت' },
  { id: 'profile', label: 'پروفایل' },
] as const

type OwnerTab = (typeof ownerTabs)[number]['id']
type PanelWorkingDay = { id: number; date: string; opening_time: string; closing_time: string; is_closed: boolean; time_slots?: Array<{ id: number }> }
type PanelService = { id: number; name: string; description?: string; price: string; duration: string; is_active?: boolean }
type PanelStaff = { id: number; user_phone: string; proficiency: string; proficiency_display: string }

function Field({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-right text-[12px] font-bold text-[#495057]">{label}</span>
      {children}
    </label>
  )
}

function StatusPill({ children, tone = 'blue' }: { children: React.ReactNode; tone?: 'blue' | 'green' | 'amber' | 'red' | 'gray' }) {
  const toneClass = {
    blue: 'bg-[#E7F2FF] text-[#0055AF]',
    green: 'bg-green-50 text-green-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
    gray: 'bg-gray-100 text-gray-600',
  }[tone]

  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold ${toneClass}`}>{children}</span>
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-[16px] font-black text-[#1E1E1E]">{title}</h2>
      {subtitle ? <p className="mt-1 text-[12px] leading-5 text-[#6C757D]">{subtitle}</p> : null}
    </div>
  )
}

function MetricCard({ label, value, tone = 'blue' }: { label: string; value: string; tone?: 'blue' | 'green' | 'amber' | 'gray' }) {
  const barClass = {
    blue: 'bg-[#0055AF]',
    green: 'bg-green-600',
    amber: 'bg-amber-500',
    gray: 'bg-gray-500',
  }[tone]

  return (
    <div className="rounded-2xl border border-[#E9ECEF] bg-white p-3 shadow-sm">
      <div className={`mb-3 h-1 w-9 rounded-full ${barClass}`} />
      <p className="text-[11px] font-semibold text-[#6C757D]">{label}</p>
      <p className="mt-1 break-words text-[16px] font-black leading-6 text-[#1E1E1E]">{value}</p>
    </div>
  )
}

function MiniBars({ values, labels }: { values: number[]; labels: string[] }) {
  const max = Math.max(...values, 1)
  return (
    <div className="mt-3 flex h-32 items-end gap-2 rounded-2xl bg-[#F8FAFC] px-3 py-3">
      {values.map((value, index) => (
        <div className="flex min-w-0 flex-1 flex-col items-center justify-end gap-2" key={`${labels[index]}-${index}`}>
          <div
            className="w-full rounded-t-xl bg-gradient-to-t from-[#0055AF] to-[#74BDF1]"
            style={{ height: `${Math.max(10, (value / max) * 92)}px` }}
            title={`${labels[index]} ${formatPrice(value)}`}
          />
          <span className="text-[10px] font-semibold text-[#6C757D]">{labels[index]}</span>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#C9D4E2] bg-[#F8FAFC] p-4 text-center">
      <p className="text-[13px] font-bold text-[#343A40]">{title}</p>
      <p className="mt-1 text-[12px] leading-5 text-[#6C757D]">{text}</p>
    </div>
  )
}

function formatDuration(duration?: string) {
  if (!duration) return 'نامشخص'
  const [hours = '0', minutes = '0'] = duration.split(':')
  const total = Number(hours) * 60 + Number(minutes)
  return total > 0 ? `${total} دقیقه` : duration
}

function formatCardNumber(num?: string) {
  const clean = (num || '').replace(/\D/g, '').slice(0, 16)
  return clean.replace(/(.{4})/g, '$1 ').trim()
}

function makeSlug(name: string) {
  const latin = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  return latin || `salon-${Date.now()}`
}

export default function SalonOwnerPanel() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<OwnerTab>('home')
  const [salon, setSalon] = useState<Salon | null>(null)
  const [cities, setCities] = useState<Array<{ id: number; name: string }>>([])
  const [analytics, setAnalytics] = useState<SalonAnalytics | null>(null)
  const [documents, setDocuments] = useState<SalonVerificationDocument[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [ownerPayments, setOwnerPayments] = useState<{ payments: unknown[]; total_gross: number; total_salon_share: number; total_app_share: number } | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [salonForm, setSalonForm] = useState({
    name: '',
    phone_number: '',
    salon_type: 'WOMEN' as 'MEN' | 'WOMEN',
    city: '',
    address: '',
    description: '',
  })

  const [profileForm, setProfileForm] = useState({
    name: '',
    phone_number: '',
    address: '',
    description: '',
    card_number: '',
  })

  const [serviceForm, setServiceForm] = useState({
    name: '',
    description: '',
    duration: '00:30:00',
    price: '',
  })

  const [workingDayForm, setWorkingDayForm] = useState({
    date: '',
    opening_time: '09:00',
    closing_time: '18:00',
    is_closed: false,
  })

  const [slotForm, setSlotForm] = useState({
    working_day_id: '',
    service_id: '',
    start_time: '09:00',
    end_time: '09:30',
    capacity: 1,
  })

  const [staffForm, setStaffForm] = useState({
    phone_number: '',
    proficiency: 'BRUSHING AND HAIR CUT',
  })

  const [documentForm, setDocumentForm] = useState({
    document_type: 'business_license',
    file: null as File | null,
  })

  const services = (salon?.services || []) as PanelService[]
  const workingDays = (salon?.working_days || []) as PanelWorkingDay[]
  const staff = (salon?.staff || []) as PanelStaff[]
  const firstCityId = useMemo(() => cities[0]?.id.toString() || '', [cities])

  async function refreshOwnerData() {
    try {
      const data = await getMySalon()
      setSalon(data)
      setProfileForm({
        name: data.name || '',
        phone_number: data.phone_number || '',
        address: data.address || '',
        description: data.description || '',
        card_number: data.card_number || '',
      })
      localStorage.setItem('zibastar_backend_user_type', 'SALON_ADMIN')

      const [stats, docs, bookingList, finance] = await Promise.allSettled([
        getSalonAnalytics(),
        getSalonDocuments(),
        getBookings(),
        getOwnerSalonPayments(),
      ])

      setAnalytics(stats.status === 'fulfilled' ? stats.value : null)
      setDocuments(docs.status === 'fulfilled' ? docs.value : [])
      setBookings(bookingList.status === 'fulfilled' ? bookingList.value : [])
      setOwnerPayments(finance.status === 'fulfilled' ? finance.value.data : null)
    } catch {
      setSalon(null)
      setAnalytics(null)
      setDocuments([])
      setBookings([])
      setOwnerPayments(null)
    }
  }

  useEffect(() => {
    if (localStorage.getItem('zibastar_authenticated') !== 'true') {
      navigate('/signin/user-type', { replace: true })
      return
    }

    const load = async () => {
      setIsLoading(true)
      try {
        const cityList = await getCities()
        setCities(cityList)
        setSalonForm((current) => ({ ...current, city: current.city || cityList[0]?.id.toString() || '' }))
      } catch {
        setCities([])
      }
      await refreshOwnerData()
      setIsLoading(false)
    }

    load()
  }, [navigate])

  useEffect(() => {
    if (workingDays.length > 0 && !slotForm.working_day_id) {
      setSlotForm((current) => ({ ...current, working_day_id: workingDays[0].id.toString() }))
    }
    if (services.length > 0 && !slotForm.service_id) {
      setSlotForm((current) => ({ ...current, service_id: services[0].id.toString() }))
    }
  }, [services, slotForm.service_id, slotForm.working_day_id, workingDays])

  const setupItems = useMemo(() => {
    const hasProfile = Boolean(salon?.name && salon?.phone_number && salon?.address)
    const hasApprovedDocument = documents.some((doc) => doc.status === 'APPROVED')
    const hasSubmittedDocument = documents.length > 0
    const hasServices = services.length > 0
    const hasSchedule = workingDays.some((day) => !day.is_closed && (day.time_slots?.length || 0) > 0)
    const hasTeam = staff.length > 0
    const hasPayment = Boolean((salon?.card_number || '').replace(/\D/g, '').length === 16)

    return [
      { key: 'profile', label: 'اطلاعات پایه سالن', complete: hasProfile, action: 'پروفایل', tab: 'profile' as OwnerTab },
      { key: 'documents', label: hasApprovedDocument ? 'مدارک تایید شده' : 'ارسال مدارک برای تایید', complete: hasApprovedDocument, helper: hasSubmittedDocument ? 'در انتظار بررسی ادمین' : 'مجوز یا معرفی‌نامه سالن را بارگذاری کنید', tab: 'profile' as OwnerTab },
      { key: 'services', label: 'خدمات و قیمت‌ها', complete: hasServices, action: 'خدمات', tab: 'services' as OwnerTab },
      { key: 'schedule', label: 'تقویم و بازه‌های رزرو', complete: hasSchedule, action: 'رزروها', tab: 'bookings' as OwnerTab },
      { key: 'team', label: 'تیم سالن', complete: hasTeam, action: 'پروفایل', tab: 'profile' as OwnerTab },
      { key: 'payment', label: 'کارت تسویه حساب', complete: hasPayment, action: 'پرداخت', tab: 'payments' as OwnerTab },
    ]
  }, [documents, salon, services, staff.length, workingDays])

  const completedSetupCount = setupItems.filter((item) => item.complete).length
  const setupPercent = Math.round((completedSetupCount / setupItems.length) * 100)
  const isVerifiedActive = Boolean(salon?.is_active && salon?.is_verified)

  async function runPanelAction(action: () => Promise<void>, successMessage: string) {
    setIsSaving(true)
    setMessage('')
    setError('')
    try {
      await action()
      setMessage(successMessage)
      await refreshOwnerData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت اطلاعات ناموفق بود')
    } finally {
      setIsSaving(false)
    }
  }

  async function submitSalon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      await createSalon({
        ...salonForm,
        slug: makeSlug(salonForm.name),
        city: Number(salonForm.city || firstCityId),
      })
    }, 'سالن ساخته شد. حالا اطلاعات تکمیلی را مرحله به مرحله کامل کنید.')
  }

  async function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      const cleanCard = profileForm.card_number.replace(/\D/g, '')
      if (cleanCard && cleanCard.length !== 16) {
        throw new Error('شماره کارت باید ۱۶ رقم باشد.')
      }
      await updateMySalon({ ...profileForm, card_number: cleanCard })
    }, 'اطلاعات سالن بروزرسانی شد.')
  }

  async function submitService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      await createSalonService({ ...serviceForm, is_active: true })
      setServiceForm({ name: '', description: '', duration: '00:30:00', price: '' })
    }, 'خدمت جدید ثبت شد.')
  }

  async function submitWorkingDay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      await createSalonWorkingDay({
        ...workingDayForm,
        opening_time: `${workingDayForm.opening_time}:00`,
        closing_time: `${workingDayForm.closing_time}:00`,
      })
      setWorkingDayForm({ date: '', opening_time: '09:00', closing_time: '18:00', is_closed: false })
    }, 'روز کاری ثبت شد.')
  }

  async function submitTimeSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      await createSalonTimeSlot({
        working_day_id: Number(slotForm.working_day_id),
        service_id: Number(slotForm.service_id),
        start_time: `${slotForm.start_time}:00`,
        end_time: `${slotForm.end_time}:00`,
        capacity: Number(slotForm.capacity),
        is_active: true,
      })
    }, 'بازه رزرو ثبت شد.')
  }

  async function submitStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runPanelAction(async () => {
      await createSalonStaff(staffForm)
      setStaffForm({ phone_number: '', proficiency: 'BRUSHING AND HAIR CUT' })
    }, 'عضو تیم ثبت شد.')
  }

  async function submitDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!documentForm.file) {
      setError('لطفا فایل مدرک را انتخاب کنید.')
      return
    }
    await runPanelAction(async () => {
      await uploadSalonDocument(documentForm.document_type, documentForm.file as File)
      setDocumentForm({ document_type: 'business_license', file: null })
    }, 'مدرک برای بررسی ادمین ارسال شد.')
  }

  async function changeBookingStatus(id: number, nextStatus: 'CANCELLED' | 'CONFIRMED' | 'COMPLETED') {
    await runPanelAction(async () => {
      await updateBookingStatus(id, nextStatus)
    }, 'وضعیت رزرو بروزرسانی شد.')
  }

  if (isLoading) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0055AF] border-t-transparent" />
      </div>
    )
  }

  if (!salon) {
    return (
      <div dir="rtl" className="min-h-[100dvh] bg-white px-4 pb-10 pt-10">
        <main className="mx-auto max-w-md">
          <button className="mb-6 text-[13px] font-bold text-[#0055AF]" type="button" onClick={() => navigate('/signin/user-type')}>
            خروج از پنل سالن
          </button>
          <section className="mb-6 rounded-[28px] bg-[#0055AF] p-5 text-white shadow-lg">
            <p className="text-[13px] font-semibold text-blue-100">شروع مدیریت سالن</p>
            <h1 className="mt-2 text-[24px] font-black leading-9">اول فقط سالن را بسازید</h1>
            <p className="mt-2 text-[13px] leading-6 text-blue-50">بعد از ایجاد، اطلاعات خدمات، قیمت‌ها، مدارک، زمان‌بندی و پرداخت را مرحله به مرحله کامل می‌کنید.</p>
          </section>

          {error ? <div className="mb-4 rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">{error}</div> : null}
          {message ? <div className="mb-4 rounded-xl bg-green-50 p-3 text-[13px] font-semibold text-green-700">{message}</div> : null}

          <form className={`${cardClassName} space-y-4`} onSubmit={submitSalon}>
            <Field label="نام سالن">
              <input className={inputClassName} required value={salonForm.name} onChange={(event) => setSalonForm({ ...salonForm, name: event.target.value })} placeholder="مثال: سالن زیبایی مهتاب" />
            </Field>
            <Field label="نوع سالن">
              <select className={inputClassName} value={salonForm.salon_type} onChange={(event) => setSalonForm({ ...salonForm, salon_type: event.target.value as 'MEN' | 'WOMEN' })}>
                <option value="WOMEN">سالن زیبایی بانوان</option>
                <option value="MEN">پیرایشگاه آقایان</option>
              </select>
            </Field>
            <Field label="شماره تماس سالن">
              <input dir="ltr" className={`${inputClassName} text-left`} required value={salonForm.phone_number} onChange={(event) => setSalonForm({ ...salonForm, phone_number: event.target.value })} placeholder="09121234567" />
            </Field>
            <Field label="شهر">
              {cities.length > 0 ? (
                <select className={inputClassName} required value={salonForm.city} onChange={(event) => setSalonForm({ ...salonForm, city: event.target.value })}>
                  {cities.map((city) => <option key={city.id} value={city.id}>{city.name}</option>)}
                </select>
              ) : (
                <input className={inputClassName} inputMode="numeric" required value={salonForm.city} onChange={(event) => setSalonForm({ ...salonForm, city: event.target.value })} placeholder="شناسه شهر" />
              )}
            </Field>
            <Field label="آدرس">
              <textarea className={textAreaClassName} required value={salonForm.address} onChange={(event) => setSalonForm({ ...salonForm, address: event.target.value })} placeholder="آدرس دقیق سالن" />
            </Field>
            <Field label="توضیح کوتاه اختیاری">
              <textarea className={textAreaClassName} value={salonForm.description} onChange={(event) => setSalonForm({ ...salonForm, description: event.target.value })} placeholder="چند جمله درباره سالن" />
            </Field>
            <button disabled={isSaving} className="h-12 w-full rounded-2xl bg-[#0055AF] text-[14px] font-black text-white shadow-md transition active:scale-[0.99] disabled:opacity-60" type="submit">
              {isSaving ? 'در حال ایجاد...' : 'ایجاد سالن'}
            </button>
          </form>
        </main>
      </div>
    )
  }

  return (
    <div dir="rtl" className="relative flex h-[100dvh] max-h-[100dvh] w-full flex-col overflow-hidden bg-white">
      <header className="shrink-0 border-b border-[#E9ECEF] bg-white px-4 pb-3 pt-8">
        <div className="mx-auto max-w-md">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[12px] font-bold text-[#6C757D]">پنل مالک سالن</p>
              <h1 className="mt-1 truncate text-[20px] font-black text-[#1E1E1E]">{salon.name}</h1>
            </div>
            <StatusPill tone={isVerifiedActive ? 'green' : documents.length ? 'amber' : 'red'}>
              {isVerifiedActive ? 'فعال و تایید شده' : documents.length ? 'در انتظار تایید' : 'نیازمند تکمیل'}
            </StatusPill>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-[112px] pt-4 scrollbar-none">
        <div className="mx-auto max-w-md space-y-4">
          {message ? <div className="rounded-xl bg-green-50 p-3 text-[13px] font-semibold text-green-700">{message}</div> : null}
          {error ? <div className="rounded-xl bg-red-50 p-3 text-[13px] font-semibold text-red-700">{error}</div> : null}

          {activeTab === 'home' ? (
            <>
              <section className="rounded-[28px] bg-gradient-to-b from-[#0055AF] to-[#2A6FCA] p-5 text-white shadow-lg">
                <p className="text-[12px] font-bold text-blue-100">{isVerifiedActive ? 'داشبورد امروز' : 'راه‌اندازی سالن'}</p>
                <h2 className="mt-2 text-[24px] font-black leading-9">{isVerifiedActive ? 'وضعیت مدیریت سالن' : `${completedSetupCount} از ${setupItems.length} مورد کامل شده`}</h2>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/25">
                  <div className="h-full rounded-full bg-white" style={{ width: `${isVerifiedActive ? 100 : setupPercent}%` }} />
                </div>
                <p className="mt-3 text-[12px] leading-5 text-blue-50">
                  {isVerifiedActive ? 'آمار رزرو، درآمد و عملکرد سالن را اینجا ببینید.' : 'پس از تکمیل اطلاعات و تایید ادمین، سالن برای مشتریان فعال می‌شود.'}
                </p>
              </section>

              {!isVerifiedActive ? (
                <section className={cardClassName}>
                  <SectionTitle title="چک‌لیست فعال‌سازی" subtitle="از منوی پایین بین بخش‌ها جابه‌جا شوید و موردهای ناقص را کامل کنید." />
                  <div className="space-y-2">
                    {setupItems.map((item) => (
                      <button key={item.key} className="flex min-h-[58px] w-full items-center gap-3 rounded-2xl bg-[#F8FAFC] px-3 text-right" type="button" onClick={() => setActiveTab(item.tab)}>
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-black ${item.complete ? 'bg-green-100 text-green-700' : 'bg-[#E7F2FF] text-[#0055AF]'}`}>
                          {item.complete ? '✓' : '•'}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-black text-[#343A40]">{item.label}</span>
                          {item.helper ? <span className="mt-0.5 block text-[11px] text-[#6C757D]">{item.helper}</span> : null}
                        </span>
                        <span className="text-[11px] font-bold text-[#0055AF]">{item.action || 'مشاهده'}</span>
                      </button>
                    ))}
                  </div>
                </section>
              ) : null}

              <section>
                <SectionTitle title="مالی و عملکرد" subtitle="درآمدها برای تصمیم‌گیری روزانه مالک سالن مهم هستند." />
                <div className="grid grid-cols-2 gap-3">
                  <MetricCard label="درآمد امروز" value={formatPrice(analytics?.daily_income || 0)} tone="green" />
                  <MetricCard label="درآمد هفته" value={formatPrice(analytics?.weekly_income || 0)} />
                  <MetricCard label="درآمد ۳۰ روز" value={formatPrice(analytics?.monthly_income || 0)} tone="amber" />
                  <MetricCard label="سهم قابل تسویه" value={formatPrice(analytics?.owner_share || 0)} tone="gray" />
                </div>
                <div className={`${cardClassName} mt-3`}>
                  <SectionTitle title="نمودار درآمد" subtitle="مقایسه سریع امروز، هفته و ماه" />
                  <MiniBars values={[analytics?.daily_income || 0, analytics?.weekly_income || 0, analytics?.monthly_income || 0]} labels={['روز', 'هفته', 'ماه']} />
                </div>
              </section>

              <section className={cardClassName}>
                <SectionTitle title="خدمات محبوب" />
                {analytics?.popular_services?.length ? (
                  <div className="space-y-2">
                    {analytics.popular_services.map((service) => (
                      <div className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] p-3" key={service.id}>
                        <div>
                          <p className="text-[13px] font-black text-[#343A40]">{service.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#6C757D]">{service.bookings_count} رزرو</p>
                        </div>
                        <p className="text-[12px] font-black text-[#0055AF]">{formatPrice(service.price)}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="هنوز داده‌ای نیست" text="بعد از ثبت خدمات و رزرو مشتریان، خدمات محبوب اینجا نمایش داده می‌شود." />
                )}
              </section>
            </>
          ) : null}

          {activeTab === 'bookings' ? (
            <>
              <section className={cardClassName}>
                <SectionTitle title="رزروهای سالن" subtitle="رزروها را ببینید و وضعیت آن‌ها را مدیریت کنید." />
                {bookings.length ? (
                  <div className="space-y-3">
                    {bookings.slice(0, 12).map((booking) => (
                      <article className="rounded-2xl bg-[#F8FAFC] p-3" key={booking.id}>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[13px] font-black text-[#343A40]">{booking.service}</p>
                            <p className="mt-1 text-[11px] text-[#6C757D]">{gregorianToJalali(booking.booking_date)} | {booking.start_time.slice(0, 5)} تا {booking.end_time.slice(0, 5)}</p>
                          </div>
                          <StatusPill tone={booking.status === 'COMPLETED' ? 'green' : booking.status === 'CANCELLED' ? 'red' : 'amber'}>{booking.status}</StatusPill>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          <button className="h-9 rounded-xl bg-white text-[11px] font-bold text-green-700" type="button" onClick={() => changeBookingStatus(booking.id, 'CONFIRMED')}>تایید</button>
                          <button className="h-9 rounded-xl bg-white text-[11px] font-bold text-[#0055AF]" type="button" onClick={() => changeBookingStatus(booking.id, 'COMPLETED')}>انجام شد</button>
                          <button className="h-9 rounded-xl bg-white text-[11px] font-bold text-red-700" type="button" onClick={() => changeBookingStatus(booking.id, 'CANCELLED')}>لغو</button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="رزروی ثبت نشده" text="بعد از فعال شدن سالن و رزرو مشتریان، لیست رزروها اینجا نمایش داده می‌شود." />
                )}
              </section>

              <form className={`${cardClassName} space-y-3`} onSubmit={submitWorkingDay}>
                <SectionTitle title="روز کاری" subtitle="برای باز شدن تقویم رزرو، روزهای کاری را تعریف کنید." />
                <Field label="تاریخ">
                  <DatePicker
                    calendar={persian}
                    locale={persian_fa}
                    value={workingDayForm.date ? gregorianToJalali(workingDayForm.date) : ''}
                    onChange={(date: any) => {
                      const nextDate = date ? jalaliToGregorian(date.format('YYYY/MM/DD')) : ''
                      setWorkingDayForm({ ...workingDayForm, date: nextDate })
                    }}
                    inputClass={inputClassName}
                    style={{ width: '100%' }}
                    containerStyle={{ width: '100%' }}
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="شروع">
                    <input dir="ltr" className={`${inputClassName} text-left`} type="time" value={workingDayForm.opening_time} onChange={(event) => setWorkingDayForm({ ...workingDayForm, opening_time: event.target.value })} />
                  </Field>
                  <Field label="پایان">
                    <input dir="ltr" className={`${inputClassName} text-left`} type="time" value={workingDayForm.closing_time} onChange={(event) => setWorkingDayForm({ ...workingDayForm, closing_time: event.target.value })} />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-[12px] font-semibold text-[#495057]">
                  <input checked={workingDayForm.is_closed} type="checkbox" onChange={(event) => setWorkingDayForm({ ...workingDayForm, is_closed: event.target.checked })} />
                  سالن در این روز تعطیل است
                </label>
                <button disabled={isSaving || !workingDayForm.date} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ثبت روز کاری</button>
              </form>

              <form className={`${cardClassName} space-y-3`} onSubmit={submitTimeSlot}>
                <SectionTitle title="بازه رزرو" subtitle="هر بازه را به یک خدمت وصل کنید." />
                <Field label="روز کاری">
                  <select className={inputClassName} required value={slotForm.working_day_id} onChange={(event) => setSlotForm({ ...slotForm, working_day_id: event.target.value })}>
                    {workingDays.length ? workingDays.map((day) => <option key={day.id} value={day.id}>{gregorianToJalali(day.date)} {day.is_closed ? '(تعطیل)' : ''}</option>) : <option value="">اول روز کاری بسازید</option>}
                  </select>
                </Field>
                <Field label="خدمت">
                  <select className={inputClassName} required value={slotForm.service_id} onChange={(event) => setSlotForm({ ...slotForm, service_id: event.target.value })}>
                    {services.length ? services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>) : <option value="">اول خدمت بسازید</option>}
                  </select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="شروع">
                    <input dir="ltr" className={`${inputClassName} text-left`} type="time" value={slotForm.start_time} onChange={(event) => setSlotForm({ ...slotForm, start_time: event.target.value })} />
                  </Field>
                  <Field label="پایان">
                    <input dir="ltr" className={`${inputClassName} text-left`} type="time" value={slotForm.end_time} onChange={(event) => setSlotForm({ ...slotForm, end_time: event.target.value })} />
                  </Field>
                </div>
                <Field label="ظرفیت">
                  <input dir="ltr" className={`${inputClassName} text-left`} min={1} type="number" value={slotForm.capacity} onChange={(event) => setSlotForm({ ...slotForm, capacity: Number(event.target.value) })} />
                </Field>
                <button disabled={isSaving || !workingDays.length || !services.length} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ثبت بازه</button>
              </form>
            </>
          ) : null}

          {activeTab === 'services' ? (
            <>
              <form className={`${cardClassName} space-y-3`} onSubmit={submitService}>
                <SectionTitle title="افزودن خدمت" subtitle="قیمت و مدت زمان باید واضح باشد تا مشتری راحت انتخاب کند." />
                <Field label="نام خدمت">
                  <input className={inputClassName} required value={serviceForm.name} onChange={(event) => setServiceForm({ ...serviceForm, name: event.target.value })} placeholder="مثال: رنگ مو" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="مدت">
                    <input dir="ltr" className={`${inputClassName} text-left`} required value={serviceForm.duration} onChange={(event) => setServiceForm({ ...serviceForm, duration: event.target.value })} placeholder="00:30:00" />
                  </Field>
                  <Field label="قیمت">
                    <input dir="ltr" className={`${inputClassName} text-left`} inputMode="numeric" required value={serviceForm.price} onChange={(event) => setServiceForm({ ...serviceForm, price: event.target.value.replace(/\D/g, '') })} placeholder="350000" />
                  </Field>
                </div>
                <Field label="توضیحات">
                  <textarea className={textAreaClassName} value={serviceForm.description} onChange={(event) => setServiceForm({ ...serviceForm, description: event.target.value })} placeholder="توضیح کوتاه برای مشتری" />
                </Field>
                <button disabled={isSaving} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ثبت خدمت</button>
              </form>

              <section className={cardClassName}>
                <SectionTitle title="لیست خدمات و قیمت‌ها" />
                {services.length ? (
                  <div className="space-y-2">
                    {services.map((service) => (
                      <article className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] p-3" key={service.id}>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-black text-[#343A40]">{service.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#6C757D]">{formatDuration(service.duration)}</p>
                        </div>
                        <p className="shrink-0 text-[13px] font-black text-[#0055AF]">{formatPrice(service.price)}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <EmptyState title="خدمتی ثبت نشده" text="اولین خدمت را اضافه کنید تا بتوانید زمان رزرو تعریف کنید." />
                )}
              </section>
            </>
          ) : null}

          {activeTab === 'payments' ? (
            <>
              <section className="rounded-[28px] bg-[#1F253C] p-5 text-white shadow-lg">
                <p className="text-[12px] font-bold text-blue-100">تسویه حساب سالن</p>
                <p className="mt-6 text-center text-[20px] font-black tracking-widest" dir="ltr">{formatCardNumber(profileForm.card_number) || 'xxxx xxxx xxxx xxxx'}</p>
                <div className="mt-6 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] text-blue-100">نام سالن</p>
                    <p className="mt-1 text-[14px] font-black">{salon.name}</p>
                  </div>
                  <div className="text-left">
                    <p className="text-[10px] text-blue-100">کارمزد</p>
                    <p className="mt-1 text-[14px] font-black">{salon.commission_percent || 0}%</p>
                  </div>
                </div>
              </section>

              <section>
                <SectionTitle title="خلاصه مالی" />
                <div className="grid grid-cols-2 gap-3">
                  <MetricCard label="کل پرداخت موفق" value={formatPrice(ownerPayments?.total_gross || analytics?.total_revenue || 0)} tone="green" />
                  <MetricCard label="سهم سالن" value={formatPrice(ownerPayments?.total_salon_share || analytics?.owner_share || 0)} />
                  <MetricCard label="سهم پلتفرم" value={formatPrice(ownerPayments?.total_app_share || analytics?.platform_share || 0)} tone="amber" />
                  <MetricCard label="پرداخت‌های موفق" value={`${analytics?.payment_status_counts?.SUCCESS || 0} مورد`} tone="gray" />
                </div>
              </section>

              <section className={cardClassName}>
                <SectionTitle title="نمودار مالی" />
                <MiniBars values={[analytics?.daily_income || 0, analytics?.weekly_income || 0, analytics?.monthly_income || 0]} labels={['روز', 'هفته', 'ماه']} />
              </section>

              <form className={`${cardClassName} space-y-3`} onSubmit={submitProfile}>
                <SectionTitle title="کارت تسویه" subtitle="درآمد رزروها به این کارت تسویه می‌شود." />
                <Field label="شماره کارت ۱۶ رقمی">
                  <input dir="ltr" maxLength={19} className={`${inputClassName} text-left`} required value={formatCardNumber(profileForm.card_number)} onChange={(event) => setProfileForm({ ...profileForm, card_number: event.target.value.replace(/\D/g, '') })} placeholder="xxxx xxxx xxxx xxxx" />
                </Field>
                <button disabled={isSaving} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ذخیره کارت</button>
              </form>
            </>
          ) : null}

          {activeTab === 'profile' ? (
            <>
              <section className="flex flex-col items-center pt-2">
                <div className="flex h-[96px] w-[96px] items-center justify-center rounded-full bg-[#CCE4FF] text-[24px] font-black text-[#0055AF]">
                  {salon.name.slice(0, 2)}
                </div>
                <p className="mt-3 text-[15px] font-black text-[#343A40]">{salon.name}</p>
                <div className="mt-2"><StatusPill tone={isVerifiedActive ? 'green' : 'amber'}>{isVerifiedActive ? 'تایید شده' : 'در حال تکمیل'}</StatusPill></div>
              </section>

              <form className={`${cardClassName} space-y-3`} onSubmit={submitProfile}>
                <SectionTitle title="اطلاعات سالن" />
                <Field label="نام سالن">
                  <input className={inputClassName} required value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
                </Field>
                <Field label="شماره تماس">
                  <input dir="ltr" className={`${inputClassName} text-left`} required value={profileForm.phone_number} onChange={(event) => setProfileForm({ ...profileForm, phone_number: event.target.value })} />
                </Field>
                <Field label="آدرس">
                  <textarea className={textAreaClassName} required value={profileForm.address} onChange={(event) => setProfileForm({ ...profileForm, address: event.target.value })} />
                </Field>
                <Field label="توضیحات">
                  <textarea className={textAreaClassName} value={profileForm.description} onChange={(event) => setProfileForm({ ...profileForm, description: event.target.value })} />
                </Field>
                <button disabled={isSaving} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ذخیره اطلاعات</button>
              </form>

              <section className={cardClassName}>
                <SectionTitle title="مدارک و تاییدیه" subtitle="ادمین پلتفرم فایل‌های شما را بررسی می‌کند و سپس سالن فعال می‌شود." />
                <form className="space-y-3" onSubmit={submitDocument}>
                  <Field label="نوع مدرک">
                    <select className={inputClassName} value={documentForm.document_type} onChange={(event) => setDocumentForm({ ...documentForm, document_type: event.target.value })}>
                      <option value="business_license">جواز کسب</option>
                      <option value="ownership_letter">معرفی‌نامه یا نامه مالکیت</option>
                      <option value="national_card">کارت ملی مالک</option>
                      <option value="other">سایر مدارک</option>
                    </select>
                  </Field>
                  <Field label="فایل مدرک">
                    <input className="w-full rounded-xl border border-[#D7DEE8] bg-white px-3 py-2 text-[12px] text-[#343A40]" type="file" accept="image/*,.pdf" onChange={(event) => setDocumentForm({ ...documentForm, file: event.target.files?.[0] || null })} />
                  </Field>
                  <button disabled={isSaving || !documentForm.file} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">ارسال مدرک</button>
                </form>

                <div className="mt-4 space-y-2">
                  {documents.length ? documents.map((doc) => (
                    <div className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] p-3" key={doc.id}>
                      <div>
                        <p className="text-[13px] font-black text-[#343A40]">{doc.document_type}</p>
                        <p className="mt-0.5 text-[11px] text-[#6C757D]">{doc.uploaded_at ? gregorianToJalali(doc.uploaded_at.slice(0, 10)) : ''}</p>
                      </div>
                      <StatusPill tone={doc.status === 'APPROVED' ? 'green' : doc.status === 'REJECTED' ? 'red' : 'amber'}>{doc.status}</StatusPill>
                    </div>
                  )) : <EmptyState title="مدرکی ارسال نشده" text="برای بررسی و تایید سالن، مدارک ضروری را بارگذاری کنید." />}
                </div>
              </section>

              <section className={cardClassName}>
                <SectionTitle title="تیم سالن" />
                <form className="space-y-3" onSubmit={submitStaff}>
                  <Field label="شماره موبایل همکار">
                    <input dir="ltr" className={`${inputClassName} text-left`} required value={staffForm.phone_number} onChange={(event) => setStaffForm({ ...staffForm, phone_number: event.target.value })} placeholder="09121234567" />
                  </Field>
                  <Field label="تخصص">
                    <select className={inputClassName} value={staffForm.proficiency} onChange={(event) => setStaffForm({ ...staffForm, proficiency: event.target.value })}>
                      {proficiencies.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </Field>
                  <button disabled={isSaving} className="h-11 w-full rounded-xl bg-[#0055AF] text-[13px] font-black text-white disabled:opacity-60" type="submit">افزودن همکار</button>
                </form>
                <div className="mt-4 space-y-2">
                  {staff.length ? staff.map((member) => (
                    <div className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] p-3" key={member.id}>
                      <div>
                        <p className="text-[13px] font-black text-[#343A40]">{member.proficiency_display}</p>
                        <p className="mt-0.5 text-[11px] text-[#6C757D]" dir="ltr">{member.user_phone}</p>
                      </div>
                      <StatusPill tone="gray">فعال</StatusPill>
                    </div>
                  )) : <EmptyState title="تیمی ثبت نشده" text="همکاران سالن را اضافه کنید تا مدیریت رزروها دقیق‌تر شود." />}
                </div>
              </section>
            </>
          ) : null}
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-30 rounded-t-[32px] bg-[#CCE4FF] px-3 py-3 shadow-[0_-8px_24px_rgba(0,85,175,0.12)]">
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {ownerTabs.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                className={`flex h-[58px] min-w-0 flex-col items-center justify-center rounded-2xl text-[11px] font-bold transition ${isActive ? 'bg-white text-[#0055AF] shadow-sm' : 'text-[#0055AF]'}`}
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
              >
                <span className={`mb-1 h-1.5 w-1.5 rounded-full ${isActive ? 'bg-[#0055AF]' : 'bg-transparent'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
