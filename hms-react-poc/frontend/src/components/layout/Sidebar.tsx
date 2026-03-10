'use client';

import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Box,
  useTheme,
  alpha,
  IconButton,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  EventNote as EncountersIcon,
  CalendarMonth as VisitsIcon,
  EventAvailable as AppointmentsIcon,
  Medication as MedicationIcon,
  Science as LabIcon,
  AdminPanelSettings as AdminIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from '@mui/icons-material';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRole } from '@/hooks/useRole';

const DRAWER_WIDTH = 260;
const DRAWER_WIDTH_COLLAPSED = 72;

interface SidebarProps {
  open: boolean;
  onToggle?: () => void;
}

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
  { path: '/patients', label: 'Patients', icon: <PeopleIcon /> },
  { path: '/visits', label: 'Visits', icon: <VisitsIcon /> },
  { path: '/appointments', label: 'Appointments', icon: <AppointmentsIcon /> },
  { path: '/medication-orders', label: 'Medication Orders', icon: <MedicationIcon /> },
  { path: '/encounters', label: 'Encounters', icon: <EncountersIcon />, roles: ['doctor', 'nurse'] },
  { path: '/lab', label: 'Lab', icon: <LabIcon />, roles: ['lab_technician', 'doctor', 'admin'] },
  { path: '/admin', label: 'Admin', icon: <AdminIcon />, roles: ['admin'] },
];

export function Sidebar({ open, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const theme = useTheme();
  const { hasRole } = useRole();

  const filteredItems = navItems.filter((item) => {
    if (!item.roles) return true;
    return item.roles.some((r) => hasRole(r));
  });

  const width = open ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED;

  return (
    <Drawer
      variant="permanent"
      sx={{
        width,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width,
          boxSizing: 'border-box',
          transition: theme.transitions.create(['width', 'box-shadow'], {
            easing: theme.transitions.easing.easeInOut,
            duration: theme.transitions.duration.standard,
          }),
          overflowX: 'hidden',
          borderRight: `1px solid ${theme.palette.divider}`,
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto', py: 1, px: 0.5 }}>
        <List disablePadding>
          {filteredItems.map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
            return (
              <ListItemButton
                key={item.path}
                component={Link}
                href={item.path}
                selected={isActive}
                sx={{
                  mx: 1,
                  borderRadius: 2,
                  mb: 0.5,
                  py: 1.25,
                  transition: 'all 0.2s ease',
                  '&:hover': {
                    backgroundColor: isActive ? undefined : alpha(theme.palette.primary.main, 0.08),
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                  },
                  '&.Mui-selected': {
                    backgroundColor: alpha(theme.palette.primary.main, 0.12),
                    color: 'primary.main',
                    '& .MuiListItemIcon-root': { color: 'primary.main' },
                    '&:hover': {
                      backgroundColor: alpha(theme.palette.primary.main, 0.18),
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40, color: isActive ? 'primary.main' : 'text.secondary' }}>
                  {item.icon}
                </ListItemIcon>
                {open && (
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: '0.9375rem', fontWeight: 500 }}
                  />
                )}
              </ListItemButton>
            );
          })}
        </List>
        {onToggle && (
          <Box sx={{ px: 1, py: 2, display: 'flex', justifyContent: open ? 'flex-end' : 'center' }}>
            <IconButton
              onClick={onToggle}
              size="small"
              sx={{
                bgcolor: 'action.hover',
                '&:hover': { bgcolor: 'action.selected' },
              }}
              aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
            >
              {open ? <ChevronLeftIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}
            </IconButton>
          </Box>
        )}
      </Box>
    </Drawer>
  );
}

export { DRAWER_WIDTH, DRAWER_WIDTH_COLLAPSED };
