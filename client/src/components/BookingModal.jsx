import { useState } from 'react';
import { useLocation } from 'wouter';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { saveBooking } from '@/utils/storage';
import { useToast } from '@/hooks/use-toast';
import { generatePNR } from '@/utils/dateUtils';

const BookingModal = ({ train, selectedClass, onClose }) => {
  const [, setLocation] = useLocation();
  const { user, showLoginModal } = useAuth();
  const { toast } = useToast();
  const [passengers, setPassengers] = useState([
    { name: '', age: '', gender: '' }
  ]);
  const [contact, setContact] = useState({
    mobile: user?.mobile || '',
    email: user?.email || ''
  });

  const handlePassengerChange = (index, field, value) => {
    const updated = [...passengers];
    updated[index] = { ...updated[index], [field]: value };
    setPassengers(updated);
  };

  const addPassenger = () => {
    if (passengers.length < 6) {
      setPassengers([...passengers, { name: '', age: '', gender: '' }]);
    }
  };

  const removePassenger = (index) => {
    if (passengers.length > 1) {
      setPassengers(passengers.filter((_, i) => i !== index));
    }
  };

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

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!user) {
      showLoginModal();
      return;
    }

    // Validate passengers
    const isValid = passengers.every(p => p.name && p.age && p.gender);
    if (!isValid) {
      toast({
        title: "Error",
        description: "Please fill all passenger details",
        variant: "destructive"
      });
      return;
    }

    // Validate contact
    if (!contact.mobile || !contact.email) {
      toast({
        title: "Error", 
        description: "Please fill contact details",
        variant: "destructive"
      });
      return;
    }

    const searchData = JSON.parse(sessionStorage.getItem('searchData') || '{}');
    const booking = {
      id: generatePNR(),
      pnr: generatePNR(),
      trainId: train.id,
      trainName: train.name,
      from: searchData.from || train.from,
      to: searchData.to || train.to,
      date: searchData.date,
      class: selectedClass.code,
      className: getClassFullName(selectedClass.code),
      passengers: passengers,
      contact: contact,
      fare: calculateTotal(),
      status: selectedClass.status === 'Available' ? 'Confirmed' : selectedClass.status,
      bookedAt: new Date().toISOString(),
      userId: user.id
    };

    saveBooking(booking);
    
    toast({
      title: "Booking Confirmed!",
      description: `Your PNR is ${booking.pnr}`,
    });

    onClose();
    setLocation('/bookings');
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

  const fare = calculateTotal();
  const searchData = JSON.parse(sessionStorage.getItem('searchData') || '{}');

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-800">
            Complete Your Booking
          </DialogTitle>
        </DialogHeader>

        {/* Journey Details Summary */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-2">Journey Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Train:</span>
              <span className="font-medium ml-2">{train.name}</span>
            </div>
            <div>
              <span className="text-gray-600">Date:</span>
              <span className="font-medium ml-2">{searchData.date}</span>
            </div>
            <div>
              <span className="text-gray-600">Class:</span>
              <span className="font-medium ml-2">{getClassFullName(selectedClass.code)} ({selectedClass.code})</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Passenger Details */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Passenger Details</h3>
            
            {passengers.map((passenger, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-700">Passenger {index + 1}</h4>
                  {passengers.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removePassenger(index)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name *
                    </Label>
                    <Input
                      type="text"
                      placeholder="Enter full name"
                      value={passenger.name}
                      onChange={(e) => handlePassengerChange(index, 'name', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-1">
                      Age *
                    </Label>
                    <Input
                      type="number"
                      placeholder="Age"
                      min="1"
                      max="120"
                      value={passenger.age}
                      onChange={(e) => handlePassengerChange(index, 'age', e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label className="block text-sm font-medium text-gray-700 mb-1">
                      Gender *
                    </Label>
                    <Select
                      value={passenger.gender}
                      onValueChange={(value) => handlePassengerChange(index, 'gender', value)}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Male">Male</SelectItem>
                        <SelectItem value="Female">Female</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            ))}

            {passengers.length < 6 && (
              <Button
                type="button"
                variant="outline"
                onClick={addPassenger}
                className="text-irctc-blue-600 hover:text-irctc-blue-700"
              >
                + Add Another Passenger
              </Button>
            )}
          </div>

          {/* Contact Details */}
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-1">
                  Mobile Number *
                </Label>
                <Input
                  type="tel"
                  placeholder="Enter mobile number"
                  value={contact.mobile}
                  onChange={(e) => setContact(prev => ({ ...prev, mobile: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address *
                </Label>
                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={contact.email}
                  onChange={(e) => setContact(prev => ({ ...prev, email: e.target.value }))}
                  required
                />
              </div>
            </div>
          </div>

          {/* Payment Summary */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-3">Payment Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Ticket Fare ({passengers.length} Passenger{passengers.length > 1 ? 's' : ''})</span>
                <span>₹{fare.ticket.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Reservation Fee</span>
                <span>₹{fare.reservation.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Tax</span>
                <span>₹{fare.tax.toLocaleString()}</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-semibold">
                <span>Total Amount</span>
                <span>₹{fare.total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
            >
              Proceed to Payment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BookingModal;
