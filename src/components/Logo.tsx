import { Box, Stack, Typography } from '@mui/material'

/** Brand mark: a 2x2 slice of the storage grid; the accent tile is the transfer point. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Box component="svg" viewBox="0 0 64 64" sx={{ width: size, height: size, flexShrink: 0, display: 'block' }} aria-hidden>
      <defs>
        <linearGradient id="wms-logo-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2a2e" />
          <stop offset="1" stopColor="#0a0a0b" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#wms-logo-bg)" />
      <rect x="14" y="14" width="16" height="16" rx="4" fill="#5b5bf0" />
      <rect x="34" y="14" width="16" height="16" rx="4" fill="#fff" fillOpacity=".92" />
      <rect x="14" y="34" width="16" height="16" rx="4" fill="#fff" fillOpacity=".92" />
      <rect x="34" y="34" width="16" height="16" rx="4" fill="#fff" fillOpacity=".35" />
    </Box>
  )
}

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
      <LogoMark />
      {!compact && (
        <Box sx={{ lineHeight: 1 }}>
          <Typography sx={{ fontWeight: 700, letterSpacing: '-0.03em', fontSize: 17, lineHeight: 1.1 }}>Gridhouse</Typography>
          <Typography sx={{ fontSize: 11, color: 'text.secondary', letterSpacing: '0.02em', lineHeight: 1.2 }}>
            Warehouse Management
          </Typography>
        </Box>
      )}
    </Stack>
  )
}
