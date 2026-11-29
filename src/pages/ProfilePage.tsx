import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded'
import PhotoCameraRoundedIcon from '@mui/icons-material/PhotoCameraRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api'
import { roleLabel, useAuth } from '../auth'
import PageHeader from '../components/PageHeader'
import UserAvatar from '../components/UserAvatar'
import { formatDateTime } from '../format'
import { tokens } from '../theme'

const ROLE_ABILITIES = {
  admin: 'Everything: stock operations, holds, dashboard and user administration.',
  auditor: 'Read-only: map, pallet details, shuttle status and the audit dashboard.',
  technician: 'Load and unload pallets, place and release location holds.',
} as const

function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = Object.values(err.fieldErrors)
    return fields.length ? fields.flat().join(' ') : err.message
  }
  return 'Request failed.'
}

/** Resize to a 128 px square JPEG data URL in the browser (keeps the DB row small). */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return reject(new Error('Choose a PNG, JPEG, WebP or GIF image.'))
    if (file.size > 8 * 1024 * 1024) return reject(new Error('Image must be smaller than 8 MB.'))
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const size = 128
      const canvas = document.createElement('canvas')
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d')!
      const side = Math.min(img.width, img.height)
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That file could not be read as an image.'))
    }
    img.src = url
  })
}

function Panel({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Card>
      <CardContent sx={{ p: { xs: 2.5, sm: 3 } }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 650 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {subtitle}
          </Typography>
        )}
        {children}
      </CardContent>
    </Card>
  )
}

