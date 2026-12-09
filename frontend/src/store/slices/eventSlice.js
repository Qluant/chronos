import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchEvents = createAsyncThunk(
  'events/fetchEvents',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/events', { params });
      return response.data.events;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load events');
    }
  }
);

export const fetchInvitations = createAsyncThunk(
  'events/fetchInvitations',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/events/invitations');
      return response.data.invitations;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load invitations');
    }
  }
);

export const createEvent = createAsyncThunk(
  'events/createEvent',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/events', payload);
      return response.data.event;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to create event');
    }
  }
);

export const updateEvent = createAsyncThunk(
  'events/updateEvent',
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.patch(`/events/${id}`, updates);
      return response.data.event;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to update event');
    }
  }
);

export const deleteEvent = createAsyncThunk(
  'events/deleteEvent',
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`/events/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to delete event');
    }
  }
);

export const inviteToEvent = createAsyncThunk(
  'events/inviteToEvent',
  async ({ id, emails }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/events/${id}/invite`, { emails });
      return response.data.event;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to send invitations');
    }
  }
);

export const respondToInvitation = createAsyncThunk(
  'events/respondToInvitation',
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/events/${id}/respond`, { status });
      return response.data.event;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to respond to invitation');
    }
  }
);

export const sendEventReminderEmailNow = createAsyncThunk(
  'events/sendEventReminderEmailNow',
  async (id, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/events/${id}/send-reminder`);
      return response.data.notification;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to send email reminder');
    }
  }
);

export const addEventNote = createAsyncThunk(
  'events/addEventNote',
  async ({ id, text }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/events/${id}/notes`, { text });
      return response.data.event;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to post note');
    }
  }
);

export const fetchOutboxNotifications = createAsyncThunk(
  'events/fetchOutboxNotifications',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/events/notifications/outbox');
      return response.data.notifications;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load email previews');
    }
  }
);

const syncEventInState = (state, updatedEvent) => {
  const idx = state.events.findIndex((item) => item._id === updatedEvent._id);
  if (idx >= 0) {
    state.events[idx] = updatedEvent;
  }
  const invIdx = state.invitations.findIndex((item) => item._id === updatedEvent._id);
  if (invIdx >= 0) {
    state.invitations[invIdx] = updatedEvent;
  }
  if (state.selectedEvent && state.selectedEvent._id === updatedEvent._id) {
    state.selectedEvent = updatedEvent;
  }
};

const eventSlice = createSlice({
  name: 'events',
  initialState: {
    events: [],
    invitations: [],
    selectedEvent: null,
    outboxNotifications: [],
    loading: false,
    error: null
  },
  reducers: {
    setSelectedEvent: (state, action) => {
      state.selectedEvent = action.payload;
    },
    clearEventError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.loading = false;
        state.events = action.payload;
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInvitations.fulfilled, (state, action) => {
        state.invitations = action.payload;
      })
      .addCase(createEvent.fulfilled, (state, action) => {
        state.events.push(action.payload);
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        syncEventInState(state, action.payload);
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.events = state.events.filter((item) => item._id !== action.payload);
        state.invitations = state.invitations.filter((item) => item._id !== action.payload);
        if (state.selectedEvent && state.selectedEvent._id === action.payload) {
          state.selectedEvent = null;
        }
      })
      .addCase(inviteToEvent.fulfilled, (state, action) => {
        syncEventInState(state, action.payload);
      })
      .addCase(respondToInvitation.fulfilled, (state, action) => {
        const updated = action.payload;
        syncEventInState(state, updated);
        const existingIdx = state.events.findIndex((item) => item._id === updated._id);
        const hasDeclined = (updated.attendees || []).some(
          (item) => item.status === 'declined'
        );
        if (existingIdx === -1 && !hasDeclined) {
          state.events.push(updated);
        }
      })
      .addCase(addEventNote.fulfilled, (state, action) => {
        syncEventInState(state, action.payload);
      })
      .addCase(fetchOutboxNotifications.fulfilled, (state, action) => {
        state.outboxNotifications = action.payload;
      })
      .addCase(sendEventReminderEmailNow.fulfilled, (state, action) => {
        state.outboxNotifications.unshift(action.payload);
      });
  }
});

export const { setSelectedEvent, clearEventError } = eventSlice.actions;
export default eventSlice.reducer;
