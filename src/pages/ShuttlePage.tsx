import BatteryChargingFullIcon from '@mui/icons-material/BatteryChargingFull'
import { Alert, Box, Card, CardContent, Chip, LinearProgress, Stack, Typography } from '@mui/material'
import { api } from '../api'
import { formatDateTime } from '../format'
import type { Shuttle } from '../types'
import { usePolling } from '../usePolling'

const statusColor: Record<Shuttle['status'], 'success' | 'info' | 'warning' | 'error' | 'default'> = {
  idle: 'success',
  busy: 'info',
  charging: 'warning',
  maintenance: 'warning',
  offline: 'error',
}

export default function ShuttlePage() {
  const { data, error } = usePolling(api.shuttle, 5000)
  if (!data && !error) return <LinearProgress aria-label="Loading shuttle" />
  if (!data) return <Alert severity="error">{error?.message}</Alert>

  const battery = data.battery_percent
  const batteryColor = battery < 20 ? 'error' : battery < 50 ? 'warning' : 'success'
  return (
    <Stack spacing={2} sx={{ maxWidth: 560 }}>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
        Shuttle status
      </Typography>
      {error && <Alert severity="warning">{error.message}</Alert>}
      <Card data-testid="shuttle-card">
        <CardContent>
          <Stack spacing={2.5}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="overline" color="text.secondary">
                  Identifier
                </Typography>
                <Typography variant="h6" data-testid="shuttle-id">
                  {data.identifier}
                </Typography>
              </Box>
              <Chip
                label={data.status.charAt(0).toUpperCase() + data.status.slice(1)}
                color={statusColor[data.status]}
                data-testid="shuttle-status"
              />
            </Stack>
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                <BatteryChargingFullIcon color={batteryColor} />
                <Typography variant="body1" sx={{ fontWeight: 600 }} data-testid="shuttle-battery">
                  Battery {battery}%
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={battery}
                color={batteryColor}
                sx={{ height: 10, borderRadius: 5 }}
                aria-label={`Battery ${battery} percent`}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'max-content 1fr', columnGap: 2, rowGap: 0.75 }}>
              <Typography variant="body2" color="text.secondary">
                Position
              </Typography>
              <Typography variant="body2">{data.current_location_code}</Typography>
              <Typography variant="body2" color="text.secondary">
                Last task
              </Typography>
              <Typography variant="body2" data-testid="shuttle-last-task">
                {data.last_task || '—'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Last task at
              </Typography>
              <Typography variant="body2">{formatDateTime(data.last_task_at)}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              Values are read from the database. Status and battery are not simulated in this application.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
