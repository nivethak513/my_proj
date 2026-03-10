'use client';

import { useState, useMemo } from 'react';
import {
  Box,
  Card,
  TextField,
  InputAdornment,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Collapse,
  IconButton,
  Typography,
  Skeleton,
  Chip,
} from '@mui/material';
import { Search as SearchIcon, ExpandMore, ExpandLess, Warning as WarningIcon } from '@mui/icons-material';
import { PageHeader } from '@/components/layout';
import { StatusBadge } from '@/components/design-system';
import { usePatients } from '@/hooks/usePatients';
import { useAllergiesByPatient } from '@/hooks/useClinical';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function PatientSearchPage() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(initialQ);
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const { data: patients = [], isLoading } = usePatients();

  const filtered = useMemo(() => {
    if (!search.trim()) return patients;
    const q = search.toLowerCase();
    return patients.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.mrn?.toLowerCase().includes(q) ||
        p.email?.toLowerCase().includes(q) ||
        p.phone?.includes(q)
    );
  }, [patients, search]);

  const paginated = useMemo(() => {
    const start = page * rowsPerPage;
    return filtered.slice(start, start + rowsPerPage);
  }, [filtered, page, rowsPerPage]);

  return (
    <Box>
      <PageHeader title="Patient Search" breadcrumbs={[{ label: 'Patients', href: '/patients' }]} />

      <Card sx={{ mb: 2 }}>
        <Box sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <TextField
            placeholder="Search by name, MRN, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            size="small"
            sx={{ minWidth: 280 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />
          <IconButton onClick={() => setShowFilters(!showFilters)} aria-label="Toggle filters">
            {showFilters ? <ExpandLess /> : <ExpandMore />}
          </IconButton>
        </Box>
        <Collapse in={showFilters}>
          <Box sx={{ px: 2, pb: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Advanced filters (placeholder)
            </Typography>
          </Box>
        </Collapse>
      </Card>

      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>MRN</TableCell>
                <TableCell>DOB</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Doctor</TableCell>
                <TableCell>Allergies</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={7}>
                      <Skeleton variant="text" height={40} />
                    </TableCell>
                  </TableRow>
                ))
              ) : paginated.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">No patients found</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                paginated.map((p) => (
                  <PatientRow
                    key={p.id}
                    patient={p}
                    previewId={previewId}
                    onPreview={(id) => setPreviewId(id === previewId ? null : id)}
                  />
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={(_, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Card>
    </Box>
  );
}

function PatientRow({
  patient,
  previewId,
  onPreview,
}: {
  patient: { id: string; name: string; mrn: string; date_of_birth?: string; status: string };
  previewId: string | null;
  onPreview: (id: string) => void;
}) {
  const { data: allergies = [] } = useAllergiesByPatient(patient.id);
  const hasAllergy = allergies.some((a) => a.status === 'active');

  return (
    <>
      <TableRow hover sx={{ '& > *': { borderBottom: 'unset' } }}>
        <TableCell>
          <Link href={`/patients/${patient.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
            <Typography fontWeight={500} component="span">{patient.name}</Typography>
          </Link>
        </TableCell>
        <TableCell>{patient.mrn}</TableCell>
        <TableCell>{patient.date_of_birth ?? '—'}</TableCell>
        <TableCell>
          <StatusBadge status={patient.status} />
        </TableCell>
        <TableCell>—</TableCell>
        <TableCell>
          {hasAllergy ? (
            <Chip
              icon={<WarningIcon sx={{ fontSize: 16 }} />}
              label="Allergies"
              size="small"
              color="error"
              variant="outlined"
            />
          ) : (
            '—'
          )}
        </TableCell>
        <TableCell align="right">
          <IconButton size="small" onClick={() => onPreview(patient.id)}>
            {previewId === patient.id ? <ExpandLess /> : <ExpandMore />}
          </IconButton>
        </TableCell>
      </TableRow>
      <TableRow>
        <TableCell colSpan={7} sx={{ py: 0, borderBottom: 0 }}>
          <Collapse in={previewId === patient.id} timeout="auto" unmountOnExit>
            <Box sx={{ py: 2, px: 2, bgcolor: 'action.hover' }}>
              <Typography variant="body2">
                Quick preview: {patient.name} • MRN: {patient.mrn}
              </Typography>
              <Link href={`/patients/${patient.id}`} style={{ fontSize: '0.875rem', marginTop: 8, display: 'inline-block' }}>
                View full profile →
              </Link>
            </Box>
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}
