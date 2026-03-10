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
import { useCreateVisit } from '@/modules/visits/visits.hooks';
import { VISIT_TYPES, VISIT_STATUSES } from '@/modules/visits/visits.types';
import type { VisitCreate } from '@/modules/visits/visits.types';

const schema = z.object({
  patient_id: z.string().min(1, 'Please select a patient from the list'),
  patient_name: z.string().min(1, 'Patient is required'),
  mrn: z.string().optional(),
  visit_number: z.string().min(1, 'Visit number is required'),
  visit_type: z.enum(['opd', 'ipd', 'emergency', 'day_care']),
  status: z.enum(['open', 'in_progress', 'completed', 'closed', 'cancelled']),
  visit_date: z.string().min(1, 'Visit date is required'),
  doctor: z.string().min(1, 'Doctor is required'),
  department: z.string().min(1, 'Department is required'),
});

type FormData = z.infer<typeof schema>;

interface CreateVisitModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

function generateVisitNumber(): string {
  return `V-${Date.now()}`;
}

export function CreateVisitModal({ open, onClose, onSuccess }: CreateVisitModalProps) {
  const { data: patients = [] } = usePatients();
  const createMutation = useCreateVisit();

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
      visit_number: generateVisitNumber(),
      visit_type: 'opd',
      status: 'open',
      visit_date: new Date().toISOString().split('T')[0],
      patient_name: '',
      doctor: '',
      department: '',
    },
  });

  const patientName = watch('patient_name');
  const patientId = watch('patient_id');
  const mrn = watch('mrn');

  useEffect(() => {
    if (open) {
      reset({
        visit_number: generateVisitNumber(),
        visit_type: 'opd',
        status: 'open',
        visit_date: new Date().toISOString().split('T')[0],
        patient_name: '',
        patient_id: '',
        mrn: '',
        doctor: '',
        department: '',
      });
    }
  }, [open, reset]);

  const onSubmit = async (data: FormData) => {
    const payload: VisitCreate = {
      visit_number: data.visit_number,
      patient_id: data.patient_id || undefined,
      patient_name: data.patient_name,
      mrn: data.mrn || undefined,
      visit_type: data.visit_type,
      status: data.status,
      visit_date: data.visit_date,
      doctor: data.doctor,
      department: data.department,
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
      <DialogTitle>Create Visit</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          {createMutation.isError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {createMutation.error instanceof Error
                ? createMutation.error.message
                : 'Failed to create visit'}
            </Alert>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <Autocomplete
              options={patients}
              getOptionLabel={(p) => `${p.name} (${p.mrn})`}
              value={patients.find((p) => p.id === patientId) ?? null}
              onChange={(_, value) => {
                if (value) {
                  setValue('patient_id', value.id);
                  setValue('patient_name', value.name);
                  setValue('mrn', value.mrn);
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
              {...register('visit_date')}
              label="Visit Date"
              type="date"
              required
              error={!!errors.visit_date}
              helperText={errors.visit_date?.message}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              {...register('doctor')}
              label="Doctor"
              required
              error={!!errors.doctor}
              helperText={errors.doctor?.message}
            />
            <TextField
              {...register('department')}
              label="Department"
              required
              error={!!errors.department}
              helperText={errors.department?.message}
            />
            <FormControl required error={!!errors.status}>
              <InputLabel>Visit Status</InputLabel>
              <Controller
                name="status"
                control={control}
                defaultValue="open"
                render={({ field }) => (
                  <Select {...field} label="Visit Status">
                    {VISIT_STATUSES.map((s) => (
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
