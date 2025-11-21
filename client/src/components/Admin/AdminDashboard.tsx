import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { adminApi } from '@/services/adminApi';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  PieChart, Pie, Cell,
  ResponsiveContainer
} from 'recharts';
import { 
  BarChart3, 
  Train, 
  Building2, 
  Car, 
  Armchair, 
  FileText, 
  Users, 
  List,
  LogOut,
  TrendingUp,
  Clock,
  DollarSign,
  CheckCircle
} from 'lucide-react';

const AdminDashboard = () => {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState<any>(null);
  const [trains, setTrains] = useState<any[]>([]);
  const [stations, setStations] = useState<any[]>([]);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [seats, setSeats] = useState<any[]>([]);
  const [bookingStats, setBookingStats] = useState<any>(null);
  const [bookingsData, setBookingsData] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [conversionQueue, setConversionQueue] = useState<any[]>([]);
  
  // New chart data states
  const [statusDistribution, setStatusDistribution] = useState<any>(null);
  const [liveMetrics, setLiveMetrics] = useState<any>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    console.log('AdminDashboard: Checking authentication, token:', token ? 'exists' : 'missing');
    
    if (!token) {
      console.log('AdminDashboard: No token found, redirecting to login');
      setLocation('/admin/login');
      return;
    }
    
    console.log('AdminDashboard: Authenticated, loading data');
    loadData();
  }, [setLocation]);

  const handleLogout = () => {
    console.log('Logging out...');
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    window.location.href = '/admin/login';
  };

  const loadData = async () => {
    try {
      setError(null);
      const [
        stats,
        trainsData,
        stationsData,
        coachesData,
        seatsData,
        bookingStatsData,
        bookingsResponse,
        usersData,
        paymentsData,
        queueData,
        statusDistData,
        liveData
      ] = await Promise.all([
        adminApi.getDashboardStats(),
        adminApi.getTrains(),
        adminApi.getStations(),
        adminApi.getCoaches(),
        adminApi.getSeats(),
        adminApi.getBookingStats(),
        adminApi.getBookings(),
        adminApi.getUsers(),
        adminApi.getPayments(),
        adminApi.getSeatConversionQueue(),
        adminApi.getBookingStatusDistribution(),
        adminApi.getLiveBookingMetrics()
      ]);

      setDashboardStats(stats);
      setTrains(trainsData.trains || []);
      setStations(stationsData.stations || []);
      setCoaches(coachesData.coaches || []);
      setSeats(seatsData.seats || []);
      setBookingStats(bookingStatsData);
      setBookingsData(bookingsResponse.bookings || []);
      setUsers(usersData.users || []);
      setPayments(paymentsData.payments || []);
      setConversionQueue(queueData.queue || []);
      setStatusDistribution(statusDistData);
      setLiveMetrics(liveData);
    } catch (error) {
      console.error('Failed to load admin data:', error);
      setError('Failed to load dashboard data. Please try refreshing the page.');
    } finally {
      setLoading(false);
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      {/* Live Metrics Cards */}
      {liveMetrics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-green-200 shadow-md hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-green-700">Today's Bookings</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-900">
                {liveMetrics.today?.total_bookings || 0}
              </div>
              <p className="text-xs text-green-600">
                ₹{(liveMetrics.today?.revenue || 0).toLocaleString()} revenue
              </p>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-md hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-blue-700">Confirmation Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-900">
                {liveMetrics.confirmationRate || 0}%
              </div>
              <p className="text-xs text-blue-600">
                Last 30 days
              </p>
            </CardContent>
          </Card>

          <Card className="border-orange-200 shadow-md hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-orange-700">This Week</CardTitle>
              <DollarSign className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-900">
                ₹{(liveMetrics.thisWeek?.revenue || 0).toLocaleString()}
              </div>
              <p className="text-xs text-orange-600">
                {liveMetrics.thisWeek?.total_bookings || 0} bookings
              </p>
            </CardContent>
          </Card>

          <Card className="border-purple-200 shadow-md hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-purple-700">Last Hour</CardTitle>
              <Clock className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-900">
                {liveMetrics.lastHour?.total_bookings || 0}
              </div>
              <p className="text-xs text-purple-600">
                Real-time activity
              </p>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Legacy Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-irctc-blue-200 shadow-md hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-irctc-blue-700">Total Trains</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-irctc-blue-900">
              {dashboardStats ? (dashboardStats.activeTrains || 0) : '...'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-irctc-orange-200 shadow-md hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-irctc-orange-700">Revenue Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-irctc-orange-900">
              {dashboardStats ? `₹${dashboardStats.revenueToday || 0}` : '...'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-irctc-blue-200 shadow-md hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-irctc-blue-700">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-irctc-blue-900">
              {dashboardStats ? (dashboardStats.totalUsers || 0) : '...'}
            </div>
          </CardContent>
        </Card>
        <Card className="border-irctc-orange-200 shadow-md hover:shadow-lg transition-shadow">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-irctc-orange-700">Avg. Booking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-irctc-orange-900">
              ₹{liveMetrics?.today?.avg_booking_value ? Math.round(liveMetrics.today.avg_booking_value) : 0}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderBookingStats = () => {
    if (!statusDistribution) return null;

    const COLORS = ['hsl(142, 71%, 45%)', 'hsl(48, 96%, 53%)', 'hsl(25, 95%, 53%)', 'hsl(0, 84%, 60%)'];

    // Prepare data for charts
    const statusData = statusDistribution.statusDistribution?.map(item => ({
      name: item.status,
      value: item.count,
      percentage: item.percentage
    })) || [];

    const classData = statusDistribution.classDistribution?.map(item => ({
      name: item.class_code,
      bookings: item.bookings,
      revenue: item.revenue
    })) || [];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Main Status Distribution - Donut Chart */}
        <Card className="border-irctc-blue-100 shadow-md">
          <CardHeader className="border-b border-irctc-blue-100">
            <CardTitle className="text-irctc-blue-900 flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Booking Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name} (${percentage}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  innerRadius={40}
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [value, 'Bookings']} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Class-wise Bookings - Bar Chart */}
        <Card className="border-irctc-blue-100 shadow-md">
          <CardHeader className="border-b border-irctc-blue-100">
            <CardTitle className="text-irctc-blue-900 flex items-center gap-2">
              <Train className="h-5 w-5" />
              Class-wise Bookings
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={classData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="bookings" fill="#3b82f6" name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    );
  };

  // Status Comparison Cards
  const renderStatusCards = () => {
    if (!statusDistribution?.statusDistribution) return null;

    const statusCards = statusDistribution.statusDistribution.map((status, index) => {
      const colors = [
        { bg: 'bg-green-100', text: 'text-green-800', border: 'border-green-200' },
        { bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' },
        { bg: 'bg-yellow-100', text: 'text-yellow-800', border: 'border-yellow-200' },
        { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-200' }
      ];
      
      const color = colors[index % colors.length];
      
      return (
        <Card key={status.status} className={`${color.border} shadow-md hover:shadow-lg transition-shadow`}>
          <CardHeader className="pb-2">
            <CardTitle className={`text-sm font-medium ${color.text}`}>
              {status.status} Bookings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${color.text}`}>
              {status.count}
            </div>
            <p className={`text-sm ${color.text} opacity-75`}>
              {status.percentage}% of total
            </p>
            <div className={`w-full ${color.bg} rounded-full h-2 mt-2`}>
              <div 
                className={`${color.bg.replace('100', '500')} h-2 rounded-full`}
                style={{ width: `${status.percentage}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>
      );
    });

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statusCards}
      </div>
    );
  };

  const renderTrains = () => (
    <Card className="border-irctc-blue-100 shadow-md">
      <CardHeader className="border-b border-irctc-blue-100">
        <CardTitle className="text-irctc-blue-900">Trains Management</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Train</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Train</DialogTitle>
            </DialogHeader>
            <TrainForm onSubmit={async (data) => {
              await adminApi.createTrain(data);
              loadData();
            }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Number</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trains.map((train) => (
              <TableRow key={train.trainID}>
                <TableCell>{train.trainNumber}</TableCell>
                <TableCell>{train.trainName}</TableCell>
                <TableCell>
                  <Badge variant={train.isActive ? 'default' : 'secondary'}>
                    {train.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button className="bg-red-600 hover:bg-red-700 text-white" size="sm" onClick={() => adminApi.deleteTrain(train.trainID).then(loadData)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderCoaches = () => (
    <Card className="border-irctc-blue-100 shadow-md">
      <CardHeader className="border-b border-irctc-blue-100">
        <CardTitle className="text-irctc-blue-900">Coaches Management</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Coach</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Coach</DialogTitle>
            </DialogHeader>
            <CoachForm onSubmit={async (data) => {
              await adminApi.createCoach(data);
              loadData();
            }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Train</TableHead>
              <TableHead>Coach Designation</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Capacity</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {coaches.map((coach) => (
              <TableRow key={coach.coachID}>
                <TableCell>{coach.trainName}</TableCell>
                <TableCell>{coach.coachDesignation}</TableCell>
                <TableCell>{coach.className}</TableCell>
                <TableCell>{coach.seatCapacity}</TableCell>
                <TableCell>
                  <Button className="bg-red-600 hover:bg-red-700 text-white" size="sm" onClick={() => adminApi.deleteCoach(coach.coachID).then(loadData)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderSeats = () => (
    <Card className="border-irctc-blue-100 shadow-md">
      <CardHeader className="border-b border-irctc-blue-100">
        <CardTitle className="text-irctc-blue-900">Seats Management</CardTitle>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Seat</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Seat</DialogTitle>
            </DialogHeader>
            <SeatForm onSubmit={async (data) => {
              await adminApi.createSeat(data);
              loadData();
            }} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Coach</TableHead>
              <TableHead>Seat Number</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Window</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {seats.map((seat) => (
              <TableRow key={seat.seatID}>
                <TableCell>{seat.coachDesignation}</TableCell>
                <TableCell>{seat.seatNumber}</TableCell>
                <TableCell>{seat.seatType}</TableCell>
                <TableCell>{seat.isWindowSeat ? 'Yes' : 'No'}</TableCell>
                <TableCell>
                  <Button className="bg-red-600 hover:bg-red-700 text-white" size="sm" onClick={() => adminApi.deleteSeat(seat.seatID).then(loadData)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  const renderConversionQueue = () => (
    <Card className="border-irctc-blue-100 shadow-md">
      <CardHeader className="border-b border-irctc-blue-100">
        <CardTitle className="text-irctc-blue-900">Seat Conversion Queue</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>PNR</TableHead>
              <TableHead>Passenger</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Position</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {conversionQueue.map((item, index) => (
              <TableRow key={index}>
                <TableCell>{item.pnr_number}</TableCell>
                <TableCell>{item.passenger_name}</TableCell>
                <TableCell>
                  <Badge variant={item.current_status === 'RAC' ? 'secondary' : 'outline'}>
                    {item.current_status}
                  </Badge>
                </TableCell>
                <TableCell>{item.waiting_list_position || item.rac_position}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-irctc-blue-600 mx-auto mb-4"></div>
          <p className="text-irctc-blue-600 font-medium">Loading Admin Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-100">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Dashboard Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="bg-irctc-blue-600 text-white px-4 py-2 rounded-lg hover:bg-irctc-blue-700 transition-colors"
          >
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-irctc-blue-900 shadow-lg flex flex-col min-h-screen lg:relative lg:translate-x-0">
        {/* Header */}
        <div className="p-6 border-b border-irctc-blue-800">
          <h1 className="text-xl font-bold text-white">Admin Dashboard</h1>
          <p className="text-irctc-blue-200 text-sm mt-1">
            Welcome, {adminApi.getAdminUser?.()?.username || 'Admin'}
          </p>
        </div>
        
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { id: 'trains', label: 'Trains', icon: Train },
            { id: 'stations', label: 'Stations', icon: Building2 },
            { id: 'coaches', label: 'Coaches', icon: Car },
            { id: 'seats', label: 'Seats', icon: Armchair },
            { id: 'bookings', label: 'Bookings', icon: FileText },
            { id: 'users', label: 'Users', icon: Users },
          
          ].map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left ${
                  activeTab === item.id 
                    ? 'bg-irctc-orange-600 text-white shadow-md' 
                    : 'text-irctc-blue-100 hover:bg-irctc-blue-800'
                }`}
              >
                <IconComponent className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>
        
        {/* Logout Button */}
        <div className="p-4 border-t border-irctc-blue-800">
          <Button 
            onClick={handleLogout} 
            className="w-full bg-red-600 hover:bg-red-700 text-white flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto w-full">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b p-4 lg:p-6">
          <h2 className="text-xl lg:text-2xl font-bold text-gray-900 capitalize">
            {activeTab === 'dashboard' ? 'Dashboard Overview' : `${activeTab} Management`}
          </h2>
        </div>
        
        {/* Content Area */}
        <div className="p-4 lg:p-6 max-w-full">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Dashboard Overview */}
              {renderDashboard()}
              
              {/* Status Cards */}
              {renderStatusCards()}
              
              {/* Main Charts */}
              <div className="space-y-6">
                {renderBookingStats()}
                
                {/* Live Update Indicator */}
                <Card className="border-gray-200 shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-gray-600 flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      Live Dashboard
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-gray-500">
                      Last updated: {liveMetrics?.timestamp ? new Date(liveMetrics.timestamp).toLocaleTimeString() : 'Never'}
                    </p>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={loadData}
                      className="mt-2 w-full"
                    >
                      Refresh Data
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeTab === 'trains' && renderTrains()}

          {activeTab === 'stations' && (
            <Card className="border-irctc-blue-100 shadow-md">
              <CardHeader className="border-b border-irctc-blue-100">
                <CardTitle className="text-irctc-blue-900">Stations Management</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Station Code</TableHead>
                      <TableHead>Station Name</TableHead>
                      <TableHead>Zone</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stations && stations.length > 0 ? stations.map((station: any) => (
                      <TableRow key={station.stationID}>
                        <TableCell>{station.stationID}</TableCell>
                        <TableCell className="font-mono">{station.stationCode}</TableCell>
                        <TableCell>{station.stationName}</TableCell>
                        <TableCell>{station.zoneName || 'N/A'}</TableCell>
                        <TableCell>
                          <Badge variant={station.isActive ? "default" : "destructive"}>
                            {station.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          {loading ? 'Loading stations...' : 'No stations found'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {activeTab === 'coaches' && renderCoaches()}

          {activeTab === 'seats' && renderSeats()}

          {activeTab === 'bookings' && (
            <Card className="border-irctc-blue-100 shadow-md">
              <CardHeader className="border-b border-irctc-blue-100">
                <CardTitle className="text-irctc-blue-900">Bookings Management</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>PNR</TableHead>
                      <TableHead>Booking ID</TableHead>
                      <TableHead>Train ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Booking Date</TableHead>
                      <TableHead>Journey Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookingsData && bookingsData.length > 0 ? bookingsData.map((booking: any) => (
                      <TableRow key={booking.bookingID}>
                        <TableCell className="font-mono">{booking.pnrNumber}</TableCell>
                        <TableCell>{booking.bookingID}</TableCell>
                        <TableCell>{booking.trainID}</TableCell>
                        <TableCell>
                          <Badge variant={
                            booking.bookingStatus === 'Confirmed' ? 'default' : 
                            booking.bookingStatus === 'Cancelled' ? 'destructive' : 
                            'secondary'
                          }>
                            {booking.bookingStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>₹{booking.totalAmount?.toLocaleString() || 'N/A'}</TableCell>
                        <TableCell>
                          {booking.bookingDate ? new Date(booking.bookingDate).toLocaleDateString() : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {booking.journeyDate ? new Date(booking.journeyDate).toLocaleDateString() : 'N/A'}
                        </TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                          {loading ? 'Loading bookings...' : 'No bookings found'}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {activeTab === 'users' && (
            <Card className="border-irctc-blue-100 shadow-md">
              <CardHeader className="border-b border-irctc-blue-100">
                <CardTitle className="text-irctc-blue-900">Users Management</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users && users.length > 0 ? users.map((user: any) => (
                      <TableRow key={user.userID}>
                        <TableCell>{user.userID}</TableCell>
                        <TableCell>{user.username}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant={user.isActive ? 'default' : 'secondary'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                          No users data available
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {activeTab === 'queue' && renderConversionQueue()}
        </div>
      </div>
    </div>
  );
};

// Form components
interface TrainFormProps {
  onSubmit: (data: any) => void;
}

const TrainForm: React.FC<TrainFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    trainNumber: '',
    trainName: '',
    isActive: true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="trainNumber">Train Number</Label>
        <Input
          id="trainNumber"
          value={formData.trainNumber}
          onChange={(e) => setFormData({ ...formData, trainNumber: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="trainName">Train Name</Label>
        <Input
          id="trainName"
          value={formData.trainName}
          onChange={(e) => setFormData({ ...formData, trainName: e.target.value })}
          required
        />
      </div>
      <Button type="submit" className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Train</Button>
    </form>
  );
};

interface CoachFormProps {
  onSubmit: (data: any) => void;
}

const CoachForm: React.FC<CoachFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    trainID: '',
    classID: '',
    coachPosition: '',
    coachDesignation: '',
    seatCapacity: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      trainID: Number(formData.trainID),
      classID: Number(formData.classID),
      coachPosition: Number(formData.coachPosition),
      seatCapacity: Number(formData.seatCapacity)
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="trainID">Train ID</Label>
        <Input
          id="trainID"
          type="number"
          value={formData.trainID}
          onChange={(e) => setFormData({ ...formData, trainID: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="classID">Class ID</Label>
        <Input
          id="classID"
          type="number"
          value={formData.classID}
          onChange={(e) => setFormData({ ...formData, classID: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="coachPosition">Position</Label>
        <Input
          id="coachPosition"
          type="number"
          value={formData.coachPosition}
          onChange={(e) => setFormData({ ...formData, coachPosition: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="coachDesignation">Designation</Label>
        <Input
          id="coachDesignation"
          value={formData.coachDesignation}
          onChange={(e) => setFormData({ ...formData, coachDesignation: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="seatCapacity">Seat Capacity</Label>
        <Input
          id="seatCapacity"
          type="number"
          value={formData.seatCapacity}
          onChange={(e) => setFormData({ ...formData, seatCapacity: e.target.value })}
          required
        />
      </div>
      <Button type="submit" className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Coach</Button>
    </form>
  );
};

interface SeatFormProps {
  onSubmit: (data: any) => void;
}

const SeatForm: React.FC<SeatFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState({
    coachID: '',
    seatNumber: '',
    seatType: 'Lower',
    isWindowSeat: 'false'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      coachID: Number(formData.coachID),
      isWindowSeat: formData.isWindowSeat === 'true'
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="coachID">Coach ID</Label>
        <Input
          id="coachID"
          type="number"
          value={formData.coachID}
          onChange={(e) => setFormData({ ...formData, coachID: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="seatNumber">Seat Number</Label>
        <Input
          id="seatNumber"
          value={formData.seatNumber}
          onChange={(e) => setFormData({ ...formData, seatNumber: e.target.value })}
          required
        />
      </div>
      <div>
        <Label htmlFor="seatType">Seat Type</Label>
        <Select value={formData.seatType} onValueChange={(value) => setFormData({ ...formData, seatType: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Lower">Lower</SelectItem>
            <SelectItem value="Middle">Middle</SelectItem>
            <SelectItem value="Upper">Upper</SelectItem>
            <SelectItem value="Side_Lower">Side Lower</SelectItem>
            <SelectItem value="Side_Upper">Side Upper</SelectItem>
            <SelectItem value="Seating">Seating</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="isWindowSeat">Window Seat</Label>
        <Select value={formData.isWindowSeat} onValueChange={(value) => setFormData({ ...formData, isWindowSeat: value })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="false">No</SelectItem>
            <SelectItem value="true">Yes</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white">Add Seat</Button>
    </form>
  );
};

export default AdminDashboard;