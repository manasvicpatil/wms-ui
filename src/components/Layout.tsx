import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded'
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded'
import GroupRoundedIcon from '@mui/icons-material/GroupRounded'
import LocalShippingRoundedIcon from '@mui/icons-material/LocalShippingRounded'
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded'
import MenuRoundedIcon from '@mui/icons-material/MenuRounded'
import PersonRoundedIcon from '@mui/icons-material/PersonRounded'
import {
  Box,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material'
import { useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { can, roleLabel, useAuth } from '../auth'
import { glass, tokens } from '../theme'
import Logo from './Logo'
import UserAvatar from './UserAvatar'

export const CONTENT_MAX_WIDTH = 1600

export default function Layout() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  if (!user) return null

  const tabs: { to: string; label: string; icon: ReactNode }[] = [
    { to: '/', label: 'Warehouse map', icon: <GridViewRoundedIcon fontSize="small" /> },
    { to: '/shuttle', label: 'Shuttle', icon: <LocalShippingRoundedIcon fontSize="small" /> },
    ...(can.viewDashboard(user.role) ? [{ to: '/dashboard', label: 'Dashboard', icon: <DashboardRoundedIcon fontSize="small" /> }] : []),
    ...(can.manageUsers(user.role) ? [{ to: '/users', label: 'Users', icon: <GroupRoundedIcon fontSize="small" /> }] : []),
  ]
  const current = tabs.some((t) => t.to === location.pathname) ? location.pathname : false

  async function signOut() {
    setMenuAnchor(null)
    setDrawerOpen(false)
    await logout()
    navigate('/login')
  }

  function go(to: string) {
    setMenuAnchor(null)
    setDrawerOpen(false)
    navigate(to)
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box component="header" sx={{ position: 'sticky', top: 0, zIndex: 1100, px: { xs: 1, sm: 2 }, pt: { xs: 1, sm: 1.5 } }}>
        <Box sx={{ ...glass, borderRadius: { xs: '18px', sm: '22px' }, maxWidth: CONTENT_MAX_WIDTH, mx: 'auto', px: { xs: 1.25, sm: 2 }, py: 1 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box component={Link} to="/" aria-label="Gridhouse home" sx={{ color: 'inherit', textDecoration: 'none', flexGrow: { xs: 1, md: 0 } }}>
              <Logo />
            </Box>

            {/* Desktop navigation */}
            <Box sx={{ flexGrow: 1, display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
              <Tabs
                value={current}
                aria-label="Main navigation"
                sx={{ minHeight: 40, '& .MuiTabs-indicator': { display: 'none' }, '& .MuiTabs-flexContainer': { gap: 0.5 } }}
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
                      transition: 'background-color .15s, color .15s',
                      '&:hover': { color: 'text.primary', bgcolor: 'rgba(10,10,11,0.05)' },
                      '&.Mui-selected': { color: '#fff', bgcolor: tokens.ink },
                      '&.Mui-focusVisible': { outline: `2px solid ${tokens.accent}`, outlineOffset: 2 },
                    }}
                  />
                ))}
              </Tabs>
            </Box>

            {/* Account button (all sizes) */}
            <Box
              component="button"
              type="button"
              data-testid="current-user"
              aria-label={`${user.display_name}, ${roleLabel[user.role]}. Open account menu`}
              aria-haspopup="menu"
              onClick={(e: React.MouseEvent<HTMLElement>) => setMenuAnchor(e.currentTarget)}
              sx={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                border: '1px solid rgba(15,15,20,0.08)',
                background: 'rgba(255,255,255,0.6)',
                borderRadius: '999px',
                p: 0.4,
                pr: { xs: 0.4, sm: 1.5 },
                cursor: 'pointer',
                font: 'inherit',
                color: 'inherit',
                '&:hover': { background: 'rgba(255,255,255,0.95)' },
                '&:focus-visible': { outline: `2px solid ${tokens.accent}`, outlineOffset: 2 },
              }}
            >
              <UserAvatar user={user} />
              <Box sx={{ textAlign: 'left', display: { xs: 'none', sm: 'block' }, lineHeight: 1.15, maxWidth: 160 }}>
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>
                  {user.display_name}
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'text.secondary', lineHeight: 1.2 }}>{roleLabel[user.role]}</Typography>
              </Box>
              <Box component="span" sx={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
                {user.username} · {roleLabel[user.role]}
              </Box>
            </Box>

            {/* Mobile hamburger */}
            <IconButton
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              sx={{ display: { xs: 'inline-flex', md: 'none' }, border: `1px solid ${tokens.line}`, bgcolor: 'rgba(255,255,255,0.6)' }}
            >
              <MenuRoundedIcon />
            </IconButton>
          </Stack>
        </Box>
      </Box>

      <Menu
        anchorEl={menuAnchor}
        open={!!menuAnchor}
        onClose={() => setMenuAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { mt: 1, minWidth: 240 } } }}
      >
        <Stack direction="row" spacing={1.25} sx={{ px: 2, py: 1.25, alignItems: 'center' }}>
          <UserAvatar user={user} size={38} />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 600 }}>
              {user.display_name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              @{user.username} · {roleLabel[user.role]}
            </Typography>
          </Box>
        </Stack>
        <Divider />
        <MenuItem onClick={() => go('/profile')}>
          <ListItemIcon>
            <PersonRoundedIcon fontSize="small" />
          </ListItemIcon>
          Profile & security
        </MenuItem>
        <MenuItem onClick={signOut}>
          <ListItemIcon>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        slotProps={{
          paper: {
            sx: {
              ...glass,
              background: 'linear-gradient(160deg, rgba(255,255,255,0.9), rgba(244,244,245,0.82))',
              width: 290,
              maxWidth: '85vw',
              borderRadius: '24px 0 0 24px',
              p: 1.5,
            },
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Logo />
          <IconButton aria-label="Close navigation menu" onClick={() => setDrawerOpen(false)}>
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1.25, borderRadius: '16px', bgcolor: 'rgba(255,255,255,0.7)', border: `1px solid ${tokens.line}` }}>
          <UserAvatar user={user} size={40} />
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontWeight: 600 }}>
              {user.display_name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {roleLabel[user.role]}
            </Typography>
          </Box>
        </Stack>
        <List component="nav" aria-label="Mobile navigation" sx={{ mt: 1 }}>
          {[...tabs, { to: '/profile', label: 'Profile & security', icon: <PersonRoundedIcon fontSize="small" /> }].map((t) => {
            const active = location.pathname === t.to
            return (
              <ListItemButton
                key={t.to}
                onClick={() => go(t.to)}
                selected={active}
                sx={{
                  borderRadius: '14px',
                  mb: 0.5,
                  '&.Mui-selected': { bgcolor: tokens.ink, color: '#fff', '& .MuiListItemIcon-root': { color: '#fff' } },
                  '&.Mui-selected:hover': { bgcolor: '#27272a' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>{t.icon}</ListItemIcon>
                <ListItemText primary={t.label} slotProps={{ primary: { sx: { fontWeight: 560 } } }} />
              </ListItemButton>
            )
          })}
        </List>
        <Box sx={{ flexGrow: 1 }} />
        <Divider sx={{ my: 1 }} />
        <ListItemButton onClick={signOut} sx={{ borderRadius: '14px', color: 'error.main' }}>
          <ListItemIcon sx={{ minWidth: 36, color: 'error.main' }}>
            <LogoutRoundedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Sign out" slotProps={{ primary: { sx: { fontWeight: 560 } } }} />
        </ListItemButton>
      </Drawer>

      <Container
        maxWidth={false}
        component="main"
        sx={{ maxWidth: CONTENT_MAX_WIDTH + 48, flexGrow: 1, py: { xs: 2.5, sm: 4 }, px: { xs: 1.5, sm: 3 } }}
      >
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
