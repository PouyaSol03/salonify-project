import { useNavigate } from 'react-router-dom'
import BottomNavigation from '../components/BottomNavigation'
import CustomerPageHeader from '../components/CustomerPageHeader'
import {
  ArrowLeftIcon,
  CameraIcon,
  CalendarIcon,
  DiscountIcon,
  DocumentIcon,
  HeartIcon,
  UserIcon,
} from '../components/CustomerIcons'

interface MenuItemProps {
  icon: React.ReactNode
  label: string
  onClick?: () => void
}

function MenuItem({ icon, label, onClick }: MenuItemProps) {
  return (
    <button
      className="flex min-h-[56px] w-full items-center gap-3 border-b border-[#E9ECEF] px-4 py-3 text-right last:border-b-0"
      onClick={onClick}
      type="button"
    >
      <span className="text-[#343A40]">{icon}</span>
      <span className="flex-1 text-[14px] text-[#343A40]">{label}</span>
      <ArrowLeftIcon className="text-[#767676]" size={21} />
    </button>
  )
}

export default function Profile() {
  const navigate = useNavigate()
  const phoneNumber = localStorage.getItem('zibastar_phone') || ''
  const displayName = localStorage.getItem('zibastar-profile-name') || phoneNumber || 'کاربر زیبااستار'
  const backendUserType = localStorage.getItem('zibastar_backend_user_type')
  const canOpenSalonPanel = backendUserType === 'SALON_ADMIN' || backendUserType === 'SALON_STAFF'

  return (
    <div className="min-h-screen bg-white pb-[104px]" dir="rtl">
      <CustomerPageHeader title="Ù¾Ø±ÙˆÙØ§ÛŒÙ„ Ù…Ù†" />

      <main className="mx-auto max-w-md px-4">
        <section className="flex flex-col items-center pt-6">
          <div className="relative">
            <div className="flex h-[100px] w-[100px] items-center justify-center rounded-full bg-[#CCE4FF] text-[26px] font-bold text-[#0055AF]">
              {displayName.slice(0, 2)}
            </div>
            <span className="absolute bottom-0 left-0 flex h-8 w-8 items-center justify-center rounded-full bg-[#0055AF] text-white ring-2 ring-white">
              <CameraIcon size={17} />
            </span>
          </div>
          <p className="mt-3 text-[14px] font-semibold text-[#343A40]">{displayName}</p>
        </section>

        <section className="mt-8">
          <h2 className="mb-3 text-[14px] text-[#767676]">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù…Ø§Ù„ÛŒ</h2>
          <div className="overflow-hidden rounded-2xl border border-[#ADB5BD] bg-[#F8F8F8]">
            <MenuItem
              icon={<DocumentIcon size={23} />}
              label="ØªØ±Ø§Ú©Ù†Ø´ Ù‡Ø§ÛŒ Ù…Ù†"
              onClick={() => navigate('/profile/transactions')}
            />
            <MenuItem
              icon={<CalendarIcon size={23} />}
              label="Ø±Ø²Ø±Ùˆ Ù‡Ø§ÛŒ Ù…Ù†"
              onClick={() => navigate('/bookings')}
            />
            <MenuItem icon={<DiscountIcon size={23} />} label="ØªØ®ÙÛŒÙ Ù‡Ø§" />
          </div>
        </section>

        <section className="mt-7">
          <h2 className="mb-3 text-[14px] text-[#767676]">Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø´Ø®ØµÛŒ</h2>
          <div className="overflow-hidden rounded-2xl border border-[#ADB5BD] bg-[#F8F8F8]">
            <MenuItem
              icon={<UserIcon size={23} />}
              label="Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ"
              onClick={() => navigate('/profile/info')}
            />
            <MenuItem
              icon={<HeartIcon size={23} />}
              label="Ø¹Ù„Ø§Ù‚Ù‡ Ù…Ù†Ø¯ÛŒ Ù‡Ø§"
              onClick={() => navigate('/bookmarks')}
            />
            {canOpenSalonPanel ? (
              <MenuItem
                icon={<CalendarIcon size={23} />}
                label="پنل مدیریت سالن"
                onClick={() => navigate('/salon-owner')}
              />
            ) : null}
          </div>
        </section>
      </main>

      <BottomNavigation />
    </div>
  )
}
