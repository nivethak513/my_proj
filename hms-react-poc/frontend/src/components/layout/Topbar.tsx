'use client';

import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Avatar,
  Chip,
  Menu,
  MenuItem,
  Badge,
  Breadcrumbs,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  Logout as LogoutIcon,
  NavigateNext as NavigateNextIcon,
} from '@mui/icons-material';
import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useBreadcrumb } from '@/contexts/BreadcrumbContext';

interface TopbarProps {
  onMenuClick?: () => void;
  title?: string;
}

export function Topbar({ onMenuClick, title }: TopbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { items: breadcrumbItems } = useBreadcrumb();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [notifAnchor, setNotifAnchor] = useState<null | HTMLElement>(null);

  const handleLogout = () => {
    setAnchorEl(null);
    logout();
    router.push('/login');
  };

  const displayName = user?.display_name || user?.name || 'User';
  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        backgroundColor: 'background.paper',
        color: 'text.primary',
        borderBottom: '1px solid',
        borderColor: 'divider',
        zIndex: (theme) => theme.zIndex.drawer + 1,
      }}
    >
      <Toolbar sx={{ gap: 2, minHeight: { xs: 56, sm: 64 } }}>
        {onMenuClick && (
          <IconButton
            edge="start"
            color="inherit"
            onClick={onMenuClick}
            aria-label="Toggle menu"
            sx={{
              '&:hover': { backgroundColor: 'action.hover' },
            }}
          >
            <MenuIcon />
          </IconButton>
        )}
        <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {breadcrumbItems.length > 0 ? (
            <Breadcrumbs
              separator={<NavigateNextIcon fontSize="small" sx={{ color: 'text.disabled' }} />}
              sx={{ '& .MuiBreadcrumbs-ol': { flexWrap: 'nowrap' } }}
            >
              {breadcrumbItems.map((item, i) =>
                item.href && i < breadcrumbItems.length - 1 ? (
                  <Link
                    key={i}
                    href={item.href}
                    style={{
                      color: 'inherit',
                      textDecoration: 'none',
                      fontSize: '0.875rem',
                    }}
                  >
                    <Typography variant="body2" color="text.secondary" sx={{ '&:hover': { color: 'primary.main' } }}>
                      {item.label}
                    </Typography>
                  </Link>
                ) : (
                  <Typography key={i} variant="body2" fontWeight={500} color="text.primary">
                    {item.label}
                  </Typography>
                )
              )}
            </Breadcrumbs>
          ) : null}
          {title && (
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: '1.125rem' }}>
              {title}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton
            color="inherit"
            onClick={(e) => setNotifAnchor(e.currentTarget)}
            aria-label="Notifications"
            sx={{ '&:hover': { backgroundColor: 'action.hover' } }}
          >
            <Badge badgeContent={0} color="error" variant="dot">
              <NotificationsIcon />
            </Badge>
          </IconButton>
          <Menu
            anchorEl={notifAnchor}
            open={Boolean(notifAnchor)}
            onClose={() => setNotifAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            <MenuItem disabled>No new notifications</MenuItem>
          </Menu>
          <Chip
            label={user?.role ?? 'User'}
            size="small"
            sx={{
              textTransform: 'capitalize',
              fontWeight: 500,
              backgroundColor: 'primary.main',
              color: 'primary.contrastText',
            }}
          />
          <IconButton
            onClick={(e) => setAnchorEl(e.currentTarget)}
            sx={{ p: 0.5 }}
            aria-label="Account menu"
          >
            <Avatar
              sx={{
                width: 36,
                height: 36,
                bgcolor: 'secondary.main',
                fontSize: '0.875rem',
              }}
              src={user?.avatar_url ?? undefined}
            >
              {initials}
            </Avatar>
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={() => setAnchorEl(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { mt: 1.5, minWidth: 200 } }}
          >
            <MenuItem disabled>
              <Typography variant="body2" color="text.secondary">
                {user?.email}
              </Typography>
            </MenuItem>
            <MenuItem onClick={handleLogout} sx={{ gap: 1 }}>
              <LogoutIcon sx={{ fontSize: 20 }} />
              Logout
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
