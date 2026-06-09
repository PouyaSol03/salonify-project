import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { markStepCompleted, isSplashCompleted } from '../components/FirstVisitGuard'

export default function SplashScreen2() {
  const navigate = useNavigate()
  const { setCurrentSplashStep } = useAppStore()

  useEffect(() => {
    setCurrentSplashStep(2)

    // If splash already completed, go to home
    if (isSplashCompleted()) {
      navigate('/home', { replace: true })
    }
  }, [setCurrentSplashStep, navigate])

  const handleNext = () => {
    markStepCompleted(2) // Mark step 2 as completed
    navigate('/splash-3')
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section with rounded bottom corners */}
      <div className="bg-[#d8ecf8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/splashscreens/2.png"
          alt="Splash Screen 2"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full h-[50vh] flex flex-col justify-around items-center">
        {/* Content Section */}
        <div className="w-full px-6 pt-12 pb-8">
          <h1 className="text-[18px] font-bold text-black mb-6 text-center leading-[18px]">
            آرایشگاه‌ها رو مقایسه کن، آگاهانه انتخاب کن
          </h1>
          <p className="text-[14px] text-black text-center leading-normal mb-8 whitespace-pre-line">
            نمونه‌کارها، خدمات، قیمت‌ها و نظر بقیه رو ببین.{'\n'}
            قبل از رزرو، بدون دقیقاً قراره چه تجربه‌ای داشته باشی.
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
