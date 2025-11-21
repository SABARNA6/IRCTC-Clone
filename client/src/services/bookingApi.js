// API service for booking-related operations
import { authApi } from './authApi.js';

const API_BASE_URL = '/api';

class BookingApiService {
  
  async getBookingByPnr(pnr) {
    const response = await fetch(`${API_BASE_URL}/bookings/pnr/${pnr}`, {
      method: 'GET',
      headers: authApi.getAuthHeaders(),
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('PNR_NOT_FOUND');
      }
      throw new Error('Failed to fetch booking details');
    }

    return response.json();
  }

  async createBooking(bookingData) {
    const response = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: authApi.getAuthHeaders(),
      body: JSON.stringify(bookingData),
    });

    if (!response.ok) {
      throw new Error('Failed to create booking');
    }

    return response.json();
  }

  async getUserBookings(userId) {
    const response = await fetch(`${API_BASE_URL}/bookings/user/${userId}`, {
      method: 'GET',
      headers: authApi.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user bookings');
    }

    return response.json();
  }

  async cancelBooking(bookingId) {
    const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}/cancel`, {
      method: 'PUT',
      headers: authApi.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to cancel booking');
    }

    return response.json();
  }

  async assignSeats(seatData) {
    const response = await fetch(`${API_BASE_URL}/bookings/assign-seats`, {
      method: 'POST',
      headers: authApi.getAuthHeaders(),
      body: JSON.stringify(seatData),
    });

    if (!response.ok) {
      throw new Error('Failed to assign seats');
    }

    return response.json();
  }
}

export const bookingApi = new BookingApiService();