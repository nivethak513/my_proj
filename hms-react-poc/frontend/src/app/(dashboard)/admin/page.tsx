'use client';

import { Box, Typography, Card, CardContent } from '@mui/material';
import { Breadcrumbs } from '@/components/layout';
import { AccessRestricted } from '@/components/layout';
import { useRole } from '@/hooks/useRole';

export default function AdminPage() {
  const { canAccessAdmin } = useRole();

  if (!canAccessAdmin) {
    return <AccessRestricted />;
  }

  return (
    <Box>
      <Breadcrumbs items={[{ label: 'Admin' }]} />
      <Typography variant="h4" fontWeight={600} sx={{ mb: 3 }}>
        Administration
      </Typography>
      <Card>
        <CardContent>
          <Typography variant="body1" color="text.secondary">
            Admin panel: Users, RBAC, Settings, Audit logs. Configure via backend routes.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
}
