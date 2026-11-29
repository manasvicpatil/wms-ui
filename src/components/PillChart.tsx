import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { formatDay } from '../format'
import type { HistoryPoint } from '../types'

/** Liquid-glass pill fills: light top → saturated bottom, glossy inner highlight. */
const SERIES = {
  occupied: { label: 'Occupied', fill: 'linear-gradient(180deg, #ff8a96 0%, #ef4454 100%)', dot: '#ef4454' },
  on_hold: { label: 'On hold', fill: 'linear-gradient(180deg, #ffe066 0%, #f5b000 100%)', dot: '#f5b000' },
  free: { label: 'Free', fill: 'linear-gradient(180deg, #34c77b 0%, #86efac 100%)', dot: '#22b062' },
} as const
type SeriesKey = keyof typeof SERIES

const GAP = 3 // px between the axis and a pill, and between stacked pills

function Pill({ kind, value, capacity, direction, offset }: { kind: SeriesKey; value: number; capacity: number; direction: 'up' | 'down'; offset: number }) {
  if (value <= 0) return null
  const pct = (value / capacity) * 50 // each half of the plot is 50% tall
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        left: '50%',
        transform: 'translateX(-50%)',
        width: { xs: 10, sm: 14, lg: 16 },
        height: `calc(${pct}% - ${GAP}px)`,
        minHeight: { xs: 10, sm: 14, lg: 16 }, // never thinner than wide: tiny values render as a dot
        borderRadius: 999,
        background: SERIES[kind].fill,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -1px 2px rgba(0,0,0,0.08), 0 3px 8px -3px rgba(10,10,11,0.25)',
        transition: 'height .35s ease, bottom .35s ease, top .35s ease',
        ...(direction === 'up'
          ? { bottom: `calc(50% + ${GAP}px + ${offset}%)` }
          : { top: `calc(50% + ${GAP}px)`, background: SERIES[kind].fill.replace('180deg', '0deg') }),
      }}
    />
  )
}

