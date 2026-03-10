'use client';

import { Chip } from '@mui/material';

const VISIT_STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  open: { label: 'Scheduled', bg: '#DBEAFE', text: '#1D4ED8' },
  scheduled: { label: 'Scheduled', bg: '#DBEAFE', text: '#1D4ED8' },
  in_progress: { label: 'In Progress', bg: '#FEF3C7', text: '#B45309' },
  completed: { label: 'Completed', bg: '#D1FAE5', text: '#047857' },
  closed: { label: 'Closed', bg: '#E2E8F0', text: '#475569' },
  cancelled: { label: 'Cancelled', bg: '#FEE2E2', text: '#991B1B' },
};

interface VisitStatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

export function VisitStatusBadge({ status, size = 'small' }: VisitStatusBadgeProps) {
  const normalized = status?.toLowerCase().replace(/\s/g, '_');
  const config = VISIT_STATUS_CONFIG[normalized] ?? { label: status, bg: '#F1F5F9', text: '#64748B' };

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
