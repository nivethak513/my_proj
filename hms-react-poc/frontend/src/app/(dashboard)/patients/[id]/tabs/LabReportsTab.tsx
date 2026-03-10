'use client';

import { useState } from 'react';
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
} from '@mui/material';
import { Download as DownloadIcon, Visibility as VisibilityIcon } from '@mui/icons-material';
import { StatusBadge } from '@/components/design-system';
import { useLabOrdersByPatient } from '@/hooks/useLab';
import { useRole } from '@/hooks/useRole';
import { format } from 'date-fns';
import dynamic from 'next/dynamic';

const PDFViewer = dynamic(() => import('@/components/lab/PDFViewer').then((m) => m.PDFViewer), {
  ssr: false,
  loading: () => <Box sx={{ p: 4, textAlign: 'center' }}>Loading PDF viewer...</Box>,
});

export function PatientLabReportsTab({ patientId }: { patientId: string }) {
  const { data: orders = [], isLoading } = useLabOrdersByPatient(patientId);
  const { canReviewLabReports } = useRole();
  const [viewingOrderId, setViewingOrderId] = useState<string | null>(null);

  if (isLoading) return <Typography>Loading...</Typography>;
  if (orders.length === 0) return <Typography color="text.secondary">No lab reports</Typography>;

  return (
    <Box>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Order #</TableCell>
              <TableCell>Test</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{o.order_number}</TableCell>
                <TableCell>{o.test_name}</TableCell>
                <TableCell>{o.ordered_at ? format(new Date(o.ordered_at), 'MMM d, yyyy') : '—'}</TableCell>
                <TableCell><StatusBadge status={o.status} /></TableCell>
                <TableCell align="right">
                  {canReviewLabReports && (
                    <>
                      <Button size="small" startIcon={<VisibilityIcon />} onClick={() => setViewingOrderId(o.id)}>
                        View
                      </Button>
                      <Button size="small" startIcon={<DownloadIcon />}>
                        Download
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!viewingOrderId} onClose={() => setViewingOrderId(null)} maxWidth="lg" fullWidth>
        <DialogTitle>Lab Report</DialogTitle>
        <DialogContent>
          <PDFViewer orderId={viewingOrderId} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}
