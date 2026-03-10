'use client';

import { Box, Typography, Button } from '@mui/material';
import { useLabResultsByOrder } from '@/hooks/useLab';

interface PDFViewerProps {
  orderId: string | null;
  pdfUrl?: string;
}

export function PDFViewer({ orderId, pdfUrl }: PDFViewerProps) {
  const { data: results = [] } = useLabResultsByOrder(orderId);

  if (!orderId) return null;

  if (pdfUrl) {
    return (
      <Box sx={{ height: 600 }}>
        <iframe
          src={pdfUrl}
          title="Lab Report PDF"
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>
        Lab Results
      </Typography>
      {results.length === 0 ? (
        <Typography color="text.secondary">No results available. PDF viewer requires a file URL from the backend.</Typography>
      ) : (
        <Box
          component="table"
          sx={{
            width: '100%',
            borderCollapse: 'collapse',
            '& th, & td': { border: '1px solid', borderColor: 'divider', p: 1.5, textAlign: 'left' },
          }}
        >
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Value</th>
              <th>Unit</th>
              <th>Reference</th>
              <th>Interpretation</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.id}>
                <td>{r.parameter}</td>
                <td>{r.value}</td>
                <td>{r.unit}</td>
                <td>{r.reference_range}</td>
                <td>{r.interpretation ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      )}
      <Button variant="outlined" size="small" sx={{ mt: 2 }}>
        Download
      </Button>
    </Box>
  );
}
