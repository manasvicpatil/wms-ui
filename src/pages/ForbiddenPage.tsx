import LockRoundedIcon from '@mui/icons-material/LockRounded'
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link } from 'react-router-dom'
import { usePageTitle } from '../components/PageHeader'

export default function ForbiddenPage() {
  usePageTitle('No access')
  return (
    <Card sx={{ maxWidth: 480, mx: 'auto', mt: 4 }} data-testid="forbidden">
      <CardContent>
        <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', py: 3 }}>
          <Box sx={{ width: 52, height: 52, borderRadius: '16px', display: 'grid', placeItems: 'center', bgcolor: 'rgba(10,10,11,0.06)' }}>
            <LockRoundedIcon />
          </Box>
          <Typography variant="h6">Your role does not have access to this page.</Typography>
          <Typography variant="body2" color="text.secondary">
            Ask an administrator if you think you should be able to see it.
          </Typography>
          <Button component={Link} to="/" variant="contained">
            Go to map
          </Button>
        </Stack>
      </CardContent>
    </Card>
  )
}
