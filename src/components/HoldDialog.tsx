import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api } from '../api'
import type { LocationState, WarehouseState } from '../types'

const QUICK_REASONS = ['Damaged rack', 'Safety inspection', 'Cleaning', 'Maintenance', 'Spill on floor']

type Result = { detail: string; warehouse: WarehouseState }

interface Props {
  location: LocationState | null
  mode: 'hold' | 'release'
  onClose: () => void
  onDone: (result: Result) => void
}

export default function HoldDialog({ location, mode, onClose, onDone }: Props) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setReason('')
    setError(null)
  }, [location, mode])

  const trimmed = reason.trim()
  const reasonError = mode === 'hold' && reason && trimmed.length < 3 ? 'At least 3 characters.' : null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!location) return
    if (mode === 'hold' && trimmed.length < 3) {
      setError('Enter a reason so others know why this location is unavailable.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      onDone(mode === 'hold' ? await api.placeHold(location.code, trimmed) : await api.releaseHold(location.code))
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Request failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={!!location} onClose={busy ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={submit} noValidate aria-label={mode === 'hold' ? 'Put location on hold form' : 'Release hold form'}>
        <DialogTitle>{mode === 'hold' ? `Put ${location?.code} on hold` : `Release hold on ${location?.code}?`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <DialogContentText>
              {mode === 'hold'
                ? 'A location on hold is shown in yellow and cannot be loaded until the hold is released.'
                : `Reason: “${location?.hold?.reason}”. After release the location is free and can receive pallets again.`}
            </DialogContentText>
            {error && (
              <Alert severity="error" role="alert" data-testid="hold-error">
                {error}
              </Alert>
            )}
            {mode === 'hold' && (
              <>
                <TextField
                  label="Reason"
                  name="hold-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  error={!!reasonError}
                  helperText={reasonError || `${trimmed.length}/200`}
                  required
                  autoFocus
                  multiline
                  minRows={2}
                  slotProps={{ htmlInput: { maxLength: 200 } }}
                />
                <Stack direction="row" useFlexGap spacing={0.75} sx={{ flexWrap: 'wrap' }} aria-label="Quick reasons">
                  {QUICK_REASONS.map((r) => (
                    <Chip key={r} label={r} size="small" variant="outlined" onClick={() => setReason(r)} />
                  ))}
                </Stack>
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={busy}
            sx={mode === 'hold' ? { background: '#f5b800 !important', color: '#422006', '&:hover': { background: '#e0a800 !important' } } : undefined}
          >
            {mode === 'hold' ? 'Confirm hold' : 'Release hold'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
