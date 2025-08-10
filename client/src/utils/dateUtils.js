// Generate PNR number (10 digits)
export const generatePNR = () => {
  return Math.floor(1000000000 + Math.random() * 9000000000).toString();
};

// Generate booking ID
export const generateBookingId = () => {
  return 'BK' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
};

// Format date for display
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

// Format date and time
export const formatDateTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Get tomorrow's date in YYYY-MM-DD format
export const getTomorrowDate = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

// Get date after n days in YYYY-MM-DD format
export const getDateAfterDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().split('T')[0];
};

// Check if date is today
export const isToday = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  return date.toDateString() === today.toDateString();
};

// Check if date is in the past
export const isPastDate = (dateString) => {
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return date < today;
};

// Check if date is weekend
export const isWeekend = (dateString) => {
  const date = new Date(dateString);
  const day = date.getDay();
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
};

// Check if date is holiday (simplified - just weekends)
export const isHoliday = (dateString) => {
  return isWeekend(dateString);
};

// Get day name
export const getDayName = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', { weekday: 'long' });
};

// Get time difference in hours
export const getHoursDifference = (date1, date2) => {
  const diff = Math.abs(new Date(date1) - new Date(date2));
  return Math.floor(diff / (1000 * 60 * 60));
};

// Get days difference
export const getDaysDifference = (date1, date2) => {
  const diff = Math.abs(new Date(date1) - new Date(date2));
  return Math.floor(diff / (1000 * 60 * 60 * 24));
};

// Calculate duration between two times
export const calculateDuration = (startTime, endTime) => {
  const start = new Date(`1970-01-01T${startTime}:00`);
  let end = new Date(`1970-01-01T${endTime}:00`);
  
  // If end time is next day (indicated by +1)
  if (endTime.includes('+1')) {
    end = new Date(`1970-01-02T${endTime.replace('+1', '')}:00`);
  }
  
  const diff = end - start;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  return `${hours}h ${minutes}m`;
};

// Convert time to minutes for comparison
export const timeToMinutes = (timeString) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  return hours * 60 + minutes;
};

// Get current time in HH:MM format
export const getCurrentTime = () => {
  const now = new Date();
  return now.toTimeString().slice(0, 5);
};

// Check if current time is between two times
export const isTimeBetween = (startTime, endTime, currentTime = getCurrentTime()) => {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  const current = timeToMinutes(currentTime);
  
  if (start <= end) {
    return current >= start && current <= end;
  } else {
    // Crosses midnight
    return current >= start || current <= end;
  }
};

// Get booking window (can book tickets 120 days in advance)
export const getMaxBookingDate = () => {
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 120);
  return maxDate.toISOString().split('T')[0];
};

// Get tatkal booking time (10 AM for AC, 11 AM for non-AC)
export const getTatkalBookingTime = (isAC = false) => {
  return isAC ? '10:00' : '11:00';
};

// Check if current time allows tatkal booking
export const canBookTatkal = (journeyDate, isAC = false) => {
  const journey = new Date(journeyDate);
  const today = new Date();
  
  // Tatkal booking opens 1 day in advance
  const tatkalDate = new Date(journey);
  tatkalDate.setDate(tatkalDate.getDate() - 1);
  
  if (today.toDateString() !== tatkalDate.toDateString()) {
    return false;
  }
  
  const tatkalTime = getTatkalBookingTime(isAC);
  const currentTime = getCurrentTime();
  
  return timeToMinutes(currentTime) >= timeToMinutes(tatkalTime);
};

// Get age category
export const getAgeCategory = (age) => {
  if (age < 5) return 'Infant';
  if (age < 12) return 'Child';
  if (age >= 60) return 'Senior Citizen';
  return 'Adult';
};

// Calculate fare based on age category
export const calculateFareByAge = (baseFare, age) => {
  const category = getAgeCategory(age);
  
  switch (category) {
    case 'Infant':
      return 0; // Free for infants
    case 'Child':
      return Math.round(baseFare * 0.5); // 50% for children
    case 'Senior Citizen':
      return Math.round(baseFare * 0.6); // 40% discount for senior citizens
    default:
      return baseFare;
  }
};
