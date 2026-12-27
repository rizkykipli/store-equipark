'use client';
import { createTheme } from '@mui/material/styles';

export const equiparkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#38BDF8',
    },
    secondary: {
      main: '#818CF8',
    },
    background: {
      default: '#0F1722',
      paper: '#162030',
    },
  },
  typography: {
    fontFamily: 'var(--font-geist-sans), Inter, system-ui, sans-serif',
  },
  shape: {
    borderRadius: 10,
  },
});
