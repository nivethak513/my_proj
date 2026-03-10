'use client';

import { useState } from 'react';
import { Box } from '@mui/material';
import { Sidebar, Topbar, ProtectedRoute, DRAWER_WIDTH, DRAWER_WIDTH_COLLAPSED } from '@/components/layout';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarWidth = sidebarOpen ? DRAWER_WIDTH : DRAWER_WIDTH_COLLAPSED;

  return (
    <ProtectedRoute>
      <Topbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: '64px',
          ml: `${sidebarWidth}px`,
          minWidth: 0,
          transition: (theme) => theme.transitions.create('margin', { duration: 300 }),
          overflowX: 'hidden',
          minHeight: 'calc(100vh - 64px)',
          backgroundColor: 'background.default',
        }}
      >
        {children}
      </Box>
    </ProtectedRoute>
  );
}
