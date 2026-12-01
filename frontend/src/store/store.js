import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import calendarReducer from './slices/calendarSlice';
import eventReducer from './slices/eventSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    calendars: calendarReducer,
    events: eventReducer,
    ui: uiReducer
  }
});

export default store;
