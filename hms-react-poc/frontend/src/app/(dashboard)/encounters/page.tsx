'use client';

import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Stepper,
  Step,
  StepLabel,
  Button,
  Typography,
  TextField,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { Save as SaveIcon, ArrowBack, ArrowForward } from '@mui/icons-material';
import { Breadcrumbs } from '@/components/layout';
import { StatusBadge } from '@/components/design-system';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const steps = ['Chief Complaint', 'History', 'Examination', 'Assessment', 'Plan'];

const step1Schema = z.object({
  chief_complaint: z.string().min(1, 'Required'),
});

const step2Schema = z.object({
  history_present: z.string().optional(),
  history_past: z.string().optional(),
});

const step3Schema = z.object({
  examination: z.string().optional(),
});

const step4Schema = z.object({
  assessment: z.string().optional(),
});

const step5Schema = z.object({
  plan: z.string().optional(),
});

export default function EncounterWorkflowPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [encounterStatus, setEncounterStatus] = useState('draft');

  const handleNext = () => setActiveStep((s) => Math.min(s + 1, steps.length - 1));
  const handleBack = () => setActiveStep((s) => Math.max(s - 1, 0));

  return (
    <Box>
      <Breadcrumbs items={[{ label: 'Encounters', href: '/encounters' }]} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" fontWeight={600}>
          New Encounter
        </Typography>
        <StatusBadge status={encounterStatus} />
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={3}>
          <Card>
            <CardContent>
              <Stepper activeStep={activeStep} orientation="vertical">
                {steps.map((label, i) => (
                  <Step key={label} completed={i < activeStep}>
                    <StepLabel
                      StepIconProps={{
                        sx: {
                          '& .MuiStepIcon-root.Mui-active': { color: 'primary.main' },
                          '& .MuiStepIcon-root.Mui-completed': { color: 'success.main' },
                        },
                      }}
                    >
                      {label}
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={9}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                {steps[activeStep]}
              </Typography>

              {activeStep === 0 && (
                <EncounterStep1 onNext={handleNext} />
              )}
              {activeStep === 1 && (
                <EncounterStep2 onNext={handleNext} onBack={handleBack} />
              )}
              {activeStep === 2 && (
                <EncounterStep3 onNext={handleNext} onBack={handleBack} />
              )}
              {activeStep === 3 && (
                <EncounterStep4 onNext={handleNext} onBack={handleBack} />
              )}
              {activeStep === 4 && (
                <EncounterStep5 onBack={handleBack} />
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}

function EncounterStep1({ onNext }: { onNext: () => void }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues: { chief_complaint: '' },
  });

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <TextField
        {...register('chief_complaint')}
        label="Chief Complaint"
        multiline
        rows={3}
        fullWidth
        error={!!errors.chief_complaint}
        helperText={errors.chief_complaint?.message}
        sx={{ mb: 2 }}
      />
      <Button type="submit" variant="contained" endIcon={<ArrowForward />}>
        Next
      </Button>
    </form>
  );
}

function EncounterStep2({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(step2Schema),
    defaultValues: { history_present: '', history_past: '' },
  });

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <TextField
        {...register('history_present')}
        label="Present Illness"
        multiline
        rows={4}
        fullWidth
        sx={{ mb: 2 }}
      />
      <TextField
        {...register('history_past')}
        label="Past Medical History"
        multiline
        rows={3}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button onClick={onBack} startIcon={<ArrowBack />}>
          Back
        </Button>
        <Button type="submit" variant="contained" endIcon={<ArrowForward />}>
          Next
        </Button>
      </Box>
    </form>
  );
}

function EncounterStep3({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(step3Schema),
    defaultValues: { examination: '' },
  });

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <TextField
        {...register('examination')}
        label="Physical Examination"
        multiline
        rows={6}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button onClick={onBack} startIcon={<ArrowBack />}>
          Back
        </Button>
        <Button type="submit" variant="contained" endIcon={<ArrowForward />}>
          Next
        </Button>
      </Box>
    </form>
  );
}

function EncounterStep4({ onNext, onBack }: { onNext: () => void; onBack: () => void }) {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(step4Schema),
    defaultValues: { assessment: '' },
  });

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <TextField
        {...register('assessment')}
        label="Assessment / Diagnosis"
        multiline
        rows={4}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', gap: 2 }}>
        <Button onClick={onBack} startIcon={<ArrowBack />}>
          Back
        </Button>
        <Button type="submit" variant="contained" endIcon={<ArrowForward />}>
          Next
        </Button>
      </Box>
    </form>
  );
}

function EncounterStep5({ onBack }: { onBack: () => void }) {
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(step5Schema),
    defaultValues: { plan: '' },
  });

  const onSubmit = () => {
    // Save encounter
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <TextField
        {...register('plan')}
        label="Treatment Plan"
        multiline
        rows={5}
        fullWidth
        sx={{ mb: 2 }}
      />
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button onClick={onBack} startIcon={<ArrowBack />}>
          Back
        </Button>
        <Button variant="outlined" startIcon={<SaveIcon />}>
          Save Draft
        </Button>
        <Button type="submit" variant="contained">
          Complete Encounter
        </Button>
      </Box>
    </form>
  );
}
