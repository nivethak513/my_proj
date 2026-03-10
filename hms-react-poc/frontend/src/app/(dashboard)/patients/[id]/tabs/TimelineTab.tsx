'use client';

import { Timeline } from '@/components/timeline/Timeline';
import { usePatient } from '@/hooks/usePatients';

export function PatientTimelineTab({ patientId, mrn }: { patientId: string; mrn: string }) {
  const { data: patient } = usePatient(patientId);
  return <Timeline patientId={patientId} mrn={mrn} />;
}
