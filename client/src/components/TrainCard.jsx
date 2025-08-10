import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin } from 'lucide-react';
import BookingModal from './BookingModal';

const TrainCard = ({ train }) => {
  const [showBooking, setShowBooking] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);

  const handleClassSelect = (classCode, classData) => {
    if (classData.available === 0 && !classData.status.includes('WL') && !classData.status.includes('RAC')) {
      return; // Don't allow booking for unavailable classes
    }
    setSelectedClass({ code: classCode, ...classData });
    setShowBooking(true);
  };

  const getStatusColor = (status) => {
    if (status === 'Available') return 'bg-green-100 text-green-800';
    if (status.includes('RAC')) return 'bg-yellow-100 text-yellow-800';
    if (status.includes('WL')) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getClassFullName = (code) => {
    const names = {
      '1A': 'AC First Class',
      '2A': 'AC 2 Tier',
      '3A': 'AC 3 Tier',
      'SL': 'Sleeper',
      '2S': 'Second Sitting',
      'CC': 'Chair Car',
      'EC': 'Executive Chair Car'
    };
    return names[code] || code;
  };

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl shadow-md hover:shadow-lg transition-shadow p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <div className="flex items-center space-x-4 mb-4">
              <h3 className="text-lg font-bold text-gray-800">{train.name}</h3>
              <Badge className="bg-green-100 text-green-800">
                Runs Daily
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600">Departure</p>
                <p className="font-semibold text-gray-800 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {train.departure} | {train.from}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Duration</p>
                <p className="font-semibold text-gray-800">{train.duration}</p>
                <div className="w-full bg-gray-200 h-1 rounded-full mt-2">
                  <div className="bg-irctc-blue-600 h-1 rounded-full w-1/3"></div>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Arrival</p>
                <p className="font-semibold text-gray-800 flex items-center justify-end gap-2">
                  <MapPin className="w-4 h-4" />
                  {train.arrival} | {train.to}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Class Options */}
        <div className="border-t pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.entries(train.classes).map(([classCode, classData]) => (
              <div
                key={classCode}
                className={`border border-gray-200 rounded-lg p-3 transition-colors cursor-pointer ${
                  classData.available === 0 && !classData.status.includes('WL') && !classData.status.includes('RAC') 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:border-irctc-blue-300'
                }`}
                onClick={() => handleClassSelect(classCode, classData)}
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-gray-800">{classCode}</span>
                  <Badge className={getStatusColor(classData.status)}>
                    {classData.status}
                  </Badge>
                </div>
                <p className="text-lg font-bold text-gray-800">₹{classData.price.toLocaleString()}</p>
                <p className="text-xs text-gray-600">{getClassFullName(classCode)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showBooking && (
        <BookingModal
          train={train}
          selectedClass={selectedClass}
          onClose={() => setShowBooking(false)}
        />
      )}
    </>
  );
};

export default TrainCard;
