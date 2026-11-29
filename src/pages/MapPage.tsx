import AddRoundedIcon from '@mui/icons-material/AddRounded'
import CallReceivedRoundedIcon from '@mui/icons-material/CallReceivedRounded'
import NorthEastRoundedIcon from '@mui/icons-material/NorthEastRounded'
import OutboxRoundedIcon from '@mui/icons-material/OutboxRounded'
import PauseCircleRoundedIcon from '@mui/icons-material/PauseCircleRounded'
import PlayCircleRoundedIcon from '@mui/icons-material/PlayCircleRounded'
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded'
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  LinearProgress,
  Skeleton,
  Snackbar,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { api } from '../api'
import { can, useAuth } from '../auth'
import HoldDialog from '../components/HoldDialog'
import LoadDialog from '../components/LoadDialog'
import PageHeader, { LiveBadge } from '../components/PageHeader'
import PalletDetails from '../components/PalletDetails'
import UnloadDialog from '../components/UnloadDialog'
import WarehouseMap, { Legend } from '../components/WarehouseMap'
import { formatDateTime } from '../format'
import { tokens } from '../theme'
import type { LocationState, Pallet } from '../types'
import { usePolling } from '../usePolling'

export const POLL_MS = 3000

function Metric({ label, value, color, testId }: { label: string; value: string; color?: string; testId?: string }) {
  return (
    <Card sx={{ borderRadius: { xs: '14px', sm: '18px' } }}>
      <CardContent sx={{ py: { xs: 1.25, sm: 1.75 }, px: { xs: 1.25, sm: 2 }, '&:last-child': { pb: { xs: 1.25, sm: 1.75 } } }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          {color && <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />}
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, fontSize: { xs: 10.5, sm: 12 } }} noWrap>
            {label}
          </Typography>
        </Stack>
        <Typography sx={{ fontSize: { xs: 19, sm: 26 }, fontWeight: 650, letterSpacing: '-0.03em', mt: 0.25 }} data-testid={testId}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  )
}

