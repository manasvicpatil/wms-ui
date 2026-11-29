import AddBoxIcon from '@mui/icons-material/AddBox'
import OutboxIcon from '@mui/icons-material/Outbox'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material'
import { useMemo, useState } from 'react'
import { api } from '../api'
import { can, useAuth } from '../auth'
import LoadDialog from '../components/LoadDialog'
import PalletDetails from '../components/PalletDetails'
import UnloadDialog from '../components/UnloadDialog'
import WarehouseMap, { Legend } from '../components/WarehouseMap'
import type { Pallet } from '../types'
import { usePolling } from '../usePolling'

export const POLL_MS = 3000

export default function MapPage() {
  const { user } = useAuth()
  const canOperate = can.operateStock(user?.role)
  const { data, setData, error, lastUpdated, refresh } = usePolling(api.warehouse, POLL_MS)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [loadOpen, setLoadOpen] = useState(false)
  const [loadTarget, setLoadTarget] = useState<string | null>(null)
  const [unloadPallet, setUnloadPallet] = useState<Pallet | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const selected = useMemo(
    () => data?.locations.find((l) => l.code === selectedCode) ?? null,
    [data, selectedCode],
  )
  const freeLocations = useMemo(
    () => data?.locations.filter((l) => l.kind === 'storage' && !l.occupied).map((l) => l.code) ?? [],
    [data],
  )

  if (!data && !error) return <LinearProgress aria-label="Loading warehouse" />

  return (
    <Stack spacing={2}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <Box>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
            Warehouse map
          </Typography>
          {data && (
            <Stack direction="row" spacing={1} sx={{ mt: 0.5, flexWrap: 'wrap' }} useFlexGap data-testid="summary">
              <Chip size="small" color="error" variant="outlined" label={`Occupied: ${data.summary.occupied}`} data-testid="summary-occupied" />
              <Chip size="small" color="success" variant="outlined" label={`Free: ${data.summary.free}`} data-testid="summary-free" />
              <Chip size="small" variant="outlined" label={`Capacity: ${data.summary.capacity}`} />
            </Stack>
          )}
        </Box>
        {canOperate && (
          <Button
            variant="contained"
            startIcon={<AddBoxIcon />}
            onClick={() => {
              setLoadTarget(null)
              setLoadOpen(true)
            }}
            disabled={!data}
          >
            Load pallet
          </Button>
        )}
      </Stack>

      {error && (
        <Alert severity="warning" data-testid="poll-error">
          {data ? 'Live updates paused: ' : ''}
          {error.message}
        </Alert>
      )}

      {data && (
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 3fr) minmax(280px, 2fr)' },
            alignItems: 'start',
          }}
        >
          <Card>
            <CardContent>
              <WarehouseMap
                locations={data.locations}
                selected={selectedCode}
                onSelect={(loc) => {
                  setSelectedCode(loc.code)
                  // On narrow screens the details panel sits below the map.
                  if (window.innerWidth < 900) {
                    window.setTimeout(
                      () => document.getElementById('location-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
                      50,
                    )
                  }
                }}
              />
              <Box sx={{ mt: 2 }}>
                <Legend />
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }} aria-live="polite">
                Live — refreshes every {POLL_MS / 1000}s
                {lastUpdated ? ` · updated ${lastUpdated.toLocaleTimeString()}` : ''}
              </Typography>
            </CardContent>
          </Card>

          <Card data-testid="location-panel" id="location-panel">
            <CardContent>
              {!selected && (
                <Typography color="text.secondary">
                  Select a location on the map to see its details{canOperate ? ', load or unload' : ''}.
                </Typography>
              )}
              {selected?.kind === 'transfer' && (
                <Stack spacing={1}>
                  <Typography variant="h6">A1 · Transfer point</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Pallets enter and leave the warehouse here. A1 never stores stock: a loaded pallet is moved straight
                    to its storage location, and an unloaded pallet leaves stock on arrival at A1.
                  </Typography>
                </Stack>
              )}
              {selected?.kind === 'storage' && selected.pallet && (
                <Stack spacing={2}>
                  <Typography variant="h6">
                    {selected.code} · <span style={{ color: '#b91c1c' }}>Occupied</span>
                  </Typography>
                  <PalletDetails pallet={selected.pallet} />
                  {canOperate && (
                    <Button
                      color="error"
                      variant="outlined"
                      startIcon={<OutboxIcon />}
                      onClick={() => setUnloadPallet(selected.pallet)}
                    >
                      Unload to A1
                    </Button>
                  )}
                </Stack>
              )}
              {selected?.kind === 'storage' && !selected.pallet && (
                <Stack spacing={2}>
                  <Typography variant="h6">
                    {selected.code} · <span style={{ color: '#15803d' }}>Free</span>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    This storage location is empty.
                  </Typography>
                  {canOperate && (
                    <Button
                      variant="outlined"
                      startIcon={<AddBoxIcon />}
                      onClick={() => {
                        setLoadTarget(selected.code)
                        setLoadOpen(true)
                      }}
                    >
                      Load pallet to {selected.code}
                    </Button>
                  )}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Box>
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
      <Snackbar
        open={!!toast}
        autoHideDuration={5000}
        onClose={() => setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" onClose={() => setToast(null)} data-testid="toast" role="status">
          {toast}
        </Alert>
      </Snackbar>
    </Stack>
  )
}
