/* eslint-disable @typescript-eslint/no-explicit-any */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

type ApiOptions = RequestInit & {
  auth?: boolean
}

export interface AuthResult {
  success: boolean
  message?: string
  access_token?: string
  refresh_token?: string
  token_type?: string
  user_type?: string
  is_verified?: boolean
  user?: {
    id: string
    phone_number: string
    user_type: string
    is_verified: boolean
  }
}

export interface Salon {
  id: number
  name: string
  description?: string
  address?: string
  phone_number?: string
  city_name?: string
  province_name?: string
  logo?: string | null
  cover_image?: string | null
  min_price?: string | null
  follower_count?: number
  staff_count?: number
  rating?: number
  services?: any[]
  working_days?: any[]
  staff?: any[]
  card_number?: string
  salon_type?: 'MEN' | 'WOMEN'
  is_active?: boolean
  is_verified?: boolean
  commission_percent?: number | string
  gallery?: Array<{
    id: number
    image: string
    caption?: string | null
  }>
}

export interface SalonAnalytics {
  status_counts: Record<string, number>
  daily_income: number
  weekly_income: number
  monthly_income: number
  total_revenue: number
  owner_share: number
  platform_share: number
  payment_status_counts: Record<string, number>
  popular_services: Array<{ id: number; name: string; bookings_count: number; price: number }>
  customers: Array<{
    id: string
    full_name: string
    phone_number: string
    bookings_count: number
    last_booking: string | null
    total_spent: number
  }>
}

export interface SalonVerificationDocument {
  id: number
  document_type: string
  file: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  admin_notes?: string
  reviewed_by?: string | null
  reviewed_by_phone?: string | null
  reviewed_at?: string | null
  uploaded_at: string
  updated_at: string
}

export interface Booking {
  id: number
  user: string
  salon: string
  salon_address?: string
  salon_phone_number?: string
  staff?: {
    id: number
    user: string
    salon: string
    proficiency: string
  } | null
  service: string
  service_price?: string
  booking_date: string
  start_time: string
  end_time: string
  status: string
  notes?: string | null
  created_at: string
  updated_at: string
}

interface Paginated<T> {
  results: T[]
}

function getAccessToken() {
  return localStorage.getItem('zibastar_access_token')
}

