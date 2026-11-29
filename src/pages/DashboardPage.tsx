import FileDownloadRoundedIcon from '@mui/icons-material/FileDownloadRounded'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import { useEffect, useState, type ReactNode } from 'react'
import { api } from '../api'
import { DateField, FilterBar, SearchField, SelectField, downloadCsv, useDebounced } from '../components/Filters'
import PageHeader, { LiveBadge } from '../components/PageHeader'
import PillChart, { ChartLegend, PagerButtons } from '../components/PillChart'
import { formatDateTime, formatDay } from '../format'
import { tokens } from '../theme'
import type { Hold, Movement, MovementFilters, Pallet, PalletFilters } from '../types'
import { usePolling } from '../usePolling'

function Stat({ label, value, testId, color, hint }: { label: string; value: ReactNode; testId: string; color: string; hint?: string }) {
  return (
    <Card sx={{ position: 'relative', overflow: 'hidden' }}>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          right: -30,
          top: -30,
          width: 110,
          height: 110,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${color}33 0%, transparent 70%)`,
        }}
      />
      <CardContent>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }} noWrap>
            {label}
          </Typography>
        </Stack>
        <Typography sx={{ fontSize: { xs: 26, sm: 34 }, fontWeight: 650, letterSpacing: '-0.035em', mt: 0.5 }} data-testid={testId}>
          {value}
        </Typography>
        {hint && (
          <Typography variant="caption" color="text.secondary" noWrap component="div">
            {hint}
          </Typography>
        )}
      </CardContent>
    </Card>
  )
}

function Section({ title, action, children, testId, grow }: { title: string; action?: ReactNode; children: ReactNode; testId?: string; grow?: boolean }) {
  return (
    <Card data-testid={testId} sx={{ minWidth: 0, ...(grow ? { flexGrow: 1 } : {}) }}>
      <CardContent>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5, gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 650, letterSpacing: '-0.015em' }}>
            {title}
          </Typography>
          {action}
        </Stack>
        {children}
      </CardContent>
    </Card>
  )
}

const KIND_CHIP = {
  load: { label: 'Load', sx: { bgcolor: 'rgba(91,91,240,0.12)', color: tokens.accent } },
  unload: { label: 'Unload', sx: { bgcolor: 'rgba(10,10,11,0.06)' } },
}

/* ---------------- Pallet inventory ---------------- */

const EMPTY_PALLET_FILTERS: Required<PalletFilters> = { status: 'in_stock', search: '', location: '', loaded_from: '', loaded_to: '' }

function Inventory() {
  const [f, setF] = useState(EMPTY_PALLET_FILTERS)
  const debounced = useDebounced(f)
  const [rows, setRows] = useState<Pallet[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }))
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY_PALLET_FILTERS)

  useEffect(() => {
    api
      .pallets(debounced)
      .then((r) => {
        setRows(r)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [debounced])

  const exportCsv = () =>
    rows &&
    downloadCsv('pallets.csv', [
      ['Pallet', 'Barcode', 'Product', 'Quantity', 'Status', 'Location', 'Loaded at', 'Loaded by', 'Unloaded at'],
      ...rows.map((p) => [p.pallet_number, p.barcode, p.product_name, p.quantity, p.status, p.location ?? p.last_location_code, p.loaded_at, p.loaded_by, p.unloaded_at]),
    ])

  return (
    <Section
      title="Pallet inventory"
      testId="inventory"
      action={
        <Button size="small" variant="outlined" startIcon={<FileDownloadRoundedIcon />} onClick={exportCsv} disabled={!rows?.length}>
          Export CSV
        </Button>
      }
    >
      <FilterBar onClear={() => setF(EMPTY_PALLET_FILTERS)} active={active}>
        <SearchField label="Search pallet, barcode or product" value={f.search} onChange={set('search')} />
        <SelectField
          label="Status"
          value={f.status}
          onChange={set('status')}
          options={[
            { value: 'in_stock', label: 'In stock' },
            { value: 'unloaded', label: 'Unloaded' },
            { value: 'all', label: 'All pallets' },
          ]}
        />
        <SelectField
          label="Location"
          value={f.location}
          onChange={set('location')}
          options={[{ value: '', label: 'Any location' }, ...'ABCDE'.split('').flatMap((c) => [1, 2, 3, 4, 5].map((r) => `${c}${r}`)).filter((x) => x !== 'A1').map((x) => ({ value: x, label: x }))]}
        />
        <DateField label="Loaded from" value={f.loaded_from} onChange={set('loaded_from')} />
        <DateField label="Loaded to" value={f.loaded_to} onChange={set('loaded_to')} />
      </FilterBar>
      {error && <Alert severity="error">{error}</Alert>}
      <Typography variant="caption" color="text.secondary" data-testid="inventory-count">
        {rows ? `${rows.length} pallet${rows.length === 1 ? '' : 's'}` : 'Loading…'}
      </Typography>
      <TableContainer sx={{ maxHeight: 420, mt: 0.5 }}>
        <Table size="small" stickyHeader data-testid="inventory-table">
          <TableHead>
            <TableRow>
              <TableCell>Location</TableCell>
              <TableCell>Pallet</TableCell>
              <TableCell>Product</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Barcode</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Loaded</TableCell>
              <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows?.map((p) => (
              <TableRow key={p.id} hover>
                <TableCell sx={{ fontFamily: tokens.mono }}>{p.location ?? p.last_location_code}</TableCell>
                <TableCell sx={{ fontFamily: tokens.mono, whiteSpace: 'nowrap' }}>{p.pallet_number}</TableCell>
                <TableCell>{p.product_name}</TableCell>
                <TableCell align="right">{p.quantity}</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, fontFamily: tokens.mono }}>{p.barcode}</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}>{formatDateTime(p.loaded_at)}</TableCell>
                <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' } }}>
                  <Chip size="small" label={p.status === 'in_stock' ? 'In stock' : 'Unloaded'} variant="outlined" />
                </TableCell>
              </TableRow>
            ))}
            {rows?.length === 0 && (
              <TableRow>
                <TableCell colSpan={7}>No pallets match these filters.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  )
}

/* ---------------- Movement log ---------------- */

const EMPTY_MOVE_FILTERS: Required<Omit<MovementFilters, 'limit'>> = { kind: '', search: '', user: '', location: '', date_from: '', date_to: '' }

function MovementLog() {
  const [f, setF] = useState(EMPTY_MOVE_FILTERS)
  const debounced = useDebounced(f)
  const [rows, setRows] = useState<Movement[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((prev) => ({ ...prev, [k]: v }))
  const active = JSON.stringify(f) !== JSON.stringify(EMPTY_MOVE_FILTERS)

  useEffect(() => {
    api
      .movements({ ...debounced, limit: 200 })
      .then((r) => {
        setRows(r)
        setError(null)
      })
      .catch((e) => setError(e.message))
  }, [debounced])

  const exportCsv = () =>
    rows &&
    downloadCsv('movements.csv', [
      ['Type', 'Pallet', 'Product', 'Quantity', 'Location', 'By', 'At'],
      ...rows.map((m) => [m.kind, m.pallet_number, m.product_name, m.quantity, m.location_code, m.performed_by, m.performed_at]),
    ])

  return (
    <Section
      title="Movement log"
      testId="movement-log"
      action={
        <Button size="small" variant="outlined" startIcon={<FileDownloadRoundedIcon />} onClick={exportCsv} disabled={!rows?.length}>
          Export CSV
        </Button>
      }
    >
      <FilterBar onClear={() => setF(EMPTY_MOVE_FILTERS)} active={active}>
        <SearchField label="Search pallet, product or barcode" value={f.search} onChange={set('search')} />
        <SelectField
          label="Type"
          value={f.kind}
          onChange={set('kind')}
          options={[
            { value: '', label: 'All types' },
            { value: 'load', label: 'Loads' },
            { value: 'unload', label: 'Unloads' },
          ]}
        />
        <SearchField label="User" value={f.user} onChange={set('user')} wide={false} />
        <DateField label="From" value={f.date_from} onChange={set('date_from')} />
        <DateField label="To" value={f.date_to} onChange={set('date_to')} />
      </FilterBar>
      {error && <Alert severity="error">{error}</Alert>}
      <Typography variant="caption" color="text.secondary" data-testid="movement-count">
        {rows ? `${rows.length} movement${rows.length === 1 ? '' : 's'}${rows.length === 200 ? ' (latest 200)' : ''}` : 'Loading…'}
      </Typography>
      <TableContainer sx={{ maxHeight: 420, mt: 0.5 }}>
        <Table size="small" stickyHeader data-testid="movement-table">
          <TableHead>
            <TableRow>
              <TableCell>Type</TableCell>
              <TableCell>Pallet</TableCell>
              <TableCell>Route</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Product</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>By</TableCell>
              <TableCell>When</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows?.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell>
                  <Chip size="small" label={KIND_CHIP[m.kind].label} sx={KIND_CHIP[m.kind].sx} />
                </TableCell>
                <TableCell sx={{ fontFamily: tokens.mono, whiteSpace: 'nowrap' }}>{m.pallet_number}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                  {m.kind === 'load' ? `A1 → ${m.location_code}` : `${m.location_code} → A1`}
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                  {m.product_name} × {m.quantity}
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{m.performed_by ?? '—'}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(m.performed_at)}</TableCell>
              </TableRow>
            ))}
            {rows?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>No movements match these filters.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  )
}

/* ---------------- Hold history ---------------- */

function HoldHistory() {
  const { data } = usePolling(() => api.holds(false), 10000)
  return (
    <Section title="Location holds" testId="hold-history" grow>
      <TableContainer sx={{ maxHeight: 360 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Location</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.map((h: Hold) => (
              <TableRow key={h.id} hover>
                <TableCell sx={{ fontFamily: tokens.mono }}>{h.location}</TableCell>
                <TableCell>
                  {h.reason}
                  <Typography variant="caption" color="text.secondary" component="div">
                    {formatDateTime(h.placed_at)} · {h.placed_by ?? '—'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {h.is_active ? (
                    <Chip size="small" label="On hold" sx={{ bgcolor: tokens.hold.bg, color: tokens.hold.text, border: `1px solid ${tokens.hold.border}` }} />
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      Released
                      <br />
                      {formatDateTime(h.released_at)}
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data?.length === 0 && (
              <TableRow>
                <TableCell colSpan={3}>No holds recorded.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  )
}

/* ---------------- Occupancy chart ---------------- */

function shiftDay(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + days))
  return dt.toISOString().slice(0, 10)
}

function OccupancyCard({ definition }: { definition: string }) {
  const [end, setEnd] = useState<string | undefined>(undefined)
  const { data, refresh } = usePolling(() => api.occupancyHistory(end), 5000)
  useEffect(() => {
    refresh()
  }, [end, refresh])

  const history = data?.history ?? []
  const first = history[0]?.date
  const canPrev = !!data && !!first && first > data.earliest
  const canNext = !!data && data.end < data.today
  const range = history.length ? `${formatDay(history[0].date)} – ${formatDay(history[history.length - 1].date)}` : ''

  return (
    <Card sx={{ minWidth: 0 }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, mb: 2 }}>
          <Box>
            <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 650, letterSpacing: '-0.015em' }}>
              Occupancy by day
            </Typography>
            <Typography variant="caption" color="text.secondary" data-testid="history-range">
              {range}
              {canNext ? '' : ' · this week'}
            </Typography>
          </Box>
          <PagerButtons
            canPrev={canPrev}
            canNext={canNext}
            onPrev={() => first && setEnd(shiftDay(first, -1))}
            onNext={() => data && setEnd(shiftDay(data.end, 7) >= data.today ? undefined : shiftDay(data.end, 7))}
          />
        </Stack>
        <Box sx={{ mb: 2 }}>
          <ChartLegend />
        </Box>
        {data ? <PillChart data={history} capacity={data.capacity} /> : <LinearProgress />}
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2, mb: 0 }} data-testid="history-definition">
          {definition}
        </Typography>
        <TableContainer sx={{ mt: 1.5 }}>
          <Table size="small" aria-label="Daily occupancy values" data-testid="history-table">
            <TableHead>
              <TableRow>
                <TableCell>Day</TableCell>
                <TableCell align="right">Occupied</TableCell>
                <TableCell align="right">On hold</TableCell>
                <TableCell align="right">Free</TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Peak
                </TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Loads
                </TableCell>
                <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                  Unloads
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {history.map((h) => (
                <TableRow key={h.date} hover>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    {formatDay(h.date)} {h.is_live && <Chip size="small" label="live" sx={{ ml: 0.5, height: 20 }} />}
                  </TableCell>
                  <TableCell align="right">{h.occupied}</TableCell>
                  <TableCell align="right">{h.on_hold}</TableCell>
                  <TableCell align="right">{h.free}</TableCell>
                  <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {h.peak_occupied}
                  </TableCell>
                  <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {h.loads}
                  </TableCell>
                  <TableCell align="right" sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
                    {h.unloads}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </CardContent>
    </Card>
  )
}

/* ---------------- Page ---------------- */

export default function DashboardPage() {
  const { data, error, lastUpdated } = usePolling(api.dashboard, 5000)
  const header = (
    <PageHeader
      title="Dashboard"
      subtitle="Read-only audit view: current occupancy, seven-day history, inventory and operation log."
      actions={<LiveBadge updated={lastUpdated} stale={!!error} />}
    />
  )
  if (!data && !error)
    return (
      <Stack spacing={2.5}>
        {header}
        <LinearProgress aria-label="Loading dashboard" />
      </Stack>
    )
  if (!data)
    return (
      <Stack spacing={2.5}>
        {header}
        <Alert severity="error">{error?.message}</Alert>
      </Stack>
    )

  const c = data.current

  return (
    <Stack spacing={2}>
      {header}
      {error && <Alert severity="warning">Live updates paused: {error.message}</Alert>}

      <Box sx={{ display: 'grid', gap: { xs: 1.25, sm: 2 }, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' } }}>
        <Stat label="Occupied locations" value={c.occupied} testId="stat-occupied" color={tokens.occupied.solid} hint={`of ${c.capacity} storage`} />
        <Stat label="Free locations" value={c.free} testId="stat-free" color={tokens.free.solid} hint="ready to receive" />
        <Stat label="On hold" value={c.on_hold} testId="stat-on-hold" color={tokens.hold.solid} hint="not usable" />
        <Stat label="Utilization" value={`${c.utilization_percent}%`} testId="stat-utilization" color={tokens.accent} hint="A1 excluded" />
        <Box sx={{ gridColumn: { xs: '1 / -1', md: 'auto' }, display: 'grid' }}>
          <Stat label="Units in stock" value={c.total_units.toLocaleString()} testId="stat-units" color="#71717a" hint={`${c.distinct_products} products`} />
        </Box>
      </Box>

      {/* Chart beside compact breakdowns; both columns stretch to the same height. */}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0, 1.75fr) minmax(320px, 1fr)' }, alignItems: 'stretch' }}>
        <OccupancyCard definition={data.history_definition} />
        <Stack spacing={2} sx={{ minWidth: 0 }}>
          <Section title="Occupancy by row">
            <Stack spacing={1.1}>
              {data.by_row.map((r) => (
                <Box key={r.row}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2">
                      Row {r.row}
                      {r.row === 1 ? ' · A1 is transfer' : ''}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {r.occupied}/{r.capacity}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={(r.occupied / r.capacity) * 100}
                    sx={{ height: 8, mt: 0.5, '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #ff8a96, #ef4454)', borderRadius: 999 } }}
                  />
                </Box>
              ))}
            </Stack>
          </Section>
          <Section title="Active holds">
            <Stack spacing={1}>
              {data.active_holds.map((h) => (
                <Stack key={h.id} direction="row" spacing={1.25} sx={{ alignItems: 'center', p: 1, borderRadius: '12px', bgcolor: 'rgba(245,184,0,0.1)', border: `1px solid ${tokens.hold.border}` }}>
                  <Typography sx={{ fontFamily: tokens.mono, fontWeight: 700, color: tokens.hold.text }}>{h.location}</Typography>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
                      {h.reason}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      since {formatDateTime(h.placed_at)} · {h.placed_by ?? '—'}
                    </Typography>
                  </Box>
                </Stack>
              ))}
              {data.active_holds.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  Every storage location is in service.
                </Typography>
              )}
            </Stack>
          </Section>
          <Section title="Top products by units" grow>
            <Stack spacing={1.1}>
              {data.top_products.map((p) => {
                const max = data.top_products[0]?.quantity || 1
                return (
                  <Box key={p.product_name}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2" noWrap>
                        {p.product_name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {p.quantity.toLocaleString()}
                      </Typography>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={(p.quantity / max) * 100}
                      sx={{ height: 6, mt: 0.5, '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #a5a5ff, #5b5bf0)', borderRadius: 999 } }}
                    />
                  </Box>
                )
              })}
              {data.top_products.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No stock.
                </Typography>
              )}
            </Stack>
          </Section>
        </Stack>
      </Box>

      <Inventory />

      <MovementLog />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, alignItems: 'stretch' }}>
        <Stack sx={{ minWidth: 0 }}>
          <Section title="Longest in storage" grow>
            <Table size="small">
              <TableBody>
                {data.oldest_pallets.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell sx={{ fontFamily: tokens.mono }}>{p.location}</TableCell>
                    <TableCell sx={{ fontFamily: tokens.mono }}>{p.pallet_number}</TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{p.product_name}</TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {p.days_in_storage} d
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </Stack>
        <Stack sx={{ minWidth: 0 }}>
          <HoldHistory />
        </Stack>
      </Box>
    </Stack>
  )
}
