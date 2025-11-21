import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { MapPin } from 'lucide-react';
import stationsData from '@/data/stations.json';

const SearchForm = () => {
  const [, setLocation] = useLocation();
  const [searchData, setSearchData] = useState({
    from: '',
    to: '',
    date: '',
    class: 'All Classes',
    pwdConcession: false,
    flexibleDate: false,
    availableBerth: false
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!searchData.from || !searchData.to || !searchData.date) {
      alert('Please fill all required fields');
      return;
    }
    
    try {
      // Resolve station IDs before storing search data
      const stationsRes = await fetch('/api/stations');
      let searchDataWithIds = { ...searchData };
      
      if (stationsRes.ok) {
        const { stations: allStations } = await stationsRes.json();
        const normalize = (s = '') => String(s || '').toLowerCase().trim().replace(/\b(jn|junction)\b/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
        
        // Find source station
        const sourceStation = allStations.find(s => {
          const normalizedName = normalize(s.stationName || '');
          const normalizedFrom = normalize(searchData.from);
          return normalizedName === normalizedFrom || 
                 normalizedName.includes(normalizedFrom) ||
                 (s.stationCode && String(s.stationCode).toLowerCase() === normalizedFrom.toLowerCase());
        });
        
        // Find destination station
        const destStation = allStations.find(s => {
          const normalizedName = normalize(s.stationName || '');
          const normalizedTo = normalize(searchData.to);
          return normalizedName === normalizedTo || 
                 normalizedName.includes(normalizedTo) ||
                 (s.stationCode && String(s.stationCode).toLowerCase() === normalizedTo.toLowerCase());
        });
        
        if (sourceStation) {
          searchDataWithIds.source_station_id = sourceStation.stationID;
          searchDataWithIds.sourceStationID = sourceStation.stationID;
        }
        
        if (destStation) {
          searchDataWithIds.destination_station_id = destStation.stationID;
          searchDataWithIds.destinationStationID = destStation.stationID;
        }
        
        console.log('🔍 Station resolution:', {
          from: searchData.from,
          to: searchData.to,
          sourceStation: sourceStation?.stationName,
          destStation: destStation?.stationName,
          source_station_id: sourceStation?.stationID,
          destination_station_id: destStation?.stationID
        });
      }
      
      // Store search data with station IDs in sessionStorage
      sessionStorage.setItem('searchData', JSON.stringify(searchDataWithIds));
      console.log('💾 Stored search data:', searchDataWithIds);
      setLocation('/search');
    } catch (error) {
      console.error('❌ Error resolving station IDs:', error);
      // Fallback: store without IDs and let SearchResults handle resolution
      sessionStorage.setItem('searchData', JSON.stringify(searchData));
      setLocation('/search');
    }
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <section className="relative py-16">
      {/* Background with railway station image */}
      <div 
        className="absolute inset-0 bg-gradient-to-r from-irctc-blue-900 to-irctc-blue-700"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1474487548417-781cb71495f3?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'overlay'
        }}
      />
      
      <div className="relative container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-2xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">BOOK TICKET</h2>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">From</Label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Enter departure city"
                      value={searchData.from}
                      onChange={(e) => setSearchData(prev => ({ ...prev, from: e.target.value }))}
                      className="pr-10"
                      list="fromStations"
                      required
                    />
                    <MapPin className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <datalist id="fromStations">
                      {stationsData.stations.map(station => (
                        <option key={station.code} value={station.name}>
                          {station.name} - {station.city}
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">To</Label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Enter destination city"
                      value={searchData.to}
                      onChange={(e) => setSearchData(prev => ({ ...prev, to: e.target.value }))}
                      className="pr-10"
                      list="toStations"
                      required
                    />
                    <MapPin className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <datalist id="toStations">
                      {stationsData.stations.map(station => (
                        <option key={station.code} value={station.name}>
                          {station.name} - {station.city}
                        </option>
                      ))}
                    </datalist>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Journey Date</Label>
                  <Input
                    type="date"
                    value={searchData.date}
                    onChange={(e) => setSearchData(prev => ({ ...prev, date: e.target.value }))}
                    min={getTomorrowDate()}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Class</Label>
                  <Select 
                    value={searchData.class} 
                    onValueChange={(value) => setSearchData(prev => ({ ...prev, class: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All Classes">All Classes</SelectItem>
                      <SelectItem value="1A">AC First Class (1A)</SelectItem>
                      <SelectItem value="2A">AC 2 Tier (2A)</SelectItem>
                      <SelectItem value="3A">AC 3 Tier (3A)</SelectItem>
                      <SelectItem value="SL">Sleeper (SL)</SelectItem>
                      <SelectItem value="2S">Second Sitting (2S)</SelectItem>
                      <SelectItem value="CC">Chair Car (CC)</SelectItem>
                      <SelectItem value="EC">Executive Chair Car (EC)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              
              <Button 
                type="submit"
                className="w-full bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white font-semibold py-4 h-auto text-base shadow-lg transition-all duration-300 hover:scale-[1.02]"
              >
                Search Trains
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SearchForm;
