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
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api'
import { DateField, FilterBar, SearchField, SelectField, downloadCsv, useDebounced } from '../components/Filters'
import PageHeader, { LiveBadge } from '../components/PageHeader'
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

function Section({ title, action, children, testId }: { title: string; action?: ReactNode; children: ReactNode; testId?: string }) {
  return (
    <Card data-testid={testId} sx={{ minWidth: 0 }}>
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
    <Section title="Location holds" testId="hold-history">
      <TableContainer sx={{ maxHeight: 320 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>Location</TableCell>
              <TableCell>Reason</TableCell>
              <TableCell>Placed</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.map((h: Hold) => (
              <TableRow key={h.id} hover>
                <TableCell sx={{ fontFamily: tokens.mono }}>{h.location}</TableCell>
                <TableCell>{h.reason}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {formatDateTime(h.placed_at)}
                  <Typography variant="caption" color="text.secondary" component="div">
                    by {h.placed_by ?? '—'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                  {h.is_active ? (
                    <Chip size="small" label="On hold" sx={{ bgcolor: tokens.hold.bg, color: tokens.hold.text, border: `1px solid ${tokens.hold.border}` }} />
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      Released {formatDateTime(h.released_at)}
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {data?.length === 0 && (
              <TableRow>
                <TableCell colSpan={4}>No holds recorded.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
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

  const chartData = data.history.map((h) => ({ ...h, label: h.is_live ? `${formatDay(h.date)} (now)` : formatDay(h.date) }))
  const c = data.current

  return (
    <Stack spacing={2.5}>
      {header}
      {error && <Alert severity="warning">Live updates paused: {error.message}</Alert>}

      <Box sx={{ display: 'grid', gap: { xs: 1.25, sm: 2 }, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(5, 1fr)' } }}>
        <Stat label="Occupied locations" value={c.occupied} testId="stat-occupied" color={tokens.occupied.solid} hint={`of ${c.capacity} storage`} />
        <Stat label="Free locations" value={c.free} testId="stat-free" color={tokens.free.solid} hint="ready to receive" />
        <Stat label="On hold" value={c.on_hold} testId="stat-on-hold" color={tokens.hold.solid} hint="not usable" />
        <Stat label="Utilization" value={`${c.utilization_percent}%`} testId="stat-utilization" color={tokens.accent} hint="A1 excluded" />
        <Stat label="Units in stock" value={c.total_units.toLocaleString()} testId="stat-units" color="#71717a" hint={`${c.distinct_products} products`} />
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0, 2fr) minmax(320px, 1fr)' }, alignItems: 'start' }}>
        <Section title="Occupancy — last 7 days">
          <Box
            sx={{
              width: '100%',
              height: { xs: 280, md: 340 },
              borderRadius: '18px',
              p: { xs: 0.5, sm: 1.5 },
              background: 'linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.15))',
              border: '1px solid rgba(255,255,255,0.7)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9)',
            }}
            data-testid="history-chart"
          >
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 12, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
                <defs>
                  <linearGradient id="gOcc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff5a6a" />
                    <stop offset="100%" stopColor="#e11d48" />
                  </linearGradient>
                  <linearGradient id="gHold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffd43b" />
                    <stop offset="100%" stopColor="#f59f00" />
                  </linearGradient>
                  <linearGradient id="gFree" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ade80" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#16a34a" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(10,10,11,0.08)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717a' }} interval={0} angle={-20} textAnchor="end" height={50} axisLine={false} tickLine={false} />
                <YAxis domain={[0, c.capacity]} ticks={[0, 6, 12, 18, 24]} allowDecimals={false} tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(91,91,240,0.06)', radius: 10 }}
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid rgba(255,255,255,0.8)',
                    background: 'rgba(255,255,255,0.78)',
                    backdropFilter: 'blur(14px)',
                    boxShadow: '0 12px 30px -12px rgba(10,10,11,0.25)',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
                <Bar dataKey="occupied" name="Occupied" stackId="a" fill="url(#gOcc)" radius={[0, 0, 8, 8]} />
                <Bar dataKey="on_hold" name="On hold" stackId="a" fill="url(#gHold)" />
                <Bar dataKey="free" name="Free" stackId="a" fill="url(#gFree)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }} data-testid="history-definition">
            {data.history_definition}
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
                {data.history.map((h) => (
                  <TableRow key={h.date}>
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
        </Section>

        <Stack spacing={2}>
          <Section title="Occupancy by row">
            <Stack spacing={1.25}>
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
                    sx={{ height: 8, mt: 0.5, '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #ff5a6a, #e11d48)', borderRadius: 999 } }}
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
                      since {formatDateTime(h.placed_at)}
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
          <Section title="Top products by units">
            <Table size="small">
              <TableBody>
                {data.top_products.map((p) => (
                  <TableRow key={p.product_name}>
                    <TableCell>{p.product_name}</TableCell>
                    <TableCell align="right">{p.quantity.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {data.top_products.length === 0 && (
                  <TableRow>
                    <TableCell>No stock.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Section>
          <Section title="Longest in storage">
            <Table size="small">
              <TableBody>
                {data.oldest_pallets.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell sx={{ fontFamily: tokens.mono }}>{p.location}</TableCell>
                    <TableCell sx={{ fontFamily: tokens.mono }}>{p.pallet_number}</TableCell>
                    <TableCell align="right">{p.days_in_storage} d</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </Stack>
      </Box>

      <Inventory />
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0,1fr)', xl: 'minmax(0, 3fr) minmax(0, 2fr)' }, alignItems: 'start' }}>
        <MovementLog />
        <HoldHistory />
      </Box>
    </Stack>
  )
}
