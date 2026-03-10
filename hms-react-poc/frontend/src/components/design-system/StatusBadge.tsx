'use client';

import { Chip } from '@mui/material';
import { statusColors } from '@/theme';

type StatusKey = keyof typeof statusColors;

interface StatusBadgeProps {
  status: string;
  size?: 'small' | 'medium';
}

export function StatusBadge({ status, size = 'small' }: StatusBadgeProps) {
  const normalized = status?.toLowerCase().replace(/\s/g, '_') as StatusKey;
  const colors = statusColors[normalized] ?? { bg: '#F1F5F9', text: '#64748B' };

  return (
    <Chip
      label={status}
      size={size}
      sx={{
        backgroundColor: colors.bg,
        color: colors.text,
        fontWeight: 500,
        fontSize: size === 'small' ? '0.75rem' : '0.8125rem',
      }}
    />
  );
}
