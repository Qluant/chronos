import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { MessageSquare, Send } from 'lucide-react';
import { addEventNote } from '../../store/slices/eventSlice';
import { showToast } from '../../store/slices/uiSlice';
import { formatTime } from '../../utils/dateUtils';

function EventNotesFeed({ event }) {
  const dispatch = useDispatch();
  const [noteText, setNoteText] = useState('');
  const [sending, setSending] = useState(false);

  if (!event || event.isHoliday) {
    return null;
  }

  const notes = event.notes || [];

  const handleSendNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) {
      return;
    }
    setSending(true);
    const res = await dispatch(addEventNote({ id: event._id, text: noteText.trim() }));
    setSending(false);
    if (addEventNote.fulfilled.match(res)) {
      setNoteText('');
    } else {
      dispatch(showToast({ type: 'error', message: res.payload || 'Failed to add note' }));
    }
  };

  return (
    <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-color)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <MessageSquare size={15} color="var(--text-secondary)" />
        <span className="detail-label" style={{ margin: 0 }}>
          Discussion &amp; Notes ({notes.length})
        </span>
      </div>

      {notes.length > 0 ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            maxHeight: 160,
            overflowY: 'auto',
            marginBottom: 10,
            padding: 8,
            backgroundColor: 'var(--bg-subtle)',
            borderRadius: 'var(--radius-sm)'
          }}
        >
          {notes.map((note, idx) => (
            <div
              key={note._id || idx}
              style={{
                backgroundColor: 'var(--bg-surface)',
                padding: '6px 10px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-color)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                <strong>{note.authorName}</strong>
                <span>{note.createdAt ? formatTime(note.createdAt) : ''}</span>
              </div>
              <div style={{ fontSize: 13, marginTop: 2 }}>{note.text}</div>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 10px' }}>
          No discussion notes yet. Start planning with collaborators below.
        </p>
      )}

      <form onSubmit={handleSendNote} style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          className="form-input"
          placeholder="Write a note for this event..."
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          maxLength={500}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={sending}>
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}

export default EventNotesFeed;
