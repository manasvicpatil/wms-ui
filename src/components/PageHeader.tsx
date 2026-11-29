import { Box, Stack, Typography } from '@mui/material'
import { useEffect, type ReactNode } from 'react'

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Gridhouse`
  }, [title])
}

export default function PageHeader({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  usePageTitle(title)
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1.5}
      sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'flex-end' }, mb: 0.5 }}
    >
      <Box>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, sm: 32 } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
        {children}
      </Box>
      {actions && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
          {actions}
        </Stack>
      )}
    </Stack>
  )
}

/** Pulsing "live" indicator for polled data. */
export function LiveBadge({ updated, stale }: { updated: Date | null; stale?: boolean }) {
  return (
    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }} aria-live="polite">
      <Box
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          bgcolor: stale ? 'warning.main' : 'success.main',
          animation: stale ? 'none' : 'wms-pulse 2s infinite',
        }}
      />
      <Typography variant="caption" color="text.secondary">
        {stale ? 'Reconnecting…' : 'Live'}
        {updated ? ` · ${updated.toLocaleTimeString()}` : ''}
      </Typography>
    </Stack>
  )
}
