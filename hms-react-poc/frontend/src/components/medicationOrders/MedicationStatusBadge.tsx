'use client';

import { Chip } from '@mui/material';

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  pending: { label: 'Pending', bg: '#FEF3C7', text: '#B45309' },
  draft: { label: 'Pending', bg: '#FEF3C7', text: '#B45309' },
  ordered: { label: 'Pending', bg: '#FEF3C7', text: '#B45309' },
  held: { label: 'Pending', bg: '#FEF3C7', text: '#B45309' },
  active: { label: 'Active', bg: '#DBEAFE', text: '#1D4ED8' },
  verified: { label: 'Active', bg: '#DBEAFE', text: '#1D4ED8' },
  dispensed: { label: 'Active', bg: '#DBEAFE', text: '#1D4ED8' },
  administered: { label: 'Active', bg: '#DBEAFE', text: '#1D4ED8' },
  completed: { label: 'Completed', bg: '#D1FAE5', text: '#047857' },
  cancelled: { label: 'Cancelled', bg: '#FEE2E2', text: '#991B1B' },
  discontinued: { label: 'Cancelled', bg: '#FEE2E2', text: '#991B1B' },
};

interface MedicationStatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

export function MedicationStatusBadge({ status, size = 'small' }: MedicationStatusBadgeProps) {
  const normalized = status?.toLowerCase().replace(/\s/g, '_');
  const config = STATUS_CONFIG[normalized] ?? { label: status, bg: '#F1F5F9', text: '#64748B' };

  return (
    <Chip
      label={config.label}
      size={size}
      sx={{
        backgroundColor: config.bg,
        color: config.text,
        fontWeight: 500,
        fontSize: size === 'small' ? '0.75rem' : '0.8125rem',
      }}
    />
  );
}
