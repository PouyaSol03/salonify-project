import BottomNavigation from '../components/BottomNavigation'
import CustomerPageHeader from '../components/CustomerPageHeader'

export default function Bookmarks() {
  return (
    <div className="min-h-screen bg-white pb-[104px]" dir="rtl">
      <CustomerPageHeader title="مورد علاقه" />

      <main className="mx-auto max-w-md px-4 pt-20 text-center">
        <p className="text-[14px] text-[#767676]">سالنی در علاقه مندی ها ثبت نشده است.</p>
      </main>

      <BottomNavigation />
    </div>
  )
}
