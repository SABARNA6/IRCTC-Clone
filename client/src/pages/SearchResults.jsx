import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Filter, ArrowUpDown } from 'lucide-react';
import TrainCard from '@/components/TrainCard';

const SearchResults = () => {
  const [location] = useLocation();
  const [trains, setTrains] = useState([]);
  const [searchData, setSearchData] = useState(null);
  const [sortBy, setSortBy] = useState('departure');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    trainType: 'all',
    departureTime: 'all',
    class: 'all'
  });

  useEffect(() => {
    const data = sessionStorage.getItem('searchData');
    if (data) {
      const parsed = JSON.parse(data);
      // Lookup station IDs from names
      lookupStationIds(parsed);
      setSearchData(parsed);
      fetchTrains(parsed);
    }
  }, []);

  const lookupStationIds = async (searchParams) => {
    try {
      const response = await fetch('/api/stations');
      const { stations: allStations } = await response.json();

      if (allStations && Array.isArray(allStations)) {
        const normalize = (s = '') =>
          String(s || '')
            .toLowerCase()
            .trim()
            .replace(/\b(jn|junction)\b/g, '')   // remove jn/junction
            .replace(/[^a-z0-9\s]/g, ' ')        // remove punctuation
            .replace(/\s+/g, ' ')
            .trim();

        const srcName = normalize(searchParams.from);
        const dstName = normalize(searchParams.to);

        const findStation = (name) => {
          if (!name) return null;
          // exact name/code match first
          let found = allStations.find(s =>
            (s.stationName && normalize(s.stationName) === name) ||
            (s.stationCode && String(s.stationCode).toLowerCase() === name)
          );
          if (found) return found;
          // partial includes match
          found = allStations.find(s => normalize(s.stationName).includes(name) || (s.stationCode && String(s.stationCode).toLowerCase().includes(name)));
          if (found) return found;
          // last resort: startsWith
          return allStations.find(s => normalize(s.stationName).startsWith(name));
        };

        const sourceStation = findStation(srcName);
        const destStation = findStation(dstName);

        const updatedSearchData = {
          ...searchParams,
          source_station_id: sourceStation?.stationID ?? null,
          destination_station_id: destStation?.stationID ?? null
        };

        console.log('Updated searchData with station IDs:', updatedSearchData);
        sessionStorage.setItem('searchData', JSON.stringify(updatedSearchData));
        setSearchData(updatedSearchData);
      }
    } catch (error) {
      console.error('Error looking up station IDs:', error);
    }
  };

  const fetchTrains = async (searchParams) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/trains/search?from=${encodeURIComponent(searchParams.from)}&to=${encodeURIComponent(searchParams.to)}&date=${encodeURIComponent(searchParams.date)}`);
      const data = await response.json();
      
      if (response.ok) {
        // Transform the API response to match the expected format
        const transformedTrains = data.trains.map(train => ({
          id: train.trainID || train.id,
          name: train.trainName || train.name,
          number: train.trainNumber || train.number,
          from: train.departureStation?.stationName || train.fromStation?.name || train.from || 'N/A',
          to: train.arrivalStation?.stationName || train.toStation?.name || train.to || 'N/A',
          departure: train.departureStation?.departureTime || train.departure || train.departureTime || '00:00',
          arrival: train.arrivalStation?.arrivalTime || train.arrival || train.arrivalTime || '00:00',
          duration: train.duration || train.travelTime || '0h 0m',
          runsOn: train.runsOn || train.operatingDays || [],
          maxSpeed: train.maxSpeed || 0,
          totalCoaches: train.totalCoaches || 0,
          classes: train.classes ? train.classes.reduce((acc, cls) => ({
            ...acc,
            [cls.classCode]: {
              available: cls.availableSeats,
              price: parseFloat(cls.basePrice),
              status: cls.status
            }
          }), {}) : {
            // Default classes for database trains without class data
            'SL': { available: 50, price: 500, status: 'available' },
            '3A': { available: 30, price: 1200, status: 'available' },
            '2A': { available: 20, price: 1800, status: 'available' },
            '1A': { available: 10, price: 3000, status: 'available' }
          }
        }));
        
        setTrains(transformedTrains);
      } else {
        console.error('Failed to fetch trains:', data.error);
        setTrains([]);
      }
    } catch (error) {
      console.error('Error fetching trains:', error);
      setTrains([]);
    } finally {
      setLoading(false);
    }
  };

  const sortTrains = (trainsList, sortType) => {
    const sorted = [...trainsList];
    
    switch (sortType) {
      case 'departure':
        return sorted.sort((a, b) => {
          const depA = a.departure || a.departureTime || '00:00';
          const depB = b.departure || b.departureTime || '00:00';
          return depA.localeCompare(depB);
        });
      case 'duration':
        return sorted.sort((a, b) => {
          const getDurationMinutes = (duration) => {
            if (!duration) return 0;
            const [hours, mins] = duration.split('h ');
            return parseInt(hours || 0) * 60 + parseInt((mins || '0').replace('m', ''));
          };
          const durA = a.duration || a.travelTime || '0h 0m';
          const durB = b.duration || b.travelTime || '0h 0m';
          return getDurationMinutes(durA) - getDurationMinutes(durB);
        });
      case 'price':
        return sorted.sort((a, b) => {
          const getMinPrice = (train) => {
            if (train.classes && typeof train.classes === 'object') {
              return Math.min(...Object.values(train.classes).map(c => c.price || 0));
            }
            return train.minPrice || 0;
          };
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

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">Searching trains...</h2>
        <p className="text-gray-600">Please wait while we find the best options for you.</p>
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
          {/* <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Filters
          </Button> */}
          <Select value={sortBy} onValueChange={setSortBy} className="bg-irctc-blue-100">
            <SelectTrigger className="w-48 bg-irctc-orange-50">
              <ArrowUpDown className="w-4 h-4 mr-2 " />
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
          {filteredAndSortedTrains.map((train) => {
            // Format train data to include all necessary information
            const formattedTrain = {
              ...train,
              id: train.trainID || train.id,
              train_id: train.trainID || train.id,
              number: train.trainNumber || train.number,
              name: train.trainName || train.name,
              from: train.departureStation?.stationName || searchData.from,
              to: train.arrivalStation?.stationName || searchData.to,
              departure: train.departureStation?.departureTime || train.departure,
              arrival: train.arrivalStation?.arrivalTime || train.arrival,
              departureStation: train.departureStation,
              arrivalStation: train.arrivalStation
            };
            return (
              <TrainCard key={formattedTrain.id} train={formattedTrain} searchData={searchData} />
            );
          })}
        </div>
      )}

      {/* Help Text */}
      <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
        <h3 className="font-semibold text-irctc-blue-900 mb-2">NOTE !!!</h3>
        <p className="text-irctc-blue-700 text-sm">
            Data Resulted here is Mock Not the Real IRCTC Train Data
        </p>
      </div>
    </div>
  );
};

export default SearchResults;
