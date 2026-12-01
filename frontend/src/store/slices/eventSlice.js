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

const eventSlice = createSlice({
  name: 'events',
  initialState: {
    events: [],
    selectedEvent: null,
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
      .addCase(createEvent.fulfilled, (state, action) => {
        state.events.push(action.payload);
      })
      .addCase(updateEvent.fulfilled, (state, action) => {
        const idx = state.events.findIndex((item) => item._id === action.payload._id);
        if (idx >= 0) {
          state.events[idx] = action.payload;
        }
        if (state.selectedEvent && state.selectedEvent._id === action.payload._id) {
          state.selectedEvent = action.payload;
        }
      })
      .addCase(deleteEvent.fulfilled, (state, action) => {
        state.events = state.events.filter((item) => item._id !== action.payload);
        if (state.selectedEvent && state.selectedEvent._id === action.payload) {
          state.selectedEvent = null;
        }
      })
      .addCase(inviteToEvent.fulfilled, (state, action) => {
        const idx = state.events.findIndex((item) => item._id === action.payload._id);
        if (idx >= 0) {
          state.events[idx] = action.payload;
        }
      });
  }
});

export const { setSelectedEvent, clearEventError } = eventSlice.actions;
export default eventSlice.reducer;
