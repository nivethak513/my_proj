'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TableSortLabel,
  Skeleton,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Cancel as CancelIcon } from '@mui/icons-material';
import Link from 'next/link';
import { format } from 'date-fns';
import { AppointmentStatusBadge } from './AppointmentStatusBadge';
import type { Appointment } from '@/modules/appointments/appointments.types';

interface AppointmentsTableProps {
  appointments: Appointment[];
  isLoading?: boolean;
  page: number;
  rowsPerPage: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  orderBy: string;
  order: 'asc' | 'desc';
  onSort: (column: string) => void;
  onCancel?: (id: string) => void;
  canCancel?: boolean;
}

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

export function AppointmentsTable({
  appointments,
  isLoading,
  page,
  rowsPerPage,
  totalCount,
  onPageChange,
  onRowsPerPageChange,
  orderBy,
  order,
  onSort,
  onCancel,
  canCancel,
}: AppointmentsTableProps) {
  return (
    <TableContainer>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>
              <TableSortLabel
                active={orderBy === 'patient_name'}
                direction={orderBy === 'patient_name' ? order : 'asc'}
                onClick={() => onSort('patient_name')}
              >
                Patient Name
              </TableSortLabel>
            </TableCell>
            <TableCell>Doctor</TableCell>
            <TableCell>
              <TableSortLabel
                active={orderBy === 'appointment_date'}
                direction={orderBy === 'appointment_date' ? order : 'asc'}
                onClick={() => onSort('appointment_date')}
              >
                Appointment Date
              </TableSortLabel>
            </TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={5}>
                  <Skeleton variant="text" height={40} />
                </TableCell>
              </TableRow>
            ))
          ) : appointments.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">No appointments found</Typography>
              </TableCell>
            </TableRow>
          ) : (
            appointments.map((apt) => (
              <TableRow key={apt.id} hover>
                <TableCell>
                  {apt.patient_id ? (
                    <Link
                      href={`/patients/${apt.patient_id}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      <Typography fontWeight={500} component="span">
                        {apt.patient_name ?? '—'}
                      </Typography>
                    </Link>
                  ) : (
                    <Typography fontWeight={500}>{apt.patient_name ?? '—'}</Typography>
                  )}
                </TableCell>
                <TableCell>{apt.doctor ?? '—'}</TableCell>
                <TableCell>
                  {formatAppointmentDateTime(apt.appointment_date, apt.appointment_time)}
                </TableCell>
                <TableCell>
                  <AppointmentStatusBadge status={apt.status} />
                </TableCell>
                <TableCell align="right">
                  {canCancel && apt.status !== 'cancelled' && onCancel && (
                    <Tooltip title="Cancel appointment">
                      <IconButton size="small" onClick={() => onCancel(apt.id)} color="error">
                        <CancelIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={totalCount}
        page={page}
        onPageChange={(_, p) => onPageChange(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e) => onRowsPerPageChange(parseInt(e.target.value, 10))}
        rowsPerPageOptions={[10, 25, 50]}
      />
    </TableContainer>
  );
}
