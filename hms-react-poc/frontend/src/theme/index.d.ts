import '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    statusBadge?: {
      pending: string;
      completed: string;
      preliminary: string;
      final: string;
    };
  }
}
