import { Alert, Button } from '@mui/material'
import { Link } from 'react-router-dom'

export default function ForbiddenPage() {
  return (
    <Alert
      severity="warning"
      data-testid="forbidden"
      action={
        <Button component={Link} to="/" size="small">
          Go to map
        </Button>
      }
    >
      Your role does not have access to this page.
    </Alert>
  )
}
