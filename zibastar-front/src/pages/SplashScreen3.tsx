import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { markSplashCompleted, isSplashCompleted } from '../components/FirstVisitGuard'

export default function SplashScreen3() {
  const navigate = useNavigate()
  const { setCurrentSplashStep, setSplashCompleted } = useAppStore()

  useEffect(() => {
    setCurrentSplashStep(3)

    // If splash already completed, go to sign in
    if (isSplashCompleted()) {
      navigate('/signin/user-type', { replace: true })
    }
  }, [setCurrentSplashStep, navigate])

  const handleNext = () => {
    setSplashCompleted(true)
    markSplashCompleted() // Mark all splash as completed in localStorage
    navigate('/signin/user-type')
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section with rounded bottom corners */}
      <div className="bg-[#d8ecf8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/splashscreens/3.png"
          alt="Splash Screen 3"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full h-[50vh] flex flex-col justify-around items-center">
        {/* Content Section */}
        <div className="w-full px-6 pt-12 pb-8">
          <h1 className="text-[18px] font-bold text-black mb-6 text-center leading-[18px]">
            نوبتت همیشه یادت می‌مونه
          </h1>
          <p className="text-[14px] text-black text-center leading-normal mb-8 whitespace-pre-line">
            یادآوری خودکار، مدیریت نوبت‌ها و دسترسی سریع{'\n'}
            به تاریخچه رزروها.{'\n'}
            تمرکزت رو بذار روی خودت، نه پیگیری نوبت.
          </p>
        </div>

        {/* Button */}
        <div className="w-full px-6 pb-8">
          <button
            onClick={handleNext}
            className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
          >
            بعدی
          </button>
        </div>
      </div>
    </div>
  )
}
