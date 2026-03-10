'use client';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TablePagination,
  TableSortLabel,
  Skeleton,
  Typography,
} from '@mui/material';
import { DataTableContainer, EmptyState } from '@/components/design-system';
import Link from 'next/link';
import { format } from 'date-fns';
import { VisitStatusBadge } from './VisitStatusBadge';
import type { Visit } from '@/modules/visits/visits.types';

interface VisitsTableProps {
  visits: Visit[];
  isLoading?: boolean;
  page: number;
  rowsPerPage: number;
  totalCount: number;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rowsPerPage: number) => void;
  orderBy: string;
  order: 'asc' | 'desc';
  onSort: (column: string) => void;
}

export function VisitsTable({
  visits,
  isLoading,
  page,
  rowsPerPage,
  totalCount,
  onPageChange,
  onRowsPerPageChange,
  orderBy,
  order,
  onSort,
}: VisitsTableProps) {
  return (
    <DataTableContainer>
      <Table size="small" stickyHeader>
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
            <TableCell>
              <TableSortLabel
                active={orderBy === 'visit_date'}
                direction={orderBy === 'visit_date' ? order : 'asc'}
                onClick={() => onSort('visit_date')}
              >
                Visit Date
              </TableSortLabel>
            </TableCell>
            <TableCell>Doctor</TableCell>
            <TableCell>Department</TableCell>
            <TableCell>Visit Status</TableCell>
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
          ) : visits.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} sx={{ p: 0, border: 0, verticalAlign: 'top' }}>
                <EmptyState title="No visits found" description="Create a visit to get started" />
              </TableCell>
            </TableRow>
          ) : (
            visits.map((visit) => (
              <TableRow key={visit.id} hover>
                <TableCell>
                  {visit.patient_id ? (
                    <Link
                      href={`/patients/${visit.patient_id}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      <Typography fontWeight={500} component="span">
                        {visit.patient_name ?? '—'}
                      </Typography>
                    </Link>
                  ) : (
                    <Typography fontWeight={500}>{visit.patient_name ?? '—'}</Typography>
                  )}
                </TableCell>
                <TableCell>
                  {visit.visit_date
                    ? format(new Date(visit.visit_date), 'MMM d, yyyy')
                    : '—'}
                </TableCell>
                <TableCell>{visit.doctor ?? '—'}</TableCell>
                <TableCell>{visit.department ?? '—'}</TableCell>
                <TableCell>
                  <VisitStatusBadge status={visit.status} />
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
    </DataTableContainer>
  );
}
