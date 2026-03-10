'use client';

import { Box, Typography } from '@mui/material';
import { useClinicalNotesByMrn } from '@/hooks/useClinical';
import { usePatient } from '@/hooks/usePatients';

export function PatientDiagnosesTab({ patientId }: { patientId: string }) {
  const { data: patient } = usePatient(patientId);
  const { data: notes = [] } = useClinicalNotesByMrn(patient?.mrn ?? null);

  const diagnosisNotes = notes.filter((n) => n.note_type === 'consultation' || n.content?.toLowerCase().includes('diagnosis'));

  if (diagnosisNotes.length === 0) {
    return <Typography color="text.secondary">No diagnoses recorded</Typography>;
  }

  return (
    <Box>
      {diagnosisNotes.map((n) => (
        <Box key={n.id} sx={{ mb: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Typography variant="subtitle2" fontWeight={600}>{n.title}</Typography>
          <Typography variant="body2" color="text.secondary">{n.author} • {n.note_date ? new Date(n.note_date).toLocaleDateString() : ''}</Typography>
          <Typography variant="body2" sx={{ mt: 1 }}>{n.content ?? '—'}</Typography>
        </Box>
      ))}
    </Box>
  );
}
