import { Box, Typography } from '@mui/material'
import { formatDateTime } from '../format'
import { tokens } from '../theme'
import type { Pallet } from '../types'

export default function PalletDetails({ pallet }: { pallet: Pallet }) {
  const rows: [string, string | number, boolean?][] = [
    ['Pallet number', pallet.pallet_number, true],
    ['Barcode', pallet.barcode, true],
    ['Product', pallet.product_name],
    ['Quantity', pallet.quantity],
    ['Location', pallet.location ?? pallet.last_location_code, true],
    ['Loaded', formatDateTime(pallet.loaded_at)],
    ['Loaded by', pallet.loaded_by ?? '—'],
  ]
  return (
    <Box
      component="dl"
      data-testid="pallet-details"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'max-content 1fr',
        m: 0,
        borderRadius: '14px',
        overflow: 'hidden',
        border: `1px solid ${tokens.line}`,
        background: 'rgba(255,255,255,0.5)',
      }}
    >
      {rows.map(([label, value, mono], i) => (
        <Box key={label} sx={{ display: 'contents', '& > *': { borderTop: i ? `1px solid ${tokens.line}` : 'none' } }}>
          <Typography component="dt" variant="body2" color="text.secondary" sx={{ px: 1.75, py: 1.1 }}>
            {label}
          </Typography>
          <Typography
            component="dd"
            variant="body2"
            sx={{ m: 0, px: 1.75, py: 1.1, fontWeight: 600, wordBreak: 'break-word', textAlign: 'right', fontFamily: mono ? tokens.mono : undefined }}
            data-field={label}
          >
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
