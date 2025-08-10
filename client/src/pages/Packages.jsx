import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, MapPin, Calendar, Users, Star, Clock, Plane, Train } from 'lucide-react';
import packagesData from '@/data/packages.json';
import { useToast } from '@/hooks/use-toast';

const Packages = () => {
  const [searchForm, setSearchForm] = useState({
    destination: '',
    duration: '',
    type: 'all',
    budget: 'all'
  });
  const [filteredPackages, setFilteredPackages] = useState(packagesData.packages);
  const { toast } = useToast();

  const handleSearch = (e) => {
    e.preventDefault();
    
    let filtered = packagesData.packages;

    if (searchForm.destination) {
      filtered = filtered.filter(pkg =>
        pkg.name.toLowerCase().includes(searchForm.destination.toLowerCase()) ||
        pkg.description.toLowerCase().includes(searchForm.destination.toLowerCase())
      );
    }

    if (searchForm.type !== 'all') {
      filtered = filtered.filter(pkg => pkg.type === searchForm.type);
    }

    if (searchForm.budget !== 'all') {
      const [min, max] = searchForm.budget.split('-').map(Number);
      filtered = filtered.filter(pkg => {
        if (max) {
          return pkg.price >= min && pkg.price <= max;
        } else {
          return pkg.price >= min;
        }
      });
    }

    setFilteredPackages(filtered);
    
    toast({
      title: "Search Complete",
      description: `Found ${filtered.length} packages matching your criteria`,
    });
  };

  const handleBooking = (pkg) => {
    toast({
      title: "Booking Initiated",
      description: `Redirecting to booking page for ${pkg.name}`,
    });
  };

  const getPackageIcon = (type) => {
    const icons = {
      'luxury': Star,
      'international': Plane,
      'domestic': MapPin,
      'heritage': Train
    };
    return icons[type] || MapPin;
  };

  const getTypeColor = (type) => {
    const colors = {
      'luxury': 'bg-purple-100 text-purple-800',
      'international': 'bg-blue-100 text-blue-800',
      'domestic': 'bg-green-100 text-green-800',
      'heritage': 'bg-orange-100 text-orange-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getTypeName = (type) => {
    const names = {
      'luxury': 'Luxury',
      'international': 'International',
      'domestic': 'Domestic',
      'heritage': 'Heritage'
    };
    return names[type] || type;
  };

  // Check if today is a holiday (simplified - weekends)
  const isHoliday = () => {
    const today = new Date();
    return today.getDay() === 0 || today.getDay() === 6;
  };

  const holidayRecommendations = isHoliday() ? 
    packagesData.packages.filter(pkg => pkg.type === 'heritage' || pkg.type === 'domestic') : 
    [];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">Holiday Packages</h1>
          <p className="text-gray-600">
            Discover amazing destinations with our curated travel packages
          </p>
        </div>

        {/* Holiday Recommendations */}
        {isHoliday() && holidayRecommendations.length > 0 && (
          <Card className="mb-8 bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-800">
                <Star className="h-5 w-5" />
                Weekend Special Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-orange-700 mb-4">
                It's weekend! Explore these special heritage and domestic packages perfect for short getaways.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {holidayRecommendations.slice(0, 2).map((pkg) => (
                  <div key={pkg.id} className="bg-white rounded-lg p-4 border border-orange-200">
                    <h4 className="font-semibold text-gray-800">{pkg.name}</h4>
                    <p className="text-sm text-gray-600 mb-2">{pkg.duration}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-orange-600">₹{pkg.price.toLocaleString()}</span>
                      <Button 
                        size="sm" 
                        onClick={() => handleBooking(pkg)}
                        className="bg-orange-600 hover:bg-orange-700 text-white"
                      >
                        Book Now
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5" />
              Find Your Perfect Package
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <Label htmlFor="destination">Destination</Label>
                  <Input
                    id="destination"
                    type="text"
                    placeholder="Search destinations..."
                    value={searchForm.destination}
                    onChange={(e) => setSearchForm(prev => ({ ...prev, destination: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="type">Package Type</Label>
                  <Select value={searchForm.type} onValueChange={(value) => setSearchForm(prev => ({ ...prev, type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="luxury">Luxury</SelectItem>
                      <SelectItem value="international">International</SelectItem>
                      <SelectItem value="domestic">Domestic</SelectItem>
                      <SelectItem value="heritage">Heritage</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="budget">Budget Range</Label>
                  <Select value={searchForm.budget} onValueChange={(value) => setSearchForm(prev => ({ ...prev, budget: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Budgets</SelectItem>
                      <SelectItem value="0-50000">Under ₹50,000</SelectItem>
                      <SelectItem value="50000-100000">₹50,000 - ₹1,00,000</SelectItem>
                      <SelectItem value="100000">Above ₹1,00,000</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    type="submit"
                    className="w-full bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
                  >
                    Search
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Results Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">
            Available Packages ({filteredPackages.length})
          </h2>
        </div>

        {/* Packages Grid */}
        {filteredPackages.length === 0 ? (
          <Card>
            <CardContent className="text-center py-16">
              <MapPin className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Packages Found</h3>
              <p className="text-gray-600 mb-6">
                Try adjusting your search criteria to find more options.
              </p>
              <Button 
                onClick={() => {
                  setSearchForm({ destination: '', duration: '', type: 'all', budget: 'all' });
                  setFilteredPackages(packagesData.packages);
                }}
                className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
              >
                Reset Search
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPackages.map((pkg) => {
              const IconComponent = getPackageIcon(pkg.type);
              return (
                <Card key={pkg.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="relative">
                    <img 
                      src={pkg.image} 
                      alt={pkg.name}
                      className="w-full h-48 object-cover"
                    />
                    <div className="absolute top-4 left-4">
                      <Badge className={getTypeColor(pkg.type)}>
                        <IconComponent className="w-3 h-3 mr-1" />
                        {getTypeName(pkg.type)}
                      </Badge>
                    </div>
                  </div>
                  
                  <CardContent className="p-6">
                    <div className="mb-4">
                      <h3 className="text-xl font-bold text-gray-800 mb-2">{pkg.name}</h3>
                      <p className="text-gray-600 text-sm line-clamp-3 mb-3">{pkg.description}</p>
                      
                      <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {pkg.duration}
                        </div>
                        <div className="flex items-center">
                          <Users className="w-4 h-4 mr-1" />
                          Per Person
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <div>
                        <p className="text-sm text-gray-600">Starting from</p>
                        <p className="text-2xl font-bold text-irctc-orange-600">
                          ₹{pkg.price.toLocaleString()}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleBooking(pkg)}
                        className="bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                      >
                        Book Now
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Featured Packages by Category */}
        <div className="mt-16 space-y-12">
          {/* Luxury Packages */}
          <div>
            <h3 className="text-2xl font-bold text-gray-800 mb-6">Luxury Experiences</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packagesData.packages.filter(pkg => pkg.type === 'luxury').map((pkg) => (
                <Card key={pkg.id} className="group cursor-pointer hover:shadow-lg transition-shadow">
                  <div className="relative overflow-hidden">
                    <img 
                      src={pkg.image} 
                      alt={pkg.name}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-gray-800 mb-2">{pkg.name}</h4>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{pkg.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-irctc-orange-600">
                        ₹{pkg.price.toLocaleString()}
                      </span>
                      <Button 
                        size="sm"
                        onClick={() => handleBooking(pkg)}
                        className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
                      >
                        Explore
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* International Packages */}
          <div>
            <h3 className="text-2xl font-bold text-gray-800 mb-6">International Destinations</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {packagesData.packages.filter(pkg => pkg.type === 'international').map((pkg) => (
                <Card key={pkg.id} className="group cursor-pointer hover:shadow-lg transition-shadow">
                  <div className="relative overflow-hidden">
                    <img 
                      src={pkg.image} 
                      alt={pkg.name}
                      className="w-full h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-gray-800 mb-2">{pkg.name}</h4>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">{pkg.description}</p>
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-bold text-irctc-orange-600">
                        ₹{pkg.price.toLocaleString()}
                      </span>
                      <Button 
                        size="sm"
                        onClick={() => handleBooking(pkg)}
                        className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
                      >
                        Explore
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Why Choose IRCTC Tourism */}
        <div className="mt-16 bg-irctc-blue-50 rounded-lg p-8 text-center">
          <h3 className="text-2xl font-bold text-irctc-blue-900 mb-6">Why Choose IRCTC Tourism?</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="text-center">
              <Star className="w-8 h-8 mx-auto mb-3 text-irctc-blue-600" />
              <h4 className="font-semibold text-irctc-blue-900 mb-2">Trusted Brand</h4>
              <p className="text-sm text-irctc-blue-700">Government of India enterprise</p>
            </div>
            <div className="text-center">
              <MapPin className="w-8 h-8 mx-auto mb-3 text-irctc-blue-600" />
              <h4 className="font-semibold text-irctc-blue-900 mb-2">Best Destinations</h4>
              <p className="text-sm text-irctc-blue-700">Curated travel experiences</p>
            </div>
            <div className="text-center">
              <Users className="w-8 h-8 mx-auto mb-3 text-irctc-blue-600" />
              <h4 className="font-semibold text-irctc-blue-900 mb-2">Expert Guidance</h4>
              <p className="text-sm text-irctc-blue-700">Professional tour managers</p>
            </div>
            <div className="text-center">
              <Calendar className="w-8 h-8 mx-auto mb-3 text-irctc-blue-600" />
              <h4 className="font-semibold text-irctc-blue-900 mb-2">Flexible Booking</h4>
              <p className="text-sm text-irctc-blue-700">Easy cancellation & modifications</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Packages;
