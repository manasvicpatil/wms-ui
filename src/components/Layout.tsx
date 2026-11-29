import LogoutIcon from '@mui/icons-material/Logout'
import WarehouseIcon from '@mui/icons-material/Warehouse'
import { AppBar, Box, Button, Chip, Container, Tab, Tabs, Toolbar, Typography } from '@mui/material'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { can, roleLabel, useAuth } from '../auth'

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  if (!user) return null

  const tabs = [
    { to: '/', label: 'Warehouse map' },
    { to: '/shuttle', label: 'Shuttle' },
    ...(can.viewDashboard(user.role) ? [{ to: '/dashboard', label: 'Dashboard' }] : []),
    ...(can.manageUsers(user.role) ? [{ to: '/users', label: 'Users' }] : []),
  ]
  const current = tabs.some((t) => t.to === location.pathname) ? location.pathname : false

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <AppBar position="sticky" elevation={1} color="inherit">
        <Toolbar sx={{ gap: 1 }}>
          <WarehouseIcon color="primary" />
          <Typography variant="h6" component="span" sx={{ fontWeight: 700, flexGrow: 1, fontSize: { xs: 17, sm: 20 } }}>
            Warehouse
          </Typography>
          <Chip
            data-testid="current-user"
            label={`${user.username} · ${roleLabel[user.role]}`}
            size="small"
            sx={{ maxWidth: { xs: 190, sm: 'none' } }}
            color="primary"
            variant="outlined"
          />
          <Button
            size="small"
            startIcon={<LogoutIcon />}
            aria-label="Sign out"
            onClick={async () => {
              await logout()
              navigate('/login')
            }}
            sx={{ minWidth: 0, '& .label': { display: { xs: 'none', sm: 'inline' } } }}
          >
            <span className="label">Sign out</span>
          </Button>
        </Toolbar>
        <Tabs value={current} variant="scrollable" scrollButtons="auto" aria-label="Main navigation" sx={{ px: 1 }}>
          {tabs.map((t) => (
            <Tab key={t.to} value={t.to} label={t.label} component={Link} to={t.to} />
          ))}
        </Tabs>
      </AppBar>
      <Container maxWidth="lg" component="main" sx={{ py: { xs: 2, sm: 3 }, px: { xs: 1.5, sm: 3 } }}>
        <Outlet />
      </Container>
    </Box>
  )
}
