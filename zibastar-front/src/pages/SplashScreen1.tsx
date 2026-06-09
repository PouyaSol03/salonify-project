import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { markStepCompleted, isSplashCompleted } from '../components/FirstVisitGuard'

export default function SplashScreen1() {
  const navigate = useNavigate()
  const { setCurrentSplashStep } = useAppStore()

  useEffect(() => {
    setCurrentSplashStep(1)

    // If splash already completed, go to home
    if (isSplashCompleted()) {
      navigate('/home', { replace: true })
    }
  }, [setCurrentSplashStep, navigate])

  const handleNext = () => {
    markStepCompleted(1) // Mark step 1 as completed
    navigate('/splash-2')
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section with rounded bottom corners */}
      <div className="bg-[#D8ECF8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/splashscreens/1.png"
          alt="Splash Screen 1"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
      <div className="w-full h-[50vh] flex flex-col justify-around items-center">

        {/* Content Section */}
        <div className="w-full px-6 pt-12 pb-8">
          <h1 className="text-[18px] font-bold text-black mb-6 text-center leading-[18px]">
            رزرو نوبت، بدون دردسر
          </h1>
          <p className="text-[14px] text-black text-center leading-normal mb-8 whitespace-pre-line">
            دیگه نیازی به تماس، پیام دادن یا منتظر موندن نیست.{'\n'}
            با چند تا لمس ساده، نوبت آرایشگاهت رو دقیقاً برای همون زمانی که می‌خوای رزرو کن.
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
