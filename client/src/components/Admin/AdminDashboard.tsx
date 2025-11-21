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
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import { 
  BarChart3, 
  Train, 
  Building2, 
  Car, 
  Armchair, 
  FileText, 
  Users, 
  List,
  LogOut
} from 'lucide-react';

const AdminDashboard = () => {
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardStats, setDashboardStats] = useState(null);
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [coaches, setCoaches] = useState([]);
  const [seats, setSeats] = useState([]);
  const [bookingStats, setBookingStats] = useState(null);
  const [bookingsData, setBookingsData] = useState([]);
  const [users, setUsers] = useState([]);
  const [payments, setPayments] = useState([]);
  const [conversionQueue, setConversionQueue] = useState([]);
  const [loading, setLoading] = useState(true);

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
        queueData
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
        adminApi.getSeatConversionQueue()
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
    } catch (error) {
      console.error('Failed to load admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderDashboard = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      <Card className="border-irctc-blue-200 shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-irctc-blue-700">Total Trains</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-irctc-blue-900">{dashboardStats?.activeTrains || 0}</div>
        </CardContent>
      </Card>
      <Card className="border-irctc-orange-200 shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-irctc-orange-700">Today's Bookings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-irctc-orange-900">{dashboardStats?.bookingsToday || 0}</div>
        </CardContent>
      </Card>
      <Card className="border-irctc-blue-200 shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-irctc-blue-700">Revenue Today</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-irctc-blue-900">₹{dashboardStats?.revenueToday || 0}</div>
        </CardContent>
      </Card>
      <Card className="border-irctc-orange-200 shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-irctc-orange-700">Total Users</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-irctc-orange-900">{dashboardStats?.totalUsers || 0}</div>
        </CardContent>
      </Card>
    </div>
  );

  const renderBookingStats = () => {
    if (!bookingStats) return null;

    const data = bookingStats.statusBreakdown.map(item => ({
      name: item.booking_status,
      value: item.count
    }));

    const COLORS = ['hsl(214, 90%, 45%)', 'hsl(22, 98%, 50%)', 'hsl(214, 100%, 70%)', 'hsl(14, 100%, 70%)'];

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-irctc-blue-100 shadow-md">
          <CardHeader className="border-b border-irctc-blue-100">
            <CardTitle className="text-irctc-blue-900">Booking Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <PieChart width={400} height={300}>
              <Pie
                data={data}
                cx={200}
                cy={150}
                labelLine={false}
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </CardContent>
        </Card>
        <Card className="border-irctc-blue-100 shadow-md">
          <CardHeader className="border-b border-irctc-blue-100">
            <CardTitle className="text-irctc-blue-900">Booking Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Total Bookings:</span>
                <span className="font-bold text-irctc-blue-900">{bookingStats.totalBookings}</span>
              </div>
              <div className="flex justify-between">
                <span>Successful:</span>
                <span className="font-bold text-green-600">{bookingStats.successfulBookings}</span>
              </div>
              <div className="flex justify-between">
                <span>Failed:</span>
                <span className="font-bold text-red-600">{bookingStats.failedBookings}</span>
              </div>
            </div>
          </CardContent>
        </Card>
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
    return <div className="flex justify-center items-center h-64">Loading...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="w-64 bg-irctc-blue-900 shadow-lg flex flex-col">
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
            { id: 'queue', label: 'Queue', icon: List }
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
      <div className="flex-1 overflow-auto">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b p-6">
          <h2 className="text-2xl font-bold text-gray-900 capitalize">
            {activeTab === 'dashboard' ? 'Dashboard Overview' : `${activeTab} Management`}
          </h2>
        </div>
        
        {/* Content Area */}
        <div className="p-6">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {renderDashboard()}
              {renderBookingStats()}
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