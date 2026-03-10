'use client';

import { Typography } from '@mui/material';

export function PatientDocumentsTab({ patientId }: { patientId: string }) {
  return (
    <Typography color="text.secondary">
      No documents uploaded. Document upload will be available in a future release.
    </Typography>
  );
}
