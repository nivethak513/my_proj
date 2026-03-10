'use client';

import { Alert, AlertTitle, Box } from '@mui/material';
import { ReactNode } from 'react';

interface CriticalAlertBannerProps {
  title?: string;
  children: ReactNode;
  severity?: 'error' | 'warning';
}

export function CriticalAlertBanner({ title = 'Critical Note', children, severity = 'error' }: CriticalAlertBannerProps) {
  return (
    <Alert
      severity={severity}
      sx={{
        borderRadius: 0,
        '& .MuiAlert-message': { width: '100%' },
      }}
    >
      {title && <AlertTitle>{title}</AlertTitle>}
      <Box component="span">{children}</Box>
    </Alert>
  );
}
