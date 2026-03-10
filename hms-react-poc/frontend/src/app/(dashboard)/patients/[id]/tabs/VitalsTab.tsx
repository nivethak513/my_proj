'use client';

import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useVitalsByMrn } from '@/hooks/useClinical';
import { format } from 'date-fns';

export function PatientVitalsTab({ mrn }: { mrn: string }) {
  const { data: vitals = [], isLoading } = useVitalsByMrn(mrn);

  if (isLoading) return <Typography>Loading...</Typography>;
  if (vitals.length === 0) return <Typography color="text.secondary">No vitals recorded</Typography>;

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Recorded</TableCell>
            <TableCell>Temp (°C)</TableCell>
            <TableCell>Pulse</TableCell>
            <TableCell>BP</TableCell>
            <TableCell>SpO2</TableCell>
            <TableCell>RR</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {vitals.map((v) => (
            <TableRow key={v.id}>
              <TableCell>
                {v.recorded_at ? format(new Date(v.recorded_at), 'MMM d, HH:mm') : '—'}
              </TableCell>
              <TableCell>{v.temperature ?? '—'}</TableCell>
              <TableCell>{v.pulse ?? '—'}</TableCell>
              <TableCell>
                {v.bp_systolic != null && v.bp_diastolic != null
                  ? `${v.bp_systolic}/${v.bp_diastolic}`
                  : '—'}
              </TableCell>
              <TableCell>{v.spo2 ?? '—'}</TableCell>
              <TableCell>{v.respiratory_rate ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
