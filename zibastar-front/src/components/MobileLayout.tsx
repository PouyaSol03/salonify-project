import { type ReactNode } from 'react'

interface MobileLayoutProps {
  children: ReactNode
}

export default function MobileLayout({ children }: MobileLayoutProps) {
  return (
    <>
      {/* Mobile content */}
      <div className="block md:hidden">
        {children}
      </div>
      
      {/* Desktop message */}
      <div className="hidden md:flex items-center justify-center min-h-screen bg-gray-100">
        <div className="text-center p-8">
          <p className="text-2xl font-bold text-gray-700 mb-4">
            لطفاً از دستگاه موبایل استفاده کنید
          </p>
          <p className="text-lg text-gray-500">
            این برنامه فقط برای صفحه‌های موبایل طراحی شده است
          </p>
        </div>
      </div>
    </>
  )
}
