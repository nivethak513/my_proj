'use client';

import { useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Autocomplete,
  Box,
  CircularProgress,
  Alert,
} from '@mui/material';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePatients } from '@/hooks/usePatients';
import { useCreateMedicationOrder } from '@/modules/medicationOrders/medicationOrders.hooks';
import { MEDICATION_ORDER_STATUSES } from '@/modules/medicationOrders/medicationOrders.types';
import type { MedicationOrderCreate } from '@/modules/medicationOrders/medicationOrders.types';

const schema = z.object({
  patient_id: z.string().min(1, 'Please select a patient from the list'),
  patient_name: z.string().min(1, 'Patient is required'),
  mrn: z.string().optional(),
  medication: z.string().min(1, 'Medication name is required'),
  order_date: z.string().min(1, 'Order date is required'),
  status: z.enum(['draft', 'ordered', 'verified', 'dispensed', 'administered', 'completed', 'discontinued', 'held']),
});

type FormData = z.infer<typeof schema>;

interface CreateMedicationOrderModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  /** Pre-select patient when opening from patient profile */
  initialPatientId?: string;
}

function generateOrderNumber(): string {
  return `MO-${Date.now()}`;
}

export function CreateMedicationOrderModal({ open, onClose, onSuccess, initialPatientId }: CreateMedicationOrderModalProps) {
  const { data: patients = [] } = usePatients();
  const createMutation = useCreateMedicationOrder();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      medication: '',
      order_date: new Date().toISOString().split('T')[0],
      status: 'draft',
      patient_name: '',
      patient_id: '',
      mrn: '',
    },
  });

  const patientId = watch('patient_id');

  useEffect(() => {
    if (open) {
      const patient = initialPatientId ? patients.find((p) => p.id === initialPatientId) : null;
      reset({
        medication: '',
        order_date: new Date().toISOString().split('T')[0],
        status: 'draft',
        patient_name: patient?.name ?? '',
        patient_id: patient?.id ?? '',
        mrn: patient?.mrn ?? '',
      });
    }
  }, [open, reset, initialPatientId, patients]);

  const onSubmit = async (data: FormData) => {
    const payload: MedicationOrderCreate = {
      order_number: generateOrderNumber(),
      patient_id: data.patient_id || undefined,
      patient_name: data.patient_name,
      mrn: data.mrn || undefined,
      medication: data.medication,
      status: data.status,
      ordered_at: data.order_date ? new Date(data.order_date).toISOString() : undefined,
    };
    try {
      await createMutation.mutateAsync(payload);
      onSuccess?.();
      onClose();
    } catch {
      // Error handled by mutation
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Create Medication Order</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          {createMutation.isError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {createMutation.error instanceof Error
                ? createMutation.error.message
                : 'Failed to create medication order'}
            </Alert>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <Autocomplete
              options={patients}
              getOptionLabel={(p) => `${p.name} (${p.mrn})`}
              value={patients.find((p) => p.id === patientId) ?? null}
              disabled={!!initialPatientId}
              onChange={(_, value) => {
                if (value) {
                  setValue('patient_id', value.id);
                  setValue('patient_name', value.name);
                  setValue('mrn', value.mrn ?? '');
                } else {
                  setValue('patient_id', '');
                  setValue('patient_name', '');
                  setValue('mrn', '');
                }
              }}
              onInputChange={(_, value) => {
                if (!patientId) setValue('patient_name', value);
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Patient"
                  error={!!errors.patient_name}
                  helperText={errors.patient_name?.message}
                  required
                />
              )}
            />
            <TextField
              {...register('medication')}
              label="Medication Name"
              required
              error={!!errors.medication}
              helperText={errors.medication?.message}
            />
            <TextField
              {...register('order_date')}
              label="Order Date"
              type="date"
              required
              error={!!errors.order_date}
              helperText={errors.order_date?.message}
              InputLabelProps={{ shrink: true }}
            />
            <FormControl required error={!!errors.status}>
              <InputLabel>Status</InputLabel>
              <Controller
                name="status"
                control={control}
                defaultValue="draft"
                render={({ field }) => (
                  <Select {...field} label="Status">
                    {MEDICATION_ORDER_STATUSES.map((s) => (
                      <MenuItem key={s} value={s}>
                        {s.replace('_', ' ')}
                      </MenuItem>
                    ))}
                  </Select>
                )}
              />
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? <CircularProgress size={24} /> : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
