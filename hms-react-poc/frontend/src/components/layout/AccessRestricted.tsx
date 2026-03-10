'use client';

import { Box, Typography, Button } from '@mui/material';
import { Lock as LockIcon } from '@mui/icons-material';
import Link from 'next/link';

export function AccessRestricted() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '50vh',
        gap: 2,
        p: 4,
      }}
    >
      <LockIcon sx={{ fontSize: 64, color: 'text.disabled' }} />
      <Typography variant="h5" fontWeight={600}>
        Access Restricted
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center" maxWidth={400}>
        You don&apos;t have permission to access this section. Please contact your administrator if you believe this is an error.
      </Typography>
      <Button component={Link} href="/dashboard" variant="contained" sx={{ mt: 2 }}>
        Return to Dashboard
      </Button>
    </Box>
  );
}
