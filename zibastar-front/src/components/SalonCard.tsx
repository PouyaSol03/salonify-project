import { formatPrice } from '../lib/utils'

export interface SalonCardData {
    id: number
    image: string
    name: string
    location: string
    rating?: number
    followers?: number
    startPrice?: number
}

interface SalonCardProps {
    image: string
    name: string
    location: string
    isBookmarked?: boolean
    onBookmarkClick?: () => void
    rating?: number
    followers?: number
    startPrice?: number
    onBookingClick?: () => void
    onCardClick?: () => void
    variant?: 'compact' | 'detailed'
}

export default function SalonCard({
    image,
    name,
    location,
    isBookmarked = false,
    onBookmarkClick,
    rating,
    followers,
    startPrice,
    onBookingClick,
    onCardClick,
    variant = 'compact',
}: SalonCardProps) {
    // Format numbers like followers and ratings with English digits
    const formatCount = (value: number) => {
        return value.toLocaleString('en-US')
    }

    if (variant === 'detailed') {
        return (
            <div 
                onClick={onCardClick}
                className="w-full bg-white rounded-[16px] border border-[#E5E7EB] overflow-hidden shadow-sm p-2 flex flex-col justify-start items-start gap-6 cursor-pointer"
            >
                {/* Image Section */}
                <div className="relative w-full h-[180px]">
                    {/* Followers Badge - Behind Image */}
                    {followers && (
                        <div className="absolute w-full -bottom-3 left-0 h-[50px] rounded-b-[12px] flex justify-between items-end bg-[#CCE4FF] py-2 px-4 z-0">
                            <span className="text-[14px] font-normal text-black leading-[20px]">فالوور</span>
                            <span className="text-[14px] font-normal text-black leading-[20px]">{formatCount(followers)}</span>
                        </div>
                    )}
                    {/* Image - On Top */}
                    {image ? (
                        <img
                            src={image}
                            alt={name}
                            className="absolute top-0 left-0 w-full h-[160px] object-cover rounded-[12px] z-10"
                        />
                    ) : (
                        <div className="absolute top-0 left-0 z-10 flex h-[160px] w-full items-center justify-center rounded-[12px] bg-[#CCE4FF] px-4 text-center text-[22px] font-bold text-[#0055AF]">
                            {name}
                        </div>
                    )}
                    {/* Rating Badge */}
                    {rating && (
                        <div className="absolute top-3 left-3 rounded-lg px-1.5 flex items-center gap-1 z-20" style={{
                            background: 'rgba(0, 0, 0, 0.50)'
                        }}>
                            <span className="text-[12px] font-bold text-white leading-[20px]">{formatCount(rating)}</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M3.8269 10.6667C3.90023 10.34 3.7669 9.87334 3.53357 9.64001L1.91356 8.02001C1.4069 7.51334 1.2069 6.97334 1.35356 6.50668C1.5069 6.04001 1.98023 5.72001 2.6869 5.60001L4.7669 5.25334C5.0669 5.20001 5.43356 4.93334 5.57356 4.66001L6.72023 2.36001C7.05357 1.70001 7.5069 1.33334 8.00023 1.33334C8.49357 1.33334 8.9469 1.70001 9.28023 2.36001L10.4269 4.66001C10.5136 4.83334 10.6936 5.00001 10.8869 5.11334L3.7069 12.2933C3.61356 12.3867 3.45356 12.3 3.48023 12.1667L3.8269 10.6667Z" fill="#FFC107" />
                                <path d="M12.4667 9.64001C12.2267 9.88001 12.0934 10.34 12.1734 10.6667L12.6334 12.6733C12.8267 13.5067 12.7067 14.1333 12.2934 14.4333C12.1267 14.5533 11.9267 14.6133 11.6934 14.6133C11.3534 14.6133 10.9534 14.4867 10.5134 14.2267L8.56003 13.0667C8.25337 12.8867 7.7467 12.8867 7.44003 13.0667L5.4867 14.2267C4.7467 14.66 4.11337 14.7333 3.7067 14.4333C3.55337 14.32 3.44003 14.1667 3.3667 13.9667L11.4734 5.86001C11.78 5.55335 12.2134 5.41335 12.6334 5.48668L13.3067 5.60001C14.0134 5.72001 14.4867 6.04001 14.64 6.50668C14.7867 6.97335 14.5867 7.51335 14.08 8.02001L12.4667 9.64001Z" fill="#FFC107" />
                            </svg>
                        </div>
                    )}
                </div>

                {/* Content Section */}
                <div className="w-full flex flex-col gap-3">
                    <div className="w-full flex flex-col justify-start items-center gap-4">
                        {/* Salon Name */}
                        <h3 className="w-full text-[16px] font-bold text-black text-right">{name}</h3>

                        {/* Location */}
                        <div className="w-full flex items-center justify-start gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <path d="M7.99992 8.95334C9.14867 8.95334 10.0799 8.02209 10.0799 6.87334C10.0799 5.72458 9.14867 4.79333 7.99992 4.79333C6.85117 4.79333 5.91992 5.72458 5.91992 6.87334C5.91992 8.02209 6.85117 8.95334 7.99992 8.95334Z" stroke="#767676" />
                                <path d="M2.41306 5.66001C3.72639 -0.113322 12.2797 -0.106655 13.5864 5.66668C14.3531 9.05335 12.2464 11.92 10.3997 13.6933C9.05973 14.9867 6.93973 14.9867 5.59306 13.6933C3.75306 11.92 1.64639 9.04668 2.41306 5.66001Z" stroke="#767676" />
                            </svg>
                            <span className="text-[14px] text-[#6C757D]">{location}</span>
                        </div>

                        {/* Start Price */}
                        {startPrice && (
                            <div className="w-full flex items-center justify-between gap-2">
                                <div className="flex justify-start items-center gap-2">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <path d="M11.3333 13.6666H4.66659C2.66659 13.6666 1.33325 12.6666 1.33325 10.3333V5.66665C1.33325 3.33331 2.66659 2.33331 4.66659 2.33331H11.3333C13.3333 2.33331 14.6666 3.33331 14.6666 5.66665V10.3333C14.6666 12.6666 13.3333 13.6666 11.3333 13.6666Z" stroke="#767676" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" />
                                        <path d="M8 10C9.10457 10 10 9.10457 10 8C10 6.89543 9.10457 6 8 6C6.89543 6 6 6.89543 6 8C6 9.10457 6.89543 10 8 10Z" stroke="#767676" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" />
                                        <path d="M3.66675 6.33331V9.66665" stroke="#767676" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" />
                                        <path d="M12.3333 6.33331V9.66665" stroke="#767676" stroke-miterlimit="10" stroke-linecap="round" stroke-linejoin="round" />
                                    </svg>
                                    <span className="text-[14px] text-[#6C757D]">شروع قیمت از</span>
                                </div>
                                <span className="text-[14px] text-[#000]">
                                    <span className="font-bold text-black">{formatPrice(startPrice)}</span>
                                </span>

                            </div>
                        )}
                    </div>

                    {/* Booking Button */}
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onBookingClick?.();
                        }}
                        className="w-full bg-[#0055AF] text-white text-[16px] font-semibold py-3 px-6 rounded-[10px] active:opacity-90 transition-opacity mt-2"
                    >
                        رزرو وقت آنلاین
                    </button>
                </div>
            </div>
        )
    }

    // Compact variant (default)
    return (
        <div 
            onClick={onCardClick}
            className="w-full bg-white rounded-[16px] border border-[#E5E7EB] overflow-hidden shadow-sm p-2 flex flex-col justify-start items-start gap-3 cursor-pointer"
        >
            {/* Image Section */}
            <div className="relative w-full h-[140px]">
                {image ? (
                    <img
                        src={image}
                        alt={name}
                        className="w-full h-full object-cover rounded-[12px]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center rounded-[12px] bg-[#CCE4FF] px-4 text-center text-[20px] font-bold text-[#0055AF]">
                        {name}
                    </div>
                )}
                {/* Bookmark Badge */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onBookmarkClick?.();
                    }}
                    className={`absolute top-3 right-3 rounded-[8px] px-3 py-1.5 flex items-center gap-2 ${isBookmarked
                        ? 'bg-white border border-[#E5E7EB]'
                        : 'bg-white/80 backdrop-blur-sm'
                        }`}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="M8.59325 3.92H3.40659C2.26659 3.92 1.33325 4.85333 1.33325 5.99333V13.5667C1.33325 14.5333 2.02659 14.9467 2.87325 14.4733L5.49325 13.0133C5.77325 12.86 6.22658 12.86 6.49992 13.0133L9.11992 14.4733C9.97325 14.94 10.6666 14.5333 10.6666 13.5667V5.99333C10.6666 4.85333 9.73325 3.92 8.59325 3.92Z" fill="#0055AF" />
                        <path d="M14.6666 3.40666V10.98C14.6666 11.9467 13.9733 12.3533 13.1266 11.8867L11.84 11.1667C11.7333 11.1067 11.6666 10.9933 11.6666 10.8733V5.99333C11.6666 4.29999 10.2866 2.91999 8.59331 2.91999H5.87998C5.63331 2.91999 5.45998 2.65999 5.57331 2.44666C5.91998 1.78666 6.61331 1.33333 7.40664 1.33333H12.5933C13.7333 1.33333 14.6666 2.26666 14.6666 3.40666Z" fill="#0055AF" />
                    </svg>
                    <span className="text-[12px] font-medium text-black">
                        {isBookmarked ? 'ذخیره شده' : 'ذخیره'}
                    </span>
                </button>
            </div>

            {/* Content Section */}
            <div className="w-full flex justify-between items-center gap-6">
                <div className="flex flex-col justify-start items-start gap-2">
                    {/* Salon Name */}
                    <h3 className="text-[16px] font-bold text-black text-right">{name}</h3>

                    {/* Location */}
                    <div className="flex items-center justify-start gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <path d="M7.99992 8.95334C9.14867 8.95334 10.0799 8.02209 10.0799 6.87334C10.0799 5.72458 9.14867 4.79333 7.99992 4.79333C6.85117 4.79333 5.91992 5.72458 5.91992 6.87334C5.91992 8.02209 6.85117 8.95334 7.99992 8.95334Z" stroke="#767676" />
                            <path d="M2.41306 5.66001C3.72639 -0.113322 12.2797 -0.106655 13.5864 5.66668C14.3531 9.05335 12.2464 11.92 10.3997 13.6933C9.05973 14.9867 6.93973 14.9867 5.59306 13.6933C3.75306 11.92 1.64639 9.04668 2.41306 5.66001Z" stroke="#767676" />
                        </svg>
                        <span className="text-[12px] text-[#767676]">{location}</span>
                    </div>
                </div>

                {/* Booking Button */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onBookingClick?.();
                    }}
                    className="bg-[#0055AF] text-white text-[14px] font-semibold py-4 px-6 rounded-[10px] active:opacity-90 transition-opacity"
                >
                    رزرو وقت آنلاین
                </button>
            </div>
        </div>
    )
}
