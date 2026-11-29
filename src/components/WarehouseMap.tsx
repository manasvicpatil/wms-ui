import { Box, ButtonBase, Stack, Typography } from '@mui/material'
import type { LocationState } from '../types'

export const COLORS = {
  free: { bg: '#dcfce7', border: '#16a34a', text: '#14532d' },
  occupied: { bg: '#fee2e2', border: '#dc2626', text: '#7f1d1d' },
  transfer: { bg: '#e0e7ff', border: '#4338ca', text: '#312e81' },
}

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [1, 2, 3, 4, 5]

interface Props {
  locations: LocationState[]
  selected: string | null
  onSelect: (location: LocationState) => void
}

function stateOf(loc: LocationState) {
  if (loc.kind === 'transfer') return { key: 'transfer' as const, label: 'Transfer', icon: '⇄' }
  return loc.occupied
    ? { key: 'occupied' as const, label: 'Occupied', icon: '■' }
    : { key: 'free' as const, label: 'Free', icon: '□' }
}

export function Legend() {
  const items = [
    { key: 'free' as const, label: 'Free storage', icon: '□' },
    { key: 'occupied' as const, label: 'Occupied storage', icon: '■' },
    { key: 'transfer' as const, label: 'A1 transfer point', icon: '⇄' },
  ]
  return (
    <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }} aria-label="Map legend" data-testid="legend">
      {items.map((i) => (
        <Stack key={i.key} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Box
            aria-hidden
            sx={{
              width: 22,
              height: 22,
              borderRadius: 1,
              bgcolor: COLORS[i.key].bg,
              border: `2px solid ${COLORS[i.key].border}`,
              display: 'grid',
              placeItems: 'center',
              fontSize: 12,
              color: COLORS[i.key].text,
              ...(i.key === 'transfer' ? { borderStyle: 'dashed' } : {}),
            }}
          >
            {i.icon}
          </Box>
          <Typography variant="body2">{i.label}</Typography>
        </Stack>
      ))}
    </Stack>
  )
}

export default function WarehouseMap({ locations, selected, onSelect }: Props) {
  const byCode = new Map(locations.map((l) => [l.code, l]))
  return (
    <Box
      role="grid"
      aria-label="Warehouse floor, columns A to E, rows 1 to 5"
      data-testid="warehouse-map"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'auto repeat(5, minmax(0, 1fr))',
        gap: { xs: 0.5, sm: 1 },
        alignItems: 'stretch',
      }}
    >
      <Box />
      {COLUMNS.map((c) => (
        <Typography key={c} variant="caption" sx={{ textAlign: 'center', fontWeight: 700, color: 'text.secondary' }} aria-hidden>
          {c}
        </Typography>
      ))}
      {ROWS.map((r) => (
        <Box key={r} role="row" sx={{ display: 'contents' }}>
          <Typography
            variant="caption"
            sx={{ alignSelf: 'center', fontWeight: 700, color: 'text.secondary', pr: 0.5 }}
            aria-hidden
          >
            {r}
          </Typography>
          {COLUMNS.map((c) => {
            const loc = byCode.get(`${c}${r}`)
            if (!loc) return <Box key={c} />
            const s = stateOf(loc)
            const color = COLORS[s.key]
            const isSelected = selected === loc.code
            const description =
              loc.kind === 'transfer'
                ? `${loc.code}, transfer point`
                : loc.pallet
                  ? `${loc.code}, occupied by pallet ${loc.pallet.pallet_number}`
                  : `${loc.code}, free`
            return (
              <ButtonBase
                key={c}
                role="gridcell"
                data-testid={`location-${loc.code}`}
                data-state={s.key}
                aria-label={description}
                aria-selected={isSelected}
                onClick={() => onSelect(loc)}
                sx={{
                  aspectRatio: '1 / 1',
                  minHeight: 56,
                  borderRadius: 1.5,
                  bgcolor: color.bg,
                  color: color.text,
                  border: `2px ${loc.kind === 'transfer' ? 'dashed' : 'solid'} ${color.border}`,
                  outline: isSelected ? '3px solid #1d4ed8' : 'none',
                  outlineOffset: 2,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  p: 0.5,
                  overflow: 'hidden',
                  transition: 'transform .1s',
                  '&:hover': { transform: 'scale(1.03)' },
                  '&:focus-visible': { outline: '3px solid #1d4ed8' },
                }}
              >
                <Typography sx={{ fontWeight: 800, fontSize: { xs: 15, sm: 20 }, lineHeight: 1.1 }}>{loc.code}</Typography>
                <Typography sx={{ fontSize: { xs: 10, sm: 12 }, fontWeight: 600 }}>
                  <span aria-hidden>{s.icon} </span>
                  {s.label}
                </Typography>
                {loc.pallet && (
                  <Typography
                    sx={{
                      fontSize: 11,
                      display: { xs: 'none', sm: 'block' },
                      maxWidth: '100%',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                    }}
                  >
                    {loc.pallet.pallet_number}
                  </Typography>
                )}
              </ButtonBase>
            )
          })}
        </Box>
      ))}
    </Box>
  )
}