export function ChartLegend() {
  return (
    <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
      {(Object.keys(SERIES) as SeriesKey[]).map((k) => (
        <Stack key={k} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box sx={{ width: 10, height: 10, borderRadius: '50%', background: SERIES[k].fill }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            {SERIES[k].label}
            {k === 'free' ? ' (below)' : ''}
          </Typography>
        </Stack>
      ))}
    </Stack>
  )
}

export function PagerButtons({
  onPrev,
  onNext,
  canPrev,
  canNext,
}: {
  onPrev: () => void
  onNext: () => void
  canPrev: boolean
  canNext: boolean
}) {
  const sx = {
    width: 34,
    height: 34,
    borderRadius: '50%',
    border: '1px solid rgba(10,10,11,0.75)',
    bgcolor: 'rgba(255,255,255,0.6)',
    '&.Mui-disabled': { borderColor: 'rgba(10,10,11,0.15)' },
  }
  return (
    <Stack direction="row" spacing={1}>
      <IconButton aria-label="Previous week" onClick={onPrev} disabled={!canPrev} sx={sx}>
        <ChevronLeftRoundedIcon fontSize="small" />
      </IconButton>
      <IconButton aria-label="Next week" onClick={onNext} disabled={!canNext} sx={sx}>
        <ChevronRightRoundedIcon fontSize="small" />
      </IconButton>
    </Stack>
  )
}

export default function PillChart({ data, capacity }: { data: HistoryPoint[]; capacity: number }) {
  const ticks = [capacity, (capacity * 3) / 4, capacity / 2, capacity / 4]
  const yLabels = [...ticks, 0, ...[...ticks].reverse()]

  return (
    <Box data-testid="history-chart" role="img" aria-label="Daily storage occupancy: occupied and on hold above the axis, free below">
      <Box sx={{ display: 'grid', gridTemplateColumns: '28px 1fr', columnGap: 1 }}>
        {/* Y axis */}
        <Box sx={{ position: 'relative', height: { xs: 260, md: 320 } }} aria-hidden>
          {yLabels.map((v, i) => (
            <Typography
              key={i}
              sx={{
                position: 'absolute',
                right: 0,
                top: `${(i / (yLabels.length - 1)) * 100}%`,
                transform: 'translateY(-50%)',
                fontSize: 11,
                color: 'text.secondary',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {v}
            </Typography>
          ))}
        </Box>

        {/* Plot */}
        <Box sx={{ position: 'relative', height: { xs: 260, md: 320 } }}>
          {yLabels.map((_, i) => (
            <Box
              key={i}
              aria-hidden
              sx={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: `${(i / (yLabels.length - 1)) * 100}%`,
                borderTop: i === (yLabels.length - 1) / 2 ? '1px solid rgba(10,10,11,0.18)' : '1px dashed rgba(10,10,11,0.08)',
              }}
            />
          ))}
          <Box sx={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)` }}>
            {data.map((d) => (
              <Tooltip
                key={d.date}
                arrow
                placement="top"
                title={
                  <Box sx={{ p: 0.5 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: 12, mb: 0.5 }}>
                      {formatDay(d.date)}
                      {d.is_live ? ' · live' : ''}
                    </Typography>
                    {(['occupied', 'on_hold', 'free'] as SeriesKey[]).map((k) => (
                      <Stack key={k} direction="row" spacing={1} sx={{ alignItems: 'center', fontSize: 12 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: SERIES[k].dot }} />
                        <span style={{ flexGrow: 1 }}>{SERIES[k].label}</span>
                        <b>{d[k]}</b>
                      </Stack>
                    ))}
                    <Typography sx={{ fontSize: 11, opacity: 0.75, mt: 0.5 }}>
                      {d.loads} loads · {d.unloads} unloads
                    </Typography>
                  </Box>
                }
              >
                <Box
                  tabIndex={0}
                  data-testid={`history-bar-${d.date}`}
                  aria-label={`${formatDay(d.date)}: ${d.occupied} occupied, ${d.on_hold} on hold, ${d.free} free`}
                  sx={{
                    position: 'relative',
                    height: '100%',
                    borderRadius: '14px',
                    cursor: 'default',
                    outline: 'none',
                    bgcolor: d.is_live ? 'rgba(91,91,240,0.05)' : 'transparent',
                    transition: 'background-color .15s',
                    '&:hover, &:focus-visible': { bgcolor: 'rgba(91,91,240,0.08)' },
                  }}
                >
                  <Pill kind="occupied" value={d.occupied} capacity={capacity} direction="up" offset={0} />
                  <Pill kind="on_hold" value={d.on_hold} capacity={capacity} direction="up" offset={(d.occupied / capacity) * 50} />
                  <Pill kind="free" value={d.free} capacity={capacity} direction="down" offset={0} />
                </Box>
              </Tooltip>
            ))}
          </Box>
        </Box>

        {/* X axis */}
        <Box />
        <Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)`, mt: 1.25, borderTop: '1px solid rgba(10,10,11,0.12)', pt: 1 }}>
          {data.map((d) => {
            const [wd, ...rest] = formatDay(d.date).split(' ')
            return (
              <Box key={d.date} sx={{ textAlign: 'center', lineHeight: 1.2 }}>
                <Typography sx={{ fontSize: { xs: 10.5, sm: 12 }, fontWeight: d.is_live ? 700 : 500, color: d.is_live ? 'secondary.main' : 'text.primary' }}>
                  {d.is_live ? 'Today' : wd.replace(',', '')}
                </Typography>
                <Typography sx={{ fontSize: { xs: 10, sm: 11 }, color: 'text.secondary' }}>{rest.join(' ')}</Typography>
              </Box>
            )
          })}
        </Box>
      </Box>
    </Box>
  )
}
