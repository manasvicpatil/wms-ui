import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { useEffect, useState, type FormEvent } from 'react'
import { ApiError, api } from '../api'
import type { LoadInput, Pallet, WarehouseState } from '../types'

interface Props {
  open: boolean
  freeLocations: string[]
  initialLocation?: string | null
  onClose: () => void
  onLoaded: (result: { detail: string; pallet: Pallet; warehouse: WarehouseState }) => void
}

type Field = keyof LoadInput
const EMPTY = { pallet_number: '', barcode: '', product_name: '', quantity: '', location: '' }

function validate(v: typeof EMPTY, freeLocations: string[]): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {}
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,31}$/.test(v.pallet_number.trim()))
    e.pallet_number = '1-32 letters, digits or hyphens.'
  if (!/^[A-Za-z0-9]{4,64}$/.test(v.barcode.trim())) e.barcode = '4-64 letters or digits, no spaces.'
  if (v.product_name.trim().length < 2) e.product_name = 'At least 2 characters.'
  const q = Number(v.quantity)
  if (!/^\d+$/.test(v.quantity.trim()) || q < 1 || q > 100000) e.quantity = 'Whole number from 1 to 100,000.'
  if (!v.location) e.location = 'Choose a free storage location.'
  else if (!freeLocations.includes(v.location)) e.location = `${v.location} is no longer free.`
  return e
}

export default function LoadDialog({ open, freeLocations, initialLocation, onClose, onLoaded }: Props) {
  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('sm'))
  const [values, setValues] = useState(EMPTY)
  const [touched, setTouched] = useState(false)
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({})
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setValues({ ...EMPTY, location: initialLocation && freeLocations.includes(initialLocation) ? initialLocation : '' })
      setTouched(false)
      setServerErrors({})
      setError(null)
    }
    // Only reset when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialLocation])

  const clientErrors = validate(values, freeLocations)
  const errors = touched ? { ...clientErrors, ...serverErrors } : serverErrors

  const set = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }))
    setServerErrors((s) => {
      // Remove the key entirely so a stale server error can't mask a client one.
      const next = { ...s }
      delete next[field]
      return next
    })
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    setError(null)
    if (Object.keys(clientErrors).length > 0) return
    setSubmitting(true)
    try {
      const result = await api.load({
        pallet_number: values.pallet_number.trim(),
        barcode: values.barcode.trim(),
        product_name: values.product_name.trim(),
        quantity: Number(values.quantity),
        location: values.location,
      })
      onLoaded(result)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        const fe: Partial<Record<Field, string>> = {}
        for (const [k, msgs] of Object.entries(err.fieldErrors)) fe[k as Field] = msgs[0]
        setServerErrors(fe)
      } else setError('Load failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} fullScreen={fullScreen} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit} noValidate aria-label="Load pallet form">
        <DialogTitle>Load pallet</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <Alert severity="info" variant="outlined">
              The pallet is palletized at A1 and the shuttle moves it to the destination.
            </Alert>
            {error && (
              <Alert severity="error" role="alert" data-testid="load-error">
                {error}
              </Alert>
            )}
            {freeLocations.length === 0 && <Alert severity="warning">The warehouse is full. Unload a pallet first.</Alert>}
            <TextField
              label="Pallet number"
              name="pallet_number"
              value={values.pallet_number}
              onChange={set('pallet_number')}
              error={!!errors.pallet_number}
              helperText={errors.pallet_number || 'e.g. PLT-1001'}
              required
              autoFocus
              slotProps={{ htmlInput: { maxLength: 32 } }}
            />
            <TextField
              label="Barcode"
              name="barcode"
              value={values.barcode}
              onChange={set('barcode')}
              error={!!errors.barcode}
              helperText={errors.barcode || 'Letters and digits only'}
              required
              slotProps={{ htmlInput: { maxLength: 64 } }}
            />
            <TextField
              label="Item / product name"
              name="product_name"
              value={values.product_name}
              onChange={set('product_name')}
              error={!!errors.product_name}
              helperText={errors.product_name}
              required
              slotProps={{ htmlInput: { maxLength: 120 } }}
            />
            <TextField
              label="Quantity"
              name="quantity"
              type="number"
              value={values.quantity}
              onChange={set('quantity')}
              error={!!errors.quantity}
              helperText={errors.quantity}
              required
              slotProps={{ htmlInput: { min: 1, max: 100000, step: 1, inputMode: 'numeric' } }}
            />
            <TextField
              select
              label="Destination location"
              name="location"
              value={values.location}
              onChange={set('location')}
              error={!!errors.location}
              helperText={errors.location || `${freeLocations.length} free storage locations`}
              required
              slotProps={{ htmlInput: { 'data-testid': 'load-location' } }}
            >
              {freeLocations.map((code) => (
                <MenuItem key={code} value={code}>
                  {code}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || freeLocations.length === 0}>
            {submitting ? 'Loading…' : 'Load pallet'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
