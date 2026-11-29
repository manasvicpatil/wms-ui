import { Box, Typography } from '@mui/material'
import { formatDateTime } from '../format'
import type { Pallet } from '../types'

export default function PalletDetails({ pallet }: { pallet: Pallet }) {
  const rows: [string, string | number][] = [
    ['Pallet number', pallet.pallet_number],
    ['Barcode', pallet.barcode],
    ['Product', pallet.product_name],
    ['Quantity', pallet.quantity],
    ['Location', pallet.location ?? pallet.last_location_code],
    ['Loaded', formatDateTime(pallet.loaded_at)],
    ['Loaded by', pallet.loaded_by ?? '—'],
  ]
  return (
    <Box
      component="dl"
      data-testid="pallet-details"
      sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 2, rowGap: 0.75, m: 0 }}
    >
      {rows.map(([label, value]) => (
        <Box key={label} sx={{ display: 'contents' }}>
          <Typography component="dt" variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 600, wordBreak: 'break-word' }} data-field={label}>
            {value}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
