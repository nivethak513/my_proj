'use client';

import MuiBreadcrumbs from '@mui/material/Breadcrumbs';
import Link from 'next/link';
import { Typography } from '@mui/material';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <MuiBreadcrumbs
      sx={{
        mb: 1,
        '& .MuiBreadcrumbs-separator': { mx: 0.5 },
      }}
    >
      {items.map((item, i) =>
        item.href && i < items.length - 1 ? (
          <Link
            key={i}
            href={item.href}
            style={{
              color: 'inherit',
              textDecoration: 'none',
              fontSize: '0.875rem',
            }}
          >
            {item.label}
          </Link>
        ) : (
          <Typography key={i} variant="body2" color="text.secondary">
            {item.label}
          </Typography>
        )
      )}
    </MuiBreadcrumbs>
  );
}
