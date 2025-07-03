/**
 * Utility functions for handling task due dates and times
 */

export interface OrganizationHours {
  weekdayStartTime?: string;
  weekdayEndTime?: string;
  weekendStartTime?: string;
  weekendEndTime?: string;
  timezone?: string;
  defaultDueTimeOffset?: number;
}


export const isWeekend = (date: Date): boolean => {
  const day = date.getDay();
  return day === 0 || day === 6;
};


export const parseTime = (timeString: string): { hours: number; minutes: number } => {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
};

export const calculateDefaultDueTime = (
  dueDate: string,
  orgHours: OrganizationHours
): string => {
  const date = new Date(dueDate);
  const isWeekendDay = isWeekend(date);
  
  const endTime = isWeekendDay 
    ? orgHours.weekendEndTime || '17:00' 
    : orgHours.weekdayEndTime || '20:00';
  
  const { hours, minutes } = parseTime(endTime);
  
  const offsetMinutes = orgHours.defaultDueTimeOffset || 0;
  const totalMinutes = hours * 60 + minutes - offsetMinutes;
  
  const finalHours = Math.max(0, Math.floor(totalMinutes / 60));
  const finalMinutes = Math.max(0, totalMinutes % 60);
  
  return `${finalHours.toString().padStart(2, '0')}:${finalMinutes.toString().padStart(2, '0')}`;
};

export const combineDateTime = (date: string, time: string): string => {
  return `${date}T${time}:00`;
};

export const parseDateTimeForInput = (dateTimeString: string): { date: string; time: string } => {
  const dateTime = new Date(dateTimeString);
  
  const year = dateTime.getFullYear();
  const month = String(dateTime.getMonth() + 1).padStart(2, '0');
  const day = String(dateTime.getDate()).padStart(2, '0');
  const hours = String(dateTime.getHours()).padStart(2, '0');
  const minutes = String(dateTime.getMinutes()).padStart(2, '0');
  
  const date = `${year}-${month}-${day}`;
  const time = `${hours}:${minutes}`;
  
  return { date, time };
};

export const getTaskStatusColor = (
  dueDate?: string | null,
  statusName?: string,
  completedAt?: string | null
): 'default' | 'warning' | 'danger' | 'success' => {
  if (completedAt || statusName?.toLowerCase().includes('complete')) {
    return 'success';
  }
  
  if (!dueDate) {
    return 'default';
  }
  
  const now = new Date();
  const due = new Date(dueDate);
  const diffInHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  
  if (diffInHours < 0) {
    return 'danger';
  }
  
  if (diffInHours <= 4) {
    return 'warning';
  }
  
  return 'default';
};

export const shouldHideCompletedTask = (
  completedAt?: string | null,
  statusName?: string
): boolean => {
  if (!completedAt && !statusName?.toLowerCase().includes('complete')) {
    return false;
  }
  
  const completed = new Date(completedAt || new Date());
  const now = new Date();
  
  // If completion was on a different day, hide it
  const completedDay = completed.toDateString();
  const currentDay = now.toDateString();
  
  return completedDay !== currentDay;
};

/**
 * Format date and time for display
 */
export const formatDueDateForDisplay = (dueDate?: string | null): {
  display: string;
  tooltip?: string;
  color: 'default' | 'warning' | 'danger' | 'success';
} => {
  if (!dueDate) {
    return {
      display: '—',
      tooltip: 'No due date assigned',
      color: 'default'
    };
  }
  
  const due = new Date(dueDate);
  const now = new Date();
  
  // Format display - only show date, not time
  const dateDisplay = due.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
  
  const display = dateDisplay;
  
  // Calculate status color
  const diffInHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  let color: 'default' | 'warning' | 'danger' | 'success' = 'default';
  
  if (diffInHours < 0) {
    color = 'danger';
  } else if (diffInHours <= 4) {
    color = 'warning';
  }
  
  // Create tooltip with date only
  const tooltip = `Due: ${due.toLocaleDateString()}`;
  
  return {
    display,
    tooltip,
    color
  };
}; 