function normalizeList<T>(data: T[] | Paginated<T>) {
  return Array.isArray(data) ? data : data.results
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (options.auth) {
    const token = getAccessToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json()
    : null

  if (!response.ok) {
    const message = data?.message || data?.detail || data?.error || 'Request failed'
    throw new Error(typeof message === 'string' ? message : 'Request failed')
  }

  return data as T
}

export function sendOtp(phoneNumber: string) {
  return request<{ success: boolean; message?: string; purpose?: string; expires_in?: number }>('/auth/send-otp/', {
    method: 'POST',
    body: JSON.stringify({ phone_number: phoneNumber }),
  })
}

export function verifyOtp(phoneNumber: string, otpCode: string) {
  return request<AuthResult>('/auth/verify-otp/', {
    method: 'POST',
    body: JSON.stringify({ phone_number: phoneNumber, otp_code: otpCode }),
  })
}

export async function getSalons(filters: { search?: string; salon_type?: string } | string = {}) {
  let query = ''
  if (typeof filters === 'string') {
    query = filters ? `?search=${encodeURIComponent(filters)}` : ''
  } else {
    const params = new URLSearchParams()
    if (filters.search) params.append('search', filters.search)
    if (filters.salon_type) params.append('salon_type', filters.salon_type)
    const queryString = params.toString()
    query = queryString ? `?${queryString}` : ''
  }
  const data = await request<Salon[] | Paginated<Salon>>(`/salons/${query}`)
  return normalizeList(data)
}

export async function getSalonById(id: number) {
  return request<Salon>(`/salons/${id}/`)
}

export async function getMySalon() {
  return request<Salon>('/my-salon/', {
    auth: true,
  })
}

export async function updateMySalon(salonData: Partial<Salon>) {
  return request<Salon>('/my-salon/', {
    method: 'PATCH',
    body: JSON.stringify(salonData),
    auth: true,
  })
}

export async function getSalonAnalytics() {
  return request<SalonAnalytics>('/salon/panel/dashboard/analytics/', {
    auth: true,
  })
}

export async function getSalonDocuments() {
  const data = await request<SalonVerificationDocument[] | Paginated<SalonVerificationDocument>>('/salon/panel/documents/', {
    auth: true,
  })
  return normalizeList(data)
}

export function uploadSalonDocument(documentType: string, file: File) {
  const formData = new FormData()
  formData.append('document_type', documentType)
  formData.append('file', file)
  return request<SalonVerificationDocument>('/salon/panel/documents/', {
    method: 'POST',
    body: formData,
    auth: true,
  })
}

export async function createSalon(salonData: {
  name: string
  slug: string
  phone_number: string
  salon_type: 'MEN' | 'WOMEN'
  address: string
  city: number
  description?: string
  card_number?: string
}) {
  return request<Salon>('/salons/create/', {
    method: 'POST',
    body: JSON.stringify(salonData),
    auth: true,
  })
}

export async function getCities(search = '') {
  const query = search ? `?search=${encodeURIComponent(search)}` : ''
  const data = await request<Array<{ id: number; name: string }> | Paginated<{ id: number; name: string }>>(`/cities/${query}`)
  return normalizeList(data)
}

export async function getBookings() {
  const data = await request<Booking[] | Paginated<Booking>>('/bookings/', {
    auth: true,
  })
  return normalizeList(data)
}

export function createBooking(bookingData: {
  salon_id: number
  staff_id?: number
  service_id: number
  booking_date: string
  start_time: string
  end_time: string
  notes?: string
}) {
  return request<Booking>('/bookings/', {
    method: 'POST',
    body: JSON.stringify(bookingData),
    auth: true,
  })
}

export function updateBookingStatus(id: number, status: 'CANCELLED' | 'CONFIRMED' | 'COMPLETED') {
  return request<Booking>(`/bookings/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
    auth: true,
  })
}

export function createSalonService(serviceData: {
  name: string
  description?: string
  duration: string
  price: string
  is_active?: boolean
}) {
  return request<any>('/salon/panel/services/', {
    method: 'POST',
    body: JSON.stringify(serviceData),
    auth: true,
  })
}

export function createSalonWorkingDay(workingDayData: {
  date: string
  opening_time: string
  closing_time: string
  is_closed: boolean
}) {
  return request<any>('/salon/panel/working-days/', {
    method: 'POST',
    body: JSON.stringify(workingDayData),
    auth: true,
  })
}

export function createSalonTimeSlot(slotData: {
  working_day_id: number
  service_id: number
  start_time: string
  end_time: string
  capacity: number
  is_active?: boolean
}) {
  return request<any>('/salon/panel/time-slots/', {
    method: 'POST',
    body: JSON.stringify(slotData),
    auth: true,
  })
}

export function createSalonStaff(staffData: {
  phone_number: string
  proficiency: string
}) {
  return request<any>('/salon/panel/staff/', {
    method: 'POST',
    body: JSON.stringify(staffData),
    auth: true,
  })
}

export function startPayment(paymentData: {
  booking_id: number
  amount_irt: number
  payment_type: 'FULL' | 'DEPOSIT'
}) {
  return request<{
    message: string
    error: string | null
    data: {
      payment_id: number
      start_pay_url: string
      status: string
      authority: string
    }
  }>('/payments/start/', {
    method: 'POST',
    body: JSON.stringify(paymentData),
    auth: true,
  })
}

export interface PaymentRecord {
  id: number
  status: string
  payment_type: 'FULL' | 'DEPOSIT'
  amount_irt: number
  commission_percent: string
  salon_share: number
  app_share: number
  ref_id: string
  authority: string
  salon_id: number
  salon_name: string
  created_at: string
}

export async function getPayments() {
  const data = await request<PaymentRecord[] | Paginated<PaymentRecord>>('/payments/', {
    auth: true,
  })
  return normalizeList(data)
}

export async function getOwnerSalonPayments() {
  return request<{
    message: string
    error: string | null
    data: {
      payments: PaymentRecord[]
      total_gross: number
      total_salon_share: number
      total_app_share: number
    }
  }>('/payments/my-salon/', {
    auth: true,
  })
}

export function getAssetUrl(path?: string | null) {
  if (!path) return ''
  if (path.startsWith('http')) return path
  const origin = API_BASE_URL.replace(/\/api\/?$/, '')
  return `${origin}${path}`
}
