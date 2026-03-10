'use client';

import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Button,
  Skeleton,
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { AppointmentStatusBadge } from '@/components/appointments';
import { useAppointmentsByPatient, useAppointments } from '@/modules/appointments/appointments.hooks';
import { useRole } from '@/hooks/useRole';
import { format } from 'date-fns';
import { useState } from 'react';
import { CreateAppointmentModal } from '@/components/appointments';

function formatAppointmentDateTime(dateStr: string, timeStr: string): string {
  try {
    const date = dateStr ? new Date(dateStr) : null;
    if (!date) return '—';
    const dateFormatted = format(date, 'MMM d, yyyy');
    if (timeStr) {
      const [h, m] = String(timeStr).split(':');
      return `${dateFormatted} ${h}:${m || '00'}`;
    }
    return dateFormatted;
  } catch {
    return '—';
  }
}

export function PatientAppointmentsTab({ patientId }: { patientId: string }) {
  const { data: appointments = [], isLoading } = useAppointmentsByPatient(patientId);
  const { data: allAppointments = [] } = useAppointments();
  const doctorOptions = Array.from(new Set(allAppointments.map((a) => a.doctor).filter(Boolean))) as string[];
  const { isNurse, isAdmin } = useRole();
  const canCreate = isNurse || isAdmin;
  const [createModalOpen, setCreateModalOpen] = useState(false);

  if (isLoading) {
    return <Skeleton variant="rectangular" height={120} />;
  }

  if (appointments.length === 0 && !canCreate) {
    return <Typography color="text.secondary">No appointments</Typography>;
  }

  return (
    <Box>
      {canCreate && (
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={() => setCreateModalOpen(true)}
          sx={{ mb: 2 }}
        >
          Create Appointment
        </Button>
      )}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Doctor</TableCell>
              <TableCell>Appointment Date</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {appointments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No appointments for this patient</Typography>
                </TableCell>
              </TableRow>
            ) : (
              appointments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>{a.doctor ?? '—'}</TableCell>
                  <TableCell>
                    {formatAppointmentDateTime(a.appointment_date, a.appointment_time)}
                  </TableCell>
                  <TableCell>
                    <AppointmentStatusBadge status={a.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <CreateAppointmentModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => setCreateModalOpen(false)}
        initialPatientId={patientId}
        doctorOptions={doctorOptions}
      />
    </Box>
  );
}
