import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded'
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api'
import { useAuth } from '../auth'
import Logo from '../components/Logo'
import { usePageTitle } from '../components/PageHeader'
import { tokens } from '../theme'

/** Decorative mini floor plan for the welcome panel. */
function FloorPreview() {
  const occupied = new Set(['B1', 'D1', 'A2', 'C2', 'E3', 'B4', 'C4', 'D4', 'A5', 'E5', 'C3'])
  const cells = []
  for (let r = 1; r <= 5; r++)
    for (const c of 'ABCDE') {
      const code = `${c}${r}`
      const kind = code === 'A1' ? 'transfer' : occupied.has(code) ? 'occupied' : 'free'
      cells.push({ code, kind })
    }
  return (
    <Box aria-hidden sx={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 1, width: '100%', maxWidth: 340 }}>
      {cells.map(({ code, kind }) => {
        const t = kind === 'transfer' ? tokens.transfer : kind === 'occupied' ? tokens.occupied : tokens.free
        return (
          <Box
            key={code}
            sx={{
              aspectRatio: '1',
              borderRadius: '12px',
              display: 'grid',
              placeItems: 'center',
              fontSize: 12,
              fontWeight: 700,
              color: t.text,
              border: kind === 'transfer' ? 'none' : `1.5px solid ${t.border}`,
              background:
                kind === 'transfer'
                  ? 'linear-gradient(160deg, #2a2a2e, #0a0a0b)'
                  : `linear-gradient(160deg, rgba(255,255,255,0.8), ${t.bg})`,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
            }}
          >
            {code}
          </Box>
        )
      })}
    </Box>
  )
}

export default function LoginPage() {
  usePageTitle('Sign in')
  const { user, login, sessionMessage } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const from = (location.state as { from?: string } | null)?.from || '/'
  if (user) return <Navigate to={from} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Sign in failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
        maxWidth: 1180,
        mx: 'auto',
        px: { xs: 2, sm: 4 },
        gap: { md: 6 },
        alignItems: 'center',
      }}
    >
      <Stack spacing={4} sx={{ display: { xs: 'none', md: 'flex' }, py: 6 }} className="wms-rise">
        <Logo />
        <Box>
          <Typography sx={{ fontSize: 44, fontWeight: 680, letterSpacing: '-0.04em', lineHeight: 1.05 }}>
            Every pallet,
            <br />
            <Box component="span" sx={{ color: 'text.secondary' }}>
              exactly where it should be.
            </Box>
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 2, maxWidth: 440, fontSize: 16 }}>
            Live floor map, shuttle-driven load and unload, and a seven-day occupancy audit — for technicians, auditors and
            admins.
          </Typography>
        </Box>
        <FloorPreview />
      </Stack>

      <Box sx={{ display: 'grid', placeItems: 'center', py: { xs: 4, md: 6 } }}>
        <Card sx={{ width: '100%', maxWidth: 420, borderRadius: '28px' }} className="wms-rise">
          <CardContent sx={{ p: { xs: 3, sm: 4.5 }, '&:last-child': { pb: { xs: 3, sm: 4.5 } } }}>
            <Stack spacing={2.5} component="form" onSubmit={onSubmit} noValidate>
              <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                <Logo />
              </Box>
              <Box>
                <Typography variant="h5" component="h1">
                  Sign in
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Use the account your administrator created for you.
                </Typography>
              </Box>
              {sessionMessage && !error && <Alert severity="info">{sessionMessage}</Alert>}
              {error && (
                <Alert severity="error" role="alert" data-testid="login-error">
                  {error}
                </Alert>
              )}
              <TextField
                label="Username"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
                fullWidth
              />
              <TextField
                label="Password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'Hide characters' : 'Show characters'}
                          onClick={() => setShowPassword((v) => !v)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? <VisibilityOffRoundedIcon fontSize="small" /> : <VisibilityRoundedIcon fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting || !username || !password}
                sx={{ minHeight: 48 }}
                startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
              >
                {submitting ? 'Signing in…' : 'Sign in'}
              </Button>
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                Sessions expire after 12 hours of inactivity.
              </Typography>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  )
}
