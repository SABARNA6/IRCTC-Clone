import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter, ArrowUpDown } from 'lucide-react';
import TrainCard from '@/components/TrainCard';
import trainsData from '@/data/trains.json';

const SearchResults = () => {
  const [location] = useLocation();
  const [trains, setTrains] = useState([]);
  const [searchData, setSearchData] = useState(null);
  const [sortBy, setSortBy] = useState('departure');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    trainType: 'all',
    departureTime: 'all',
    class: 'all'
  });

  useEffect(() => {
    const data = sessionStorage.getItem('searchData');
    if (data) {
      const parsed = JSON.parse(data);
      setSearchData(parsed);
      
      // Filter trains based on search criteria
      let filteredTrains = trainsData.trains;
      
      // Filter by route (simplified - in real app this would be more complex)
      if (parsed.from && parsed.to) {
        filteredTrains = filteredTrains.filter(train => {
          return train.from.toLowerCase().includes(parsed.from.toLowerCase()) ||
                 train.to.toLowerCase().includes(parsed.to.toLowerCase());
        });
      }
      
      // Filter by class if specified
      if (parsed.class && parsed.class !== 'All Classes') {
        filteredTrains = filteredTrains.filter(train => 
          train.classes[parsed.class]
        );
      }
      
      // Filter by available berth if requested
      if (parsed.availableBerth) {
        filteredTrains = filteredTrains.filter(train =>
          Object.values(train.classes).some(cls => cls.available > 0)
        );
      }
      
      setTrains(filteredTrains);
    }
  }, []);

  const sortTrains = (trainsList, sortType) => {
    const sorted = [...trainsList];
    
    switch (sortType) {
      case 'departure':
        return sorted.sort((a, b) => a.departure.localeCompare(b.departure));
      case 'duration':
        return sorted.sort((a, b) => {
          const getDurationMinutes = (duration) => {
            const [hours, mins] = duration.split('h ');
            return parseInt(hours) * 60 + parseInt(mins.replace('m', ''));
          };
          return getDurationMinutes(a.duration) - getDurationMinutes(b.duration);
        });
      case 'price':
        return sorted.sort((a, b) => {
          const getMinPrice = (train) => Math.min(...Object.values(train.classes).map(c => c.price));
          return getMinPrice(a) - getMinPrice(b);
        });
      default:
        return sorted;
    }
  };

  const filteredAndSortedTrains = sortTrains(trains, sortBy);

  if (!searchData) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">No search data found</h2>
        <p className="text-gray-600 mb-8">Please search for trains from the home page.</p>
        <Button 
          onClick={() => window.location.href = '/'}
          className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
        >
          Go to Home
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Search Summary */}
      <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <div>
              <span className="text-gray-600">From:</span>
              <span className="font-semibold ml-2">{searchData.from}</span>
            </div>
            <div>
              <span className="text-gray-600">To:</span>
              <span className="font-semibold ml-2">{searchData.to}</span>
            </div>
            <div>
              <span className="text-gray-600">Date:</span>
              <span className="font-semibold ml-2">{searchData.date}</span>
            </div>
            {searchData.class !== 'All Classes' && (
              <div>
                <span className="text-gray-600">Class:</span>
                <span className="font-semibold ml-2">{searchData.class}</span>
              </div>
            )}
          </div>
          <Button
            onClick={() => window.location.href = '/'}
            variant="outline"
            size="sm"
          >
            Modify Search
          </Button>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-2xl font-bold text-gray-800">
          Available Trains ({filteredAndSortedTrains.length})
        </h2>
        <div className="flex space-x-4">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Filters
          </Button>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48">
              <ArrowUpDown className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="departure">Sort by Departure</SelectItem>
              <SelectItem value="duration">Sort by Duration</SelectItem>
              <SelectItem value="price">Sort by Price</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h3 className="font-semibold text-gray-800 mb-4">Filter Trains</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Train Type</label>
              <Select value={filters.trainType} onValueChange={(value) => setFilters(prev => ({ ...prev, trainType: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Trains</SelectItem>
                  <SelectItem value="rajdhani">Rajdhani</SelectItem>
                  <SelectItem value="shatabdi">Shatabdi</SelectItem>
                  <SelectItem value="express">Express</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Departure Time</label>
              <Select value={filters.departureTime} onValueChange={(value) => setFilters(prev => ({ ...prev, departureTime: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Times</SelectItem>
                  <SelectItem value="morning">Morning (6AM - 12PM)</SelectItem>
                  <SelectItem value="afternoon">Afternoon (12PM - 6PM)</SelectItem>
                  <SelectItem value="evening">Evening (6PM - 12AM)</SelectItem>
                  <SelectItem value="night">Night (12AM - 6AM)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Class</label>
              <Select value={filters.class} onValueChange={(value) => setFilters(prev => ({ ...prev, class: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  <SelectItem value="1A">AC First Class</SelectItem>
                  <SelectItem value="2A">AC 2 Tier</SelectItem>
                  <SelectItem value="3A">AC 3 Tier</SelectItem>
                  <SelectItem value="SL">Sleeper</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* Train Results */}
      {filteredAndSortedTrains.length === 0 ? (
        <div className="text-center py-16">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">No trains found</h3>
          <p className="text-gray-600 mb-8">
            Try modifying your search criteria or selecting different dates.
          </p>
          <Button 
            onClick={() => window.location.href = '/'}
            className="bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white"
          >
            New Search
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredAndSortedTrains.map((train) => (
            <TrainCard key={train.id} train={train} />
          ))}
        </div>
      )}

      {/* Help Text */}
      <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
        <h3 className="font-semibold text-irctc-blue-900 mb-2">Need Help?</h3>
        <p className="text-irctc-blue-700 text-sm">
          Use our chatbot for quick assistance or call customer care at 14646
        </p>
      </div>
    </div>
  );
};

export default SearchResults;
