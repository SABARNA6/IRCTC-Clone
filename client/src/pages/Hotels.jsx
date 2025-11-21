import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Search, MapPin, Star, Wifi, Car, Coffee, Dumbbell, Waves, Users, Calendar, Phone, Mail } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

const Hotels = () => {
  const [searchForm, setSearchForm] = useState({
    city: '',
    checkIn: '',
    checkOut: '',
    guests: '1',
    rooms: '1'
  });
  const [hotels, setHotels] = useState([]);
  const [filteredHotels, setFilteredHotels] = useState([]);
  const [cities, setCities] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [quotaTypes, setQuotaTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    guestName: '',
    guestEmail: '',
    guestPhone: '',
    guestAddress: '',
    specialRequests: '',
    roomTypeID: '',
    numberOfRooms: 1,
    adults: 1,
    children: 0,
    idType: '',
    idNumber: ''
  });
  const [filters, setFilters] = useState({
    priceRange: 'all',
    rating: 'all',
    amenities: 'all',
    hotelType: 'all'
  });
  const { toast } = useToast();
  const { user, showLoginModal } = useAuth();

  // Fetch initial data on component mount
  useEffect(() => {
    fetchHotelsData();
    fetchCities();
    fetchRoomTypes();
  }, []);

  const fetchHotelsData = async () => {
    try {
      const response = await fetch('/api/hotels');
      if (response.ok) {
        const data = await response.json();
        const hotelList = Array.isArray(data) ? data : (data.hotels || []);
        setHotels(hotelList);
        setFilteredHotels(hotelList);
      } else {
        console.error('Failed to fetch hotels');
        // Fallback to empty array
        setHotels([]);
        setFilteredHotels([]);
      }
    } catch (error) {
      console.error('Error fetching hotels:', error);
      setHotels([]);
      setFilteredHotels([]);
    }
  };

  const fetchCities = async () => {
    try {
      const response = await fetch('/api/hotels/cities');
      if (response.ok) {
        const data = await response.json();
        setCities(Array.isArray(data) ? data : (data.cities || []));
      }
    } catch (error) {
      console.error('Error fetching cities:', error);
      setCities([]);
    }
  };

  const fetchRoomTypes = async () => {
    try {
      const response = await fetch('/api/room-types');
      if (response.ok) {
        const data = await response.json();
        setRoomTypes(Array.isArray(data) ? data : (data.roomTypes || []));
      }
    } catch (error) {
      console.error('Error fetching room types:', error);
      setRoomTypes([]);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    
    if (!searchForm.city || !searchForm.checkIn || !searchForm.checkOut) {
      toast({
        title: "Missing Information",
        description: "Please fill in city, check-in and check-out dates",
        variant: "destructive"
      });
      return;
    }

    const checkInDate = new Date(searchForm.checkIn);
    const checkOutDate = new Date(searchForm.checkOut);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (checkInDate < today) {
      toast({
        title: "Invalid Check-in Date",
        description: "Check-in date cannot be in the past",
        variant: "destructive"
      });
      return;
    }

    if (checkOutDate <= checkInDate) {
      toast({
        title: "Invalid Dates",
        description: "Check-out date must be after check-in date",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Search hotels with availability check
      const searchParams = new URLSearchParams({
        city: searchForm.city,
        checkIn: searchForm.checkIn,
        checkOut: searchForm.checkOut,
        guests: searchForm.guests,
        rooms: searchForm.rooms
      });

      const response = await fetch(`/api/hotels/search?${searchParams}`);
      if (response.ok) {
        const data = await response.json();
        const searchResults = Array.isArray(data) ? data : (data.hotels || []);
        setFilteredHotels(searchResults);
        
        toast({
          title: "Search Complete",
          description: `Found ${searchResults.length} hotels available in ${searchForm.city}`,
        });
      } else {
        throw new Error('Search failed');
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: "Search Failed",
        description: "Unable to search hotels. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = (hotels) => {
    let filtered = [...hotels];

    if (filters.priceRange !== 'all') {
      const [min, max] = filters.priceRange.split('-').map(Number);
      filtered = filtered.filter(hotel => {
        if (max) {
          return hotel.price >= min && hotel.price <= max;
        } else {
          return hotel.price >= min;
        }
      });
    }

    if (filters.rating !== 'all') {
      const minRating = parseFloat(filters.rating);
      filtered = filtered.filter(hotel => hotel.rating >= minRating);
    }

    return filtered;
  };

  const handleBooking = (hotel) => {
    if (!user) {
      showLoginModal();
      return;
    }

    // Pre-fill booking form with user data
    setBookingForm(prev => ({
      ...prev,
      guestName: user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '',
      guestEmail: user.email || '',
      guestPhone: user.phoneNumber || '',
    }));
    
    setSelectedHotel(hotel);
    setShowBookingModal(true);
  };

  const validateBookingForm = () => {
    const errors = [];
    
    if (!bookingForm.guestName.trim()) errors.push('Guest name is required');
    if (!bookingForm.guestEmail.trim()) errors.push('Email is required');
    if (!bookingForm.guestPhone.trim()) errors.push('Phone number is required');
    if (!bookingForm.guestAddress.trim()) errors.push('Address is required');
    if (!bookingForm.roomTypeID) errors.push('Room type selection is required');
    if (bookingForm.idType && !bookingForm.idNumber.trim()) errors.push('ID number is required when ID type is selected');
    if (bookingForm.idNumber && !bookingForm.idType) errors.push('ID type is required when ID number is provided');
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (bookingForm.guestEmail && !emailRegex.test(bookingForm.guestEmail)) {
      errors.push('Please enter a valid email address');
    }
    
    // Validate phone format (Indian mobile number)
    const mobileRegex = /^[6-9]\d{9}$/;
    if (bookingForm.guestPhone && !mobileRegex.test(bookingForm.guestPhone)) {
      errors.push('Please enter a valid 10-digit mobile number (6-9)');
    }
    
    return errors;
  };

  const submitHotelBooking = async () => {
    const validationErrors = validateBookingForm();
    if (validationErrors.length > 0) {
      toast({
        title: "Validation Error",
        description: validationErrors[0],
        variant: "destructive"
      });
      return;
    }

    try {
      const bookingData = {
        hotelID: selectedHotel.hotelID,
        userID: user.userID,
        checkInDate: searchForm.checkIn,
        checkOutDate: searchForm.checkOut,
        totalGuests: parseInt(searchForm.guests),
        numberOfRooms: parseInt(bookingForm.numberOfRooms),
        adults: parseInt(bookingForm.adults),
        children: parseInt(bookingForm.children),
        roomTypeID: parseInt(bookingForm.roomTypeID),
        guestDetails: {
          name: bookingForm.guestName,
          email: bookingForm.guestEmail,
          phone: bookingForm.guestPhone,
          address: bookingForm.guestAddress,
          idType: bookingForm.idType,
          idNumber: bookingForm.idNumber
        },
        specialRequests: bookingForm.specialRequests,
        bookingStatus: 'Confirmed'
      };

      const response = await fetch('/api/hotel-bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData)
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Booking Confirmed!",
          description: `Your hotel booking has been confirmed. Booking ID: ${result.bookingID}`,
        });
        setShowBookingModal(false);
        setBookingForm({
          guestName: '',
          guestEmail: '',
          guestPhone: '',
          guestAddress: '',
          specialRequests: '',
          roomTypeID: '',
          numberOfRooms: 1,
          adults: 1,
          children: 0,
          idType: '',
          idNumber: ''
        });
      } else {
        throw new Error('Booking failed');
      }
    } catch (error) {
      console.error('Booking error:', error);
      toast({
        title: "Booking Failed",
        description: "Unable to complete booking. Please try again.",
        variant: "destructive"
      });
    }
  };

  const getAmenityIcon = (amenity) => {
    const icons = {
      'WiFi': Wifi,
      'AC': Coffee,
      'Parking': Car,
      'Gym': Dumbbell,
      'Pool': Waves,
      'Spa': Star
    };
    return icons[amenity] || Coffee;
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  const getDayAfterTomorrowDate = () => {
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    return dayAfter.toISOString().split('T')[0];
  };

  const displayedHotels = applyFilters(filteredHotels);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">Hotels & Accommodation</h1>
          <p className="text-gray-600">
            Find comfortable stays near railway stations and popular destinations
          </p>
        </div>

        {/* Search Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Search Hotels
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="city">City / Station</Label>
                  {cities.length > 0 ? (
                    <Select
                      value={searchForm.city}
                      onValueChange={(value) => setSearchForm(prev => ({ ...prev, city: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select city or station" />
                      </SelectTrigger>
                      <SelectContent>
                        {cities.map((city) => (
                          <SelectItem key={city} value={city}>
                            {city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="city"
                      type="text"
                      placeholder="Enter city or station name"
                      value={searchForm.city}
                      onChange={(e) => setSearchForm(prev => ({ ...prev, city: e.target.value }))}
                      required
                    />
                  )}
                </div>
                <div>
                  <Label htmlFor="checkIn">Check-in Date</Label>
                  <Input
                    id="checkIn"
                    type="date"
                    value={searchForm.checkIn}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, checkIn: e.target.value }))}
                    min={getTomorrowDate()}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="checkOut">Check-out Date</Label>
                  <Input
                    id="checkOut"
                    type="date"
                    value={searchForm.checkOut}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, checkOut: e.target.value }))}
                    min={getDayAfterTomorrowDate()}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="guests">Guests</Label>
                  <Select value={searchForm.guests} onValueChange={(value) => setSearchForm(prev => ({ ...prev, guests: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 Guest</SelectItem>
                      <SelectItem value="2">2 Guests</SelectItem>
                      <SelectItem value="3">3 Guests</SelectItem>
                      <SelectItem value="4">4 Guests</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white font-semibold py-3 h-auto"
              >
                Search Hotels
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h3 className="font-semibold text-gray-800 mb-4">Filter Results</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label>Price Range</Label>
                <Select value={filters.priceRange} onValueChange={(value) => setFilters(prev => ({ ...prev, priceRange: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Prices</SelectItem>
                    <SelectItem value="0-1500">Under ₹1,500</SelectItem>
                    <SelectItem value="1500-3000">₹1,500 - ₹3,000</SelectItem>
                    <SelectItem value="3000-5000">₹3,000 - ₹5,000</SelectItem>
                    <SelectItem value="5000">Above ₹5,000</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Minimum Rating</Label>
                <Select value={filters.rating} onValueChange={(value) => setFilters(prev => ({ ...prev, rating: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Ratings</SelectItem>
                    <SelectItem value="4.5">4.5+ Stars</SelectItem>
                    <SelectItem value="4.0">4.0+ Stars</SelectItem>
                    <SelectItem value="3.5">3.5+ Stars</SelectItem>
                    <SelectItem value="3.0">3.0+ Stars</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Amenities</Label>
                <Select value={filters.amenities} onValueChange={(value) => setFilters(prev => ({ ...prev, amenities: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Hotels</SelectItem>
                    <SelectItem value="wifi">WiFi</SelectItem>
                    <SelectItem value="parking">Parking</SelectItem>
                    <SelectItem value="spa">Spa</SelectItem>
                    <SelectItem value="pool">Swimming Pool</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Results Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            Available Hotels ({displayedHotels.length})
          </h2>
        </div>

        {/* Hotels Grid */}
        {displayedHotels.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <MapPin className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Hotels Found</h3>
              <p className="text-gray-600 mb-6">
                Try adjusting your search criteria or filters to find more options.
              </p>
              <Button 
                onClick={() => {
                  setSearchForm({ city: '', checkIn: '', checkOut: '', guests: '1', rooms: '1' });
                  setFilters({ priceRange: 'all', rating: 'all', amenities: 'all' });
                  setFilteredHotels(hotels);
                }}
                className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
              >
                Reset Search
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedHotels.map((hotel) => (
              <Card key={hotel.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <div className="relative">
                  <img 
                    src={hotel.image} 
                    alt={hotel.name}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-4 right-4">
                    <Badge className="bg-white text-gray-800">
                      <Star className="w-3 h-3 mr-1 fill-current text-yellow-500" />
                      {hotel.rating}
                    </Badge>
                  </div>
                </div>
                
                <CardContent className="p-4">
                  <div className="mb-3">
                    <h3 className="font-bold text-gray-800 mb-1">{hotel.name}</h3>
                    <p className="text-sm text-gray-600 flex items-center">
                      <MapPin className="w-3 h-3 mr-1" />
                      {hotel.location}
                    </p>
                  </div>

                  <div className="mb-4">
                    <div className="flex flex-wrap gap-1 mb-2">
                      {hotel.amenities.slice(0, 4).map((amenity, index) => {
                        const IconComponent = getAmenityIcon(amenity);
                        return (
                          <Badge key={index} variant="outline" className="text-xs">
                            <IconComponent className="w-3 h-3 mr-1" />
                            {amenity}
                          </Badge>
                        );
                      })}
                    </div>
                    {hotel.amenities.length > 4 && (
                      <p className="text-xs text-gray-500">
                        +{hotel.amenities.length - 4} more amenities
                      </p>
                    )}
                  </div>

                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-600">Per night</p>
                      <p className="text-lg font-bold text-gray-800">₹{hotel.price.toLocaleString()}</p>
                    </div>
                    <Button
                      onClick={() => handleBooking(hotel)}
                      className="bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                    >
                      Book Now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Info Section */}
        <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-irctc-blue-900 mb-2">Why Book with IRCTC?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-irctc-blue-800">
            <div>
              <Star className="w-5 h-5 mx-auto mb-2" />
              <p>Verified Hotels</p>
            </div>
            <div>
              <MapPin className="w-5 h-5 mx-auto mb-2" />
              <p>Prime Locations</p>
            </div>
            <div>
              <Coffee className="w-5 h-5 mx-auto mb-2" />
              <p>Best Prices</p>
            </div>
          </div>
        </div>

        {/* Hotel Booking Modal */}
        {showBookingModal && selectedHotel && (
          <Dialog open={showBookingModal} onOpenChange={setShowBookingModal}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold text-gray-800">
                  Book Hotel: {selectedHotel.hotelName}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Hotel Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">Booking Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Hotel:</span>
                      <span className="font-medium ml-2">{selectedHotel.hotelName}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Check-in:</span>
                      <span className="font-medium ml-2">{searchForm.checkIn}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Check-out:</span>
                      <span className="font-medium ml-2">{searchForm.checkOut}</span>
                    </div>
                  </div>
                </div>

                {/* Guest Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Guest Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Guest Name *
                      </Label>
                      <Input
                        type="text"
                        placeholder="Enter full name"
                        value={bookingForm.guestName}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, guestName: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Email Address *
                      </Label>
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={bookingForm.guestEmail}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, guestEmail: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number *
                      </Label>
                      <Input
                        type="tel"
                        placeholder="Enter 10-digit mobile number"
                        value={bookingForm.guestPhone}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, guestPhone: e.target.value }))}
                        maxLength={10}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Address *
                      </Label>
                      <Input
                        type="text"
                        placeholder="Enter address"
                        value={bookingForm.guestAddress}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, guestAddress: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Room Selection */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Room Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Room Type *
                      </Label>
                      <Select
                        value={bookingForm.roomTypeID}
                        onValueChange={(value) => setBookingForm(prev => ({ ...prev, roomTypeID: value }))}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select room type" />
                        </SelectTrigger>
                        <SelectContent>
                          {roomTypes.map((roomType) => (
                            <SelectItem key={roomType.roomTypeID} value={roomType.roomTypeID.toString()}>
                              {roomType.typeName} - ₹{roomType.basePrice}/night
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Number of Rooms
                      </Label>
                      <Select
                        value={bookingForm.numberOfRooms.toString()}
                        onValueChange={(value) => setBookingForm(prev => ({ ...prev, numberOfRooms: parseInt(value) }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1,2,3,4,5].map(num => (
                            <SelectItem key={num} value={num.toString()}>{num}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Adults
                      </Label>
                      <Select
                        value={bookingForm.adults.toString()}
                        onValueChange={(value) => setBookingForm(prev => ({ ...prev, adults: parseInt(value) }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[1,2,3,4,5,6].map(num => (
                            <SelectItem key={num} value={num.toString()}>{num}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Children (under 12)
                      </Label>
                      <Select
                        value={bookingForm.children.toString()}
                        onValueChange={(value) => setBookingForm(prev => ({ ...prev, children: parseInt(value) }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {[0,1,2,3,4].map(num => (
                            <SelectItem key={num} value={num.toString()}>{num}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* ID Details */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">ID Details (Optional)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        ID Type
                      </Label>
                      <Select
                        value={bookingForm.idType}
                        onValueChange={(value) => setBookingForm(prev => ({ ...prev, idType: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select ID type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="Aadhaar">Aadhaar Card</SelectItem>
                          <SelectItem value="PAN">PAN Card</SelectItem>
                          <SelectItem value="Voter">Voter ID</SelectItem>
                          <SelectItem value="Passport">Passport</SelectItem>
                          <SelectItem value="Driving_License">Driving License</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        ID Number {bookingForm.idType && "*"}
                      </Label>
                      <Input
                        type="text"
                        placeholder="Enter ID number"
                        value={bookingForm.idNumber}
                        onChange={(e) => setBookingForm(prev => ({ ...prev, idNumber: e.target.value }))}
                        required={!!bookingForm.idType}
                      />
                    </div>
                  </div>
                </div>

                {/* Special Requests */}
                <div>
                  <Label className="block text-sm font-medium text-gray-700 mb-1">
                    Special Requests (Optional)
                  </Label>
                  <textarea
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-irctc-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Any special requests or requirements..."
                    value={bookingForm.specialRequests}
                    onChange={(e) => setBookingForm(prev => ({ ...prev, specialRequests: e.target.value }))}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowBookingModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={submitHotelBooking}
                    className="flex-1 bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                  >
                    Confirm Booking
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
};

export default Hotels;
