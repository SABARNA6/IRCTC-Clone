import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Clock, MapPin } from 'lucide-react';
import BookingModal from './BookingModal';

const TrainCard = ({ train, searchData }) => {
  const [showBooking, setShowBooking] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [classes, setClasses] = useState({});
  const [loading, setLoading] = useState(true);

  // Early return if train data is not available
  if (!train) {
    return <div className="bg-white border border-gray-200 rounded-xl shadow-md p-6">Loading train data...</div>;
  }

  // Fetch available classes for this train from database
  useEffect(() => {
    const fetchTrainClasses = async () => {
      try {
        const trainId = train.trainID || train.id; // Support both trainID and id properties
        const response = await fetch(`/api/trains/${trainId}/classes`);
        const data = await response.json();
        
        if (response.ok && data.classes && Array.isArray(data.classes)) {
          const classSummary = {};
          data.classes.forEach((cls) => {
            if (cls && cls.classCode) {
              const code = cls.classCode || cls.className?.replace(/\s+/g, '').toUpperCase() || 'GEN';
              classSummary[code] = {
                price: (cls.basePrice != null ? cls.basePrice : (cls.price || 300)),
                status: 'Available',
                classId: cls.classID || cls.id
              };
            }
          });
          setClasses(classSummary);
        }
        setLoading(false);
      } catch (error) {
        console.error("Failed to load train classes", error);
        setLoading(false);
      }
    };

    const trainId = train.trainID || train.id; // Support both trainID and id properties
    if (trainId) {
      fetchTrainClasses();
    }
  }, [train.trainID, train.id]);

  const handleClassSelect = (classCode, classData) => {
    setSelectedClass({ code: classCode, ...classData });
    setShowBooking(true);
  };

  const getStatusColor = (status) => {
    if (status === 'Available') return "bg-green-100 text-green-800";
    if (status.includes('RAC')) return "bg-yellow-100 text-yellow-800";
    if (status.includes('WL')) return "bg-red-100 text-red-800";
    return "bg-gray-100 text-gray-800";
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

  const calculateDurationMinutes = (departure, arrival) => {
    if (!departure || !arrival) return 0;
    try {
      const [dh, dm] = departure.split(':').map(Number);
      const [ah, am] = arrival.split(':').map(Number);
      let dep = dh * 60 + dm;
      let arr = ah * 60 + am;
      if (arr < dep) arr += 24 * 60;
      return arr - dep;
    } catch {
      return 0;
    }
  };

  const calculateDuration = (departure, arrival) => {
    const totalMinutes = calculateDurationMinutes(departure, arrival);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours}h ${minutes}m`;
  };

  return (
    <>
      <div className="bg-white border border-gray-200 rounded-xl shadow-md hover:shadow-lg transition-shadow duration-300 p-6">
        <div className="flex justify-between items-start mb-6">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-gray-800">{train.trainName || train.name}</h3>
                <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded-md font-medium">
                  #{train.trainNumber || train.number}
                </span>
              </div>
              <Badge className="bg-green-100 text-green-800">Runs Daily</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-2">Departure</p>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <span className="font-semibold text-gray-800">
                    {train.departureStation?.departureTime || train.departure || 'N/A'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {train.departureStation?.stationName || train.from}
                </p>
              </div>

              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">Duration</p>
                <p className="font-semibold text-gray-800">
                  {calculateDuration(
                    train.departureStation?.departureTime || train.departure,
                    train.arrivalStation?.arrivalTime || train.arrival
                  )}
                </p>
                <div className="w-full bg-gray-200 h-1 rounded-full mt-2">
                  <div
                    className="bg-blue-600 h-1 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (calculateDurationMinutes(
                            train.departureStation?.departureTime || train.departure,
                            train.arrivalStation?.arrivalTime || train.arrival
                          ) / (24 * 60)) * 100
                        )
                      )}%`
                    }}
                  />
                </div>
              </div>

              <div className="text-right">
                <p className="text-sm text-gray-600 mb-2">Arrival</p>
                <div className="flex items-center justify-end gap-2">
                  <MapPin className="w-4 h-4 text-green-600" />
                  <span className="font-semibold text-gray-800">
                    {train.arrivalStation?.arrivalTime || train.arrival || 'N/A'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  {train.arrivalStation?.stationName || train.to}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <p className="text-center text-gray-500 py-4">Loading available classes...</p>
        )}

        {/* Class Options - Only show if classes are loaded */}
        {!loading && Object.keys(classes).length > 0 && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <h4 className="text-lg font-semibold mb-4 text-gray-800">Choose Your Class</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(classes).map(([classCode, classData]) => (
                <div
                  key={classCode}
                  className="border border-gray-200 rounded-lg p-3 cursor-pointer transition-all duration-200 hover:border-blue-300 hover:shadow-md bg-white"
                  onClick={() => handleClassSelect(classCode, classData)}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-lg text-gray-800">{classCode}</span>
                    <Badge className={getStatusColor(classData.status)}>
                      {classData.status}
                    </Badge>
                  </div>
                  <p className="text-xl font-bold text-gray-800 mb-1">₹{classData.price}</p>
                  <p className="text-xs text-gray-600">{getClassFullName(classCode)}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* No classes available message */}
        {!loading && Object.keys(classes).length === 0 && (
          <div className="border-t border-gray-200 pt-4 mt-4">
            <p className="text-center text-gray-500 py-4">No classes available for this train</p>
          </div>
        )}
      </div>

      {showBooking && (
        <BookingModal
          train={train}
          selectedClass={selectedClass}
          searchData={searchData}
          onClose={() => setShowBooking(false)}
        />
      )}
    </>
  );
};

export default TrainCard;
