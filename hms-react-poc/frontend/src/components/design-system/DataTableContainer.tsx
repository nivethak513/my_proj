'use client';

import { TableContainer, Paper } from '@mui/material';

interface DataTableContainerProps {
  children: React.ReactNode;
}

export function DataTableContainer({ children }: DataTableContainerProps) {
  return (
    <TableContainer
      component={Paper}
      elevation={0}
      sx={{
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        '& .MuiTableHead-root .MuiTableRow-root': {
          '& .MuiTableCell-head': {
            position: 'sticky',
            top: 0,
            zIndex: 1,
            backgroundColor: 'background.paper',
            borderBottom: '2px solid',
            borderColor: 'divider',
          },
        },
      }}
    >
      {children}
    </TableContainer>
  );
}
