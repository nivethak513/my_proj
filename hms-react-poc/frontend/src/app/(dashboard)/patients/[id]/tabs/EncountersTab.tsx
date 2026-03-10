'use client';

import { Box, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { VisitStatusBadge } from '@/components/visits';
import { useVisitsByPatient } from '@/modules/visits/visits.hooks';
import { format } from 'date-fns';

export function PatientEncountersTab({ patientId }: { patientId: string }) {
  const { data: visits = [], isLoading } = useVisitsByPatient(patientId);

  if (isLoading) return <Typography>Loading...</Typography>;
  if (visits.length === 0) return <Typography color="text.secondary">No encounters found</Typography>;

  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Visit #</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Date</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Doctor</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {visits.map((v) => (
            <TableRow key={v.id}>
              <TableCell>{v.visit_number}</TableCell>
              <TableCell>{v.visit_type}</TableCell>
              <TableCell>{v.visit_date ? format(new Date(v.visit_date), 'MMM d, yyyy') : '—'}</TableCell>
              <TableCell><VisitStatusBadge status={v.status} /></TableCell>
              <TableCell>{v.doctor ?? '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
