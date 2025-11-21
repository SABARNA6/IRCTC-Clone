import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { authApi } from '@/services/authApi';
import { Calendar, Clock, MapPin, Users, CreditCard, Search, X, DollarSign } from 'lucide-react';

const BookingHistory = () => {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [searchPnr, setSearchPnr] = useState('');
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [cancelledBookings, setCancelledBookings] = useState([]);
  const [showCancelled, setShowCancelled] = useState(false);
  const [cancellationHours, setCancellationHours] = useState(48);

  useEffect(() => {
    if (!user) {
      setLocation('/');
      return;
    }
    
    // Check if we need to force refresh (from booking completion)
    const urlParams = new URLSearchParams(window.location.search);
    const shouldRefresh = urlParams.has('refresh');
    
    fetchUserBookings(shouldRefresh);
    loadCancellationPolicy();
    
    // Clean up URL if refresh parameter was present
    if (shouldRefresh) {
      window.history.replaceState({}, '', '/bookings');
    }
  }, [user, setLocation]);

  // Add effect to refresh bookings when page becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && user) {
        console.log('Page became visible, refreshing bookings...');
        fetchUserBookings();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user]);

  const loadCancellationPolicy = async () => {
    try {
      // For now, use a fixed cancellation policy of 48 hours
      // In the future, this could fetch from an API endpoint
      setCancellationHours(48);
    } catch (error) {
      console.error('Failed to load cancellation policy:', error);
      setCancellationHours(48); // fallback to 48 hours
    }
  };

  const fetchUserBookings = async (forceRefresh = false) => {
    try {
      const userId = user?.userID || user?.id;
      console.log('User object in BookingHistory:', user);
      console.log('Fetching bookings for user:', userId, 'Type:', typeof userId, forceRefresh ? '(force refresh)' : '');
      
      // Add timestamp to prevent caching when refreshing
      const url = forceRefresh 
        ? `/api/bookings/user/${userId}?t=${Date.now()}`
        : `/api/bookings/user/${userId}`;
        
      const response = await fetch(url, {
        headers: authApi.getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        console.log('Raw bookings response:', data);
        
        // Backend now returns array directly
        const rawBookings = Array.isArray(data) ? data : [];
        
        // Flatten the structure for easier frontend use
        const userBookings = rawBookings.map(item => {
          console.log('Processing booking item:', item);
          
          return {
            id: item.booking?.bookingID || item.bookingID,
            pnr: item.booking?.pnrNumber || item.pnrNumber,
            trainName: item.train?.trainName || item.trainName || 'Unknown Train',
            trainNumber: item.train?.trainNumber || item.trainNumber,
            className: item.class?.className || item.className || 'Unknown Class',
            classCode: item.class?.classCode || item.classCode,
            from: item.sourceStation?.stationName || item.sourceStation?.stationCode || 'Unknown',
            to: item.destinationStation?.stationName || item.destinationStation?.stationCode || 'Unknown',
            date: item.booking?.journeyDate || item.journeyDate,
            status: item.booking?.bookingStatus || item.bookingStatus || 'Unknown',
            passengers: Array.isArray(item.passengers) ? item.passengers : [],
            totalAmount: parseFloat(item.booking?.totalAmount || item.totalAmount || 0),
            bookingDate: item.booking?.bookingDate || item.bookingDate || item.createdAt,
            isTatkalBooking: item.booking?.isTatkalBooking || item.isTatkalBooking || false
          };
        });
        
        console.log('Processed bookings:', userBookings);
        setBookings(userBookings);
        
        // Segregate active and cancelled bookings
        const active = userBookings.filter(booking => booking.status !== 'Cancelled');
        const cancelled = userBookings.filter(booking => booking.status === 'Cancelled');
        
        console.log('Active bookings:', active.length, 'Cancelled bookings:', cancelled.length);
        
        setActiveBookings(active);
        setCancelledBookings(cancelled);
        setFilteredBookings(showCancelled ? cancelled : active);
      } else {
        console.error('Failed to fetch bookings:', response.status, response.statusText);
        setBookings([]);
        setFilteredBookings([]);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
      setBookings([]);
      setFilteredBookings([]);
    }
  };

  useEffect(() => {
    const currentBookings = showCancelled ? cancelledBookings : activeBookings;
    
    if (searchPnr && Array.isArray(currentBookings)) {
      const filtered = currentBookings.filter(booking => 
        booking.pnr?.toLowerCase().includes(searchPnr.toLowerCase()) ||
        booking.trainName?.toLowerCase().includes(searchPnr.toLowerCase())
      );
      setFilteredBookings(filtered);
    } else {
      setFilteredBookings(Array.isArray(currentBookings) ? currentBookings : []);
    }
  }, [searchPnr, activeBookings, cancelledBookings, showCancelled]);

  const handleCancelBooking = async (bookingId) => {
    if (window.confirm('Are you sure you want to cancel this booking? This action cannot be undone.')) {
      try {
        const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
          method: 'PUT',
          headers: authApi.getAuthHeaders()
        });
        
        if (response.ok) {
          const result = await response.json();
          
          let description = "Your booking has been cancelled successfully.";
          if (result.releasedSeats > 0) {
            description += ` ${result.releasedSeats} seat${result.releasedSeats > 1 ? 's have' : ' has'} been released and may be allocated to waitlisted passengers.`;
          }
          
          toast({
            title: "Booking Cancelled",
            description: description,
          });
          
          // Refresh bookings
          await fetchUserBookings();
        } else {
          const errorData = await response.json();
          throw new Error(errorData.details || 'Failed to cancel booking');
        }
      } catch (error) {
        console.error('Cancel booking error:', error);
        toast({
          title: "Error",
          description: `Failed to cancel booking: ${error.message}`,
          variant: "destructive"
        });
      }
    }
  };

  const handleDownloadTicket = async (bookingId, pnrNumber) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/ticket`, {
        headers: authApi.getAuthHeaders()
      });
      
      if (!response.ok) {
        throw new Error('Failed to download ticket');
      }

      // Create blob from response
      const blob = await response.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `ticket-${pnrNumber}.txt`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "Ticket Downloaded",
        description: `Ticket for PNR ${pnrNumber} has been downloaded successfully.`,
      });
    } catch (error) {
      console.error('Download ticket error:', error);
      toast({
        title: "Download Failed",
        description: "Failed to download ticket. Please try again.",
        variant: "destructive"
      });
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
    
    if (!booking.date) return false;
    
    const journeyDate = new Date(booking.date);
    const now = new Date();
    const hoursDiff = (journeyDate - now) / (1000 * 60 * 60);
    
    return hoursDiff > cancellationHours; // Use dynamic cancellation hours from database
  };

  if (!user) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">My Bookings</h1>
            <div className="flex items-center mt-4 space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
              <button
                onClick={() => setShowCancelled(false)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  !showCancelled 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Active Bookings ({activeBookings.length})
              </button>
              <button
                onClick={() => setShowCancelled(true)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  showCancelled 
                    ? 'bg-white text-gray-900 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Cancelled Bookings ({cancelledBookings.length})
              </button>
            </div>
          </div>
          <div className="flex gap-3">
            <Button 
              onClick={() => fetchUserBookings(true)}
              variant="outline"
              className="border-irctc-blue-600 text-irctc-blue-600 hover:bg-irctc-blue-50"
            >
              🔄 Refresh
            </Button>
            <Button 
              onClick={() => setLocation('/')}
              className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
            >
              Book New Ticket
            </Button>
          </div>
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
                {searchPnr 
                  ? 'No matching bookings found' 
                  : showCancelled 
                    ? 'No cancelled bookings' 
                    : 'No active bookings yet'
                }
              </h3>
              <p className="text-gray-600 mb-6">
                {searchPnr 
                  ? 'Try searching with a different PNR or train name.'
                  : showCancelled
                    ? 'You have no cancelled bookings at the moment.'
                    : 'Start your journey by booking your first train ticket!'
                }
              </p>
              {!searchPnr && !showCancelled && (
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
            {Array.isArray(filteredBookings) && filteredBookings.map((booking) => (
              <Card 
                key={booking.id} 
                className={`overflow-hidden ${showCancelled ? 'opacity-75 border-red-200' : ''}`}
              >
                <CardHeader className={`${showCancelled ? 'bg-red-50' : 'bg-gray-50'}`}>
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
                        <p className="font-semibold">
                          {booking.from && booking.to ? `${booking.from} → ${booking.to}` : 'Route not available'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <Calendar className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Journey Date</p>
                        <p className="font-semibold">
                          {booking.date ? (() => {
                            try {
                              return new Date(booking.date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              });
                            } catch {
                              return booking.date;
                            }
                          })() : 'Date not available'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <Users className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Class & Passengers</p>
                        <p className="font-semibold">
                          {booking.className} ({(booking.passengers || []).length} Passenger{(booking.passengers || []).length !== 1 ? 's' : ''})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3">
                      <DollarSign className="h-5 w-5 text-irctc-blue-600" />
                      <div>
                        <p className="text-sm text-gray-600">Total Amount</p>
                        <p className="font-semibold text-lg">₹{(booking.totalAmount || 0).toLocaleString('en-IN')}</p>
                      </div>
                    </div>
                  </div>

                  {/* Seat Allocation Summary */}
                  {booking.passengers && booking.passengers.length > 0 && (
                    <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-100">
                      <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                        <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M10 2L3 7v11a2 2 0 002 2h10a2 2 0 002-2V7l-7-5z"/>
                        </svg>
                        Seat Allocation Status
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                          <span>
                            <span className="font-medium text-green-800">Seats Allocated: </span>
                            {booking.passengers.filter(p => (p.seatDetails?.seatNumber || p.seatNumber) && (p.currentStatus === 'Confirmed' || p.currentStatus === 'RAC')).length}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                          <span>
                            <span className="font-medium text-yellow-800">Confirmed (Pending Seats): </span>
                            {booking.passengers.filter(p => p.currentStatus === 'Confirmed' && !(p.seatDetails?.seatNumber || p.seatNumber)).length}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-3 bg-orange-500 rounded-full"></span>
                          <span>
                            <span className="font-medium text-orange-800">Waitlisted: </span>
                            {booking.passengers.filter(p => p.currentStatus === 'Waitlisted').length}
                          </span>
                        </div>
                      </div>
                      
                      {/* Show allocated seats if any passengers have actual seat assignments */}
                      {booking.passengers.filter(p => (p.seatDetails?.seatNumber || p.seatNumber) && (p.currentStatus === 'Confirmed' || p.currentStatus === 'RAC')).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-blue-200">
                          <p className="text-sm text-blue-800 font-medium mb-2">Allocated Seats:</p>
                          <div className="flex flex-wrap gap-2">
                            {booking.passengers
                              .filter(p => (p.seatDetails?.seatNumber || p.seatNumber) && (p.currentStatus === 'Confirmed' || p.currentStatus === 'RAC'))
                              .map((passenger, idx) => {
                                const seatNumber = passenger.seatDetails?.seatNumber || passenger.seatNumber;
                                const coachDesignation = passenger.seatDetails?.coachDesignation || passenger.coachDesignation || 'TBD';
                                
                                return (
                                  <span key={idx} className="px-3 py-1 bg-white border border-blue-200 rounded-full text-sm font-mono">
                                    {seatNumber} ({coachDesignation})
                                  </span>
                                );
                              })}
                          </div>
                        </div>
                      )}
                      
                      {/* Show pending seat allocation message if confirmed passengers don't have seats yet */}
                      {booking.passengers.filter(p => p.currentStatus === 'Confirmed' && !(p.seatDetails?.seatNumber || p.seatNumber)).length > 0 && (
                        <div className="mt-3 pt-3 border-t border-yellow-200">
                          <p className="text-sm text-yellow-800 font-medium mb-2">Pending Seat Allocation:</p>
                          <div className="flex flex-wrap gap-2">
                            {booking.passengers
                              .filter(p => p.currentStatus === 'Confirmed' && !(p.seatDetails?.seatNumber || p.seatNumber))
                              .map((passenger, idx) => (
                                <span key={idx} className="px-3 py-1 bg-yellow-50 border border-yellow-200 rounded-full text-sm">
                                  {passenger.name || passenger.passengerName} - Processing
                                </span>
                              ))}
                          </div>
                          <p className="text-xs text-yellow-700 mt-2">
                            🔄 Seats will be automatically assigned by our system within 1 minute
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Passenger Details */}
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-800 mb-3">
                      Passengers ({(booking.passengers || []).length})
                    </h4>
                    {(booking.passengers || []).length > 0 ? (
                      <div className="grid grid-cols-1 gap-3">
                        {booking.passengers.map((passenger, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-4 border">
                            <div className="flex justify-between items-start mb-2">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <p className="font-medium text-gray-900">
                                    {passenger.name || `Passenger ${index + 1}`}
                                  </p>
                                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                    passenger.currentStatus === 'Confirmed' ? 'bg-green-100 text-green-800' :
                                    passenger.currentStatus === 'RAC' ? 'bg-yellow-100 text-yellow-800' :
                                    passenger.currentStatus === 'Waitlisted' ? 'bg-orange-100 text-orange-800' :
                                    'bg-gray-100 text-gray-800'
                                  }`}>
                                    {passenger.currentStatus || 'Status Unknown'}
                                    {passenger.currentStatus === 'Waitlisted' && passenger.waitingListPosition && 
                                      ` (W/L ${passenger.waitingListPosition})`}
                                    {passenger.currentStatus === 'RAC' && passenger.racPosition && 
                                      ` (RAC ${passenger.racPosition})`}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-600">
                                  {passenger.age ? `${passenger.age} years` : 'Age not specified'}, {passenger.gender || 'Gender not specified'}
                                </p>
                                {passenger.isSeniorCitizen && (
                                  <span className="inline-block bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full mt-1">
                                    Senior Citizen
                                  </span>
                                )}
                              </div>
                              <div className="text-right text-xs text-gray-500">
                                <p>{passenger.berthPreference || 'No Preference'}</p>
                                {passenger.mealPreference && passenger.mealPreference !== 'None' && (
                                  <p>Meal: {passenger.mealPreference}</p>
                                )}
                              </div>
                            </div>
                            
                            {/* Seat Information for Confirmed/RAC Passengers */}
                            {(passenger.currentStatus === 'Confirmed' || passenger.currentStatus === 'RAC') && (
                              <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                                <div className="flex items-center gap-2 mb-1">
                                  <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M10 2L3 7v11a2 2 0 002 2h10a2 2 0 002-2V7l-7-5z"/>
                                  </svg>
                                  <span className="text-sm font-medium text-blue-800">Seat Assignment</span>
                                </div>
                                {(passenger.seatDetails?.seatNumber || passenger.seatNumber) ? (
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                                    <div className="flex items-center gap-1">
                                      <span className="text-blue-700 font-medium">Seat:</span>
                                      <span className="px-2 py-1 bg-white text-blue-900 rounded font-mono text-sm border">
                                        {passenger.seatDetails?.seatNumber || passenger.seatNumber}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <span className="text-blue-700 font-medium">Coach:</span>
                                      <span className="px-2 py-1 bg-white text-blue-900 rounded font-mono text-sm border">
                                        {passenger.seatDetails?.coachDesignation || passenger.coachDesignation || 'TBD'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-1">
                                      <span className="text-blue-700 font-medium">Type:</span>
                                      <span className="text-blue-900 capitalize">
                                        {passenger.seatDetails?.seatType || 'Standard'}
                                      </span>
                                    </div>
                                    {(passenger.seatDetails?.isWindowSeat || passenger.isWindowSeat) && (
                                      <div className="flex items-center gap-1">
                                        <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                                          🪟 Window
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="text-sm text-blue-700">
                                    <div className="flex items-center gap-2">
                                      <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd"/>
                                      </svg>
                                      <span>Seat allocation in progress...</span>
                                    </div>
                                    <p className="text-xs text-blue-600 mt-1">Your seat will be assigned shortly by our automated system.</p>
                                  </div>
                                )}
                              </div>
                            )}
                            
                            {/* Waitlist Information */}
                            {passenger.currentStatus === 'Waitlisted' && (
                              <div className="mt-3 p-3 bg-orange-50 rounded-lg border border-orange-100">
                                <div className="flex items-center gap-2">
                                  <svg className="w-4 h-4 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"/>
                                  </svg>
                                  <span className="text-sm text-orange-800">
                                    Waiting for seat confirmation. Our automated system checks for available seats every 1 minute.
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <p className="text-yellow-800 text-sm">
                          No passenger details available for this booking.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Booking Details */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 text-sm text-gray-600 border-t pt-4">
                    <div>
                      <p className="mb-1">
                        <span className="font-medium">Train:</span> {booking.trainNumber || 'N/A'}
                      </p>
                      <p>
                        <span className="font-medium">Booked on:</span>{' '}
                        {booking.bookingDate ? (() => {
                          try {
                            const date = new Date(booking.bookingDate);
                            return `${date.toLocaleDateString('en-IN')} at ${date.toLocaleTimeString('en-IN')}`;
                          } catch {
                            return booking.bookingDate;
                          }
                        })() : 'N/A'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {/* Show cancel button only for active bookings */}
                      {!showCancelled && canCancelBooking(booking) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCancelBooking(booking.id)}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Cancel Booking
                        </Button>
                      )}
                      
                      {/* Show refund info for cancelled bookings */}
                      {showCancelled && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-gray-600 border-gray-200 cursor-not-allowed"
                          disabled
                        >
                          Refund Processed
                        </Button>
                      )}
                      
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-blue-600 border-blue-200 hover:bg-blue-50"
                        onClick={() => handleDownloadTicket(booking.id, booking.pnrNumber)}
                      >
                        Download Ticket
                      </Button>
                    </div>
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
