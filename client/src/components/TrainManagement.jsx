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
  const [stationsList, setStationsList] = React.useState([]);
  const [classesList, setClassesList] = React.useState([]);
  const [coachData, setCoachData] = React.useState({
    trainID: '',
    classID: '',
    coachDesignation: '',
    isActive: true
  });
  const [stationData, setStationData] = React.useState({
    stationCode: '',
    stationName: '',
    city: '',
    state: ''
  });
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

  const fetchStations = async () => {
    try {
      const res = await fetch('/api/admin/stations', { headers: ADMIN_HEADERS });
      if (!res.ok) throw new Error('Failed to fetch stations');
      const data = await res.json();
      setStationsList(data.stations || []);
    } catch (err) {
      console.error('Fetch stations error:', err);
    }
  };

  const fetchClasses = async () => {
    try {
      // Fetch all available train classes
      const classOptions = [
        { classID: 21, classCode: '1A', className: 'First AC' },
        { classID: 22, classCode: '2A', className: 'Second AC' },
        { classID: 23, classCode: '3A', className: 'Third AC' },
        { classID: 24, classCode: 'SL', className: 'Sleeper Class' },
        { classID: 25, classCode: 'CC', className: 'AC Chair Car' },
        { classID: 26, classCode: '2S', className: 'Second Seating' },
        { classID: 27, classCode: 'EC', className: 'Executive Chair Car' }
      ];
      setClassesList(classOptions);
    } catch (err) {
      console.error('Fetch classes error:', err);
    }
  };

  React.useEffect(() => {
    fetchTrains();
    fetchStations();
    fetchClasses();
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

  // New functions for enhanced train management
  const viewTrainClasses = async (trainId) => {
    try {
      const res = await fetch(`/api/trains/${trainId}/classes`);
      if (!res.ok) throw new Error('Failed to fetch train classes');
      const data = await res.json();
      
      // Display classes in a modal or alert for now
      const classInfo = data.classes.map(c => 
        `${c.className} (${c.classCode}) - ₹${c.basePrice}`
      ).join('\n');
      
      alert(`Train Classes:\n\n${classInfo}`);
    } catch (err) {
      console.error('View classes error:', err);
      alert('Failed to fetch train classes');
    }
  };

  const manageCoaches = async (trainId) => {
    try {
      const res = await fetch(`/api/admin/coaches?trainID=${trainId}`, { headers: ADMIN_HEADERS });
      if (!res.ok) throw new Error('Failed to fetch coaches');
      const data = await res.json();
      
      // Display coaches info for now
      const coachInfo = data.coaches.map(c => 
        `${c.coachDesignation} - ${c.className} (${c.classCode}) - ${c.isActive ? 'Active' : 'Inactive'}`
      ).join('\n');
      
      alert(`Train Coaches:\n\n${coachInfo || 'No coaches found'}\n\nCoach management interface coming soon!`);
    } catch (err) {
      console.error('Manage coaches error:', err);
      alert('Failed to fetch coach information');
    }
  };

  const handleEditTrain = (train) => {
    // Pre-fill form with train data for editing
    setTrainData({
      number: train.trainNumber || '',
      name: train.trainName || '',
      type: train.trainType || '',
      source: '',
      destination: '',
      departure: '',
      arrival: '',
      duration: '',
      distance: '',
      frequency: 'Daily',
      classes: [],
      amenities: [],
      status: train.isActive ? 'Active' : 'Inactive'
    });
    setSelectedTrainId(train.trainID);
    
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
                      <tr className="border-b">
                        <th className="p-3 font-semibold">Number</th>
                        <th className="p-3 font-semibold">Name</th>
                        <th className="p-3 font-semibold">Classes</th>
                        <th className="p-3 font-semibold">Coaches</th>
                        <th className="p-3 font-semibold">Seats</th>
                        <th className="p-3 font-semibold">Status</th>
                        <th className="p-3 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trainsList.map((t) => (
                        <tr key={t.trainID || t.id} className="border-t hover:bg-gray-50">
                          <td className="p-3">
                            <div className="font-mono text-sm font-medium">{t.trainNumber}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium">{t.trainName}</div>
                            <div className="text-sm text-gray-500">{t.trainType || 'Express'}</div>
                          </td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {t.classesAvailable || 0} Classes
                              </Badge>
                              {t.classesAvailable > 0 && (
                                <Button 
                                  size="sm" 
                                  variant="ghost" 
                                  className="h-6 px-2 text-xs"
                                  onClick={() => viewTrainClasses(t.trainID)}
                                >
                                  View
                                </Button>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="text-sm">{t.totalCoaches || 0}</span>
                          </td>
                          <td className="p-3">
                            <span className="text-sm">{t.totalSeats || 0}</span>
                          </td>
                          <td className="p-3">
                            <Badge 
                              variant={t.isActive ? "default" : "secondary"}
                              className="text-xs"
                            >
                              {t.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                          <td className="p-3">
                            <div className="flex gap-1">
                              <Button 
                                size="sm" 
                                variant="outline" 
                                className="h-8 px-3 text-xs"
                                onClick={() => handleEditTrain(t)}
                              >
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 px-3 text-xs"
                                onClick={() => manageCoaches(t.trainID)}
                              >
                                Coaches
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive" 
                                className="h-8 px-3 text-xs"
                                onClick={() => handleDeleteTrain(t.trainID ?? t.id)}
                              >
                                {t.isActive ? 'Deactivate' : 'Delete'}
                              </Button>
                            </div>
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
        <TabsList className="grid grid-cols-5 w-full max-w-xl">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="schedule">Schedule</TabsTrigger>
          <TabsTrigger value="classes">Classes</TabsTrigger>
          <TabsTrigger value="amenities">Amenities</TabsTrigger>
          <TabsTrigger value="management">Management</TabsTrigger>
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

        {/* Management Tab */}
        <TabsContent value="management" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Station Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Station Management
                </CardTitle>
                <CardDescription>Add and manage railway stations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="stationCode">Station Code</Label>
                    <Input 
                      id="stationCode" 
                      placeholder="e.g., MAS, NDLS" 
                      value={stationData.stationCode || ''}
                      onChange={(e) => setStationData({...stationData, stationCode: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="stationName">Station Name</Label>
                    <Input 
                      id="stationName" 
                      placeholder="e.g., Chennai Central" 
                      value={stationData.stationName || ''}
                      onChange={(e) => setStationData({...stationData, stationName: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input 
                      id="city" 
                      placeholder="e.g., Chennai" 
                      value={stationData.city || ''}
                      onChange={(e) => setStationData({...stationData, city: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="state">State</Label>
                    <Input 
                      id="state" 
                      placeholder="e.g., Tamil Nadu" 
                      value={stationData.state || ''}
                      onChange={(e) => setStationData({...stationData, state: e.target.value})}
                    />
                  </div>
                  <Button className="w-full" onClick={handleAddStation}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Station
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Coach Management */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Train className="w-5 h-5" />
                  Coach Management
                </CardTitle>
                <CardDescription>Add coaches to selected train</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {selectedTrainId ? (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="coachDesignation">Coach Designation</Label>
                      <Input 
                        id="coachDesignation" 
                        placeholder="e.g., A1, B1, S1" 
                        value={coachData.coachNumber}
                        onChange={(e) => setCoachData({...coachData, coachNumber: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="coachClass">Coach Class</Label>
                      <Select onValueChange={(value) => setCoachData({...coachData, classID: Number(value)})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select class" />
                        </SelectTrigger>
                        <SelectContent>
                          {classesList.map((cls) => (
                            <SelectItem key={cls.classID} value={cls.classID.toString()}>
                              {cls.className} ({cls.classCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="totalSeats">Total Seats</Label>
                      <Input 
                        id="totalSeats" 
                        type="number"
                        placeholder="e.g., 75" 
                        value={coachData.totalSeats}
                        onChange={(e) => setCoachData({...coachData, totalSeats: Number(e.target.value)})}
                        min="1"
                        max="120"
                      />
                    </div>
                    <Button 
                      className="w-full"
                      onClick={() => {
                        setCoachData({...coachData, trainID: selectedTrainId});
                        handleAddCoach();
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Coach
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Train className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>Select a train from the list above to manage its coaches</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle>System Overview</CardTitle>
              <CardDescription>Quick statistics about the railway system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{trainsList.length}</div>
                  <div className="text-sm text-gray-600">Total Trains</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {trainsList.reduce((sum, t) => sum + (t.classesAvailable || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Classes</div>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-600">
                    {trainsList.reduce((sum, t) => sum + (t.totalCoaches || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Coaches</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {trainsList.reduce((sum, t) => sum + (t.totalSeats || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-600">Total Seats</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default TrainManagement;