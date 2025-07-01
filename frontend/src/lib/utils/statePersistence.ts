export interface DashboardState {
  selectedView: 'ai-modules' | 'tasks';
  selectedCategory: string | null;
  selectedPromptId: string | null;
  showChat: boolean;
  taskState?: {
    activeTab: 'all-tasks' | 'lab' | 'non-lab' | 'my-tasks';
    statusFilter: string;
    typeFilter: string;
    currentPage: number;
  };
  categoryVisibility: { [key: string]: boolean };
}

const DEFAULT_STATE: DashboardState = {
  selectedView: 'ai-modules',
  selectedCategory: null,
  selectedPromptId: null,
  showChat: false,
  categoryVisibility: {}
};

const STATE_STORAGE_KEY = 'zipclinical_dashboard_state';

export class StatePersistenceManager {
  static saveState(state: Partial<DashboardState>): void {
    try {
      const currentState = this.loadState();
      const updatedState = { ...currentState, ...state };
      localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(updatedState));
    } catch (error) {
      console.error('Error saving state:', error);
    }
  }

  static loadState(): DashboardState {
    try {
      const savedState = localStorage.getItem(STATE_STORAGE_KEY);
      if (savedState) {
        const parsed = JSON.parse(savedState);
        return { ...DEFAULT_STATE, ...parsed };
      }
      return DEFAULT_STATE;
    } catch (error) {
      console.error('Error loading state:', error);
      return DEFAULT_STATE;
    }
  }

  static updateTaskState(taskState: Partial<DashboardState['taskState']>): void {
    const currentState = this.loadState();
    const currentTaskState = currentState.taskState || {
      activeTab: 'my-tasks' as const,
      statusFilter: 'all',
      typeFilter: 'all',
      currentPage: 1
    };
    const updatedTaskState = { ...currentTaskState, ...taskState };
    this.saveState({ taskState: updatedTaskState });
  }

  static clearState(): void {
    try {
      localStorage.removeItem(STATE_STORAGE_KEY);
    } catch (error) {
      console.error('Error clearing state:', error);
    }
  }

  static initializeWithDefaults(defaultCategory?: string): DashboardState {
    const state = this.loadState();
    
    // If no saved state and we have a default category, use it
    if (!state.selectedCategory && defaultCategory) {
      const initialState = {
        ...state,
        selectedCategory: defaultCategory,
        selectedView: 'ai-modules' as const
      };
      this.saveState(initialState);
      return initialState;
    }
    
    return state;
  }
} 