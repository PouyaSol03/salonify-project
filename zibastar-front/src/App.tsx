import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import MobileLayout from './components/MobileLayout'
import { getInitialRoute } from './components/FirstVisitGuard'
import SplashScreen1 from './pages/SplashScreen1'
import SplashScreen2 from './pages/SplashScreen2'
import SplashScreen3 from './pages/SplashScreen3'
import ChooseUserType from './pages/ChooseUserType'
import PhoneNumber from './pages/PhoneNumber'
import OTPCode from './pages/OTPCode'
import Home from './pages/Home'
import Bookmarks from './pages/Bookmarks'
import Bookings from './pages/Bookings'
import Profile from './pages/Profile'
import ProfileInfo from './pages/ProfileInfo'
import Transactions from './pages/Transactions'
import SalonList from './pages/SalonList'
import SalonDetail from './pages/SalonDetail'
import BookingWizard from './pages/BookingWizard'
import PaymentResult from './pages/PaymentResult'
import SalonOwnerPanel from './pages/SalonOwnerPanel'


// Component to handle initial redirect based on splash and auth progress
function InitialRedirect() {
  const initialRoute = getInitialRoute()
  return <Navigate to={initialRoute} replace />
}

function CustomerRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('zibastar_access_token')
  const backendUserType = localStorage.getItem('zibastar_backend_user_type')
  const selectedUserType = localStorage.getItem('zibastar_user_type')

  if (!token) {
    return <Navigate to="/signin/phone" replace />
  }

  // If the user is a Salon Owner/Staff, they should not access customer flow.
  if (backendUserType === 'SALON_ADMIN' || backendUserType === 'SALON_STAFF' || selectedUserType === 'salon') {
    return <Navigate to="/salon-owner" replace />
  }

  return <>{children}</>
}

function OwnerRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('zibastar_access_token')
  const backendUserType = localStorage.getItem('zibastar_backend_user_type')
  const selectedUserType = localStorage.getItem('zibastar_user_type')

  if (!token) {
    return <Navigate to="/signin/phone" replace />
  }

  // Only salon admin or staff can access owner panel
  if (backendUserType !== 'SALON_ADMIN' && backendUserType !== 'SALON_STAFF' && selectedUserType !== 'salon') {
    return <Navigate to="/home" replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <BrowserRouter>
      <MobileLayout>
        <Routes>
          <Route path="/" element={<InitialRedirect />} />

          {/* Splash Screens */}
          <Route path="/splash-1" element={<SplashScreen1 />} />
          <Route path="/splash-2" element={<SplashScreen2 />} />
          <Route path="/splash-3" element={<SplashScreen3 />} />

          {/* Sign In Flow */}
          <Route path="/signin/user-type" element={<ChooseUserType />} />
          <Route path="/signin/phone" element={<PhoneNumber />} />
          <Route path="/signin/otp" element={<OTPCode />} />

          {/* Main App */}
          <Route path="/home" element={<CustomerRoute><Home /></CustomerRoute>} />
          <Route path="/salons" element={<CustomerRoute><SalonList /></CustomerRoute>} />
          <Route path="/salons/:salonId" element={<CustomerRoute><SalonDetail /></CustomerRoute>} />
          <Route path="/salons/:salonId/book" element={<CustomerRoute><BookingWizard /></CustomerRoute>} />
          <Route path="/payment/result" element={<CustomerRoute><PaymentResult /></CustomerRoute>} />
          <Route path="/salon-owner" element={<OwnerRoute><SalonOwnerPanel /></OwnerRoute>} />
          <Route path="/bookmarks" element={<CustomerRoute><Bookmarks /></CustomerRoute>} />
          <Route path="/bookings" element={<CustomerRoute><Bookings /></CustomerRoute>} />
          <Route path="/profile" element={<CustomerRoute><Profile /></CustomerRoute>} />
          <Route path="/profile/info" element={<CustomerRoute><ProfileInfo /></CustomerRoute>} />
          <Route path="/profile/transactions" element={<CustomerRoute><Transactions /></CustomerRoute>} />
        </Routes>
      </MobileLayout>
    </BrowserRouter>
  )
}

export default App