export default function ProfilePage() {
  const { user, setUser, logoutAll } = useAuth()
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [profileError, setProfileError] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)

  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [savingPw, setSavingPw] = useState(false)
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false)

  useEffect(() => {
    if (user) {
      setFirstName(user.first_name)
      setLastName(user.last_name)
      setEmail(user.email)
    }
  }, [user])

  if (!user) return null
  const dirty = firstName !== user.first_name || lastName !== user.last_name || email !== user.email

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setSavingProfile(true)
    setProfileError(null)
    try {
      setUser(await api.updateMe({ first_name: firstName, last_name: lastName, email }))
      setToast('Profile saved.')
    } catch (err) {
      setProfileError(errorText(err))
    } finally {
      setSavingProfile(false)
    }
  }

  async function setPhoto(file: File | undefined) {
    if (!file) return
    setPhotoBusy(true)
    setProfileError(null)
    try {
      const avatar = await resizeImage(file)
      setUser(await api.updateMe({ avatar }))
      setToast('Profile picture updated.')
    } catch (err) {
      setProfileError(err instanceof Error && !(err instanceof ApiError) ? err.message : errorText(err))
    } finally {
      setPhotoBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function removePhoto() {
    setPhotoBusy(true)
    try {
      setUser(await api.updateMe({ avatar: '' }))
      setToast('Profile picture removed.')
    } catch (err) {
      setProfileError(errorText(err))
    } finally {
      setPhotoBusy(false)
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setPwError(null)
    if (newPw !== confirmPw) {
      setPwError('The new passwords do not match.')
      return
    }
    setSavingPw(true)
    try {
      const res = await api.changePassword(currentPw, newPw)
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
      setToast(res.detail)
    } catch (err) {
      setPwError(errorText(err))
    } finally {
      setSavingPw(false)
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader title="Profile & security" subtitle="Your name, picture and password. Your role is assigned by an administrator." />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: '360px minmax(0,1fr)' }, alignItems: 'start' }}>
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center' }}>
              <Box sx={{ position: 'relative' }}>
                <UserAvatar user={user} size={112} />
              </Box>
              <Box>
                <Typography variant="h6" data-testid="profile-display-name">
                  {user.display_name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  @{user.username}
                </Typography>
              </Box>
              <Chip label={roleLabel[user.role]} sx={{ bgcolor: tokens.ink, color: '#fff', fontWeight: 600 }} />
              <Typography variant="body2" color="text.secondary">
                {ROLE_ABILITIES[user.role]}
              </Typography>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden data-testid="avatar-input" onChange={(e) => setPhoto(e.target.files?.[0])} />
              <Stack direction="row" spacing={1}>
                <Button variant="contained" size="small" startIcon={<PhotoCameraRoundedIcon />} onClick={() => fileRef.current?.click()} disabled={photoBusy}>
                  {user.avatar ? 'Change photo' : 'Upload photo'}
                </Button>
                {user.avatar && (
                  <Button variant="outlined" size="small" startIcon={<DeleteOutlineRoundedIcon />} onClick={removePhoto} disabled={photoBusy}>
                    Remove
                  </Button>
                )}
              </Stack>
              <Box sx={{ width: '100%', pt: 2, borderTop: `1px solid ${tokens.line}`, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 1, textAlign: 'left' }}>
                <Typography variant="caption" color="text.secondary">
                  Member since
                </Typography>
                <Typography variant="caption" sx={{ textAlign: 'right' }}>
                  {formatDateTime(user.date_joined)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Last sign-in
                </Typography>
                <Typography variant="caption" sx={{ textAlign: 'right' }}>
                  {formatDateTime(user.last_login)}
                </Typography>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Stack spacing={2}>
          <Panel title="Personal details" subtitle="Shown in the top bar and the account menu.">
            <Stack component="form" spacing={2} onSubmit={saveProfile} aria-label="Personal details form">
              {profileError && <Alert severity="error">{profileError}</Alert>}
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <TextField label="First name" name="first_name" value={firstName} onChange={(e) => setFirstName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
                <TextField label="Last name" name="last_name" value={lastName} onChange={(e) => setLastName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
              </Box>
              <TextField label="Email (optional)" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <TextField label="Username" value={user.username} disabled helperText="Usernames can't be changed." />
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                <Button
                  disabled={!dirty || savingProfile}
                  onClick={() => {
                    setFirstName(user.first_name)
                    setLastName(user.last_name)
                    setEmail(user.email)
                  }}
                >
                  Discard
                </Button>
                <Button type="submit" variant="contained" disabled={!dirty || savingProfile}>
                  Save changes
                </Button>
              </Stack>
            </Stack>
          </Panel>

          <Panel title="Change password" subtitle="At least 12 characters, no spaces. Other devices are signed out; this one stays signed in.">
            <Stack component="form" spacing={2} onSubmit={changePassword} aria-label="Change password form">
              {pwError && (
                <Alert severity="error" data-testid="password-error">
                  {pwError}
                </Alert>
              )}
              <TextField label="Current password" type="password" autoComplete="current-password" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
                <TextField label="New password" type="password" autoComplete="new-password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
                <TextField
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  error={!!confirmPw && confirmPw !== newPw}
                  helperText={confirmPw && confirmPw !== newPw ? 'Does not match.' : ' '}
                />
              </Box>
              <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
                <Button type="submit" variant="contained" disabled={savingPw || !currentPw || !newPw || !confirmPw}>
                  Update password
                </Button>
              </Stack>
            </Stack>
          </Panel>

          <Panel title="Sessions" subtitle="Lost a device or signed in on a shared computer? Sign out everywhere.">
            <Button variant="outlined" color="error" startIcon={<DevicesRoundedIcon />} onClick={() => setConfirmLogoutAll(true)}>
              Sign out of all devices
            </Button>
          </Panel>
        </Stack>
      </Box>

      <Dialog open={confirmLogoutAll} onClose={() => setConfirmLogoutAll(false)}>
        <DialogTitle>Sign out of all devices?</DialogTitle>
        <DialogContent>
          <DialogContentText>Every session for {user.username}, including this one, will end immediately.</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmLogoutAll(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={async () => {
              await logoutAll()
              navigate('/login')
            }}
          >
            Sign out everywhere
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={!!toast} autoHideDuration={4000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast">
          {toast}
        </Alert>
      </Snackbar>
    </Stack>
  )
}
