'use client';

import { useState, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  LinearProgress,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { CloudUpload as UploadIcon } from '@mui/icons-material';
import { Breadcrumbs } from '@/components/layout';
import { StatusBadge } from '@/components/design-system';
import { useLabOrders } from '@/hooks/useLab';

const LAB_STATUSES = ['ordered', 'sample_collected', 'processing', 'preliminary', 'verified', 'final', 'cancelled'];

export default function LabUploadPage() {
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: orders = [], isLoading } = useLabOrders();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const files = e.dataTransfer?.files;
    if (files?.length) simulateUpload(files[0]);
  }, []);

  const simulateUpload = (file: File) => {
    setUploading(true);
    setError(null);
    setUploadProgress(0);
    const interval = setInterval(() => {
      setUploadProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setUploading(false);
          return 100;
        }
        return p + 10;
      });
    }, 200);
  };

  return (
    <Box>
      <Breadcrumbs items={[{ label: 'Lab', href: '/lab' }]} />
      <Typography variant="h4" fontWeight={600} sx={{ mb: 3 }}>
        Lab Reports
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Upload Lab Report
          </Typography>
          <Box
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            sx={{
              border: '2px dashed',
              borderColor: dragActive ? 'primary.main' : 'divider',
              borderRadius: 2,
              p: 4,
              textAlign: 'center',
              bgcolor: dragActive ? 'action.hover' : 'transparent',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <UploadIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
            <Typography variant="body1" gutterBottom>
              Drag & drop PDF or click to browse
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Supported: PDF (max 10MB)
            </Typography>
            <input type="file" accept=".pdf" style={{ display: 'none' }} />
          </Box>
          {uploading && (
            <Box sx={{ mt: 2 }}>
              <LinearProgress variant="determinate" value={uploadProgress} sx={{ height: 8, borderRadius: 1 }} />
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Uploading... {uploadProgress}%
              </Typography>
            </Box>
          )}
          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Recent Lab Orders
          </Typography>
          {isLoading ? (
            <Typography>Loading...</Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Order #</TableCell>
                    <TableCell>Patient</TableCell>
                    <TableCell>Test</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>
                      <FormControl size="small" sx={{ minWidth: 140 }}>
                        <InputLabel>Update Status</InputLabel>
                        <Select label="Update Status" value="">
                          {LAB_STATUSES.map((s) => (
                            <MenuItem key={s} value={s}>
                              {s}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {orders.slice(0, 10).map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>{o.order_number}</TableCell>
                      <TableCell>{o.patient_name ?? '—'}</TableCell>
                      <TableCell>{o.test_name}</TableCell>
                      <TableCell><StatusBadge status={o.status} /></TableCell>
                      <TableCell>—</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
