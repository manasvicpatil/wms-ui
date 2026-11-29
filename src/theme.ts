import { alpha, createTheme } from '@mui/material'

/** Design tokens: neutral (black / white / gray) with one indigo accent. */
export const tokens = {
  ink: '#0a0a0b',
  ink2: '#3f3f46',
  muted: '#71717a',
  line: 'rgba(15, 15, 20, 0.08)',
  accent: '#5b5bf0',
  free: { bg: 'rgba(34, 197, 94, 0.13)', border: '#22a55a', text: '#14532d', solid: '#22a55a' },
  occupied: { bg: 'rgba(239, 68, 68, 0.13)', border: '#e5484d', text: '#7f1d1d', solid: '#e5484d' },
  hold: { bg: 'rgba(234, 179, 8, 0.2)', border: '#e0a800', text: '#713f12', solid: '#f5b800' },
  transfer: { bg: 'rgba(10, 10, 11, 0.88)', border: '#0a0a0b', text: '#ffffff' },
  mono: '"Geist Mono Variable", ui-monospace, SFMono-Regular, Menlo, monospace',
}

/** Frosted "liquid glass" surface. */
export const glass = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.72), rgba(255,255,255,0.46))',
  backdropFilter: 'blur(22px) saturate(170%)',
  WebkitBackdropFilter: 'blur(22px) saturate(170%)',
  border: '1px solid rgba(255,255,255,0.65)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(15,15,20,0.04), 0 1px 2px rgba(15,15,20,0.04), 0 12px 40px -12px rgba(15,15,20,0.14)',
} as const

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.ink, contrastText: '#fff' },
    secondary: { main: tokens.accent },
    success: { main: tokens.free.solid },
    error: { main: tokens.occupied.solid },
    warning: { main: '#d97706' },
    info: { main: tokens.accent },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
    background: { default: '#f4f4f5', paper: 'rgba(255,255,255,0.7)' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Geist Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h4: { fontWeight: 650, letterSpacing: '-0.025em' },
    h5: { fontWeight: 650, letterSpacing: '-0.022em' },
    h6: { fontWeight: 600, letterSpacing: '-0.015em' },
    subtitle2: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 560, letterSpacing: '-0.005em' },
    overline: { fontWeight: 600, letterSpacing: '0.08em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { WebkitFontSmoothing: 'antialiased' },
      },
    },
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { ...glass, borderRadius: 20 } },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: 20, '&:last-child': { paddingBottom: 20 } } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      variants: [
        {
          props: { variant: 'contained', color: 'primary' },
          style: {
            background: 'linear-gradient(180deg, #27272a 0%, #0a0a0b 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), 0 1px 2px rgba(10,10,11,0.2)',
            '&:hover': { background: 'linear-gradient(180deg, #3f3f46 0%, #18181b 100%)' },
            '&.Mui-disabled': { background: 'rgba(10,10,11,0.12)', boxShadow: 'none' },
          },
        },
        {
          props: { variant: 'contained', color: 'error' },
          style: { boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25), 0 1px 2px rgba(229,72,77,0.3)' },
        },
      ],
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 18, minHeight: 40 },
        sizeSmall: { minHeight: 32, paddingInline: 12 },
        outlined: {
          borderColor: 'rgba(15,15,20,0.14)',
          background: 'rgba(255,255,255,0.55)',
          backdropFilter: 'blur(10px)',
          '&:hover': { background: 'rgba(255,255,255,0.85)', borderColor: 'rgba(15,15,20,0.24)' },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { borderRadius: 12 } },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          ...glass,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.92), rgba(250,250,252,0.82))',
          borderRadius: 24,
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          '&:not(.MuiBackdrop-invisible)': {
            backgroundColor: 'rgba(10,10,11,0.28)',
            backdropFilter: 'blur(6px)',
          },
        },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 650, letterSpacing: '-0.02em' } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          background: 'rgba(255,255,255,0.7)',
          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(15,15,20,0.12)' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(15,15,20,0.28)' },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 999, fontWeight: 560 },
        outlined: { background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)' },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 14, backdropFilter: 'blur(12px)', alignItems: 'center' },
      },
      variants: [{ props: { variant: 'filled', severity: 'success' }, style: { background: tokens.ink, color: '#fff' } }],
    },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: tokens.line },
        head: { color: tokens.muted, fontWeight: 600, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.04em' },
        stickyHeader: { background: 'rgba(250,250,252,0.95)', backdropFilter: 'blur(10px)' },
      },
    },
    MuiTooltip: {
      styleOverrides: { tooltip: { background: 'rgba(10,10,11,0.88)', backdropFilter: 'blur(8px)', fontSize: 12, borderRadius: 8 } },
    },
    MuiLinearProgress: {
      styleOverrides: { root: { borderRadius: 999, backgroundColor: alpha(tokens.ink, 0.08) } },
    },
    MuiMenu: {
      styleOverrides: { paper: { ...glass, background: 'rgba(255,255,255,0.88)', borderRadius: 14 } },
    },
    MuiPopover: {
      styleOverrides: { paper: { ...glass, background: 'rgba(255,255,255,0.92)', borderRadius: 14 } },
    },
  },
})
