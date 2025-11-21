// Admin API service for frontend
class AdminApiService {
  private baseUrl = '/api/admin';

  private getAuthToken(): string | null {
    return localStorage.getItem('adminToken');
  }

  async login(username: string, password: string) {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Login failed');
    }
    
    const data = await response.json();
    
    // Store token in localStorage
    if (data.token) {
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminUser', JSON.stringify(data.admin));
    }
    
    return data;
  }

  logout() {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
  }

  isAuthenticated(): boolean {
    return !!this.getAuthToken();
  }

  getAdminUser() {
    const userStr = localStorage.getItem('adminUser');
    return userStr ? JSON.parse(userStr) : null;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const token = this.getAuthToken();
    
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        if (response.status === 401) {
          // Token expired or invalid - redirect to login
          this.logout();
          window.location.href = '/admin/login';
          throw new Error('Unauthorized: Please login as admin');
        }
        
        if (response.status === 501) {
          console.warn(`API endpoint ${endpoint} not implemented yet`);
          return this.getFallbackData(endpoint);
        }
        
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      // If response contains fallback data, log it
      if (data.fallback) {
        console.warn(`Using fallback data for ${endpoint}`);
        return data.fallback;
      }
      
      return data;
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      
      // Return fallback data for development
      if (process.env.NODE_ENV === 'development') {
        return this.getFallbackData(endpoint);
      }
      
      throw error;
    }
  }

  private getFallbackData(endpoint: string) {
    const timestamp = new Date().toISOString();
    
    switch (endpoint) {
      case '/dashboard/stats':
        return {
          totalTrains: 150,
          totalStations: 80,
          totalUsers: 1250,
          totalBookings: 3400,
          todayBookings: 45,
          totalRevenue: 125000,
          _fallback: true,
          _timestamp: timestamp
        };
      
      case '/booking-status-distribution':
        return {
          statusDistribution: [
            { status: 'Confirmed', count: 245, percentage: 65.2 },
            { status: 'Waitlisted', count: 78, percentage: 20.8 },
            { status: 'RAC', count: 35, percentage: 9.3 },
            { status: 'Cancelled', count: 17, percentage: 4.7 }
          ],
          classDistribution: [
            { class_code: 'SL', class_name: 'Sleeper', bookings: 120, revenue: 48000 },
            { class_code: '3A', class_name: 'AC 3-Tier', bookings: 85, revenue: 102000 },
            { class_code: '2A', class_name: 'AC 2-Tier', bookings: 45, revenue: 81000 },
            { class_code: '1A', class_name: 'AC First Class', bookings: 25, revenue: 62500 }
          ],
          hourlyPattern: [
            { hour: 6, bookings: 12, confirmed: 8, waitlisted: 3, rac: 1, cancelled: 0 },
            { hour: 9, bookings: 25, confirmed: 18, waitlisted: 5, rac: 1, cancelled: 1 },
            { hour: 12, bookings: 35, confirmed: 25, waitlisted: 8, rac: 2, cancelled: 0 },
            { hour: 15, bookings: 28, confirmed: 20, waitlisted: 6, rac: 1, cancelled: 1 },
            { hour: 18, bookings: 42, confirmed: 30, waitlisted: 9, rac: 2, cancelled: 1 },
            { hour: 21, bookings: 18, confirmed: 12, waitlisted: 4, rac: 1, cancelled: 1 }
          ],
          quotaDistribution: [
            { quota_type: 'General', current_status: 'Confirmed', count: 180 },
            { quota_type: 'General', current_status: 'Waitlisted', count: 45 },
            { quota_type: 'Ladies', current_status: 'Confirmed', count: 35 },
            { quota_type: 'Ladies', current_status: 'Waitlisted', count: 12 },
            { quota_type: 'Senior Citizen', current_status: 'Confirmed', count: 20 },
            { quota_type: 'Defence', current_status: 'Confirmed', count: 8 }
          ],
          _fallback: true
        };
      
      case '/booking-conversion-funnel':
        return {
          funnelData: [
            { stage: 'Search Initiated', count: 1200, step_order: 1 },
            { stage: 'Payment Initiated', count: 650, step_order: 2 },
            { stage: 'Payment Completed', count: 580, step_order: 3 },
            { stage: 'Booking Confirmed', count: 545, step_order: 4 }
          ],
          _fallback: true
        };
      
      case '/live-booking-metrics':
        return {
          lastHour: {
            total_bookings: 8,
            confirmed: 6,
            waitlisted: 2,
            revenue: 12500
          },
          today: {
            total_bookings: 156,
            confirmed: 118,
            waitlisted: 28,
            rac: 7,
            cancelled: 3,
            revenue: 234500,
            avg_booking_value: 1503
          },
          thisWeek: {
            total_bookings: 892,
            revenue: 1456700
          },
          confirmationRate: 75.6,
          timestamp: timestamp,
          _fallback: true
        };
      
      case '/recent-activity':
        return {
          recentBookings: [
            {
              id: 1,
              passenger_name: 'Sample User',
              train_id: '12345',
              pnr: '1234567890',
              status: 'confirmed',
              amount: 2500,
              created_at: timestamp
            },
            {
              id: 2,
              passenger_name: 'Test Passenger',
              train_id: '67890',
              pnr: '0987654321',
              status: 'waitlisted',
              amount: 1800,
              created_at: timestamp
            }
          ],
          _fallback: true
        };
      
      case '/system-health':
        return {
          services: [
            { name: 'Database', status: 'operational', uptime: '99.9%', lastCheck: timestamp },
            { name: 'Booking System', status: 'operational', uptime: '99.7%', lastCheck: timestamp },
            { name: 'Payment Gateway', status: 'operational', uptime: '98.5%', lastCheck: timestamp },
            { name: 'Email Service', status: 'operational', uptime: '99.2%', lastCheck: timestamp }
          ],
          _fallback: true
        };
      
      case '/trains':
        return {
          trains: [
            {
              id: 1,
              number: '12345',
              name: 'Sample Express',
              type: 'Express',
              status: 'Active',
              source: 'NEW DELHI',
              destination: 'MUMBAI CENTRAL'
            },
            {
              id: 2,
              number: '67890',
              name: 'Test Superfast',
              type: 'Superfast',
              status: 'Active',
              source: 'CHENNAI CENTRAL',
              destination: 'BANGALORE'
            }
          ],
          total: 2,
          _fallback: true
        };
      
      case '/stations':
        return {
          stations: [
            {
              id: 1,
              code: 'NDLS',
              name: 'NEW DELHI',
              zone: 'Northern Railway',
              platforms: 16,
              status: 'Operational'
            },
            {
              id: 2,
              code: 'BCT',
              name: 'MUMBAI CENTRAL',
              zone: 'Western Railway',
              platforms: 9,
              status: 'Operational'
            }
          ],
          total: 2,
          _fallback: true
        };
      
      case '/railway-zones':
        return {
          zones: [
            { id: 1, name: 'Northern Railway', code: 'NR', headquarters: 'New Delhi' },
            { id: 2, name: 'Western Railway', code: 'WR', headquarters: 'Mumbai' },
            { id: 3, name: 'Southern Railway', code: 'SR', headquarters: 'Chennai' }
          ],
          _fallback: true
        };
      
      default:
        return { message: 'Fallback data not available', _fallback: true };
    }
  }

  // Dashboard Methods
  async getDashboardStats() {
    return this.request('/dashboard/stats');
  }

  async getRecentActivity() {
    return this.request('/recent-activity');
  }

  async getSystemHealth() {
    return this.request('/system-health');
  }

  // Data Management Methods
  async getTrains(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });

    const query = searchParams.toString();
    return this.request(`/trains${query ? `?${query}` : ''}`);
  }

  async createTrain(trainData: any) {
    return this.request('/trains', {
      method: 'POST',
      body: JSON.stringify(trainData),
    });
  }

  async updateTrain(id: number, trainData: any) {
    return this.request(`/trains/${id}`, {
      method: 'PUT',
      body: JSON.stringify(trainData),
    });
  }

  async deleteTrain(id: number) {
    return this.request(`/trains/${id}`, {
      method: 'DELETE',
    });
  }

  async getStations(params: {
    page?: number;
    limit?: number;
    search?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });

    const query = searchParams.toString();
    return this.request(`/stations${query ? `?${query}` : ''}`);
  }

  async createStation(stationData: any) {
    return this.request('/stations', {
      method: 'POST',
      body: JSON.stringify(stationData),
    });
  }

  async updateStation(id: number, stationData: any) {
    return this.request(`/stations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(stationData),
    });
  }

  async deleteStation(id: number) {
    return this.request(`/stations/${id}`, {
      method: 'DELETE',
    });
  }

  async getCoaches() {
    return this.request('/coaches');
  }

  async createCoach(coachData: any) {
    return this.request('/coaches', {
      method: 'POST',
      body: JSON.stringify(coachData),
    });
  }

  async updateCoach(id: number, coachData: any) {
    return this.request(`/coaches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(coachData),
    });
  }

  async deleteCoach(id: number) {
    return this.request(`/coaches/${id}`, {
      method: 'DELETE',
    });
  }

  async getSeats() {
    return this.request('/seats');
  }

  async createSeat(seatData: any) {
    return this.request('/seats', {
      method: 'POST',
      body: JSON.stringify(seatData),
    });
  }

  async updateSeat(id: number, seatData: any) {
    return this.request(`/seats/${id}`, {
      method: 'PUT',
      body: JSON.stringify(seatData),
    });
  }

  async deleteSeat(id: number) {
    return this.request(`/seats/${id}`, {
      method: 'DELETE',
    });
  }

  async getBookingStats() {
    return this.request('/booking-stats');
  }

  // New chart data endpoints
  async getBookingStatusDistribution() {
    return this.request('/booking-status-distribution');
  }

  async getBookingConversionFunnel() {
    return this.request('/booking-conversion-funnel');
  }

  async getLiveBookingMetrics() {
    return this.request('/live-booking-metrics');
  }

  async getBookings(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  } = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        searchParams.append(key, value.toString());
      }
    });

    const query = searchParams.toString();
    return this.request(`/bookings${query ? `?${query}` : ''}`);
  }

  async getPNRStatus(pnr: string) {
    return this.request(`/pnr/${pnr}`);
  }

  async getUsers() {
    return this.request('/users');
  }

  async updateUser(id: number, userData: any) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async getPayments() {
    return this.request('/payments');
  }

  async getSeatConversionQueue() {
    return this.request('/seat-conversion-queue');
  }

  async getRailwayZones() {
    return this.request('/railway-zones');
  }

  async getTrainTypes() {
    return this.request('/train-types');
  }

  async getRoutes() {
    return this.request('/routes');
  }

  // Health check method
  async healthCheck() {
    try {
      const response = await fetch('/api/health');
      return await response.json();
    } catch (error) {
      console.error('Health check failed:', error);
      return { status: 'error', message: 'Backend not reachable' };
    }
  }
}

export const adminApi = new AdminApiService();