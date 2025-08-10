import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { getUserBookings, cancelBooking } from '@/utils/storage';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, MapPin, Users, CreditCard, Search, X } from 'lucide-react';

const BookingHistory = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [searchPnr, setSearchPnr] = useState('');
  const [filteredBookings, setFilteredBookings] = useState([]);

  useEffect(() => {
    if (!user) {
      setLocation('/');
      return;
    }
    
    const userBookings = getUserBookings(user.id);
    setBookings(userBookings);
    setFilteredBookings(userBookings);
  }, [user, setLocation]);

  useEffect(() => {
    if (searchPnr) {
      const filtered = bookings.filter(booking => 
        booking.pnr.toLowerCase().includes(searchPnr.toLowerCase()) ||
        booking.trainName.toLowerCase().includes(searchPnr.toLowerCase())
      );
      setFilteredBookings(filtered);
    } else {
      setFilteredBookings(bookings);
    }
  }, [searchPnr, bookings]);

  const handleCancelBooking = (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking?')) {
      const success = cancelBooking(bookingId);
      if (success) {
        toast({
          title: "Booking Cancelled",
          description: "Your booking has been cancelled successfully.",
        });
        
        // Refresh bookings
        const userBookings = getUserBookings(user.id);
        setBookings(userBookings);
        setFilteredBookings(userBookings);
      } else {
        toast({
          title: "Error",
          description: "Failed to cancel booking. Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  const getStatusColor = (status) => {
    if (status === 'Confirmed') return 'bg-green-100 text-green-800';
    if (status === 'Cancelled') return 'bg-red-100 text-red-800';
    if (status.includes('RAC')) return 'bg-yellow-100 text-yellow-800';
    if (status.includes('WL')) return 'bg-orange-100 text-orange-800';
    return 'bg-gray-100 text-gray-800';
  };

  const canCancelBooking = (booking) => {
    if (booking.status === 'Cancelled') return false;
    
    const journeyDate = new Date(booking.date);
    const now = new Date();
    const hoursDiff = (journeyDate - now) / (1000 * 60 * 60);
    
    return hoursDiff > 4; // Can cancel if journey is more than 4 hours away
  };

  if (!user) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">My Bookings</h1>
          <Button 
            onClick={() => setLocation('/')}
            className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
          >
            Book New Ticket
          </Button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by PNR or train name..."
              value={searchPnr}
              onChange={(e) => setSearchPnr(e.target.value)}
              className="pl-10 pr-10"
            />
            {searchPnr && (
              <button
                onClick={() => setSearchPnr('')}
                className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <div className="mb-4">
                <Calendar className="h-16 w-16 text-gray-300 mx-auto" />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">
                {searchPnr ? 'No matching bookings found' : 'No bookings yet'}
              </h3>
              <p className="text-gray-600 mb-6">
                {searchPnr 
                  ? 'Try searching with a different PNR or train name.'
                  : 'Start your journey by booking your first train ticket!'
                }
              </p>
              {!searchPnr && (
                <Button 
                  onClick={() => setLocation('/')}
                  className="bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                >
                  Book Your First Ticket
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {filteredBookings.map((booking) => (
              <Card key={booking.id} className="overflow-hidden">
                <CardHeader className="bg-gray-50">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg font-bold text-gray-800">
                        {booking.trainName}
                      </CardTitle>
                      <p className="text-sm text-gray-600 mt-1">
                        PNR: <span className="font-mono font-semibold">{booking.pnr}</span>
                      </p>
                    </div>
                    <Badge className={getStatusColor(booking.status)}>
                      {booking.status}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Route</p>
                        <p className="font-semibold">{booking.from} → {booking.to}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <Calendar className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Journey Date</p>
                        <p className="font-semibold">
                          {new Date(booking.date).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <Users className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Class & Passengers</p>
                        <p className="font-semibold">
                          {booking.className} ({booking.passengers.length} Passenger{booking.passengers.length > 1 ? 's' : ''})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <CreditCard className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Total Fare</p>
                        <p className="font-semibold text-lg">₹{booking.fare.total.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>

                  {/* Passenger Details */}
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-800 mb-3">Passengers</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {booking.passengers.map((passenger, index) => (
                        <div key={index} className="bg-gray-50 rounded-lg p-3">
                          <p className="font-medium">{passenger.name}</p>
                          <p className="text-sm text-gray-600">
                            {passenger.age} years, {passenger.gender}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="flex justify-between items-center text-sm text-gray-600 border-t pt-4">
                    <p>
                      Booked on: {new Date(booking.bookedAt).toLocaleDateString('en-IN')} at{' '}
                      {new Date(booking.bookedAt).toLocaleTimeString('en-IN')}
                    </p>
                    {canCancelBooking(booking) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelBooking(booking.id)}
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        Cancel Booking
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Help Section */}
        <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-irctc-blue-900 mb-2">Need Help?</h3>
          <p className="text-irctc-blue-700 text-sm mb-4">
            For cancellation, refund status, or other queries
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              className="border-irctc-blue-600 text-irctc-blue-600 hover:bg-irctc-blue-600 hover:text-white"
            >
              Customer Care: 14646
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="border-irctc-blue-600 text-irctc-blue-600 hover:bg-irctc-blue-600 hover:text-white"
            >
              Refund Status
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingHistory;
