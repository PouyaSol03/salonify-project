import { useNavigate } from 'react-router-dom'

export default function SignInStart() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-white relative w-full overflow-hidden flex flex-col">
      <div className="bg-[#D8ECF8] h-[50vh] w-full rounded-b-[32px] overflow-hidden relative">
        <img
          src="/signinflow/1.png"
          alt="ورود به زیبا استار"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      <div className="w-full flex-1 flex flex-col justify-between items-center px-4 pt-10 pb-8">
        <div className="w-full flex flex-col items-center gap-4 text-center">
          <h1 className="text-[#0055AF] text-[28px] font-bold leading-[42px]">
            زیبا استار
          </h1>
          <p className="text-[#6C757D] text-[15px] font-bold leading-[26px] max-w-[300px]">
            برای ورود یا ثبت نام، شماره موبایل خود را وارد کنید.
          </p>
        </div>

        <div className="w-full flex flex-col gap-3">
          <button
            type="button"
            onClick={() => navigate('/signin/phone')}
            className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
          >
            ورود / ثبت نام
          </button>

          <button
            type="button"
            onClick={() => navigate('/signin/user-type')}
            className="w-full border border-[#ADB5BD] text-[#0055AF] text-[16px] font-semibold py-4 px-6 rounded-[10px] active:opacity-80 transition-opacity"
          >
            تغییر نقش کاربری
          </button>
        </div>
      </div>
    </div>
  )
}
