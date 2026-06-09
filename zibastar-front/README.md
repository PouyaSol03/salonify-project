# زیباستار (Zibastar)

یک اپلیکیشن موبایل برای رزرو نوبت سالن‌های زیبایی

A mobile-first beauty salon booking application built with React, TypeScript, and Vite.

## 🌟 Features

- **Splash Screens** - Onboarding flow for first-time users
- **Authentication** - Phone number + OTP verification
- **User Types** - Support for customers, salon owners, and admins
- **Salon Discovery** - Browse and search beauty salons
- **Bookmarks** - Save favorite salons
- **Bookings** - Manage appointments
- **Profile** - User profile management

## 🛠️ Tech Stack

- **React 19** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool & dev server
- **Tailwind CSS** - Styling
- **React Router DOM** - Routing
- **Zustand** - State management

## 📱 Mobile-First Design

This application is designed exclusively for mobile devices with:
- RTL (Right-to-Left) support for Persian language
- Custom Pinar-FD Persian font
- Responsive mobile layouts
- Bottom navigation
- Touch-friendly interactions

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone <repository-url>

# Navigate to project directory
cd zibastar-front

# Install dependencies
npm install

# Start development server
npm run dev
```

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## 📁 Project Structure

```
src/
├── assets/
│   └── fonts/          # Pinar-FD Persian fonts
├── components/
│   ├── BottomNavigation.tsx
│   ├── FirstVisitGuard.tsx
│   ├── MobileLayout.tsx
│   ├── PageHeader.tsx
│   └── SalonCard.tsx
├── pages/
│   ├── Bookings.tsx
│   ├── Bookmarks.tsx
│   ├── ChooseUserType.tsx
│   ├── Home.tsx
│   ├── OTPCode.tsx
│   ├── PhoneNumber.tsx
│   ├── Profile.tsx
│   ├── SplashScreen1.tsx
│   ├── SplashScreen2.tsx
│   └── SplashScreen3.tsx
├── store/
│   └── useAppStore.ts  # Zustand store
├── App.tsx
├── index.css
└── main.tsx
```

## 🔐 Authentication Flow

1. **Splash Screens** (1-3) - First-time onboarding
2. **Choose User Type** - Select role (customer/salon/admin)
3. **Phone Number** - Enter mobile number
4. **OTP Verification** - 6-digit code with 2-minute timer
5. **Home** - Main application

## 🎨 Design System

### Colors
- Primary: `#0055AF` (Blue)
- Secondary: `#CCE4FF` (Light Blue)
- Text: `#000000`, `#6C757D`, `#767676`
- Border: `#E5E7EB`, `#ADB5BD`

### Typography
- Font Family: Pinar-FD (Persian)
- Weights: Light (300) to Black (900)

## 📄 License

This project is private and proprietary.

---

Built with ❤️ for Iranian beauty industry
