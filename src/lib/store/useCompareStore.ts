import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CompareCollegeItem {
  id: string;
  name: string;
  slug?: string;
  city?: string;
  state?: string;
}

export interface CompareState {
  selectedColleges: CompareCollegeItem[];
  addCollege: (college: CompareCollegeItem) => boolean;
  removeCollege: (id: string) => void;
  clearColleges: () => void;
  setSelectedColleges: (colleges: CompareCollegeItem[]) => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      selectedColleges: [],
      addCollege: (college) => {
        const { selectedColleges } = get();
        if (selectedColleges.some((c) => c.id === college.id)) {
          return false; // Already present
        }
        if (selectedColleges.length >= 4) {
          return false; // At cap
        }
        set({ selectedColleges: [...selectedColleges, college] });
        return true;
      },
      removeCollege: (id) => {
        set((state) => ({
          selectedColleges: state.selectedColleges.filter((c) => c.id !== id),
        }));
      },
      clearColleges: () => set({ selectedColleges: [] }),
      setSelectedColleges: (colleges) => set({ selectedColleges: colleges.slice(0, 4) }),
    }),
    {
      name: 'eduselect_compare_colleges',
    }
  )
);
