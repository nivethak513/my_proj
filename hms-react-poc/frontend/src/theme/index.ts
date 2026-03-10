/**
 * HMS Clinical Design System
 * Professional, calm, minimal, clinically clear, accessible (WCAG)
 * Medical blue primary, soft teal secondary
 */

import { createTheme, alpha, PaletteOptions } from '@mui/material/styles';

// ── Color Palette ─────────────────────────────────────────────────────────
const palette: PaletteOptions = {
  mode: 'light',
  primary: {
    main: '#1976D2',      // Medical blue
    light: '#42A5F5',
    dark: '#1565C0',
    contrastText: '#FFFFFF',
  },
  secondary: {
    main: '#00897B',      // Soft teal
    light: '#4DB6AC',
    dark: '#00695C',
    contrastText: '#FFFFFF',
  },
  error: {
    main: '#D32F2F',
    light: '#EF5350',
    dark: '#C62828',
    contrastText: '#FFFFFF',
  },
  warning: {
    main: '#FFA726',
    light: '#FFB74D',
    dark: '#F57C00',
    contrastText: '#FFFFFF',
  },
  success: {
    main: '#43A047',
    light: '#66BB6A',
    dark: '#2E7D32',
    contrastText: '#FFFFFF',
  },
  info: {
    main: '#29B6F6',
    light: '#4FC3F7',
    dark: '#0288D1',
    contrastText: '#FFFFFF',
  },
  background: {
    default: '#F5F7FA',
    paper: '#FFFFFF',
  },
  text: {
    primary: '#1A237E',
    secondary: '#5C6BC0',
    disabled: '#9FA8DA',
  },
  divider: 'rgba(25, 118, 210, 0.12)',
};

// ── Typography Scale ──────────────────────────────────────────────────────
const typography = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h1: { fontSize: '1.75rem', fontWeight: 600, lineHeight: 1.3, letterSpacing: '-0.02em' },
  h2: { fontSize: '1.5rem', fontWeight: 600, lineHeight: 1.35 },
  h3: { fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.4 },
  h4: { fontSize: '1.125rem', fontWeight: 600, lineHeight: 1.4 },
  h5: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.5 },
  h6: { fontSize: '0.875rem', fontWeight: 600, lineHeight: 1.5 },
  subtitle1: { fontSize: '1rem', fontWeight: 500, lineHeight: 1.5 },
  subtitle2: { fontSize: '0.875rem', fontWeight: 500, lineHeight: 1.5 },
  body1: { fontSize: '0.9375rem', fontWeight: 400, lineHeight: 1.6 },
  body2: { fontSize: '0.875rem', fontWeight: 400, lineHeight: 1.5 },
  caption: { fontSize: '0.8125rem', fontWeight: 400, lineHeight: 1.4, color: '#5C6BC0' },
  button: { fontSize: '0.875rem', fontWeight: 500, textTransform: 'none' as const },
};

// ── Theme ─────────────────────────────────────────────────────────────────
export const theme = createTheme({
  palette,
  typography,
  shape: { borderRadius: 10 },
  spacing: 8,
  transitions: {
    duration: { shortest: 150, shorter: 200, short: 250, standard: 300, complex: 375, enteringScreen: 225, leavingScreen: 195 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: palette.background?.default },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '8px 20px',
          textTransform: 'none',
          transition: 'all 0.2s ease',
        },
        contained: {
          boxShadow: '0 2px 4px rgba(25, 118, 210, 0.2)',
          '&:hover': { boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)' },
        },
        outlined: { borderWidth: 1.5 },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          overflow: 'hidden',
          transition: 'box-shadow 0.2s ease',
          '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.08)' },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
        },
      },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined', size: 'small' },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: '#FFFFFF',
            transition: 'all 0.2s ease',
          },
        },
      },
    },
    MuiTable: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            fontWeight: 600,
            fontSize: '0.8125rem',
            backgroundColor: 'rgba(25, 118, 210, 0.04)',
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color 0.15s ease',
          '&:hover': { backgroundColor: alpha('#1976D2', 0.04) },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 8, fontWeight: 500 },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 500 },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 8 },
        standardError: {
          backgroundColor: alpha('#D32F2F', 0.08),
          borderLeft: '4px solid #D32F2F',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRight: `1px solid ${palette.divider}`,
          boxShadow: '2px 0 8px rgba(0,0,0,0.04)',
        },
      },
    },
  },
});

// ── Status Badge Colors ───────────────────────────────────────────────────
export const statusColors = {
  ordered: { bg: '#E3F2FD', text: '#1565C0' },
  sample_collected: { bg: '#E3F2FD', text: '#1565C0' },
  processing: { bg: '#FFF8E1', text: '#F57C00' },
  preliminary: { bg: '#FFF8E1', text: '#E65100' },
  verified: { bg: '#E8F5E9', text: '#2E7D32' },
  final: { bg: '#E8F5E9', text: '#1B5E20' },
  cancelled: { bg: '#FFEBEE', text: '#C62828' },
  open: { bg: '#E3F2FD', text: '#1565C0' },
  in_progress: { bg: '#FFF8E1', text: '#F57C00' },
  completed: { bg: '#E8F5E9', text: '#2E7D32' },
  closed: { bg: '#ECEFF1', text: '#546E7A' },
  pending: { bg: '#FFF8E1', text: '#F57C00' },
  active: { bg: '#E8F5E9', text: '#2E7D32' },
  inactive: { bg: '#ECEFF1', text: '#546E7A' },
  draft: { bg: '#ECEFF1', text: '#546E7A' },
  signed: { bg: '#E8F5E9', text: '#2E7D32' },
  scheduled: { bg: '#E3F2FD', text: '#1565C0' },
} as const;

export type Theme = typeof theme;
