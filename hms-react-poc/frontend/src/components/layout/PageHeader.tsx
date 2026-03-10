'use client';

import { useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import { Breadcrumbs } from './Breadcrumbs';
import type { BreadcrumbItem } from '@/contexts/BreadcrumbContext';
import { useBreadcrumb } from '@/contexts/BreadcrumbContext';

interface PageHeaderProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  actions?: React.ReactNode;
}

export function PageHeader({ title, breadcrumbs, actions }: PageHeaderProps) {
  const { setItems } = useBreadcrumb();

  useEffect(() => {
    setItems(breadcrumbs);
    return () => setItems([]);
  }, [breadcrumbs, setItems]);

  return (
    <Box sx={{ mb: 3, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Breadcrumbs items={breadcrumbs} />
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" fontWeight={600} sx={{ color: 'text.primary' }}>
          {title}
        </Typography>
        {actions}
      </Box>
    </Box>
  );
}
