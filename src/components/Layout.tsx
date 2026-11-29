import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import {
  Avatar,
  Box,
  Container,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  Tooltip,
  Typography,
} from '@mui/material'
import { useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { can, roleLabel, useAuth } from '../auth'
import { glass } from '../theme'
import Logo from './Logo'

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  if (!user) return null

  const tabs = [
    { to: '/', label: 'Warehouse map' },
    { to: '/shuttle', label: 'Shuttle' },
    ...(can.viewDashboard(user.role) ? [{ to: '/dashboard', label: 'Dashboard' }] : []),
    ...(can.manageUsers(user.role) ? [{ to: '/users', label: 'Users' }] : []),
  ]
  const current = tabs.some((t) => t.to === location.pathname) ? location.pathname : false

  async function signOut() {
    setMenuAnchor(null)
    await logout()
    navigate('/login')
  }

  const nav = (
    <Tabs
      value={current}
      variant="scrollable"
      scrollButtons={false}
      aria-label="Main navigation"
      sx={{
        minHeight: 40,
        '& .MuiTabs-indicator': { display: 'none' },
        '& .MuiTabs-flexContainer': { gap: 0.5 },
      }}
    >
      {tabs.map((t) => (
        <Tab
          key={t.to}
          value={t.to}
          label={t.label}
          component={Link}
          to={t.to}
          disableRipple
          sx={{
            minHeight: 36,
            py: 0.75,
            px: 1.75,
            borderRadius: '999px',
            textTransform: 'none',
            fontWeight: 560,
            fontSize: 14,
            color: 'text.secondary',
            transition: 'all .15s',
            '&:hover': { color: 'text.primary', bgcolor: 'rgba(10,10,11,0.05)' },
            '&.Mui-selected': {
              color: '#fff',
              background: 'linear-gradient(180deg, #27272a, #0a0a0b)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.15), 0 4px 12px -4px rgba(10,10,11,0.5)',
            },
          }}
        />
      ))}
    </Tabs>
  )

  const initials = user.username.replace(/^demo_/, '').slice(0, 2).toUpperCase()

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 1100, px: { xs: 1, sm: 2 }, pt: { xs: 1, sm: 1.5 } }}>
        <Box sx={{ ...glass, borderRadius: { xs: '18px', sm: '22px' }, maxWidth: 1240, mx: 'auto', px: { xs: 1.5, sm: 2 }, py: 1 }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Box component={Link} to="/" aria-label="Gridhouse home" sx={{ color: 'inherit', textDecoration: 'none' }}>
              <Logo />
            </Box>
            <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>{nav}</Box>
            <Box sx={{ flexGrow: 1, display: { xs: 'block', md: 'none' } }} />
            <Tooltip title="Account">
              <Box
                component="button"
                type="button"
                data-testid="current-user"
                aria-label={`${user.username}, ${roleLabel[user.role]}. Open account menu`}
                onClick={(e: React.MouseEvent<HTMLElement>) => setMenuAnchor(e.currentTarget)}
                sx={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  border: '1px solid rgba(15,15,20,0.08)',
                  background: 'rgba(255,255,255,0.6)',
                  borderRadius: '999px',
                  pl: 0.5,
                  pr: { xs: 0.5, sm: 1.5 },
                  py: 0.5,
                  cursor: 'pointer',
                  font: 'inherit',
                  color: 'inherit',
                  '&:hover': { background: 'rgba(255,255,255,0.9)' },
                  '&:focus-visible': { outline: '2px solid #5b5bf0', outlineOffset: 2 },
                }}
              >
                <Avatar sx={{ width: 30, height: 30, fontSize: 12, fontWeight: 700, bgcolor: 'secondary.main' }}>{initials}</Avatar>
                <Box sx={{ textAlign: 'left', display: { xs: 'none', sm: 'block' }, lineHeight: 1.15 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{user.username}</Typography>
                  <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.2 }}>{roleLabel[user.role]}</Typography>
                </Box>
                <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                  {user.username} · {roleLabel[user.role]}
                </Box>
              </Box>
            </Tooltip>
            <Tooltip title="Sign out">
              <IconButton aria-label="Sign out" onClick={signOut} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                <LogoutRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
          <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 1 }}>{nav}</Box>
        </Box>
      </Box>

      <Menu
        anchorEl={menuAnchor}
        open={!!menuAnchor}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 220 } } }}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography sx={{ fontWeight: 600 }}>{user.username}</Typography>
          <Typography variant="caption" color="text.secondary">
            Signed in as {roleLabel[user.role]}
          </Typography>
        </Box>
        <Divider />
        <MenuItem onClick={signOut}>
          <ListItemIcon>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <Container maxWidth={false} component="main" sx={{ maxWidth: 1240, flexGrow: 1, py: { xs: 2.5, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
        <Box className="wms-rise" key={location.pathname}>
          <Outlet />
        </Box>
      </Container>

      <Box component="footer" sx={{ textAlign: 'center', py: 3, color: 'text.secondary', fontSize: 12 }}>
        Gridhouse WMS · 5×5 floor · A1 transfer point · 24 storage locations
      </Box>
    </Box>
  )
}
