'use client';

import { use } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Tabs,
  Tab,
  Button,
  Skeleton,
  Grid,
} from '@mui/material';
import {
  Edit as EditIcon,
  Person as PersonIcon,
  EventNote as VisitsIcon,
  Favorite as VitalsIcon,
  Assignment as DiagnosesIcon,
  Science as LabIcon,
  Medication as MedicationIcon,
  EventAvailable as AppointmentsIcon,
  Description as DocumentsIcon,
  Timeline as TimelineIcon,
} from '@mui/icons-material';
import { PageHeader } from '@/components/layout';
import { StatusBadge, CriticalAlertBanner } from '@/components/design-system';
import { usePatient } from '@/hooks/usePatients';
import { useAllergiesByPatient } from '@/hooks/useClinical';
import { useRole } from '@/hooks/useRole';
import { PatientOverviewTab } from './tabs/OverviewTab';
import { PatientEncountersTab } from './tabs/EncountersTab';
import { PatientVitalsTab } from './tabs/VitalsTab';
import { PatientDiagnosesTab } from './tabs/DiagnosesTab';
import { PatientLabReportsTab } from './tabs/LabReportsTab';
import { PatientMedicationOrdersTab } from './tabs/MedicationOrdersTab';
import { PatientAppointmentsTab } from './tabs/AppointmentsTab';
import { PatientDocumentsTab } from './tabs/DocumentsTab';
import { PatientTimelineTab } from './tabs/TimelineTab';
import { useState, Suspense } from 'react';

interface TabPanelProps {
  children: React.ReactNode;
  value: number;
  index: number;
}

function TabPanel({ children, value, index }: TabPanelProps) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}

const tabConfig = [
  { label: 'Overview', icon: <PersonIcon /> },
  { label: 'Visits', icon: <VisitsIcon /> },
  { label: 'Vitals', icon: <VitalsIcon /> },
  { label: 'Diagnoses', icon: <DiagnosesIcon /> },
  { label: 'Lab Reports', icon: <LabIcon /> },
  { label: 'Medication Orders', icon: <MedicationIcon /> },
  { label: 'Appointments', icon: <AppointmentsIcon /> },
  { label: 'Documents', icon: <DocumentsIcon /> },
  { label: 'Timeline', icon: <TimelineIcon /> },
];

export default function PatientProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [tab, setTab] = useState(0);
  const { data: patient, isLoading } = usePatient(id);
  const { data: allergies = [] } = useAllergiesByPatient(id);
  const { canEditPatientDemographics } = useRole();

  const criticalAllergies = allergies.filter((a) => a.severity === 'life_threatening' || a.severity === 'severe');

  if (isLoading || !patient) {
    return (
      <Box>
        <Skeleton variant="rectangular" height={200} sx={{ mb: 2, borderRadius: 2 }} />
        <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 2 }} />
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        title="Patient Profile"
        breadcrumbs={[
          { label: 'Patients', href: '/patients' },
          { label: patient.name, href: `/patients/${id}` },
        ]}
      />

      {criticalAllergies.length > 0 && (
        <Box sx={{ mb: 2 }}>
        <CriticalAlertBanner title="Allergy Alert">
          {criticalAllergies.map((a) => (
            <Box key={a.id} component="span" sx={{ display: 'block' }}>
              <strong>{a.allergen}</strong> — {a.reaction || a.severity}
            </Box>
          ))}
        </CriticalAlertBanner>
      </Box>
      )}

      <Grid container spacing={3} sx={{ mt: 1 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                <Typography variant="h6" fontWeight={600}>
                  Demographics
                </Typography>
                {canEditPatientDemographics && (
                  <Button size="small" startIcon={<EditIcon />} variant="outlined">
                    Edit
                  </Button>
                )}
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                  MRN: {patient.mrn}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  DOB: {patient.date_of_birth ?? '—'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Gender: {patient.gender ?? '—'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Phone: {patient.phone ?? '—'}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Email: {patient.email ?? '—'}
                </Typography>
              </Box>
              <Box sx={{ mt: 2 }}>
                <StatusBadge status={patient.status} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={8}>
          <Card>
            <Tabs
              value={tab}
              onChange={(_, v) => setTab(v)}
              sx={{
                borderBottom: 1,
                borderColor: 'divider',
                '& .MuiTab-root': { minHeight: 48 },
              }}
            >
              {tabConfig.map((t, i) => (
                <Tab key={t.label} icon={t.icon} iconPosition="start" label={t.label} />
              ))}
            </Tabs>
            <CardContent>
              <Suspense fallback={<Skeleton variant="rectangular" height={200} sx={{ borderRadius: 1 }} />}>
                <TabPanel value={tab} index={0}>
                  <PatientOverviewTab patientId={id} mrn={patient.mrn} />
                </TabPanel>
                <TabPanel value={tab} index={1}>
                  <PatientEncountersTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={2}>
                  <PatientVitalsTab mrn={patient.mrn} />
                </TabPanel>
                <TabPanel value={tab} index={3}>
                  <PatientDiagnosesTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={4}>
                  <PatientLabReportsTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={5}>
                  <PatientMedicationOrdersTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={6}>
                  <PatientAppointmentsTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={7}>
                  <PatientDocumentsTab patientId={id} />
                </TabPanel>
                <TabPanel value={tab} index={8}>
                  <PatientTimelineTab patientId={id} mrn={patient.mrn} />
                </TabPanel>
              </Suspense>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
