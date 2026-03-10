'use client';

import { Chip } from '@mui/material';

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  scheduled: { label: 'Scheduled', bg: '#DBEAFE', text: '#1D4ED8' },
  confirmed: { label: 'Confirmed', bg: '#CCFBF1', text: '#0F766E' },
  completed: { label: 'Completed', bg: '#D1FAE5', text: '#047857' },
  cancelled: { label: 'Cancelled', bg: '#FEE2E2', text: '#991B1B' },
  no_show: { label: 'No-show', bg: '#E2E8F0', text: '#475569' },
  blocked: { label: 'Blocked', bg: '#E2E8F0', text: '#64748B' },
};

interface AppointmentStatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

export function AppointmentStatusBadge({ status, size = 'small' }: AppointmentStatusBadgeProps) {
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
