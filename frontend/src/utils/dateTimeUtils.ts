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
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
};

/**
 * Parse time string (HH:MM) to hours and minutes
 */
export const parseTime = (timeString: string): { hours: number; minutes: number } => {
  const [hours, minutes] = timeString.split(':').map(Number);
  return { hours, minutes };
};

/**
 * Calculate default due time based on organization office hours
 */
export const calculateDefaultDueTime = (
  dueDate: string,
  orgHours: OrganizationHours
): string => {
  const date = new Date(dueDate);
  const isWeekendDay = isWeekend(date);
  
  // Determine which end time to use
  const endTime = isWeekendDay 
    ? orgHours.weekendEndTime || '17:00' 
    : orgHours.weekdayEndTime || '20:00';
  
  // Parse the end time
  const { hours, minutes } = parseTime(endTime);
  
  // Apply offset (subtract minutes before closing time)
  const offsetMinutes = orgHours.defaultDueTimeOffset || 0;
  const totalMinutes = hours * 60 + minutes - offsetMinutes;
  
  // Handle negative minutes (if offset is larger than the time)
  const finalHours = Math.max(0, Math.floor(totalMinutes / 60));
  const finalMinutes = Math.max(0, totalMinutes % 60);
  
  // Format as HH:MM
  return `${finalHours.toString().padStart(2, '0')}:${finalMinutes.toString().padStart(2, '0')}`;
};

/**
 * Combine date and time into a single DateTime string
 */
export const combineDateTime = (date: string, time: string): string => {
  return `${date}T${time}:00`;
};

/**
 * Parse DateTime string to separate date and time components
 */
export const parseDateTimeForInput = (dateTimeString: string): { date: string; time: string } => {
  const dateTime = new Date(dateTimeString);
  const date = dateTime.toISOString().split('T')[0];
  const time = dateTime.toTimeString().slice(0, 5); // HH:MM format
  return { date, time };
};

/**
 * Calculate task status color based on due time and completion status
 */
export const getTaskStatusColor = (
  dueDate?: string | null,
  statusName?: string,
  completedAt?: string | null
): 'default' | 'warning' | 'danger' | 'success' => {
  // If task is completed, always return success
  if (completedAt || statusName?.toLowerCase().includes('complete')) {
    return 'success';
  }
  
  // If no due date, return default
  if (!dueDate) {
    return 'default';
  }
  
  const now = new Date();
  const due = new Date(dueDate);
  const diffInHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  
  // Red if overdue
  if (diffInHours < 0) {
    return 'danger';
  }
  
  // Yellow if within 4 hours
  if (diffInHours <= 4) {
    return 'warning';
  }
  
  // Default color otherwise
  return 'default';
};

/**
 * Check if a completed task should be hidden (after midnight of completion day)
 */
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
  
  // Format display
  const dateDisplay = due.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
  
  const timeDisplay = due.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  
  const display = `${dateDisplay} ${timeDisplay}`;
  
  // Calculate status color
  const diffInHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
  let color: 'default' | 'warning' | 'danger' | 'success' = 'default';
  
  if (diffInHours < 0) {
    color = 'danger';
  } else if (diffInHours <= 4) {
    color = 'warning';
  }
  
  // Create tooltip
  const tooltip = `Due: ${due.toLocaleString()}`;
  
  return {
    display,
    tooltip,
    color
  };
}; 