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
import { MedicationOrdersTable, CreateMedicationOrderModal } from '@/components/medicationOrders';
import { useMedicationOrders } from '@/modules/medicationOrders/medicationOrders.hooks';
import { useRole } from '@/hooks/useRole';

export default function MedicationOrdersPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [orderBy, setOrderBy] = useState<'patient_name' | 'medication' | 'order_date'>('order_date');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const { data: orders = [], isLoading } = useMedicationOrders();
  const { isDoctor, isAdmin } = useRole();
  const canCreateOrUpdate = isDoctor || isAdmin;

  const filtered = useMemo(() => {
    let result = orders;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          o.patient_name?.toLowerCase().includes(q) ||
          o.medication?.toLowerCase().includes(q) ||
          o.mrn?.toLowerCase().includes(q)
      );
    }
    if (statusFilter && statusFilter !== 'all') {
      result = result.filter((o) => o.status === statusFilter);
    }
    if (dateFrom) {
      const from = new Date(dateFrom).getTime();
      result = result.filter((o) => {
        const d = o.ordered_at ?? o.created_at;
        return d ? new Date(d).getTime() >= from : false;
      });
    }
    if (dateTo) {
      const to = new Date(dateTo).setHours(23, 59, 59, 999);
      result = result.filter((o) => {
        const d = o.ordered_at ?? o.created_at;
        return d ? new Date(d).getTime() <= to : false;
      });
    }
    return result;
  }, [orders, search, statusFilter, dateFrom, dateTo]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const aVal =
        orderBy === 'patient_name'
          ? (a.patient_name ?? '')
          : orderBy === 'medication'
          ? (a.medication ?? '')
          : (a.ordered_at ?? a.created_at ?? '');
      const bVal =
        orderBy === 'patient_name'
          ? (b.patient_name ?? '')
          : orderBy === 'medication'
          ? (b.medication ?? '')
          : (b.ordered_at ?? b.created_at ?? '');
      const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
      return order === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [filtered, orderBy, order]);

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return sorted.slice(start, start + rowsPerPage);
  }, [sorted, page, rowsPerPage]);

  const uniqueStatuses = useMemo(
    () => Array.from(new Set(orders.map((o) => o.status).filter(Boolean))) as string[],
    [orders]
  );

  const handleSort = (column: string) => {
    if (orderBy === column) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setOrderBy(column as 'patient_name' | 'medication' | 'order_date');
      setOrder('asc');
    }
  };

  return (
    <Box>
      <PageHeader
        title="Medication Orders"
        breadcrumbs={[{ label: 'Medication Orders', href: '/medication-orders' }]}
        actions={
          canCreateOrUpdate && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreateModalOpen(true)}>
              Create Medication Order
            </Button>
          )
        }
      />

      <Card sx={{ mb: 2 }}>
        <Box sx={{ p: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search by patient or medication..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            sx={{ minWidth: 240 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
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
        <MedicationOrdersTable
          orders={paginated}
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

      <CreateMedicationOrderModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => setCreateModalOpen(false)}
      />
    </Box>
  );
}
