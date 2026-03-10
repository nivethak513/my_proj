'use client';

import { useMemo, useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  InputAdornment,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';
import { useClinicalNotesByMrn } from '@/hooks/useClinical';
import { useVisitsByPatient } from '@/hooks/useVisits';
import { useLabOrdersByPatient } from '@/hooks/useLab';
import { format } from 'date-fns';

type EventType = 'note' | 'visit' | 'lab' | 'vital';

interface TimelineEvent {
  id: string;
  type: EventType;
  timestamp: string;
  title: string;
  actor?: string;
  details?: string;
}

const EVENT_ICONS: Record<EventType, string> = {
  note: '📝',
  visit: '🏥',
  lab: '🔬',
  vital: '❤️',
};

export function Timeline({ patientId, mrn }: { patientId: string; mrn: string }) {
  const [filter, setFilter] = useState<EventType | 'all'>('all');
  const [search, setSearch] = useState('');

  const { data: notes = [] } = useClinicalNotesByMrn(mrn);
  const { data: visits = [] } = useVisitsByPatient(patientId);
  const { data: labOrders = [] } = useLabOrdersByPatient(patientId);

  const events = useMemo((): TimelineEvent[] => {
    const list: TimelineEvent[] = [];
    notes.forEach((n) =>
      list.push({
        id: `note-${n.id}`,
        type: 'note',
        timestamp: n.note_date ?? n.created_at,
        title: n.title,
        actor: n.author,
        details: n.content,
      })
    );
    visits.forEach((v) =>
      list.push({
        id: `visit-${v.id}`,
        type: 'visit',
        timestamp: v.visit_date ?? v.created_at,
        title: `Visit ${v.visit_number}`,
        actor: v.doctor,
        details: `${v.visit_type} • ${v.status}`,
      })
    );
    labOrders.forEach((o) =>
      list.push({
        id: `lab-${o.id}`,
        type: 'lab',
        timestamp: o.ordered_at ?? o.created_at,
        title: o.test_name,
        actor: o.ordered_by,
        details: o.status,
      })
    );
    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    return list;
  }, [notes, visits, labOrders]);

  const filtered = useMemo(() => {
    let result = events;
    if (filter !== 'all') result = result.filter((e) => e.type === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.actor?.toLowerCase().includes(q) ||
          e.details?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [events, filter, search]);

  return (
    <Box>
      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Filter events..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          sx={{ minWidth: 200 }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Type</InputLabel>
          <Select value={filter} label="Type" onChange={(e) => setFilter(e.target.value as EventType | 'all')}>
            <MenuItem value="all">All</MenuItem>
            <MenuItem value="note">Notes</MenuItem>
            <MenuItem value="visit">Visits</MenuItem>
            <MenuItem value="lab">Lab</MenuItem>
            <MenuItem value="vital">Vitals</MenuItem>
          </Select>
        </FormControl>
      </Box>

      <Box sx={{ position: 'relative' }}>
        <Box
          sx={{
            position: 'absolute',
            left: 16,
            top: 0,
            bottom: 0,
            width: 2,
            bgcolor: 'divider',
            borderRadius: 1,
          }}
        />
        {filtered.length === 0 ? (
          <Typography color="text.secondary" sx={{ pl: 6 }}>
            No events found
          </Typography>
        ) : (
          filtered.map((event, i) => (
            <TimelineItem key={event.id} event={event} isFirst={i === 0} isLast={i === filtered.length - 1} />
          ))
        )}
      </Box>
    </Box>
  );
}

function TimelineItem({
  event,
  isFirst,
  isLast,
}: {
  event: TimelineEvent;
  isFirst: boolean;
  isLast: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 2,
        mb: 2,
        position: 'relative',
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          bgcolor: 'background.paper',
          border: '2px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          zIndex: 1,
        }}
      >
        {EVENT_ICONS[event.type]}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box
          sx={{
            cursor: 'pointer',
            p: 1.5,
            borderRadius: 1,
            '&:hover': { bgcolor: 'action.hover' },
          }}
          onClick={() => setExpanded(!expanded)}
        >
          <Typography variant="subtitle2" fontWeight={600}>
            {event.title}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {format(new Date(event.timestamp), 'MMM d, yyyy HH:mm')}
            {event.actor && ` • ${event.actor}`}
          </Typography>
          {expanded && event.details && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              {event.details}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}
