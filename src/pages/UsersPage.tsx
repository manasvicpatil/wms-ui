import PersonAddIcon from '@mui/icons-material/PersonAdd'
import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ApiError, api } from '../api'
import { roleLabel, useAuth } from '../auth'
import { formatDateTime } from '../format'
import PageHeader from '../components/PageHeader'
import { Box } from '@mui/material'
import { FilterBar, SearchField, SelectField } from '../components/Filters'
import UserAvatar from '../components/UserAvatar'
import type { Role, User } from '../types'

type ManagedRole = Exclude<Role, 'admin'>

function firstError(err: unknown): string {
  if (err instanceof ApiError) {
    const fields = Object.values(err.fieldErrors)
    return fields.length ? fields.flat().join(' ') : err.message
  }
  return 'Request failed.'
}

function CreateUserDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (u: User) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<ManagedRole>('technician')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setUsername('')
      setPassword('')
      setRole('technician')
      setError(null)
    }
  }, [open])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onCreated(await api.createUser(username.trim(), password, role))
    } catch (err) {
      setError(firstError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit} aria-label="Create user form">
        <DialogTitle>Create user</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && (
              <Alert severity="error" role="alert" data-testid="create-user-error">
                {error}
              </Alert>
            )}
            <TextField label="Username" name="new-username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
            <TextField
              label="Password"
              name="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText="At least 12 characters, no spaces, not a common password."
              required
            />
            <TextField select label="Role" name="new-role" value={role} onChange={(e) => setRole(e.target.value as ManagedRole)}>
              <MenuItem value="technician">Technician</MenuItem>
              <MenuItem value="auditor">Auditor</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy || !username || !password}>
            Create
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

function PasswordDialog({ user, onClose, onDone }: { user: User | null; onClose: () => void; onDone: (msg: string) => void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setPassword('')
    setError(null)
  }, [user])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    setBusy(true)
    try {
      const res = await api.setPassword(user.id, password)
      onDone(`${user.username}: ${res.detail}`)
    } catch (err) {
      setError(firstError(err))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={!!user} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit}>
        <DialogTitle>Reset password for {user?.username}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              helperText="The user's existing sessions will be signed out."
              autoFocus
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={busy || !password}>
            Set password
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState<User[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [pwUser, setPwUser] = useState<User | null>(null)
  const [removeUser, setRemoveUser] = useState<User | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'' | Role>('')
  const [statusFilter, setStatusFilter] = useState<'' | 'active' | 'inactive'>('')
  const filtersActive = !!(search || roleFilter || statusFilter)

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (users ?? []).filter(
      (u) =>
        (!q || u.username.toLowerCase().includes(q) || u.display_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
        (!roleFilter || u.role === roleFilter) &&
        (!statusFilter || (statusFilter === 'active') === u.is_active),
    )
  }, [users, search, roleFilter, statusFilter])

  const load = useCallback(() => {
    api
      .users()
      .then((u) => {
        setUsers(u)
        setError(null)
      })
      .catch((e) => setError(firstError(e)))
  }, [])
  useEffect(load, [load])

  async function change(u: User, patch: { role?: ManagedRole; is_active?: boolean }, message: string) {
    try {
      await api.updateUser(u.id, patch)
      setToast(message)
      load()
    } catch (err) {
      setError(firstError(err))
    }
  }

  async function confirmRemove() {
    if (!removeUser) return
    try {
      await api.removeUser(removeUser.id)
      setToast(`Access removed for ${removeUser.username}.`)
      setRemoveUser(null)
      load()
    } catch (err) {
      setError(firstError(err))
      setRemoveUser(null)
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Users"
        subtitle="Create auditor and technician accounts, change roles, reset passwords and remove access."
        actions={
          <Button variant="contained" startIcon={<PersonAddIcon />} onClick={() => setCreateOpen(true)} sx={{ flexGrow: { xs: 1, sm: 0 } }}>
            Create user
          </Button>
        }
      />
      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}
      <Card>
        <CardContent sx={{ p: { xs: 1.5, sm: 2 } }}>
          <FilterBar
            active={filtersActive}
            onClear={() => {
              setSearch('')
              setRoleFilter('')
              setStatusFilter('')
            }}
          >
            <SearchField label="Search name, username or email" value={search} onChange={setSearch} />
            <SelectField
              label="Role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: '', label: 'All roles' },
                { value: 'admin', label: 'Admin' },
                { value: 'auditor', label: 'Auditor' },
                { value: 'technician', label: 'Technician' },
              ]}
            />
            <SelectField
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'Any status' },
                { value: 'active', label: 'Active' },
                { value: 'inactive', label: 'No access' },
              ]}
            />
          </FilterBar>
          {!users ? (
            <LinearProgress />
          ) : (
            <TableContainer>
              <Table size="small" data-testid="users-table">
                <TableHead>
                  <TableRow>
                    <TableCell>Username</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Last login</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {visible.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5}>No users match these filters.</TableCell>
                    </TableRow>
                  )}
                  {visible.map((u) => {
                    const locked = u.role === 'admin' || u.id === me?.id
                    return (
                      <TableRow key={u.id} data-testid={`user-row-${u.username}`}>
                        <TableCell>
                          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                            <UserAvatar user={u} size={32} />
                            <Box sx={{ minWidth: 0 }}>
                              <Box sx={{ fontWeight: 600 }}>{u.username}</Box>
                              {u.display_name !== u.username && (
                                <Typography variant="caption" color="text.secondary">
                                  {u.display_name}
                                </Typography>
                              )}
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          {locked ? (
                            roleLabel[u.role]
                          ) : (
                            <Select
                              size="small"
                              value={u.role}
                              inputProps={{ 'aria-label': `Role for ${u.username}` }}
                              onChange={(e) => change(u, { role: e.target.value as ManagedRole }, `${u.username} is now ${e.target.value}.`)}
                            >
                              <MenuItem value="technician">Technician</MenuItem>
                              <MenuItem value="auditor">Auditor</MenuItem>
                            </Select>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip size="small" label={u.is_active ? 'Active' : 'No access'} color={u.is_active ? 'success' : 'default'} />
                        </TableCell>
                        <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>{formatDateTime(u.last_login)}</TableCell>
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                          {!locked && (
                            <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }} useFlexGap>
                              <Button size="small" onClick={() => setPwUser(u)}>
                                Reset password
                              </Button>
                              {u.is_active ? (
                                <Button size="small" color="error" onClick={() => setRemoveUser(u)}>
                                  Remove access
                                </Button>
                              ) : (
                                <Button size="small" onClick={() => change(u, { is_active: true }, `Access restored for ${u.username}.`)}>
                                  Restore access
                                </Button>
                              )}
                            </Stack>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
      <Typography variant="caption" color="text.secondary">
        Admin accounts are managed outside this screen. Removing access deactivates the account and signs it out
        everywhere; its operation history is kept.
      </Typography>

      <CreateUserDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(u) => {
          setCreateOpen(false)
          setToast(`Created ${u.role} ${u.username}.`)
          load()
        }}
      />
      <PasswordDialog
        user={pwUser}
        onClose={() => setPwUser(null)}
        onDone={(msg) => {
          setPwUser(null)
          setToast(msg)
        }}
      />
      <Dialog open={!!removeUser} onClose={() => setRemoveUser(null)}>
        <DialogTitle>Remove access for {removeUser?.username}?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            They will be signed out immediately and can no longer sign in. You can restore access later.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoveUser(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={confirmRemove}>
            Remove access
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