function RecentActivity() {
  const { data } = usePolling(() => api.movements({ limit: 6 }), 5000)
  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle2" sx={{ mb: 1.25 }}>
          Recent activity
        </Typography>
        {!data && <Skeleton variant="rounded" height={120} />}
        <Stack spacing={1}>
          {data?.map((m) => (
            <Stack key={m.id} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: '10px',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  bgcolor: m.kind === 'load' ? 'rgba(91,91,240,0.12)' : 'rgba(10,10,11,0.06)',
                  color: m.kind === 'load' ? 'secondary.main' : 'text.primary',
                }}
              >
                {m.kind === 'load' ? <CallReceivedRoundedIcon sx={{ fontSize: 16 }} /> : <NorthEastRoundedIcon sx={{ fontSize: 16 }} />}
              </Box>
              <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  <Box component="span" sx={{ fontFamily: tokens.mono }}>
                    {m.pallet_number}
                  </Box>{' '}
                  {m.kind === 'load' ? `A1 → ${m.location_code}` : `${m.location_code} → A1`}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="div">
                  {m.kind === 'load' ? 'Loaded' : 'Unloaded'} by {m.performed_by ?? '—'} · {formatDateTime(m.performed_at)}
                </Typography>
              </Box>
            </Stack>
          ))}
          {data?.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              No operations yet.
            </Typography>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function MapPage() {
  const { user } = useAuth()
  const canOperate = can.operateStock(user?.role)
  const { data, setData, error, lastUpdated, refresh } = usePolling(api.warehouse, POLL_MS)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [loadTarget, setLoadTarget] = useState<string | null>(null)
  const [unloadPallet, setUnloadPallet] = useState<Pallet | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [holdTarget, setHoldTarget] = useState<{ location: LocationState; mode: 'hold' | 'release' } | null>(null)

  const selected = useMemo(() => data?.locations.find((l) => l.code === selectedCode) ?? null, [data, selectedCode])
  const freeLocations = useMemo(
    () => data?.locations.filter((l) => l.state === 'free').map((l) => l.code) ?? [],
    [data],
  )
  const utilization = data ? Math.round((data.summary.occupied / data.summary.capacity) * 100) : 0

  const header = (
    <PageHeader
      title="Warehouse map"
      subtitle={
        canOperate
          ? 'Select a location to inspect it. Load into a free slot or unload an occupied one.'
          : 'Live view of every storage location. Select a location to inspect its pallet.'
      }
      actions={
        <>
          <Tooltip title="Refresh now">
            <IconButton aria-label="Refresh map" onClick={() => refresh()} sx={{ border: `1px solid ${tokens.line}`, bgcolor: 'rgba(255,255,255,0.6)' }}>
              <RefreshRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          {canOperate && (
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => {
                setLoadTarget(null)
                setLoadOpen(true)
              }}
              disabled={!data || freeLocations.length === 0}
              sx={{ flexGrow: { xs: 1, sm: 0 } }}
            >
              Load pallet
            </Button>
          )}
        </>
      }
    />
  )

  if (!data && !error)
    return (
      <Stack spacing={2.5}>
        {header}
        <LinearProgress aria-label="Loading warehouse" />
      </Stack>
    )

  return (
    <Stack spacing={2.5}>
      {header}

      {error && (
        <Alert severity="warning" data-testid="poll-error">
          {data ? 'Live updates paused: ' : ''}
          {error.message}
        </Alert>
      )}

      {data && (
        <>
          <Box sx={{ display: 'grid', gap: { xs: 1, sm: 1.5 }, gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }} data-testid="summary">
            <Metric label="Occupied" value={String(data.summary.occupied)} color={tokens.occupied.solid} testId="summary-occupied" />
            <Metric label="Free" value={String(data.summary.free)} color={tokens.free.solid} testId="summary-free" />
            <Metric label="On hold" value={String(data.summary.on_hold)} color={tokens.hold.solid} testId="summary-on-hold" />
            <Metric label="Utilization" value={`${utilization}%`} color={tokens.accent} />
          </Box>

          <Box
            sx={{
              display: 'grid',
              gap: 2,
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.55fr) minmax(300px, 1fr)' },
              alignItems: 'start',
            }}
          >
            <Card>
              <CardContent sx={{ p: { xs: 1.5, sm: 3 } }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle2">Floor plan</Typography>
                  <LiveBadge updated={lastUpdated} stale={!!error} />
                </Stack>
                <WarehouseMap
                  locations={data.locations}
                  selected={selectedCode}
                  onSelect={(loc) => {
                    setSelectedCode(loc.code)
                    if (window.innerWidth < 900) {
                      window.setTimeout(
                        () => document.getElementById('location-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
                        50,
                      )
                    }
                  }}
                />
                <Box sx={{ mt: 2.5, pt: 2, borderTop: `1px solid ${tokens.line}` }}>
                  <Legend />
                </Box>
              </CardContent>
            </Card>

            <Stack spacing={2}>
              <Card data-testid="location-panel" id="location-panel">
                <CardContent>
                  {!selected && (
                    <Stack spacing={1.5} sx={{ alignItems: 'center', textAlign: 'center', py: 3 }}>
                      <Box
                        sx={{
                          width: 48,
                          height: 48,
                          borderRadius: '14px',
                          display: 'grid',
                          placeItems: 'center',
                          bgcolor: 'rgba(10,10,11,0.05)',
                        }}
                      >
                        <TouchAppRoundedIcon color="action" />
                      </Box>
                      <Typography variant="subtitle2">No location selected</Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 260 }}>
                        Select a location on the map to see its details{canOperate ? ', load or unload' : ''}.
                      </Typography>
                    </Stack>
                  )}
                  {selected?.kind === 'transfer' && (
                    <Stack spacing={1.5}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Typography variant="h6">A1</Typography>
                        <Chip size="small" label="Transfer point" sx={{ bgcolor: tokens.ink, color: '#fff' }} />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        Pallets enter and leave the warehouse here. A1 never stores stock: a loaded pallet is moved straight to its
                        storage location, and an unloaded pallet leaves stock on arrival at A1.
                      </Typography>
                    </Stack>
                  )}
                  {selected?.state === 'on_hold' && selected.hold && (
                    <Stack spacing={2}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Typography variant="h6">{selected.code}</Typography>
                        <Chip
                          size="small"
                          label="On hold"
                          sx={{ bgcolor: tokens.hold.bg, color: tokens.hold.text, border: `1px solid ${tokens.hold.border}` }}
                        />
                      </Stack>
                      <Box
                        data-testid="hold-details"
                        sx={{ p: 1.75, borderRadius: '14px', bgcolor: 'rgba(245,184,0,0.12)', border: `1px solid ${tokens.hold.border}` }}
                      >
                        <Typography variant="caption" sx={{ color: tokens.hold.text, fontWeight: 600 }}>
                          Reason
                        </Typography>
                        <Typography sx={{ fontWeight: 600, mb: 1 }}>{selected.hold.reason}</Typography>
                        <Typography variant="caption" color="text.secondary" component="div">
                          Placed by {selected.hold.placed_by ?? '—'} · {formatDateTime(selected.hold.placed_at)}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.secondary">
                        This location cannot receive pallets until the hold is released.
                      </Typography>
                      {canOperate && (
                        <Button
                          variant="contained"
                          startIcon={<PlayCircleRoundedIcon />}
                          onClick={() => setHoldTarget({ location: selected, mode: 'release' })}
                        >
                          Release hold
                        </Button>
                      )}
                    </Stack>
                  )}
                  {selected?.kind === 'storage' && selected.pallet && (
                    <Stack spacing={2}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Typography variant="h6">{selected.code}</Typography>
                        <Chip
                          size="small"
                          label="Occupied"
                          sx={{ bgcolor: tokens.occupied.bg, color: tokens.occupied.text, border: `1px solid ${tokens.occupied.border}` }}
                        />
                      </Stack>
                      <PalletDetails pallet={selected.pallet} />
                      {canOperate && (
                        <Button color="error" variant="contained" startIcon={<OutboxRoundedIcon />} onClick={() => setUnloadPallet(selected.pallet)}>
                          Unload to A1
                        </Button>
                      )}
                    </Stack>
                  )}
                  {selected?.state === 'free' && (
                    <Stack spacing={2}>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Typography variant="h6">{selected.code}</Typography>
                        <Chip
                          size="small"
                          label="Free"
                          sx={{ bgcolor: tokens.free.bg, color: tokens.free.text, border: `1px solid ${tokens.free.border}` }}
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary">
                        This storage location is empty and ready to receive a pallet. If it can't be used (damage,
                        inspection, cleaning), put it on hold.
                      </Typography>
                      {canOperate && (
                        <Stack spacing={1}>
                          <Button
                            variant="contained"
                            startIcon={<AddRoundedIcon />}
                            onClick={() => {
                              setLoadTarget(selected.code)
                              setLoadOpen(true)
                            }}
                          >
                            Load pallet to {selected.code}
                          </Button>
                          <Button
                            variant="outlined"
                            startIcon={<PauseCircleRoundedIcon sx={{ color: tokens.hold.solid }} />}
                            onClick={() => setHoldTarget({ location: selected, mode: 'hold' })}
                          >
                            Put on hold
                          </Button>
                        </Stack>
                      )}
                    </Stack>
                  )}
                </CardContent>
              </Card>
              <RecentActivity />
            </Stack>
          </Box>
        </>
      )}

      <LoadDialog
        open={loadOpen}
        freeLocations={freeLocations}
        initialLocation={loadTarget}
        onClose={() => {
          setLoadOpen(false)
          refresh()
        }}
        onLoaded={(result) => {
          setData(result.warehouse)
          setLoadOpen(false)
          setSelectedCode(result.pallet.location)
          setToast(result.detail)
        }}
      />
      <UnloadDialog
        pallet={unloadPallet}
        onClose={() => {
          setUnloadPallet(null)
          refresh()
        }}
        onUnloaded={(result) => {
          setData(result.warehouse)
          setUnloadPallet(null)
          setToast(result.detail)
        }}
      />
      <HoldDialog
        location={holdTarget?.location ?? null}
        mode={holdTarget?.mode ?? 'hold'}
        onClose={() => {
          setHoldTarget(null)
          refresh()
        }}
        onDone={(result) => {
          setData(result.warehouse)
          setHoldTarget(null)
          setToast(result.detail)
        }}
      />
      <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast" role="status">
          {toast}
        </Alert>
      </Snackbar>
    </Stack>
  )
}
