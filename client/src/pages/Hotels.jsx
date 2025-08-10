import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, Star, Wifi, Car, Coffee, Dumbbell, Waves } from 'lucide-react';
import hotelsData from '@/data/hotels.json';
import { useToast } from '@/hooks/use-toast';

const Hotels = () => {
  const [searchForm, setSearchForm] = useState({
    city: '',
    checkIn: '',
    checkOut: '',
    guests: '1',
    rooms: '1'
  });
  const [filteredHotels, setFilteredHotels] = useState(hotelsData.hotels);
  const [filters, setFilters] = useState({
    priceRange: 'all',
    rating: 'all',
    amenities: 'all'
  });
  const { toast } = useToast();

  const handleSearch = (e) => {
    e.preventDefault();
    
    if (!searchForm.city || !searchForm.checkIn || !searchForm.checkOut) {
      toast({
        title: "Missing Information",
        description: "Please fill in all search fields",
        variant: "destructive"
      });
      return;
    }

    const checkInDate = new Date(searchForm.checkIn);
    const checkOutDate = new Date(searchForm.checkOut);
    
    if (checkOutDate <= checkInDate) {
      toast({
        title: "Invalid Dates",
        description: "Check-out date must be after check-in date",
        variant: "destructive"
      });
      return;
    }

    // Filter hotels based on search criteria
    let filtered = hotelsData.hotels;
    
    if (searchForm.city) {
      filtered = filtered.filter(hotel => 
        hotel.location.toLowerCase().includes(searchForm.city.toLowerCase()) ||
        hotel.name.toLowerCase().includes(searchForm.city.toLowerCase())
      );
    }

    setFilteredHotels(filtered);
    
    toast({
      title: "Search Complete",
      description: `Found ${filtered.length} hotels in ${searchForm.city}`,
    });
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
    toast({
      title: "Booking Initiated",
      description: `Redirecting to booking page for ${hotel.name}`,
    });
    // In a real app, this would navigate to booking flow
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
                  <Input
                    id="city"
                    type="text"
                    placeholder="Enter city or station name"
                    value={searchForm.city}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, city: e.target.value }))}
                    required
                  />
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
                  setFilteredHotels(hotelsData.hotels);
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
      </div>
    </div>
  );
};

export default Hotels;
