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
} from '@mui/material';
import { Add as AddIcon } from '@mui/icons-material';
import { MedicationStatusBadge } from '@/components/medicationOrders';
import { useMedicationOrdersByPatient } from '@/modules/medicationOrders/medicationOrders.hooks';
import { useRole } from '@/hooks/useRole';
import { format } from 'date-fns';
import { useState } from 'react';
import { CreateMedicationOrderModal } from '@/components/medicationOrders';

export function PatientMedicationOrdersTab({ patientId }: { patientId: string }) {
  const { data: orders = [], isLoading } = useMedicationOrdersByPatient(patientId);
  const { isDoctor, isAdmin } = useRole();
  const canCreate = isDoctor || isAdmin;
  const [createModalOpen, setCreateModalOpen] = useState(false);

  if (isLoading) return <Typography>Loading...</Typography>;
  if (orders.length === 0 && !canCreate) {
    return <Typography color="text.secondary">No medication orders</Typography>;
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
          Create Medication Order
        </Button>
      )}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Medication</TableCell>
              <TableCell>Order Date</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} align="center" sx={{ py: 4 }}>
                  <Typography color="text.secondary">No medication orders for this patient</Typography>
                </TableCell>
              </TableRow>
            ) : (
              orders.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{o.medication}</TableCell>
                  <TableCell>
                    {o.ordered_at
                      ? format(new Date(o.ordered_at), 'MMM d, yyyy')
                      : o.created_at
                      ? format(new Date(o.created_at), 'MMM d, yyyy')
                      : '—'}
                  </TableCell>
                  <TableCell>
                    <MedicationStatusBadge status={o.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <CreateMedicationOrderModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => setCreateModalOpen(false)}
        initialPatientId={patientId}
      />
    </Box>
  );
}
