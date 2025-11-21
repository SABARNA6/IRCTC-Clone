import React, { useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { 
  Train, 
  Clock, 
  MapPin, 
  Users, 
  IndianRupee, 
  Calendar,
  Plus,
  Save,
  ArrowRight,
  Trash2
} from 'lucide-react';

const TrainManagement = () => {
  const [trainData, setTrainData] = useState({
    number: '',
    name: '',
    type: '',
    source: '',
    destination: '',
    departure: '',
    arrival: '',
    duration: '',
    distance: '',
    frequency: 'Daily',
    classes: [],
    amenities: [],
    status: 'Active'
  });

  const [scheduleData, setScheduleData] = useState([
    { station: '', arrival: '', departure: '', halt: '', distance: '', day: 1 }
  ]);

  const [classData, setClassData] = useState([
    { type: 'SL', totalSeats: 72, fare: 450, amenities: ['Sleeper Berth', 'Charging Point'] }
  ]);

  const trainTypes = [
    'Rajdhani Express',
    'Shatabdi Express',
    'Duronto Express',
    'Garib Rath',
    'Jan Shatabdi',
    'Intercity Express',
    'Mail Express',
    'Passenger Train',
    'MEMU',
    'Vande Bharat'
  ];

  const classTypes = [
    { code: '1A', name: 'First AC' },
    { code: '2A', name: 'Second AC' },
    { code: '3A', name: 'Third AC' },
    { code: 'CC', name: 'AC Chair Car' },
    { code: 'SL', name: 'Sleeper' },
    { code: '2S', name: 'Second Sitting' },
    { code: 'EC', name: 'Executive Chair Car' },
    { code: 'FC', name: 'First Class' }
  ];

  const stations = [
    'New Delhi (NDLS)',
    'Mumbai Central (CSTM)',
    'Chennai Central (MAS)',
    'Kolkata (HWH)',
    'Bangalore (SBC)',
    'Hyderabad (HYB)',
    'Pune (PUNE)',
    'Ahmedabad (ADI)',
    'Jaipur (JP)',
    'Lucknow (LKO)',
    'Bhopal (BPL)',
    'Nagpur (NGP)',
    'Gwalior (GWL)',
    'Agra (AGC)',
    'Kanpur (CNB)',
    'Allahabad (ALD)',
    'Varanasi (BSB)',
    'Patna (PNBE)',
    'Gaya (GAYA)',
    'Ranchi (RNC)'
  ];

  const amenitiesList = [
    'AC Coaches',
    'Non-AC Coaches',
    'Catering Service',
    'Pantry Car',
    'Wi-Fi',
    'Charging Points',
    'Clean Toilets',
    'CCTV Surveillance',
    'Medical Assistance',
    'Wheelchair Accessible',
    'Ladies Coach',
    'Disabled Friendly',
    'Baby Food Available',
    'Bedroll Service',
    'E-Catering',
    'Rail Neer'
  ];

  const handleInputChange = (field, value) => {
    setTrainData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const addScheduleStop = () => {
    setScheduleData(prev => [
      ...prev,
      { station: '', arrival: '', departure: '', halt: '', distance: '', day: 1 }
    ]);
  };

  const updateScheduleStop = (index, field, value) => {
    setScheduleData(prev => 
      prev.map((stop, i) => 
        i === index ? { ...stop, [field]: value } : stop
      )
    );
  };

  const removeScheduleStop = (index) => {
    setScheduleData(prev => prev.filter((_, i) => i !== index));
  };

  const addClass = () => {
    setClassData(prev => [
      ...prev,
      { type: 'SL', totalSeats: 72, fare: 450, amenities: [] }
    ]);
  };

  const updateClass = (index, field, value) => {
    setClassData(prev => 
      prev.map((cls, i) => 
        i === index ? { ...cls, [field]: value } : cls
      )
    );
  };

  const removeClass = (index) => {
    setClassData(prev => prev.filter((_, i) => i !== index));
  };

  const [trainsList, setTrainsList] = React.useState([]);
  const [loading, setLoading] = React.useState(false);
  const [selectedTrainId, setSelectedTrainId] = React.useState(null);

  const ADMIN_HEADERS = { Authorization: 'Bearer admin-token', 'Content-Type': 'application/json' };

  const fetchTrains = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/trains', { headers: ADMIN_HEADERS });
      if (!res.ok) throw new Error('Failed to fetch trains');
      const data = await res.json();
      setTrainsList(data.trains || []);
    } catch (err) {
      console.error('Fetch trains error:', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchTrains();
  }, []);

  const resetForm = () => {
    setTrainData({
      number: '',
      name: '',
      type: '',
      source: '',
      destination: '',
      departure: '',
      arrival: '',
      duration: '',
      distance: '',
      frequency: 'Daily',
      classes: [],
      amenities: [],
      status: 'Active'
    });
    setScheduleData([{ station: '', arrival: '', departure: '', halt: '', distance: '', day: 1 }]);
    setClassData([{ type: 'SL', totalSeats: 72, fare: 450, amenities: ['Sleeper Berth', 'Charging Point'] }]);
    setSelectedTrainId(null);
  };

  const handleEditTrain = (train) => {
    setSelectedTrainId(train.trainID ?? train.id ?? null);
    setTrainData(prev => ({
      ...prev,
      number: train.trainNumber || '',
      name: train.trainName || '',
      type: train.trainTypeID || prev.type,
      source: train.sourceStation || prev.source,
      destination: train.destinationStation || prev.destination,
      departure: train.departure || prev.departure,
      arrival: train.arrival || prev.arrival,
      duration: train.duration || prev.duration,
      distance: train.distance || prev.distance,
      status: train.isActive ? 'Active' : 'Suspended'
    }));
  };

  const handleSaveTrain = async () => {
    const payload = {
      trainNumber: trainData.number,
      trainName: trainData.name,
      trainTypeID: trainData.type || null,
      // routeID not set here; UI uses source/destination strings
      maxSpeed: trainData.maxSpeed || null,
      totalCoaches: trainData.totalCoaches || null,
      operatingDays: trainData.frequency,
      introductionDate: trainData.introductionDate || null,
      isActive: trainData.status === 'Active'
    };

    try {
      setLoading(true);
      if (selectedTrainId) {
        const res = await fetch(`/api/admin/trains/${selectedTrainId}`, {
          method: 'PUT',
          headers: ADMIN_HEADERS,
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Failed to update train');
        const data = await res.json();
        console.log('Train updated:', data);
      } else {
        const res = await fetch('/api/admin/trains', {
          method: 'POST',
          headers: ADMIN_HEADERS,
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error('Failed to create train');
        const data = await res.json();
        console.log('Train created:', data);
      }

      await fetchTrains();
      resetForm();
      alert('Train saved successfully');
    } catch (err) {
      console.error('Save train error:', err);
      alert('Failed to save train');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTrain = async (id) => {
    if (!confirm('Are you sure you want to deactivate this train?')) return;
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/trains/${id}`, { method: 'DELETE', headers: ADMIN_HEADERS });
      if (!res.ok) throw new Error('Failed to delete train');
      await fetchTrains();
      alert('Train deactivated');
    } catch (err) {
      console.error('Delete train error:', err);
      alert('Failed to deactivate train');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Train className="w-8 h-8 text-blue-600" />
            Train Management
          </h1>
          <p className="text-gray-600 mt-2">Add and configure train details, schedules, and pricing</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={resetForm}>
            Reset Form
          </Button>
          <Button onClick={handleSaveTrain} className="flex items-center gap-2">
            <Save className="w-4 h-4" />
            Save Train
          </Button>
        </div>
      </div>

      {/* Trains list */}
      <Card>
        <CardHeader>
          <CardTitle>Existing Trains</CardTitle>
          <CardDescription>List of trains in the system (admin)</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div>Loading trains...</div>
          ) : (
            <div className="space-y-2">
              {trainsList.length === 0 ? (
                <div className="text-sm text-gray-600">No trains found</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th className="p-2">Number</th>
                        <th className="p-2">Name</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trainsList.map((t) => (
                        <tr key={t.trainID || t.id} className="border-t">
                          <td className="p-2">{t.trainNumber}</td>
                          <td className="p-2">{t.trainName}</td>
                          <td className="p-2">{t.isActive ? 'Active' : 'Inactive'}</td>
                          <td className="p-2 flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleEditTrain(t)}>Edit</Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDeleteTrain(t.trainID ?? t.id)}>Deactivate</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="grid grid-cols-4 w-full max-w-md">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="amenities">Amenities</TabsTrigger>
        </TabsList>

        {/* Basic Information Tab */}
        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Train Information</CardTitle>
              <CardDescription>Enter the fundamental details of the train</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="trainNumber">Train Number *</Label>
                  <Input
                    id="trainNumber"
                    placeholder="e.g., 12001"
                    value={trainData.number}
                    onChange={(e) => handleInputChange('number', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="trainName">Train Name *</Label>
                  <Input
                    id="trainName"
                    placeholder="e.g., Shatabdi Express"
                    value={trainData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="trainType">Train Type *</Label>
                  <Select onValueChange={(value) => handleInputChange('type', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select train type" />
                    </SelectTrigger>
                    <SelectContent>
                      {trainTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frequency">Frequency</Label>
                  <Select onValueChange={(value) => handleInputChange('frequency', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Daily">Daily</SelectItem>
                      <SelectItem value="Weekly">Weekly</SelectItem>
                      <SelectItem value="Bi-Weekly">Bi-Weekly</SelectItem>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="Special">Special</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="source">Source Station *</Label>
                  <Select onValueChange={(value) => handleInputChange('source', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select source station" />
                    </SelectTrigger>
                    <SelectContent>
                      {stations.map(station => (
                        <SelectItem key={station} value={station}>{station}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="destination">Destination Station *</Label>
                  <Select onValueChange={(value) => handleInputChange('destination', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select destination station" />
                    </SelectTrigger>
                    <SelectContent>
                      {stations.map(station => (
                        <SelectItem key={station} value={station}>{station}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="departure">Departure Time *</Label>
                  <Input
                    id="departure"
                    type="time"
                    value={trainData.departure}
                    onChange={(e) => handleInputChange('departure', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="arrival">Arrival Time *</Label>
                  <Input
                    id="arrival"
                    type="time"
                    value={trainData.arrival}
                    onChange={(e) => handleInputChange('arrival', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Journey Duration</Label>
                  <Input
                    id="duration"
                    placeholder="e.g., 8h 30m"
                    value={trainData.duration}
                    onChange={(e) => handleInputChange('duration', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="distance">Distance (km)</Label>
                  <Input
                    id="distance"
                    type="number"
                    placeholder="e.g., 450"
                    value={trainData.distance}
                    onChange={(e) => handleInputChange('distance', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="status">Train Status</Label>
                <Select onValueChange={(value) => handleInputChange('status', value)}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Active</SelectItem>
                    <SelectItem value="Suspended">Suspended</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                    <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Schedule Tab */}
        <TabsContent value="schedule" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Train Schedule</CardTitle>
              <CardDescription>Define the route and timing for each station</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {scheduleData.map((stop, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-6 gap-4 p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Label>Station {index + 1}</Label>
                      <Select onValueChange={(value) => updateScheduleStop(index, 'station', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select station" />
                        </SelectTrigger>
                        <SelectContent>
                          {stations.map(station => (
                            <SelectItem key={station} value={station}>{station}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Arrival</Label>
                      <Input
                        type="time"
                        value={stop.arrival}
                        onChange={(e) => updateScheduleStop(index, 'arrival', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Departure</Label>
                      <Input
                        type="time"
                        value={stop.departure}
                        onChange={(e) => updateScheduleStop(index, 'departure', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Halt (min)</Label>
                      <Input
                        type="number"
                        placeholder="5"
                        value={stop.halt}
                        onChange={(e) => updateScheduleStop(index, 'halt', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Distance (km)</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={stop.distance}
                        onChange={(e) => updateScheduleStop(index, 'distance', e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Actions</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeScheduleStop(index)}
                        className="w-full"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                <Button onClick={addScheduleStop} variant="outline" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Station Stop
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Classes Tab */}
        <TabsContent value="classes" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Train Classes & Pricing</CardTitle>
              <CardDescription>Configure seating classes, capacity, and fares</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {classData.map((cls, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg">
                    <div className="space-y-2">
                      <Label>Class Type</Label>
                      <Select onValueChange={(value) => updateClass(index, 'type', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select class" />
                        </SelectTrigger>
                        <SelectContent>
                          {classTypes.map(type => (
                            <SelectItem key={type.code} value={type.code}>
                              {type.code} - {type.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Total Seats</Label>
                      <Input
                        type="number"
                        placeholder="72"
                        value={cls.totalSeats}
                        onChange={(e) => updateClass(index, 'totalSeats', parseInt(e.target.value))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Base Fare (₹)</Label>
                      <Input
                        type="number"
                        placeholder="450"
                        value={cls.fare}
                        onChange={(e) => updateClass(index, 'fare', parseInt(e.target.value))}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Actions</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeClass(index)}
                        className="w-full"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                <Button onClick={addClass} variant="outline" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Class
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Amenities Tab */}
        <TabsContent value="amenities" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Train Amenities</CardTitle>
              <CardDescription>Select available amenities and services</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {amenitiesList.map((amenity) => (
                  <div key={amenity} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={amenity}
                      className="rounded"
                      onChange={(e) => {
                        if (e.target.checked) {
                          setTrainData(prev => ({
                            ...prev,
                            amenities: [...prev.amenities, amenity]
                          }));
                        } else {
                          setTrainData(prev => ({
                            ...prev,
                            amenities: prev.amenities.filter(a => a !== amenity)
                          }));
                        }
                      }}
                    />
                    <Label htmlFor={amenity} className="text-sm">{amenity}</Label>
                  </div>
                ))}
              </div>

              {trainData.amenities.length > 0 && (
                <div className="mt-6">
                  <Label className="text-sm font-medium">Selected Amenities:</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {trainData.amenities.map((amenity) => (
                      <Badge key={amenity} variant="secondary">
                        {amenity}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TrainManagement;