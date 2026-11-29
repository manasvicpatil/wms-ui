import { Alert, Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { useEffect, useState } from 'react'
import { ApiError, api } from '../api'
import type { Pallet, WarehouseState } from '../types'

interface Props {
  pallet: Pallet | null
  onClose: () => void
  onUnloaded: (result: { detail: string; pallet: Pallet; warehouse: WarehouseState }) => void
}

export default function UnloadDialog({ pallet, onClose, onUnloaded }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => setError(null), [pallet])

  async function confirm() {
    if (!pallet?.location) return
    setSubmitting(true)
    setError(null)
    try {
      onUnloaded(await api.unload(pallet.location, pallet.id))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unload failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={!!pallet} onClose={submitting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Unload {pallet?.location}?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          The shuttle returns pallet <strong>{pallet?.pallet_number}</strong> ({pallet?.quantity} × {pallet?.product_name})
          from {pallet?.location} to A1. It then leaves warehouse stock and {pallet?.location} becomes free.
        </DialogContentText>
        {error && (
          <Alert severity="error" role="alert" sx={{ mt: 2 }} data-testid="unload-error">
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={confirm} disabled={submitting}>
          {submitting ? 'Unloading…' : 'Confirm unload'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
