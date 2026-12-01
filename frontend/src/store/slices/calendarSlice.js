import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';

export const fetchCalendars = createAsyncThunk(
  'calendars/fetchCalendars',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/calendars');
      return response.data.calendars;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load calendars');
    }
  }
);

export const createCalendar = createAsyncThunk(
  'calendars/createCalendar',
  async (payload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/calendars', payload);
      return response.data.calendar;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to create calendar');
    }
  }
);

export const updateCalendar = createAsyncThunk(
  'calendars/updateCalendar',
  async ({ id, updates }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.patch(`/calendars/${id}`, updates);
      return response.data.calendar;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to update calendar');
    }
  }
);

export const deleteCalendar = createAsyncThunk(
  'calendars/deleteCalendar',
  async (id, { rejectWithValue }) => {
    try {
      await axiosClient.delete(`/calendars/${id}`);
      return id;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to delete calendar');
    }
  }
);

export const shareCalendar = createAsyncThunk(
  'calendars/shareCalendar',
  async ({ id, email, role, color }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post(`/calendars/${id}/share`, { email, role, color });
      return response.data.calendar;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to share calendar');
    }
  }
);

export const removeCollaborator = createAsyncThunk(
  'calendars/removeCollaborator',
  async ({ id, userId }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.delete(`/calendars/${id}/share/${userId}`);
      return response.data.calendar;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to remove collaborator');
    }
  }
);

export const fetchHolidays = createAsyncThunk(
  'calendars/fetchHolidays',
  async ({ year, countryCode }, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/holidays', {
        params: { year, countryCode }
      });
      return response.data.holidays;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load holidays');
    }
  }
);

export const fetchCountries = createAsyncThunk(
  'calendars/fetchCountries',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axiosClient.get('/holidays/countries');
      return response.data.countries;
    } catch (err) {
      return rejectWithValue(err.response?.data?.error || 'Failed to load countries');
    }
  }
);

const calendarSlice = createSlice({
  name: 'calendars',
  initialState: {
    calendars: [],
    holidays: [],
    countries: [],
    showHolidays: true,
    loading: false,
    error: null
  },
  reducers: {
    toggleHolidaysVisibility: (state) => {
      state.showHolidays = !state.showHolidays;
    },
    toggleCalendarLocalVisibility: (state, action) => {
      const target = state.calendars.find((item) => item._id === action.payload);
      if (target && !target.isDefault) {
        target.isVisible = !target.isVisible;
      }
    },
    clearCalendarError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCalendars.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCalendars.fulfilled, (state, action) => {
        state.loading = false;
        state.calendars = action.payload;
      })
      .addCase(fetchCalendars.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCalendar.fulfilled, (state, action) => {
        state.calendars.push(action.payload);
      })
      .addCase(updateCalendar.fulfilled, (state, action) => {
        const idx = state.calendars.findIndex((item) => item._id === action.payload._id);
        if (idx >= 0) {
          state.calendars[idx] = action.payload;
        }
      })
      .addCase(deleteCalendar.fulfilled, (state, action) => {
        state.calendars = state.calendars.filter((item) => item._id !== action.payload);
      })
      .addCase(shareCalendar.fulfilled, (state, action) => {
        const idx = state.calendars.findIndex((item) => item._id === action.payload._id);
        if (idx >= 0) {
          state.calendars[idx] = action.payload;
        }
      })
      .addCase(removeCollaborator.fulfilled, (state, action) => {
        const idx = state.calendars.findIndex((item) => item._id === action.payload._id);
        if (idx >= 0) {
          state.calendars[idx] = action.payload;
        }
      })
      .addCase(fetchHolidays.fulfilled, (state, action) => {
        state.holidays = action.payload;
      })
      .addCase(fetchCountries.fulfilled, (state, action) => {
        state.countries = action.payload;
      });
  }
});

export const {
  toggleHolidaysVisibility,
  toggleCalendarLocalVisibility,
  clearCalendarError
} = calendarSlice.actions;

export default calendarSlice.reducer;
