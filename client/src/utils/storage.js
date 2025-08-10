// User Management
export const generateUserId = () => {
  return 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

export const saveUser = (user) => {
  const users = getUsers();
  users.push(user);
  localStorage.setItem('irctc_users', JSON.stringify(users));
};

export const getUsers = () => {
  const users = localStorage.getItem('irctc_users');
  return users ? JSON.parse(users) : [];
};

export const getUserById = (userId) => {
  const users = getUsers();
  return users.find(user => user.id === userId);
};

// Booking Management
export const saveBooking = (booking) => {
  const bookings = getBookings();
  bookings.push(booking);
  localStorage.setItem('irctc_bookings', JSON.stringify(bookings));
};

export const getBookings = () => {
  const bookings = localStorage.getItem('irctc_bookings');
  return bookings ? JSON.parse(bookings) : [];
};

export const getUserBookings = (userId) => {
  const bookings = getBookings();
  return bookings.filter(booking => booking.userId === userId).sort((a, b) => 
    new Date(b.bookedAt) - new Date(a.bookedAt)
  );
};

export const getBookingByPnr = (pnr) => {
  const bookings = getBookings();
  return bookings.find(booking => booking.pnr === pnr);
};

export const getBookingById = (bookingId) => {
  const bookings = getBookings();
  return bookings.find(booking => booking.id === bookingId);
};

export const cancelBooking = (bookingId) => {
  try {
    const bookings = getBookings();
    const bookingIndex = bookings.findIndex(booking => booking.id === bookingId);
    
    if (bookingIndex === -1) {
      return false;
    }

    bookings[bookingIndex].status = 'Cancelled';
    bookings[bookingIndex].cancelledAt = new Date().toISOString();
    
    localStorage.setItem('irctc_bookings', JSON.stringify(bookings));
    return true;
  } catch (error) {
    console.error('Error cancelling booking:', error);
    return false;
  }
};

// Search History
export const saveSearchHistory = (searchData) => {
  const history = getSearchHistory();
  const newSearch = {
    id: Date.now(),
    ...searchData,
    searchedAt: new Date().toISOString()
  };
  
  // Keep only last 10 searches
  history.unshift(newSearch);
  const limitedHistory = history.slice(0, 10);
  
  localStorage.setItem('irctc_search_history', JSON.stringify(limitedHistory));
};

export const getSearchHistory = () => {
  const history = localStorage.getItem('irctc_search_history');
  return history ? JSON.parse(history) : [];
};

// Passenger Preferences
export const savePassengerPreferences = (userId, passengers) => {
  const key = `irctc_passengers_${userId}`;
  localStorage.setItem(key, JSON.stringify(passengers));
};

export const getPassengerPreferences = (userId) => {
  const key = `irctc_passengers_${userId}`;
  const passengers = localStorage.getItem(key);
  return passengers ? JSON.parse(passengers) : [];
};

// Meal Orders
export const saveMealOrder = (order) => {
  const orders = getMealOrders();
  orders.push(order);
  localStorage.setItem('irctc_meal_orders', JSON.stringify(orders));
};

export const getMealOrders = () => {
  const orders = localStorage.getItem('irctc_meal_orders');
  return orders ? JSON.parse(orders) : [];
};

export const getUserMealOrders = (userId) => {
  const orders = getMealOrders();
  return orders.filter(order => order.userId === userId).sort((a, b) => 
    new Date(b.orderedAt) - new Date(a.orderedAt)
  );
};

// Hotel Bookings
export const saveHotelBooking = (booking) => {
  const bookings = getHotelBookings();
  bookings.push(booking);
  localStorage.setItem('irctc_hotel_bookings', JSON.stringify(bookings));
};

export const getHotelBookings = () => {
  const bookings = localStorage.getItem('irctc_hotel_bookings');
  return bookings ? JSON.parse(bookings) : [];
};

export const getUserHotelBookings = (userId) => {
  const bookings = getHotelBookings();
  return bookings.filter(booking => booking.userId === userId).sort((a, b) => 
    new Date(b.bookedAt) - new Date(a.bookedAt)
  );
};

// Package Bookings
export const savePackageBooking = (booking) => {
  const bookings = getPackageBookings();
  bookings.push(booking);
  localStorage.setItem('irctc_package_bookings', JSON.stringify(bookings));
};

export const getPackageBookings = () => {
  const bookings = localStorage.getItem('irctc_package_bookings');
  return bookings ? JSON.parse(bookings) : [];
};

export const getUserPackageBookings = (userId) => {
  const bookings = getPackageBookings();
  return bookings.filter(booking => booking.userId === userId).sort((a, b) => 
    new Date(b.bookedAt) - new Date(a.bookedAt)
  );
};

// Clear all data (for testing/reset)
export const clearAllData = () => {
  const keys = [
    'irctc_users',
    'irctc_bookings', 
    'irctc_search_history',
    'irctc_meal_orders',
    'irctc_hotel_bookings',
    'irctc_package_bookings'
  ];
  
  keys.forEach(key => localStorage.removeItem(key));
  
  // Clear user-specific passenger preferences
  Object.keys(localStorage).forEach(key => {
    if (key.startsWith('irctc_passengers_')) {
      localStorage.removeItem(key);
    }
  });
};

// Get storage stats
export const getStorageStats = () => {
  return {
    users: getUsers().length,
    bookings: getBookings().length,
    mealOrders: getMealOrders().length,
    hotelBookings: getHotelBookings().length,
    packageBookings: getPackageBookings().length,
    searchHistory: getSearchHistory().length
  };
};
