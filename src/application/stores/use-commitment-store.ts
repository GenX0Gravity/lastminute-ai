import { create } from 'zustand';
import { CommitmentType } from '../../core/entities/commitment';

interface CommitmentUIState {
  activeCommitmentId: string | null;
  filterType: 'all' | CommitmentType;
  searchQuery: string;
  sidebarOpen: boolean;
  isAddingCommitment: boolean;
  selectedDate: string; // ISO date string (YYYY-MM-DD)
  setActiveCommitmentId: (id: string | null) => void;
  setFilterType: (type: 'all' | CommitmentType) => void;
  setSearchQuery: (query: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setIsAddingCommitment: (adding: boolean) => void;
  setSelectedDate: (date: string) => void;
}

export const useCommitmentStore = create<CommitmentUIState>((set) => ({
  activeCommitmentId: null,
  filterType: 'all',
  searchQuery: '',
  sidebarOpen: false,
  isAddingCommitment: false,
  selectedDate: new Date().toISOString().split('T')[0], // Defaults to today's date

  setActiveCommitmentId: (id) => set({ activeCommitmentId: id }),
  setFilterType: (type) => set({ filterType: type }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setIsAddingCommitment: (adding) => set({ isAddingCommitment: adding }),
  setSelectedDate: (date) => set({ selectedDate: date }),
}));
