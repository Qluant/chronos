import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    viewMode: 'month',
    currentDate: new Date().toISOString(),
    searchQuery: '',
    categoryFilters: {
      arrangement: true,
      reminder: true,
      task: true,
      holiday: true
    },
    eventModal: {
      isOpen: false,
      mode: 'create',
      initialDate: null,
      defaultType: 'arrangement',
      event: null
    },
    sidebarOpen: false,
    toast: null
  },
  reducers: {
    setViewMode: (state, action) => {
      state.viewMode = action.payload;
    },
    setCurrentDate: (state, action) => {
      state.currentDate = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    toggleCategoryFilter: (state, action) => {
      const category = action.payload;
      if (Object.prototype.hasOwnProperty.call(state.categoryFilters, category)) {
        state.categoryFilters[category] = !state.categoryFilters[category];
      }
    },
    openCreateModal: (state, action) => {
      const payload = action.payload;
      const initialDate = typeof payload === 'object' && payload !== null
        ? payload.date
        : payload;
      const defaultType = typeof payload === 'object' && payload !== null && payload.defaultType
        ? payload.defaultType
        : 'arrangement';
      state.eventModal = {
        isOpen: true,
        mode: 'create',
        initialDate: initialDate || new Date().toISOString(),
        defaultType,
        event: null
      };
    },
    openViewModal: (state, action) => {
      state.eventModal = {
        isOpen: true,
        mode: 'view',
        initialDate: null,
        defaultType: 'arrangement',
        event: action.payload
      };
    },
    openEditModal: (state, action) => {
      state.eventModal = {
        isOpen: true,
        mode: 'edit',
        initialDate: null,
        defaultType: 'arrangement',
        event: action.payload
      };
    },
    closeEventModal: (state) => {
      state.eventModal = {
        isOpen: false,
        mode: 'create',
        initialDate: null,
        defaultType: 'arrangement',
        event: null
      };
    },
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action) => {
      state.sidebarOpen = Boolean(action.payload);
    },
    showToast: (state, action) => {
      state.toast = action.payload;
    },
    clearToast: (state) => {
      state.toast = null;
    }
  }
});

export const {
  setViewMode,
  setCurrentDate,
  setSearchQuery,
  toggleCategoryFilter,
  openCreateModal,
  openViewModal,
  openEditModal,
  closeEventModal,
  toggleSidebar,
  setSidebarOpen,
  showToast,
  clearToast
} = uiSlice.actions;

export default uiSlice.reducer;
