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
} from '@mui/material';
import Link from 'next/link';
import { format } from 'date-fns';
import { MedicationStatusBadge } from './MedicationStatusBadge';
import type { MedicationOrder } from '@/modules/medicationOrders/medicationOrders.types';

interface MedicationOrdersTableProps {
  orders: MedicationOrder[];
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

export function MedicationOrdersTable({
  orders,
  isLoading,
  page,
  rowsPerPage,
  totalCount,
  onPageChange,
  onRowsPerPageChange,
  orderBy,
  order,
  onSort,
}: MedicationOrdersTableProps) {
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
            <TableCell>
              <TableSortLabel
                active={orderBy === 'medication'}
                direction={orderBy === 'medication' ? order : 'asc'}
                onClick={() => onSort('medication')}
              >
                Medication Name
              </TableSortLabel>
            </TableCell>
            <TableCell>
              <TableSortLabel
                active={orderBy === 'order_date'}
                direction={orderBy === 'order_date' ? order : 'asc'}
                onClick={() => onSort('order_date')}
              >
                Order Date
              </TableSortLabel>
            </TableCell>
            <TableCell>Status</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell colSpan={4}>
                  <Skeleton variant="text" height={40} />
                </TableCell>
              </TableRow>
            ))
          ) : orders.length === 0 ? (
            <TableRow>
              <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                <Typography color="text.secondary">No medication orders found</Typography>
              </TableCell>
            </TableRow>
          ) : (
            orders.map((order) => (
              <TableRow key={order.id} hover>
                <TableCell>
                  {order.patient_id ? (
                    <Link
                      href={`/patients/${order.patient_id}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                    >
                      <Typography fontWeight={500} component="span">
                        {order.patient_name ?? '—'}
                      </Typography>
                    </Link>
                  ) : (
                    <Typography fontWeight={500}>{order.patient_name ?? '—'}</Typography>
                  )}
                </TableCell>
                <TableCell>{order.medication}</TableCell>
                <TableCell>
                  {order.ordered_at
                    ? format(new Date(order.ordered_at), 'MMM d, yyyy')
                    : order.created_at
                    ? format(new Date(order.created_at), 'MMM d, yyyy')
                    : '—'}
                </TableCell>
                <TableCell>
                  <MedicationStatusBadge status={order.status} />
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
