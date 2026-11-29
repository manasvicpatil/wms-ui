import {
  Alert,
  Box,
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
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../api'
import { formatDateTime, formatDay } from '../format'
import type { Pallet } from '../types'
import { usePolling } from '../usePolling'

function Stat({ label, value, testId, color }: { label: string; value: ReactNode; testId: string; color?: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, color }} data-testid={testId}>
          {value}
        </Typography>
      </CardContent>
    </Card>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  )
}

function Inventory() {
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState<Pallet[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const t = window.setTimeout(() => {
      api
        .pallets('in_stock', search)
        .then((r) => {
          setRows(r)
          setError(null)
        })
        .catch((e) => setError(e.message))
    }, 250)
    return () => window.clearTimeout(t)
  }, [search])

  return (
    <Section title="Pallet inventory">
      <TextField
        size="small"
        label="Search pallet, barcode, product or location"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        fullWidth
        sx={{ mb: 1.5 }}
      />
      {error && <Alert severity="error">{error}</Alert>}
      <TableContainer sx={{ maxHeight: 360 }}>
        <Table size="small" stickyHeader data-testid="inventory-table">
          <TableHead>
            <TableRow>
              <TableCell>Location</TableCell>
              <TableCell>Pallet</TableCell>
              <TableCell>Product</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Barcode</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Loaded</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows?.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.location}</TableCell>
                <TableCell>{p.pallet_number}</TableCell>
                <TableCell>{p.product_name}</TableCell>
                <TableCell align="right">{p.quantity}</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{p.barcode}</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>{formatDateTime(p.loaded_at)}</TableCell>
              </TableRow>
            ))}
            {rows?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6}>No pallets match.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Section>
  )
}

export default function DashboardPage() {
  const { data, error } = usePolling(api.dashboard, 5000)
  if (!data && !error) return <LinearProgress aria-label="Loading dashboard" />
  if (!data) return <Alert severity="error">{error?.message}</Alert>

  const chartData = data.history.map((h) => ({ ...h, label: h.is_live ? `${formatDay(h.date)} (now)` : formatDay(h.date) }))
  const c = data.current

  return (
    <Stack spacing={2}>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
        Auditor dashboard
      </Typography>
      {error && <Alert severity="warning">Live updates paused: {error.message}</Alert>}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
        <Stat label="Occupied locations" value={c.occupied} testId="stat-occupied" color="#b91c1c" />
        <Stat label="Free locations" value={c.free} testId="stat-free" color="#15803d" />
        <Stat label="Utilization" value={`${c.utilization_percent}%`} testId="stat-utilization" />
        <Stat label="Units in stock" value={c.total_units.toLocaleString()} testId="stat-units" />
      </Box>

      <Section title="Occupancy — last 7 days">
        <Box sx={{ width: '100%', height: 300 }} data-testid="history-chart">
          <ResponsiveContainer>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
              <YAxis domain={[0, c.capacity]} allowDecimals={false} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied" name="Occupied" stackId="a" fill="#dc2626" />
              <Bar dataKey="free" name="Free" stackId="a" fill="#16a34a" />
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }} data-testid="history-definition">
          {data.history_definition}
        </Typography>
        <TableContainer sx={{ mt: 1.5 }}>
          <Table size="small" aria-label="Daily occupancy values" data-testid="history-table">
            <TableHead>
              <TableRow>
                <TableCell>Day</TableCell>
                <TableCell align="right">Occupied</TableCell>
                <TableCell align="right">Free</TableCell>
                <TableCell align="right">Peak</TableCell>
                <TableCell align="right">Loads</TableCell>
                <TableCell align="right">Unloads</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.history.map((h) => (
                <TableRow key={h.date}>
                  <TableCell>
                    {formatDay(h.date)} {h.is_live && <Chip size="small" label="live" sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell align="right">{h.occupied}</TableCell>
                  <TableCell align="right">{h.free}</TableCell>
                  <TableCell align="right">{h.peak_occupied}</TableCell>
                  <TableCell align="right">{h.loads}</TableCell>
                  <TableCell align="right">{h.unloads}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Section title="Occupancy by row">
          <Stack spacing={1}>
            {data.by_row.map((r) => (
              <Box key={r.row}>
                <Typography variant="body2">
                  Row {r.row}: {r.occupied}/{r.capacity}
                  {r.row === 1 ? ' (A1 is the transfer point)' : ''}
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={(r.occupied / r.capacity) * 100}
                  color="error"
                  sx={{ height: 8, borderRadius: 4 }}
                />
              </Box>
            ))}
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
      </Box>

      <Inventory />

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Section title="Longest in storage">
          <Table size="small">
            <TableBody>
              {data.oldest_pallets.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>{p.location}</TableCell>
                  <TableCell>{p.pallet_number}</TableCell>
                  <TableCell>{p.product_name}</TableCell>
                  <TableCell align="right">{p.days_in_storage} d</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
        <Section title="Recent movements">
          <TableContainer>
            <Table size="small" data-testid="recent-movements">
              <TableBody>
                {data.recent_movements.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>
                      <Chip size="small" label={m.kind === 'load' ? 'Load' : 'Unload'} color={m.kind === 'load' ? 'primary' : 'default'} />
                    </TableCell>
                    <TableCell>
                      {m.pallet_number} {m.kind === 'load' ? `A1 → ${m.location_code}` : `${m.location_code} → A1`}
                    </TableCell>
                    <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{m.performed_by ?? '—'}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTime(m.performed_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Section>
      </Box>
    </Stack>
  )
}
