'use client';

import { useState, useMemo } from 'react';
import {
  Box,
  Card,
  Typography,
  TextField,
  InputAdornment,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Search as SearchIcon, Add as AddIcon } from '@mui/icons-material';
import { PageHeader } from '@/components/layout';
import { AppointmentsTable, CreateAppointmentModal } from '@/components/appointments';
import {
  useAppointments,
  useCancelAppointment,
} from '@/modules/appointments/appointments.hooks';
import { useRole } from '@/hooks/useRole';

export default function AppointmentsPage() {
  const [search, setSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState<'patient_name' | 'appointment_date'>('appointment_date');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { data: appointments = [], isLoading } = useAppointments();
  const cancelMutation = useCancelAppointment();
  const { isDoctor, isNurse, isAdmin } = useRole();
  const canCreate = isNurse || isAdmin;
  const canCancel = isAdmin;

  const filtered = useMemo(() => {
    let result = appointments;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (a) => a.patient_name?.toLowerCase().includes(q)
      );
    }
    if (doctorFilter && doctorFilter !== 'all') {
      result = result.filter((a) => a.doctor === doctorFilter);
    }
    if (statusFilter && statusFilter !== 'all') {
      result = result.filter((a) => a.status === statusFilter);
    }
    if (dateFrom) {
      const from = new Date(dateFrom).getTime();
      result = result.filter((a) => {
        const d = a.appointment_date;
        return d ? new Date(d).getTime() >= from : false;
      });
    }
    if (dateTo) {
      const to = new Date(dateTo).setHours(23, 59, 59, 999);
      result = result.filter((a) => {
        const d = a.appointment_date;
        return d ? new Date(d).getTime() <= to : false;
      });
    }
    return result;
  }, [appointments, search, doctorFilter, statusFilter, dateFrom, dateTo]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const aVal =
        orderBy === 'patient_name'
          ? (a.patient_name ?? '')
          : (a.appointment_date ?? a.created_at ?? '');
      const bVal =
        orderBy === 'patient_name'
          ? (b.patient_name ?? '')
          : (b.appointment_date ?? b.created_at ?? '');
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return order === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [filtered, orderBy, order]);

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return sorted.slice(start, start + rowsPerPage);
  }, [sorted, page, rowsPerPage]);

  const uniqueDoctors = useMemo(
    () => Array.from(new Set(appointments.map((a) => a.doctor).filter(Boolean))) as string[],
    [appointments]
  );
  const uniqueStatuses = useMemo(
    () => Array.from(new Set(appointments.map((a) => a.status).filter(Boolean))) as string[],
    [appointments]
  );

  const handleSort = (column: string) => {
    if (orderBy === column) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(column as 'patient_name' | 'appointment_date');
      setOrder('asc');
    }
  };

  const handleCancel = (id: string) => {
    cancelMutation.mutate(id, {
      onSuccess: () => {},
    });
  };

  return (
    <Box>
      <PageHeader
        title="Appointments"
        breadcrumbs={[{ label: 'Appointments', href: '/appointments' }]}
        actions={
          canCreate && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateModalOpen(true)}>
              Create Appointment
            </Button>
          )
        }
      />

      <Card sx={{ mb: 2 }}>
        <Box sx={{ p: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search by patient name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            sx={{ minWidth: 220 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Doctor</InputLabel>
            <Select
              value={doctorFilter || 'all'}
              label="Doctor"
              onChange={(e) => setDoctorFilter(e.target.value === 'all' ? '' : e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              {uniqueDoctors.map((d) => (
                <MenuItem key={d} value={d}>
                  {d}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter || 'all'}
              label="Status"
              onChange={(e) => setStatusFilter(e.target.value === 'all' ? '' : e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              {uniqueStatuses.map((s) => (
                <MenuItem key={s} value={s}>
                  {s.replace('_', ' ')}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="From"
            type="date"
            size="small"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          />
          <TextField
            label="To"
            type="date"
            size="small"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
            sx={{ minWidth: 140 }}
          />
        </Box>
      </Card>

      <Card>
        <AppointmentsTable
          appointments={paginated}
          isLoading={isLoading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalCount={filtered.length}
          onPageChange={setPage}
          onRowsPerPageChange={(r) => {
            setRowsPerPage(r);
            setPage(0);
          }}
          orderBy={orderBy}
          order={order}
          onSort={handleSort}
          onCancel={handleCancel}
          canCancel={canCancel}
        />
      </Card>

      <CreateAppointmentModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => setCreateModalOpen(false)}
        doctorOptions={uniqueDoctors}
      />
    </Box>
  );
}
