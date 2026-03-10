'use client';

import { Box, Typography, List, ListItem, ListItemText } from '@mui/material';
import { useAllergiesByPatient } from '@/hooks/useClinical';
import { usePatient } from '@/hooks/usePatients';

export function PatientOverviewTab({ patientId, mrn }: { patientId: string; mrn: string }) {
  const { data: patient } = usePatient(patientId);
  const { data: allergies = [] } = useAllergiesByPatient(patientId);

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>
        Summary
      </Typography>
      <List dense disablePadding>
        <ListItem disablePadding>
          <ListItemText primary="Address" secondary={patient?.address ?? '—'} />
        </ListItem>
        <ListItem disablePadding>
          <ListItemText primary="Emergency Contact" secondary={patient?.emergency_contact ?? '—'} />
        </ListItem>
        <ListItem disablePadding>
          <ListItemText primary="Insurance" secondary={patient?.insurance_id ?? '—'} />
        </ListItem>
      </List>
      {allergies.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Allergies
          </Typography>
          <List dense disablePadding>
            {allergies.map((a) => (
              <ListItem key={a.id} disablePadding>
                <ListItemText primary={a.allergen} secondary={`${a.severity ?? ''} — ${a.reaction ?? ''}`} />
              </ListItem>
            ))}
          </List>
        </Box>
      )}
    </Box>
  );
}
