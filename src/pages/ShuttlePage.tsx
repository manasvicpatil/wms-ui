import PlaceRoundedIcon from '@mui/icons-material/PlaceRounded'
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import { Alert, Box, Card, CardContent, Chip, CircularProgress, LinearProgress, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material'
import type { ReactNode } from 'react'
import { api } from '../api'
import PageHeader, { LiveBadge } from '../components/PageHeader'
import { formatDateTime } from '../format'
import { tokens } from '../theme'
import type { Shuttle } from '../types'
import { usePolling } from '../usePolling'

const statusColor: Record<Shuttle['status'], string> = {
  idle: tokens.free.solid,
  busy: tokens.accent,
  charging: '#d97706',
  maintenance: '#d97706',
  offline: tokens.occupied.solid,
}

function Fact({ icon, label, children, testId }: { icon: ReactNode; label: string; children: ReactNode; testId?: string }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
      <Box sx={{ width: 36, height: 36, borderRadius: '11px', display: 'grid', placeItems: 'center', bgcolor: 'rgba(10,10,11,0.05)', flexShrink: 0 }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body2" sx={{ fontWeight: 600 }} data-testid={testId}>
          {children}
        </Typography>
      </Box>
    </Stack>
  )
}

function RecentTrips() {
  const { data } = usePolling(() => api.movements({ limit: 10 }), 5000)
  return (
    <Card sx={{ minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 650, mb: 0.5 }}>
          Recent shuttle trips
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          Every load or unload is one trip between A1 and a storage location.
        </Typography>
        <TableContainer>
          <Table size="small" data-testid="shuttle-trips">
            <TableHead>
              <TableRow>
                <TableCell>Route</TableCell>
                <TableCell>Pallet</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Operator</TableCell>
                <TableCell>When</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data?.map((m) => (
                <TableRow key={m.id} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
                    {m.kind === 'load' ? `A1 → ${m.location_code}` : `${m.location_code} → A1`}
                  </TableCell>
                  <TableCell sx={{ fontFamily: tokens.mono, whiteSpace: 'nowrap' }}>{m.pallet_number}</TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{m.performed_by ?? '—'}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(m.performed_at)}</TableCell>
                </TableRow>
              ))}
              {data?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4}>No trips yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  )
}

export default function ShuttlePage() {
  const { data, error, lastUpdated } = usePolling(api.shuttle, 5000)
  const header = <PageHeader title="Shuttle" subtitle="The shuttle moves pallets between the A1 transfer point and storage." />
  if (!data && !error)
    return (
      <Stack spacing={2.5}>
        {header}
        <LinearProgress aria-label="Loading shuttle" />
      </Stack>
    )
  if (!data)
    return (
      <Stack spacing={2.5}>
        {header}
        <Alert severity="error">{error?.message}</Alert>
      </Stack>
    )

  const battery = data.battery_percent
  const batteryColor = battery < 20 ? tokens.occupied.solid : battery < 50 ? '#d97706' : tokens.free.solid
  const statusLabel = data.status.charAt(0).toUpperCase() + data.status.slice(1)

  return (
    <Stack spacing={2.5}>
      {header}
      {error && <Alert severity="warning">{error.message}</Alert>}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', xl: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, alignItems: 'start' }}>
      <Card data-testid="shuttle-card">
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { xs: '1fr', sm: 'auto 1fr' }, alignItems: 'center' }}>
            <Box sx={{ position: 'relative', width: 180, height: 180, mx: 'auto' }}>
              <CircularProgress variant="determinate" value={100} size={180} thickness={3.2} sx={{ color: 'rgba(10,10,11,0.07)', position: 'absolute' }} />
              <CircularProgress
                variant="determinate"
                value={battery}
                size={180}
                thickness={3.2}
                sx={{ color: batteryColor, position: 'absolute', '& circle': { strokeLinecap: 'round' } }}
                aria-label={`Battery ${battery} percent`}
              />
              <Stack sx={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
                <Typography sx={{ fontSize: 40, fontWeight: 680, letterSpacing: '-0.04em', lineHeight: 1 }}>{battery}%</Typography>
                <Typography variant="caption" color="text.secondary" data-testid="shuttle-battery">
                  Battery {battery}%
                </Typography>
              </Stack>
            </Box>

            <Stack spacing={2.5}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap' }}>
                <Box>
                  <Typography variant="overline" color="text.secondary">
                    Identifier
                  </Typography>
                  <Typography variant="h5" sx={{ fontFamily: tokens.mono, fontWeight: 600 }} data-testid="shuttle-id">
                    {data.identifier}
                  </Typography>
                </Box>
                <Chip
                  data-testid="shuttle-status"
                  label={statusLabel}
                  icon={<Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: statusColor[data.status], ml: '10px !important' }} />}
                  sx={{ bgcolor: 'rgba(255,255,255,0.7)', border: `1px solid ${tokens.line}`, fontWeight: 600 }}
                />
              </Stack>
              <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
                <Fact icon={<PlaceRoundedIcon fontSize="small" />} label="Position">
                  {data.current_location_code}
                  {data.current_location_code === 'A1' ? ' (transfer point)' : ''}
                </Fact>
                <Fact icon={<ScheduleRoundedIcon fontSize="small" />} label="Last task at">
                  {formatDateTime(data.last_task_at)}
                </Fact>
                <Box sx={{ gridColumn: { md: '1 / -1' } }}>
                  <Fact icon={<TaskAltRoundedIcon fontSize="small" />} label="Last task" testId="shuttle-last-task">
                    {data.last_task || '—'}
                  </Fact>
                </Box>
              </Box>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, pt: 1.5, borderTop: `1px solid ${tokens.line}` }}>
                <Typography variant="caption" color="text.secondary">
                  Values are stored in the database; status and battery are not simulated.
                </Typography>
                <LiveBadge updated={lastUpdated} stale={!!error} />
              </Stack>
            </Stack>
          </Box>
        </CardContent>
      </Card>
      <RecentTrips />
      </Box>
    </Stack>
  )
}
