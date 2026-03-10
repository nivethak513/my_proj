'use client';

import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  InputAdornment,
  Grid,
  Skeleton,
  List,
  ListItem,
  ListItemText,
  alpha,
} from '@mui/material';
import {
  Search as SearchIcon,
  People as PeopleIcon,
  LocalHospital as VisitsIcon,
  Queue as QueueIcon,
  Science as LabIcon,
  Receipt as ReceiptIcon,
} from '@mui/icons-material';
import { PageHeader } from '@/components/layout';
import { useDashboardStats, useRecentActivity } from '@/hooks/useDashboard';
import { usePatients } from '@/hooks/usePatients';
import { useAppointments } from '@/modules/appointments/appointments.hooks';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';

const statIcons = [
  { Icon: PeopleIcon, color: '#1976D2' },
  { Icon: VisitsIcon, color: '#00897B' },
  { Icon: QueueIcon, color: '#7B1FA2' },
  { Icon: LabIcon, color: '#F57C00' },
  { Icon: ReceiptIcon, color: '#D32F2F' },
];

const StatCard = ({
  title,
  value,
  loading,
  iconColor,
  icon: Icon,
}: {
  title: string;
  value: number;
  loading?: boolean;
  iconColor: string;
  icon: React.ElementType;
}) => (
  <Card
    sx={{
      height: '100%',
      transition: 'all 0.2s ease',
      '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 8px 24px rgba(0,0,0,0.1)' },
    }}
  >
    <CardContent sx={{ p: 2.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
        <Typography variant="body2" color="text.secondary" fontWeight={500}>
          {title}
        </Typography>
        <Box sx={{ p: 2, borderRadius: 2, bgcolor: alpha(iconColor, 0.1) }}>
          <Icon sx={{ fontSize: 24, color: iconColor }} />
        </Box>
      </Box>
      {loading ? (
        <Skeleton variant="text" width={60} height={40} />
      ) : (
        <Typography variant="h4" fontWeight={700} sx={{ color: 'text.primary' }}>
          {value}
        </Typography>
      )}
    </CardContent>
  </Card>
);

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useDashboardStats();
  const { data: activity, isLoading: activityLoading } = useRecentActivity();
  const { data: patients = [] } = usePatients();
  const { data: appointments = [] } = useAppointments();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const handleSearch = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (search.trim()) router.push(`/patients?q=${encodeURIComponent(search.trim())}`);
    },
    [search, router]
  );

  const recentPatients = patients.slice(0, 5);
  const upcomingAppointments = appointments
    .filter((a) => a.status === 'scheduled' || a.status === 'ordered')
    .slice(0, 5);

  const statData = [
    { title: 'Total Patients', value: stats?.total_patients ?? 0 },
    { title: 'Active Visits', value: stats?.active_visits ?? 0 },
    { title: 'Queue Tokens', value: stats?.queue_tokens ?? 0 },
    { title: 'Lab Orders', value: stats?.lab_orders ?? 0 },
    { title: 'Pending Bills', value: stats?.pending_bills ?? 0 },
  ];

  return (
    <Box>
      <PageHeader title="Dashboard" breadcrumbs={[{ label: 'Dashboard' }]} />
      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ py: 2 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Quick Search
          </Typography>
          <Box component="form" onSubmit={handleSearch}>
            <TextField
              placeholder="Search patients by name or MRN..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              size="medium"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
              sx={{ maxWidth: 480 }}
            />
          </Box>
        </CardContent>
      </Card>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statData.map((stat, i) => (
          <Grid item xs={12} sm={6} md={4} lg={2} key={stat.title}>
            <StatCard
              title={stat.title}
              value={stat.value}
              loading={statsLoading}
              iconColor={statIcons[i]?.color ?? '#1976D2'}
              icon={statIcons[i]?.Icon ?? PeopleIcon}
            />
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PeopleIcon /> Recent Patients
              </Typography>
              {recentPatients.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No patients yet
                </Typography>
              ) : (
                <List disablePadding>
                  {recentPatients.map((p) => (
                    <ListItem
                      key={p.id}
                      component={Link}
                      href={`/patients/${p.id}`}
                      sx={{
                        textDecoration: 'none',
                        color: 'inherit',
                        borderRadius: 1,
                        py: 1.25,
                        '&:hover': { bgcolor: 'action.hover' },
                      }}
                    >
                      <ListItemText
                        primary={p.name}
                        secondary={`MRN: ${p.mrn}`}
                        primaryTypographyProps={{ fontWeight: 500 }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <VisitsIcon /> Upcoming Appointments
              </Typography>
              {upcomingAppointments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No upcoming appointments
                </Typography>
              ) : (
                <List disablePadding>
                  {upcomingAppointments.map((a) => (
                    <ListItem key={a.id} sx={{ py: 1.25 }}>
                      <ListItemText
                        primary={a.patient_name}
                        secondary={`${a.doctor ?? '—'} • ${a.appointment_date ?? ''}`}
                        primaryTypographyProps={{ fontWeight: 500 }}
                        secondaryTypographyProps={{ fontSize: '0.8125rem' }}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" fontWeight={600} gutterBottom>
                Recent Activity
              </Typography>
              {activityLoading ? (
                <Skeleton variant="rectangular" height={120} sx={{ borderRadius: 1 }} />
              ) : activity?.length ? (
                <List disablePadding>
                  {activity.slice(0, 5).map((a) => (
                    <ListItem key={a.id} sx={{ py: 0.75 }}>
                      <ListItemText
                        primary={a.action}
                        secondary={a.user_email}
                        primaryTypographyProps={{ fontSize: '0.875rem' }}
                        secondaryTypographyProps={{ fontSize: '0.75rem' }}
                      />
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No recent activity
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
