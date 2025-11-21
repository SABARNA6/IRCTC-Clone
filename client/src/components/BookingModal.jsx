import { useState } from "react";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { authApi } from "@/services/authApi";

const BookingModal = ({ train, selectedClass, searchData, onClose }) => {
  const [, setLocation] = useLocation();
  const { user, showLoginModal } = useAuth();
  const { toast } = useToast();

  // API base: prefer Vite env var, fall back to current origin (full URL)
  const API_BASE = typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE
    ? import.meta.env.VITE_API_BASE
    : (typeof window !== 'undefined' ? window.location.origin : '');

  const [loading, setLoading] = useState(false);

  const [passengers, setPassengers] = useState([
    {
      name: "",
      age: "",
      gender: "",
      berth_preference: "No_Preference",
      passenger_id_type: "",
      passenger_id_number: "",
      meal_preference: "None",
      is_senior_citizen: false
    }
  ]);

  const [contact, setContact] = useState({
    mobile: user?.mobile || "",
    email: user?.email || ""
  });

  // ------------------------
  // Passenger updates
  // ------------------------
  const handlePassengerChange = (index, field, value) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: value };
    setPassengers(updated);
  };

  const addPassenger = () => {
    if (passengers.length < 6) {
      setPassengers([
        ...passengers,
        {
          name: "",
          age: "",
          gender: "",
          berth_preference: "No_Preference",
          passenger_id_type: "",
          passenger_id_number: "",
          meal_preference: "None",
          is_senior_citizen: false
        }
      ]);
    }
  };

  const removePassenger = (index) => {
    if (passengers.length > 1) {
      setPassengers(passengers.filter((_, i) => i !== index));
    }
  };

  // ------------------------
  // Fare calculation
  // ------------------------
  const calculateTotal = () => {
    const ticketFare = selectedClass.price * passengers.length;
    const reservationFee = 40 * passengers.length;
    const serviceTax = Math.round(ticketFare * 0.025);
    return {
      ticket: ticketFare,
      reservation: reservationFee,
      tax: serviceTax,
      total: ticketFare + reservationFee + serviceTax
    };
  };

  // ------------------------
  // Seat Assignment API
  // ------------------------
  const assignSeats = async () => {
    const headers = authApi.getAuthHeaders();
    
    const res = await fetch(`${API_BASE}/api/bookings/assign-seats`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        train_id: train.train_id,
        class_code: selectedClass.code,
        passenger_count: passengers.length,
        journey_date: searchData.date
      })
    });
    // Read body as text once (avoid double-read) and parse
    const bodyText = await res.text().catch(() => null);
    if (!res.ok) {
      // If the backend isn't running or API_BASE points to the frontend, bodyText may be HTML
      if (bodyText && bodyText.trim().startsWith('<')) {
        throw new Error(`Seat assignment endpoint returned HTML. This usually means the API base URL is misconfigured (VITE_API_BASE) or the backend isn't running. Tried: ${API_BASE}/api/bookings/assign-seats`);
      }
      throw new Error(bodyText || `Seat assignment failed (${res.status})`);
    }
    try {
      if (bodyText && bodyText.trim().startsWith('<')) {
        throw new Error(`Seat assignment returned HTML. Check API_BASE and backend routes.`);
      }
      return bodyText ? JSON.parse(bodyText) : null;
    } catch (e) {
      throw new Error(bodyText || 'Seat assignment returned invalid JSON');
    }
  };

  // ------------------------
  // CREATE BOOKING API
  // ------------------------
  const createBooking = async (payload) => {
    const res = await fetch(`${API_BASE}/api/bookings`, {
      method: "POST",
      headers: authApi.getAuthHeaders(),
      // include credentials in case the backend uses cookies/sessions
      credentials: 'include',
      body: JSON.stringify(payload)
    });
    const bodyText = await res.text().catch(() => null);
    if (!res.ok) {
      if (bodyText) {
        try {
          const parsed = JSON.parse(bodyText);
          const msg = parsed.error || parsed.message || JSON.stringify(parsed);
          throw new Error(msg || `Booking failed (${res.status})`);
        } catch (e) {
          throw new Error(bodyText || `Booking failed (${res.status})`);
        }
      }
      throw new Error(`Booking failed (${res.status})`);
    }

    if (!bodyText) return null;
    try {
      return JSON.parse(bodyText);
    } catch (e) {
      throw new Error(bodyText || 'Booking returned invalid JSON');
    }
  };

  // ------------------------
  // Submit Handler
  // ------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check authentication with token
    if (!user || !authApi.isAuthenticated()) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to create a booking.',
        variant: 'destructive'
      });
      showLoginModal();
      return;
    }

    setLoading(true);

    try {
      // --- Client-side validation ---
      const errors = [];
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const phoneRegex = /^(?:\+91|0)?[6-9]\d{9}$/;

      passengers.forEach((p, i) => {
        const idx = i + 1;
        if (!p.name || String(p.name).trim().length < 2) errors.push(`Passenger ${idx}: name`);
        const ageNum = Number(p.age);
        if (!p.age || Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) errors.push(`Passenger ${idx}: invalid age`);
        if (!p.gender) errors.push(`Passenger ${idx}: gender`);
        if (p.passenger_id_type && p.passenger_id_type.length > 0 && (!p.passenger_id_number || String(p.passenger_id_number).trim().length < 4)) {
          errors.push(`Passenger ${idx}: ID number required for selected ID type`);
        }
      });

      if (!contact.mobile || !phoneRegex.test(String(contact.mobile))) errors.push('Contact: invalid mobile');
      if (!contact.email || !emailRegex.test(String(contact.email))) errors.push('Contact: invalid email');

      if (errors.length > 0) {
        toast({ title: 'Validation failed', description: errors.slice(0, 5).join(', '), variant: 'destructive' });
        setLoading(false);
        return;
      }

      // Get search data
      // const searchData = JSON.parse(sessionStorage.getItem("searchData") || "{}");

      // 1) Assign seats (optional). If seat assignment fails we offer to proceed without it.
      let seatAssignments = [];
      try {
        seatAssignments = await assignSeats();
      } catch (err) {
        const msg = (err && err.message) ? err.message : String(err);
        // Ask the admin/user whether to continue without seat assignments
        const proceed = confirm(`Seat assignment failed: ${msg}\n\nProceed without pre-assigned seats?`);
        if (!proceed) {
          setLoading(false);
          return;
        }
        seatAssignments = Array(passengers.length).fill(null);
      }

      // 2) Final passenger payload (sent to backend)
      const finalPassengers = passengers.map((p, index) => ({
        passenger_name: p.name,
        age: Number(p.age),
        gender: p.gender,
        berth_preference: p.berth_preference,
        passenger_id_type: p.passenger_id_type || null,
        passenger_id_number: p.passenger_id_number || null,
        meal_preference: p.meal_preference,
        is_senior_citizen: p.is_senior_citizen,

        seat_id: seatAssignments[index]?.seat_id || null,
        seat_number: seatAssignments[index]?.seat_number || null,
        coach_designation: seatAssignments[index]?.coach_designation || null,

        current_status: "CONFIRMED",
        waiting_list_position: null,
        rac_position: null
      }));

      // 3) Prepare booking payload for backend
      const fare = calculateTotal();

      // Normalize user id from different backends (userID, id, userId)
      const userId = user?.userID ?? user?.id ?? user?.userId ?? null;

      if (!userId) {
        toast({ title: 'Booking Failed', description: 'Logged-in user id not found. Please re-login.', variant: 'destructive' });
        setLoading(false);
        return;
      }

      // Map class code to class_id (fallback map for legacy)
      const classCodeToId = {
        '1A': 1,
        '2A': 2,
        '3A': 3,
        'SL': 4,
        '2S': 5,
        'CC': 6,
        'EC': 7,
        'GEN': 4
      };

      // Extract IDs from train and search data (try multiple common keys)
      const trainId = train.train_id ?? train.trainID ?? train.id ?? null;
      console.log('Train object:', train);
      console.log('Extracted trainId:', trainId);
      console.log('Search data:', searchData);

      const sourceStationId = searchData.source_station_id ?? searchData.sourceStationID ?? searchData.sourceStationId ?? searchData.fromStationId ?? null;
      let destinationStationId = searchData.destination_station_id ?? searchData.destinationStationID ?? searchData.destinationStationId ?? searchData.toStationId ?? null;

      // If destinationStationId is missing, try to resolve from train.arrivalStation or train.to by fetching stations
      if (!destinationStationId) {
        try {
          const stationsRes = await fetch(`${API_BASE}/api/stations`);
          if (stationsRes.ok) {
            const { stations: allStations } = await stationsRes.json();
            const normalize = (s = '') => String(s || '').toLowerCase().trim().replace(/\b(jn|junction)\b/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
            const trainDest = normalize(train.arrivalStation?.stationName ?? train.to ?? '');
            const match = allStations.find(s => {
              const n = normalize(s.stationName || '');
              return n === trainDest || n.includes(trainDest) || (s.stationCode && String(s.stationCode).toLowerCase() === trainDest);
            });
            if (match) {
              destinationStationId = match.stationID;
              // update session storage so subsequent flows see the id
              try {
                const stored = JSON.parse(sessionStorage.getItem('searchData') || '{}');
                stored.destination_station_id = destinationStationId;
                sessionStorage.setItem('searchData', JSON.stringify(stored));
              } catch {}
            }
          }
        } catch (e) {
          console.warn('Failed to auto-resolve destination station id from train data:', e);
        }
      }

      // Resolve classId (must be defined before validation)
      const classId =
        selectedClass?.class_id ??
        selectedClass?.classID ??
        selectedClass?.id ??
        (train?.classes && selectedClass?.code && (train.classes[selectedClass.code]?.classID || train.classes[selectedClass.code]?.class_id)) ??
        classCodeToId[selectedClass?.code] ??
        null;

      // Validate required fields before sending (explicit, user-friendly message)
      const missingFields = [];
      if (!trainId) missingFields.push('train_id');
      if (!classId) missingFields.push('class_id');
      if (!sourceStationId) missingFields.push('source_station_id');
      if (!destinationStationId) missingFields.push('destination_station_id');

      if (missingFields.length > 0) {
        // More helpful guidance to user / admin
        toast({
          title: 'Booking Failed',
          description: `Missing critical data: ${missingFields.join(', ')}. Please re-run the search or select a valid class. If this persists contact support.`,
          variant: 'destructive'
        });
        console.warn('Booking prevented due to missing fields:', missingFields);
        setLoading(false);
        return;
      }

      // Build payload expected by backend
      const payload = {
        userId,
        trainId,
        classId,
        sourceStationId,
        destinationStationId,
        journeyDate: searchData.date,
        totalPassengers: passengers.length,
        totalAmount: fare.total,
        contactMobile: contact.mobile,
        contactEmail: contact.email,
        passengers: finalPassengers
      };

      // 4) Send to backend: returns booking_id + pnr_number
      const bookingResponse = await createBooking(payload);

      toast({
        title: "Booking Confirmed!",
        description: `Your PNR is ${bookingResponse.pnrNumber || bookingResponse.pnr_number}`
      });

      onClose();
      setLocation(`/booking/${bookingResponse.pnrNumber || bookingResponse.pnr_number}`);

    } catch (error) {
      console.error("Booking failed:", error);
      toast({
        title: "Booking Failed",
        description: error.message,
        variant: "destructive"
      });
    }

    setLoading(false);
  };

  // ------------------------
  // UI Helper
  // ------------------------
  const getClassFullName = (code) => {
    const names = {
      "1A": "AC First Class",
      "2A": "AC 2 Tier",
      "3A": "AC 3 Tier",
      SL: "Sleeper",
      "2S": "Second Sitting",
      CC: "Chair Car",
      EC: "Executive Chair Car"
    };
    return names[code] || code;
  };

  const fare = calculateTotal();

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Complete Your Booking</DialogTitle>
        </DialogHeader>

        {/* Journey Summary */}
        <div className="bg-gray-50 p-4 rounded-lg mb-6">
          <h3 className="font-semibold mb-2">Journey Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
            <div><b>Train:</b> {train.name || train.trainName || train.train_name || `#${train.number || ''}`}</div>
            <div><b>Date:</b> {searchData.date}</div>
            <div><b>Class:</b> {getClassFullName(selectedClass.code)}</div>
          </div>
        </div>

        {/* FORM START */}
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* PASSENGERS */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Passenger Details</h3>

            {passengers.map((p, index) => (
              <div key={index} className="border p-4 rounded-lg mb-4">

                <div className="flex justify-between mb-3">
                  <h4 className="font-medium">Passenger {index + 1}</h4>
                  {passengers.length > 1 && (
                    <Button type="button" size="sm" variant="outline" onClick={() => removePassenger(index)}>
                      Remove
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                  {/* Name */}
                  <div>
                    <Label>Full Name *</Label>
                    <Input
                      value={p.name}
                      onChange={(e) => handlePassengerChange(index, "name", e.target.value)}
                      required
                    />
                  </div>

                  {/* Age */}
                  <div>
                    <Label>Age *</Label>
                    <Input
                      type="number"
                      value={p.age}
                      onChange={(e) => handlePassengerChange(index, "age", e.target.value)}
                      required
                    />
                  </div>

                  {/* Gender */}
                  <div>
                    <Label>Gender *</Label>
                    <Select
                      value={p.gender}
                      onValueChange={(value) => handlePassengerChange(index, "gender", value)}
                    >
                      <SelectTrigger><SelectValue placeholder="Select Gender" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Berth Preference */}
                  <div>
                    <Label>Berth Preference</Label>
                    <Select
                      value={p.berth_preference}
                      onValueChange={(value) => handlePassengerChange(index, "berth_preference", value)}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Lower">Lower</SelectItem>
                        <SelectItem value="Middle">Middle</SelectItem>
                        <SelectItem value="Upper">Upper</SelectItem>
                        <SelectItem value="Side_Lower">Side Lower</SelectItem>
                        <SelectItem value="Side_Upper">Side Upper</SelectItem>
                        <SelectItem value="No_Preference">No Preference</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* ID Type */}
                  <div>
                    <Label>ID Type</Label>
                    <Select
                      value={p.passenger_id_type}
                      onValueChange={(value) => handlePassengerChange(index, "passenger_id_type", value)}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Aadhaar">Aadhaar</SelectItem>
                        <SelectItem value="PAN">PAN</SelectItem>
                        <SelectItem value="Passport">Passport</SelectItem>
                        <SelectItem value="Voter">Voter ID</SelectItem>
                        <SelectItem value="Driving_License">Driving License</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* ID Number */}
                  <div>
                    <Label>ID Number</Label>
                    <Input
                      value={p.passenger_id_number}
                      onChange={(e) =>
                        handlePassengerChange(index, "passenger_id_number", e.target.value)
                      }
                    />
                  </div>

                  {/* Meal Preference */}
                  <div>
                    <Label>Meal Preference</Label>
                    <Select
                      value={p.meal_preference}
                      onValueChange={(value) => handlePassengerChange(index, "meal_preference", value)}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Veg">Veg</SelectItem>
                        <SelectItem value="Non_Veg">Non-Veg</SelectItem>
                        <SelectItem value="None">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                </div>
              </div>
            ))}

            {passengers.length < 6 && (
              <Button type="button" variant="outline" onClick={addPassenger}>
                + Add Passenger
              </Button>
            )}
          </div>

          {/* CONTACT */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Contact Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <div>
                <Label>Mobile *</Label>
                <Input
                  value={contact.mobile}
                  onChange={(e) => setContact({ ...contact, mobile: e.target.value })}
                  required
                />
              </div>

              <div>
                <Label>Email *</Label>
                <Input
                  value={contact.email}
                  onChange={(e) => setContact({ ...contact, email: e.target.value })}
                  required
                />
              </div>

            </div>
          </div>

          {/* PAYMENT SUMMARY */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-semibold mb-3">Payment Summary</h3>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Ticket Fare</span>
                <span>₹{fare.ticket}</span>
              </div>

              <div className="flex justify-between">
                <span>Reservation Fee</span>
                <span>₹{fare.reservation}</span>
              </div>

              <div className="flex justify-between">
                <span>Service Tax</span>
                <span>₹{fare.tax}</span>
              </div>

              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Total Amount</span>
                <span>₹{fare.total}</span>
              </div>
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <div className="flex space-x-4">
            <Button variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-blue-600 text-white" disabled={loading}>
              {loading ? "Processing..." : "Proceed to Payment"}
            </Button>
          </div>

        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BookingModal;
