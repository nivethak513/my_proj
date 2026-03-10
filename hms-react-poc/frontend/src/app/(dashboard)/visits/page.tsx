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
import { VisitsTable, CreateVisitModal } from '@/components/visits';
import { useVisits } from '@/modules/visits/visits.hooks';
import { useRole } from '@/hooks/useRole';

export default function VisitsPage() {
  const [search, setSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState<'patient_name' | 'visit_date'>('visit_date');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { data: visits = [], isLoading } = useVisits();
  const { isDoctor, isNurse, isAdmin } = useRole();
  const canCreateVisit = isDoctor || isAdmin;

  const filtered = useMemo(() => {
    let result = visits;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (v) =>
          v.patient_name?.toLowerCase().includes(q) ||
          v.mrn?.toLowerCase().includes(q)
      );
    }
    if (doctorFilter && doctorFilter !== 'all') {
      result = result.filter((v) => v.doctor === doctorFilter);
    }
    if (departmentFilter && departmentFilter !== 'all') {
      result = result.filter((v) => v.department === departmentFilter);
    }
    if (statusFilter && statusFilter !== 'all') {
      result = result.filter((v) => v.status === statusFilter);
    }
    return result;
  }, [visits, search, doctorFilter, departmentFilter, statusFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const aVal = orderBy === 'patient_name' ? (a.patient_name ?? '') : (a.visit_date ?? a.created_at ?? '');
      const bVal = orderBy === 'patient_name' ? (b.patient_name ?? '') : (b.visit_date ?? b.created_at ?? '');
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return order === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [filtered, orderBy, order]);

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return sorted.slice(start, start + rowsPerPage);
  }, [sorted, page, rowsPerPage]);

  const uniqueDoctors = useMemo(() => Array.from(new Set(visits.map((v) => v.doctor).filter(Boolean))) as string[], [visits]);
  const uniqueDepartments = useMemo(() => Array.from(new Set(visits.map((v) => v.department).filter(Boolean))) as string[], [visits]);
  const uniqueStatuses = useMemo(() => Array.from(new Set(visits.map((v) => v.status).filter(Boolean))) as string[], [visits]);

  const handleSort = (column: string) => {
    if (orderBy === column) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(column as 'patient_name' | 'visit_date');
      setOrder('asc');
    }
  };

  return (
    <Box>
      <PageHeader
        title="Visits"
        breadcrumbs={[{ label: 'Visits', href: '/visits' }]}
        actions={
          canCreateVisit && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateModalOpen(true)}
            >
              Create Visit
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
            <InputLabel>Department</InputLabel>
            <Select
              value={departmentFilter || 'all'}
              label="Department"
              onChange={(e) => setDepartmentFilter(e.target.value === 'all' ? '' : e.target.value)}
            >
              <MenuItem value="all">All</MenuItem>
              {uniqueDepartments.map((d) => (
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
        </Box>
      </Card>

      <Card>
        <VisitsTable
          visits={paginated}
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
        />
      </Card>

      <CreateVisitModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => setCreateModalOpen(false)}
      />
    </Box>
  );
}
