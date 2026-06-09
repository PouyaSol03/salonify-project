/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from 'zustand'

interface AppState {
  // Splash state
  currentSplashStep: number
  setCurrentSplashStep: (step: number) => void
  isSplashCompleted: boolean
  setSplashCompleted: (completed: boolean) => void
  
  // Auth state
  isAuthenticated: boolean
  setIsAuthenticated: (authenticated: boolean) => void
  userType: 'customer' | 'salon' | 'admin' | null
  setUserType: (type: 'customer' | 'salon' | 'admin' | null) => void
  phoneNumber: string
  setPhoneNumber: (phone: string) => void
  accessToken: string
  setAccessToken: (token: string) => void

  // Location state
  city: string
  setCity: (city: string) => void

  // Booking state
  bookingSalon: any | null
  setBookingSalon: (salon: any | null) => void
  bookingServices: any[]
  setBookingServices: (services: any[]) => void
  bookingSpecialist: any | null
  setBookingSpecialist: (specialist: any | null) => void
  bookingDate: string
  setBookingDate: (date: string) => void
  bookingTimeSlot: any | null
  setBookingTimeSlot: (slot: any | null) => void
  paymentType: 'FULL' | 'DEPOSIT'
  setPaymentType: (type: 'FULL' | 'DEPOSIT') => void
  resetBooking: () => void
}

export const useAppStore = create<AppState>((set) => ({
  // Splash state
  currentSplashStep: 1,
  setCurrentSplashStep: (step: number) => set({ currentSplashStep: step }),
  isSplashCompleted: false,
  setSplashCompleted: (completed: boolean) => set({ isSplashCompleted: completed }),
  
  // Auth state
  isAuthenticated: localStorage.getItem('zibastar_authenticated') === 'true',
  setIsAuthenticated: (authenticated: boolean) => set({ isAuthenticated: authenticated }),
  userType: (localStorage.getItem('zibastar_user_type') as 'customer' | 'salon' | 'admin')  || null,
  setUserType: (type: 'customer' | 'salon' | 'admin' | null) => set({ userType: type }),
  phoneNumber: localStorage.getItem('zibastar_phone') || '',
  setPhoneNumber: (phone: string) => set({ phoneNumber: phone }),
  accessToken: localStorage.getItem('zibastar_access_token') || '',
  setAccessToken: (token: string) => set({ accessToken: token }),

  // Location state
  city: localStorage.getItem('zibastar_city') || 'تهران',
  setCity: (city: string) => set({ city }),

  // Booking state
  bookingSalon: null,
  setBookingSalon: (salon) => set({ bookingSalon: salon }),
  bookingServices: [],
  setBookingServices: (services) => set({ bookingServices: services }),
  bookingSpecialist: null,
  setBookingSpecialist: (specialist) => set({ bookingSpecialist: specialist }),
  bookingDate: '',
  setBookingDate: (date) => set({ bookingDate: date }),
  bookingTimeSlot: null,
  setBookingTimeSlot: (slot) => set({ bookingTimeSlot: slot }),
  paymentType: 'FULL',
  setPaymentType: (type) => set({ paymentType: type }),
  resetBooking: () => set({
    bookingSalon: null,
    bookingServices: [],
    bookingSpecialist: null,
    bookingDate: '',
    bookingTimeSlot: null,
    paymentType: 'FULL',
  }),
}))
