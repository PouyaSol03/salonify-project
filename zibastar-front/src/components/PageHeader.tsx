import { type ReactNode } from 'react'

interface PageHeaderProps {
  title?: string
  subtitle?: string
  showBackButton?: boolean
  onBackClick?: () => void
  showSearch?: boolean
  searchPlaceholder?: string
  searchValue?: string
  onSearchChange?: (value: string) => void
  showFilter?: boolean
  onFilterClick?: () => void
  customContent?: ReactNode
  className?: string
  titleClassName?: string
}

export default function PageHeader({
  title,
  subtitle,
  showBackButton = false,
  onBackClick,
  showSearch = false,
  searchPlaceholder = 'جستجو...',
  searchValue = '',
  onSearchChange,
  showFilter = false,
  onFilterClick,
  customContent,
  className = '',
  titleClassName = '',
}: PageHeaderProps) {
  return (
    <div className={`w-full flex flex-col justify-start items-center py-4 px-4 border-b border-[#E5E7EB] ${className}`}>
      <div className="w-full flex flex-col items-center justify-center gap-6">
        {/* Title */}
        <div className={`w-full ${showBackButton ? 'flex justify-between items-center' : 'text-center'}`}>
          {showBackButton && (
            <button
              onClick={onBackClick}
              className="h-full flex items-center justify-end flex-shrink-0 border opacity-0"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M9.57 5.93L3.5 12L9.57 18.07"
                  stroke="#0055AF"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M20.4999 12H3.66992"
                  stroke="#0055AF"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
          {title && (
            <h1
              className={`text-[#0055AF] text-[32px] font-bold ${titleClassName} ${showBackButton ? 'text-center' : 'text-center w-full'
                }`}
            >
              {title}
            </h1>
          )}
          {showBackButton && (
            <button
              onClick={onBackClick}
              className="h-full flex items-center justify-end flex-shrink-0"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
              >
                <path
                  d="M9.57 5.93L3.5 12L9.57 18.07"
                  stroke="#0055AF"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M20.4999 12H3.66992"
                  stroke="#0055AF"
                  strokeWidth="1.5"
                  strokeMiterlimit="10"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Subtitle */}
        {subtitle && (
          <p className="text-center font-medium leading-[18px]">
            {subtitle}
          </p>
        )}

        {/* Custom Content */}
        {customContent}

        {/* Search Bar */}
        {showSearch && (
          <div className="w-full flex justify-center items-center gap-2">
            <div className="w-full relative">
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="w-full rounded-[10px] py-2 px-4 pr-12 border border-[#ADB5BD] outline-none"
              />
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              >
                <path
                  d="M11.5 21C16.7467 21 21 16.7467 21 11.5C21 6.25329 16.7467 2 11.5 2C6.25329 2 2 6.25329 2 11.5C2 16.7467 6.25329 21 11.5 21Z"
                  stroke="black"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M22 22L20 20"
                  stroke="black"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            {showFilter && (
              <button
                onClick={onFilterClick}
                className="flex justify-center items-center px-4 py-2 border border-[#ADB5BD] rounded-[10px]"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M3 7H21"
                    stroke="black"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M6 12H18"
                    stroke="black"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M10 17H14"
                    stroke="black"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
