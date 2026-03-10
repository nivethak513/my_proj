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
import { useCreateAppointment } from '@/modules/appointments/appointments.hooks';
import { APPOINTMENT_STATUSES } from '@/modules/appointments/appointments.types';
import type { AppointmentCreate } from '@/modules/appointments/appointments.types';

const schema = z.object({
  patient_id: z.string().min(1, 'Please select a patient from the list'),
  patient_name: z.string().min(1, 'Patient is required'),
  doctor: z.string().min(1, 'Doctor is required'),
  appointment_date: z.string().min(1, 'Appointment date is required'),
  appointment_time: z.string().min(1, 'Appointment time is required'),
  status: z.enum(['scheduled', 'completed', 'cancelled', 'no_show', 'blocked']),
});

type FormData = z.infer<typeof schema>;

interface CreateAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  /** Pre-select patient when opening from patient profile */
  initialPatientId?: string;
  /** Doctor options for dropdown (e.g. from existing appointments) */
  doctorOptions?: string[];
}

export function CreateAppointmentModal({
  open,
  onClose,
  onSuccess,
  initialPatientId,
  doctorOptions = [],
}: CreateAppointmentModalProps) {
  const { data: patients = [] } = usePatients();
  const createMutation = useCreateAppointment();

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
      doctor: '',
      appointment_date: new Date().toISOString().split('T')[0],
      appointment_time: '09:00',
      status: 'scheduled',
      patient_name: '',
      patient_id: '',
    },
  });

  const patientId = watch('patient_id');

  useEffect(() => {
    if (open) {
      const patient = initialPatientId ? patients.find((p) => p.id === initialPatientId) : null;
      reset({
        doctor: '',
        appointment_date: new Date().toISOString().split('T')[0],
        appointment_time: '09:00',
        status: 'scheduled',
        patient_name: patient?.name ?? '',
        patient_id: patient?.id ?? '',
      });
    }
  }, [open, reset, initialPatientId, patients]);

  const onSubmit = async (data: FormData) => {
    const payload: AppointmentCreate = {
      patient_id: data.patient_id || undefined,
      patient_name: data.patient_name,
      doctor: data.doctor,
      appointment_date: data.appointment_date,
      appointment_time: data.appointment_time,
      status: data.status,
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
      <DialogTitle>Create Appointment</DialogTitle>
      <form onSubmit={handleSubmit(onSubmit)}>
        <DialogContent>
          {createMutation.isError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {createMutation.error instanceof Error
                ? createMutation.error.message
                : 'Failed to create appointment'}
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
                } else {
                  setValue('patient_id', '');
                  setValue('patient_name', '');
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
            <Controller
              name="doctor"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  freeSolo
                  options={doctorOptions}
                  inputValue={field.value}
                  onInputChange={(_, value) => field.onChange(value)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Doctor"
                      error={!!errors.doctor}
                      helperText={errors.doctor?.message}
                      required
                    />
                  )}
                />
              )}
            />
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                {...register('appointment_date')}
                label="Appointment Date"
                type="date"
                required
                error={!!errors.appointment_date}
                helperText={errors.appointment_date?.message}
                InputLabelProps={{ shrink: true }}
                sx={{ flex: 1 }}
              />
              <TextField
                {...register('appointment_time')}
                label="Time"
                type="time"
                required
                error={!!errors.appointment_time}
                helperText={errors.appointment_time?.message}
                InputLabelProps={{ shrink: true }}
                sx={{ flex: 1 }}
              />
            </Box>
            <FormControl required error={!!errors.status}>
              <InputLabel>Status</InputLabel>
              <Controller
                name="status"
                control={control}
                defaultValue="scheduled"
                render={({ field }) => (
                  <Select {...field} label="Status">
                    {APPOINTMENT_STATUSES.map((s) => (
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
