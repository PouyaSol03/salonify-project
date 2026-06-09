import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'

export default function ChooseUserType() {
  const navigate = useNavigate()
  const { setUserType } = useAppStore()

  const handleSelectType = (type: 'customer' | 'salon' | 'admin') => {
    setUserType(type)
    localStorage.setItem('zibastar_user_type', type)
    navigate('/signin/phone')
  }

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden">
      {/* Image Section with rounded bottom corners */}
      <div className="bg-[#D8ECF8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/signinflow/1.png"
          alt="Sign In Flow 1"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full h-[50vh] flex flex-col justify-around items-center px-4">
        <div className="w-full flex justify-center items-center">
          <span className='text-[#6C757D] font-bold leading-[18px]'>لطفا نقش کاربری خود را انتخاب کنید</span>
        </div>

        <div className="w-full flex flex-col gap-4">
          {/* Customer Option */}
          <button
            onClick={() => handleSelectType('customer')}
            className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
          >
            کاربر عادی
          </button>

          <button
            onClick={() => handleSelectType('salon')}
            className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
          >
            آرایشگر / سالندار
          </button>

          <button
            onClick={() => handleSelectType('admin')}
            className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
          >
            پشتیبان
          </button>
        </div>
      </div>
    </div>
  )
}
