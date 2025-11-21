import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, Calendar, Clock, Users, Train, RefreshCw } from 'lucide-react';
import { bookingApi } from '@/services/bookingApi';
import { useToast } from '@/hooks/use-toast';

const PnrStatus = () => {
  const [pnr, setPnr] = useState('');
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const { toast } = useToast();

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!pnr || pnr.length !== 10) {
      toast({
        title: "Invalid PNR",
        description: "Please enter a valid 10-digit PNR number",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setSearched(true);

    try {
      const bookingData = await bookingApi.getBookingByPnr(pnr);
      
      // Transform the booking data to match expected structure
      const transformedBooking = {
        pnr: bookingData.booking?.pnrNumber || bookingData.pnrNumber || pnr,
        status: bookingData.booking?.bookingStatus || bookingData.bookingStatus || bookingData.status || 'Unknown',
        trainName: bookingData.train?.trainName || bookingData.trainName || 'Unknown Train',
        trainNumber: bookingData.train?.trainNumber || bookingData.trainNumber || 'N/A',
        className: bookingData.class?.className || bookingData.className || 'Unknown Class',
        classCode: bookingData.class?.classCode || bookingData.classCode || 'N/A',
        journeyDate: bookingData.booking?.journeyDate || bookingData.journeyDate,
        date: bookingData.booking?.journeyDate || bookingData.journeyDate || bookingData.date,
        bookingDate: bookingData.booking?.bookingDate || bookingData.bookingDate,
        bookedAt: bookingData.booking?.bookingDate || bookingData.bookingDate || bookingData.bookedAt,
        totalAmount: bookingData.booking?.totalAmount || bookingData.totalAmount || 0,
        totalPassengers: bookingData.booking?.totalPassengers || bookingData.totalPassengers || 0,
        isTatkalBooking: bookingData.booking?.isTatkalBooking || bookingData.isTatkalBooking || false,
        // Handle route information (will need to be fetched from stations)
        from: bookingData.from || 'Unknown Origin',
        to: bookingData.to || 'Unknown Destination',
        // Handle fare information
        fare: {
          total: bookingData.booking?.totalAmount || bookingData.totalAmount || 0
        },
        // Handle passengers array - it might be nested or missing
        passengers: bookingData.passengers || bookingData.booking?.passengers || [],
        // Add any other fields that might be needed
        ...bookingData
      };
      
      console.log('Original booking data:', bookingData);
      console.log('Transformed booking data:', transformedBooking);
      
      setBooking(transformedBooking);
      setLoading(false);
    } catch (error) {
      setLoading(false);
      if (error.message === 'PNR_NOT_FOUND') {
        toast({
          title: "PNR Not Found",
          description: "No booking found with this PNR number",
          variant: "destructive"
        });
        setBooking(null);
      } else {
        toast({
          title: "Error",
          description: "Failed to fetch booking details. Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  const getStatusColor = (status) => {
    if (!status || typeof status !== 'string') return 'bg-gray-100 text-gray-800';
    if (status === 'Confirmed') return 'bg-green-100 text-green-800';
    if (status === 'Cancelled') return 'bg-red-100 text-red-800';
    if (status.includes('RAC')) return 'bg-yellow-100 text-yellow-800';
    if (status.includes('WL')) return 'bg-orange-100 text-orange-800';
    return 'bg-gray-100 text-gray-800';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">PNR Status</h1>
          <p className="text-gray-600">
            Enter your 10-digit PNR number to check your booking status
          </p>
        </div>

        {/* Search Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Check PNR Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <Label htmlFor="pnr" className="text-sm font-medium text-gray-700 mb-2 block">
                  PNR Number
                </Label>
                <Input
                  id="pnr"
                  type="text"
                  placeholder="Enter 10-digit PNR number"
                  value={pnr}
                  onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="text-center text-lg font-mono tracking-wider"
                  maxLength={10}
                  required
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white font-semibold py-3 h-auto"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Checking Status...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Check Status
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* PNR Status Result */}
        {searched && !loading && (
          <Card>
            <CardContent className="p-6">
              {booking ? (
                <div className="space-y-6">
                  {/* Header */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{booking.trainName}</h3>
                      <p className="text-gray-600">PNR: {booking.pnr}</p>
                    </div>
                    <Badge className={getStatusColor(booking.status)}>
                      {booking.status}
                    </Badge>
                  </div>

                  {/* Journey Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <MapPin className="h-5 w-5 text-irctc-blue-600" />
                        <div>
                          <p className="text-sm text-gray-600">Journey</p>
                          <p className="font-semibold">{booking.from} → {booking.to}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <Calendar className="h-5 w-5 text-irctc-blue-600" />
                        <div>
                          <p className="text-sm text-gray-600">Date of Journey</p>
                          <p className="font-semibold">{formatDate(booking.date)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center space-x-3">
                        <Train className="h-5 w-5 text-irctc-blue-600" />
                        <div>
                          <p className="text-sm text-gray-600">Class</p>
                          <p className="font-semibold">{booking.className}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <Users className="h-5 w-5 text-irctc-blue-600" />
                        <div>
                          <p className="text-sm text-gray-600">Passengers</p>
                          <p className="font-semibold">
                            {booking.passengers?.length || booking.totalPassengers || 0} Passenger{(booking.passengers?.length || booking.totalPassengers || 0) > 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Passenger Details */}
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-3">Passenger Details</h4>
                    <div className="space-y-2">
                      {booking.passengers && Array.isArray(booking.passengers) && booking.passengers.length > 0 ? (
                        booking.passengers.map((passenger, index) => (
                          <div key={index} className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
                            <div>
                              <p className="font-medium">{passenger.name || 'Unknown Passenger'}</p>
                              <p className="text-sm text-gray-600">{passenger.age || 'N/A'} years, {passenger.gender || 'N/A'}</p>
                            </div>
                            <Badge className={getStatusColor(booking.status)}>
                              {booking.status}
                            </Badge>
                          </div>
                        ))
                      ) : (
                        <div className="bg-gray-50 rounded-lg p-3 text-center text-gray-600">
                          <p>Passenger details not available</p>
                          <p className="text-sm">Total Passengers: {booking.totalPassengers || 0}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Booking Details */}
                  <div className="border-t pt-4 space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>Booking Date:</span>
                      <span>{new Date(booking.bookedAt || booking.bookingDate || new Date()).toLocaleDateString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Fare:</span>
                      <span className="font-semibold text-gray-800">
                        ₹{(booking.fare?.total || booking.totalAmount || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Current Status Info */}
                  <div className="bg-irctc-blue-50 rounded-lg p-4">
                    <h4 className="font-semibold text-irctc-blue-900 mb-2">Current Status</h4>
                    <p className="text-irctc-blue-800 text-sm">
                      {booking.status === 'Confirmed' && 'Your booking is confirmed! Please arrive at the station at least 30 minutes before departure.'}
                      {booking.status === 'Cancelled' && 'This booking has been cancelled. Refund will be processed as per railway rules.'}
                      {booking.status && booking.status.includes('RAC') && 'You are on the RAC (Reservation Against Cancellation) list. You will get a confirmed berth if there are cancellations.'}
                      {booking.status && booking.status.includes('WL') && 'You are on the waiting list. Your ticket will be confirmed based on cancellations.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="mb-4">
                    <Search className="h-16 w-16 text-gray-300 mx-auto" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">PNR Not Found</h3>
                  <p className="text-gray-600 mb-4">
                    No booking found with PNR number: <span className="font-mono">{pnr}</span>
                  </p>
                  <p className="text-sm text-gray-500">
                    Please check your PNR number and try again, or contact customer care at 14646 for assistance.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Help Section */}
        <div className="mt-8 bg-gray-50 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-gray-800 mb-2">Need Help?</h3>
          <p className="text-gray-600 text-sm mb-4">
            Having trouble finding your PNR or need assistance?
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Button variant="outline" size="sm">
              Customer Care: 14646
            </Button>
            <Button variant="outline" size="sm">
              SMS 'PNR {pnr}' to 139
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PnrStatus;
