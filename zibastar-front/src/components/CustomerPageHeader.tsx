import { useNavigate } from 'react-router-dom'
import { ArrowLeftIcon } from './CustomerIcons'

interface CustomerPageHeaderProps {
  showBack?: boolean
  title: string
}

export default function CustomerPageHeader({ showBack = false, title }: CustomerPageHeaderProps) {
  const navigate = useNavigate()

  return (
    <header className="relative flex h-[62px] shrink-0 items-center justify-center px-4">
      {showBack && (
        <button
          aria-label="بازگشت"
          className="absolute left-4 flex h-10 w-10 items-center justify-center text-[#343A40]"
          onClick={() => navigate(-1)}
          type="button"
        >
          <ArrowLeftIcon size={27} />
        </button>
      )}
      <h1 className="text-[20px] font-bold text-[#343A40]">{title}</h1>
    </header>
  )
}
