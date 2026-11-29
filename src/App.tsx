import { Box, CircularProgress } from '@mui/material'
import { Suspense, lazy, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { can, useAuth } from './auth'
import Layout from './components/Layout'
import ForbiddenPage from './pages/ForbiddenPage'
import LoginPage from './pages/LoginPage'
import MapPage from './pages/MapPage'
import ShuttlePage from './pages/ShuttlePage'
import type { Role } from './types'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

function Protected({ children, allow }: { children: ReactNode; allow?: (role?: Role) => boolean }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <CircularProgress aria-label="Loading" />
      </Box>
    )
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (allow && !allow(user.role)) return <ForbiddenPage />
  return <Suspense fallback={<CircularProgress aria-label="Loading" />}>{children}</Suspense>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/" element={<MapPage />} />
        <Route path="/shuttle" element={<ShuttlePage />} />
        <Route
          path="/profile"
          element={
            <Protected>
              <ProfilePage />
            </Protected>
          }
        />
        <Route
          path="/dashboard"
          element={
            <Protected allow={can.viewDashboard}>
              <DashboardPage />
            </Protected>
          }
        />
        <Route
          path="/users"
          element={
            <Protected allow={can.manageUsers}>
              <UsersPage />
            </Protected>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
