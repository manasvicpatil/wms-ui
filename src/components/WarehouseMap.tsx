import { Box, ButtonBase, Stack, Typography } from '@mui/material'
import { tokens } from '../theme'
import type { LocationState } from '../types'

export const COLORS = {
  free: tokens.free,
  occupied: tokens.occupied,
  on_hold: tokens.hold,
  transfer: tokens.transfer,
}

type Kind = keyof typeof COLORS
const ICON: Record<Kind, string> = { free: '□', occupied: '■', on_hold: '‖', transfer: '⇄' }
const LABEL: Record<Kind, string> = { free: 'Free', occupied: 'Occupied', on_hold: 'On hold', transfer: 'Transfer' }

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [1, 2, 3, 4, 5]

interface Props {
  locations: LocationState[]
  selected: string | null
  onSelect: (location: LocationState) => void
}

function stateOf(loc: LocationState) {
  const key: Kind = loc.kind === 'transfer' ? 'transfer' : loc.state === 'on_hold' ? 'on_hold' : loc.occupied ? 'occupied' : 'free'
  return { key, label: LABEL[key], icon: ICON[key] }
}

function Swatch({ kind }: { kind: Kind }) {
  const c = COLORS[kind]
  return (
    <Box
      aria-hidden
      sx={{
        width: 20,
        height: 20,
        borderRadius: '6px',
        bgcolor: c.bg,
        border: `1.5px solid ${c.border}`,
        display: 'grid',
        placeItems: 'center',
        fontSize: 10,
        color: c.text,
      }}
    >
      {ICON[kind]}
    </Box>
  )
}

export function Legend() {
  const items = [
    { key: 'free' as const, label: 'Free storage' },
    { key: 'occupied' as const, label: 'Occupied storage' },
    { key: 'on_hold' as const, label: 'On hold (not usable)' },
    { key: 'transfer' as const, label: 'A1 transfer point' },
  ]
  return (
    <Stack direction="row" spacing={2.5} useFlexGap sx={{ flexWrap: 'wrap' }} aria-label="Map legend" data-testid="legend">
      {items.map((i) => (
        <Stack key={i.key} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
          <Swatch kind={i.key} />
          <Typography variant="body2" color="text.secondary">
            {i.label}
          </Typography>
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
        gap: { xs: 0.75, sm: 1.25 },
        alignItems: 'stretch',
      }}
    >
      <Box />
      {COLUMNS.map((c) => (
        <Typography
          key={c}
          aria-hidden
          sx={{ textAlign: 'center', fontWeight: 600, fontSize: 12, color: 'text.secondary', fontFamily: tokens.mono }}
        >
          {c}
        </Typography>
      ))}
      {ROWS.map((r) => (
        <Box key={r} role="row" sx={{ display: 'contents' }}>
          <Typography
            aria-hidden
            sx={{ alignSelf: 'center', fontWeight: 600, fontSize: 12, color: 'text.secondary', pr: 0.5, fontFamily: tokens.mono }}
          >
            {r}
          </Typography>
          {COLUMNS.map((c) => {
            const loc = byCode.get(`${c}${r}`)
            if (!loc) return <Box key={c} />
            const s = stateOf(loc)
            const color = COLORS[s.key]
            const isSelected = selected === loc.code
            const isTransfer = loc.kind === 'transfer'
            const description = isTransfer
              ? `${loc.code}, transfer point`
              : loc.hold
                ? `${loc.code}, on hold: ${loc.hold.reason}`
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
                  position: 'relative',
                  aspectRatio: { xs: '1 / 1', lg: '5 / 4' },
                  minHeight: 52,
                  minWidth: 0,
                  borderRadius: { xs: '12px', sm: '16px' },
                  color: color.text,
                  background: isTransfer
                    ? 'linear-gradient(160deg, #2a2a2e 0%, #0a0a0b 100%)'
                    : `linear-gradient(160deg, rgba(255,255,255,0.75) 0%, ${color.bg} 55%)`,
                  backdropFilter: 'blur(12px)',
                  border: `1.5px solid ${isTransfer ? 'transparent' : color.border}`,
                  boxShadow: isSelected
                    ? `0 0 0 3px #f4f4f5, 0 0 0 5px ${tokens.accent}, 0 10px 24px -10px rgba(10,10,11,0.35)`
                    : 'inset 0 1px 0 rgba(255,255,255,0.8), 0 2px 6px -2px rgba(10,10,11,0.12)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 0.25,
                  p: 0.5,
                  overflow: 'hidden',
                  transition: 'transform .15s ease, box-shadow .15s ease',
                  '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 10px 22px -10px rgba(10,10,11,0.35)' },
                  '&:focus-visible': { boxShadow: `0 0 0 3px #f4f4f5, 0 0 0 5px ${tokens.accent}` },
                }}
              >
                {!isTransfer && (
                  <Box
                    aria-hidden
                    sx={{
                      position: 'absolute',
                      top: { xs: 6, sm: 9 },
                      right: { xs: 6, sm: 9 },
                      width: { xs: 6, sm: 8 },
                      height: { xs: 6, sm: 8 },
                      borderRadius: '50%',
                      bgcolor: color.border,
                    }}
                  />
                )}
                <Typography sx={{ fontWeight: 700, fontSize: { xs: 15, sm: 21 }, lineHeight: 1.1, letterSpacing: '-0.02em' }}>
                  {loc.code}
                </Typography>
                <Typography
                  sx={{
                    fontSize: { xs: 8.5, sm: 11.5 },
                    fontWeight: 600,
                    opacity: isTransfer ? 0.75 : 0.9,
                    textTransform: 'uppercase',
                    letterSpacing: { xs: 0, sm: '0.04em' },
                    whiteSpace: 'nowrap',
                    maxWidth: '100%',
                  }}
                >
                  <span aria-hidden>{s.icon} </span>
                  {s.label}
                </Typography>
                {loc.pallet && (
                  <Typography
                    sx={{
                      fontSize: 11,
                      fontFamily: tokens.mono,
                      display: { xs: 'none', sm: 'block' },
                      maxWidth: '100%',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                      opacity: 0.8,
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
