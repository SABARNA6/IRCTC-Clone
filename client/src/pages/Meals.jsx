import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Minus, ShoppingCart, Utensils, Coffee, MapPin, Clock, User } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

const Meals = () => {
  const [cart, setCart] = useState([]);
  const [activeTab, setActiveTab] = useState('cooked');
  const [meals, setMeals] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    pnrNumber: '',
    deliveryStation: '',
    deliveryDate: '',
    deliveryTime: '',
    contactName: '',
    contactPhone: '',
    coachNumber: '',
    seatNumber: '',
    specialInstructions: ''
  });
  const { toast } = useToast();
  const { user, showLoginModal } = useAuth();

  // Fetch meals and stations on component mount
  useEffect(() => {
    fetchMeals();
    fetchStations();
  }, []);

  const fetchMeals = async () => {
    try {
      const response = await fetch('/api/meals');
      if (response.ok) {
        const data = await response.json();
        const mealsList = Array.isArray(data) ? data : (data.meals || []);
        setMeals(mealsList);
      } else {
        console.error('Failed to fetch meals');
        setMeals([]);
      }
    } catch (error) {
      console.error('Error fetching meals:', error);
      setMeals([]);
    }
  };

  const fetchStations = async () => {
    try {
      const response = await fetch('/api/stations');
      if (response.ok) {
        const data = await response.json();
        const stationsList = Array.isArray(data) ? data : (data.stations || []);
        setStations(stationsList);
      } else {
        console.error('Failed to fetch stations');
        setStations([]);
      }
    } catch (error) {
      console.error('Error fetching stations:', error);
      setStations([]);
    }
  };

  const addToCart = (item) => {
    const existingItem = cart.find(cartItem => cartItem.mealID === item.mealID);
    
    if (existingItem) {
      setCart(cart.map(cartItem =>
        cartItem.mealID === item.mealID
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }

    toast({
      title: "Item Added",
      description: `${item.name} added to cart`,
    });
  };

  const removeFromCart = (itemId) => {
    const existingItem = cart.find(cartItem => cartItem.mealID === itemId);
    
    if (existingItem && existingItem.quantity > 1) {
      setCart(cart.map(cartItem =>
        cartItem.mealID === itemId
          ? { ...cartItem, quantity: cartItem.quantity - 1 }
          : cartItem
      ));
    } else {
      setCart(cart.filter(cartItem => cartItem.mealID !== itemId));
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0);
  };

  const getItemQuantity = (itemId) => {
    const item = cart.find(cartItem => cartItem.mealID === itemId);
    return item ? item.quantity : 0;
  };

  const handlePlaceOrder = () => {
    if (!user) {
      showLoginModal();
      return;
    }

    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to your cart before placing an order",
        variant: "destructive"
      });
      return;
    }

    // Pre-fill order form with user data
    setOrderForm(prev => ({
      ...prev,
      contactName: user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '',
      contactPhone: user.phoneNumber || '',
    }));

    setShowOrderModal(true);
  };

  const validateOrderForm = () => {
    const errors = [];
    
    if (!orderForm.pnrNumber.trim()) errors.push('PNR number is required');
    if (!orderForm.deliveryStation) errors.push('Delivery station is required');
    if (!orderForm.deliveryDate) errors.push('Delivery date is required');
    if (!orderForm.deliveryTime) errors.push('Delivery time is required');
    if (!orderForm.contactName.trim()) errors.push('Contact name is required');
    if (!orderForm.contactPhone.trim()) errors.push('Contact phone is required');
    if (!orderForm.coachNumber.trim()) errors.push('Coach number is required');
    if (!orderForm.seatNumber.trim()) errors.push('Seat number is required');
    
    // Validate PNR format (10 digits)
    const pnrRegex = /^\d{10}$/;
    if (orderForm.pnrNumber && !pnrRegex.test(orderForm.pnrNumber)) {
      errors.push('PNR must be exactly 10 digits');
    }
    
    // Validate phone format (Indian mobile number)
    const mobileRegex = /^[6-9]\d{9}$/;
    if (orderForm.contactPhone && !mobileRegex.test(orderForm.contactPhone)) {
      errors.push('Please enter a valid 10-digit mobile number (6-9)');
    }
    
    // Validate delivery date (not in past)
    const deliveryDate = new Date(orderForm.deliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (deliveryDate < today) {
      errors.push('Delivery date cannot be in the past');
    }
    
    return errors;
  };

  const submitOrder = async () => {
    const validationErrors = validateOrderForm();
    if (validationErrors.length > 0) {
      toast({
        title: "Validation Error",
        description: validationErrors[0],
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const orderData = {
        userID: user.userID,
        pnrNumber: orderForm.pnrNumber,
        vendorID: 1, // Default vendor - in real app, this would be selected
        stationID: getStationID(orderForm.deliveryStation),
        deliveryDate: orderForm.deliveryDate,
        deliveryTime: orderForm.deliveryTime,
        totalAmount: getCartTotal().toString(),
        orderStatus: 'Placed',
        orderType: 'Delivery',
        contactName: orderForm.contactName,
        contactPhone: orderForm.contactPhone,
        deliveryAddress: `Coach ${orderForm.coachNumber}, Seat ${orderForm.seatNumber}`,
        specialInstructions: orderForm.specialInstructions,
        orderItems: cart.map(item => ({
          mealID: item.mealID,
          quantity: item.quantity,
          unitPrice: item.price.toString(),
          totalPrice: (parseFloat(item.price) * item.quantity).toString(),
          specialRequests: ''
        }))
      };

      const response = await fetch('/api/meal-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData)
      });

      if (response.ok) {
        const result = await response.json();
        toast({
          title: "Order Placed Successfully!",
          description: `Your meal order #${result.orderID} for ₹${getCartTotal()} has been placed. You will receive updates on your phone.`,
        });
        
        // Reset cart and form
        setCart([]);
        setOrderForm({
          pnrNumber: '',
          deliveryStation: '',
          deliveryDate: '',
          deliveryTime: '',
          contactName: '',
          contactPhone: '',
          coachNumber: '',
          seatNumber: '',
          specialInstructions: ''
        });
        setShowOrderModal(false);
      } else {
        throw new Error('Order placement failed');
      }
    } catch (error) {
      console.error('Order placement error:', error);
      toast({
        title: "Order Failed",
        description: "Unable to place your order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStationID = (stationName) => {
    if (!Array.isArray(stations) || stations.length === 0) {
      console.warn('Stations data not available, using default station ID 1');
      return 1;
    }
    
    const station = stations.find(s => 
      s.stationName === stationName || 
      s.stationCode === stationName
    );
    return station ? station.stationID : 1;
  };

  const clearCart = () => {
    setCart([]);
    toast({
      title: "Cart Cleared",
      description: "All items removed from cart",
    });
  };

  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">Order Food & Beverages</h1>
          <p className="text-gray-600">
            Delicious meals and refreshments delivered to your seat
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Menu Section */}
          <div className="lg:col-span-2">
            {/* Category Tabs */}
            <div className="flex space-x-1 mb-6 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('cooked')}
                className={`flex-1 py-3 px-4 rounded-md font-medium transition-colors ${
                  activeTab === 'cooked'
                    ? 'bg-white text-irctc-orange-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Utensils className="w-4 h-4 inline mr-2" />
                Cooked Meals
              </button>
              <button
                onClick={() => setActiveTab('beverages')}
                className={`flex-1 py-3 px-4 rounded-md font-medium transition-colors ${
                  activeTab === 'beverages'
                    ? 'bg-white text-irctc-orange-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Coffee className="w-4 h-4 inline mr-2" />
                Beverages
              </button>
              <button
                onClick={() => setActiveTab('snacks')}
                className={`flex-1 py-3 px-4 rounded-md font-medium transition-colors ${
                  activeTab === 'snacks'
                    ? 'bg-white text-irctc-orange-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Coffee className="w-4 h-4 inline mr-2" />
                Snacks
              </button>
            </div>

            {/* Menu Items */}
            <div className="space-y-4">
              {meals
                .filter(item => item.category === activeTab && item.isAvailable)
                .map((item) => (
                <Card key={item.mealID} className="overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 mb-1">{item.name}</h3>
                        <p className="text-gray-600 text-sm mb-3">{item.description}</p>
                        <div className="flex items-center space-x-3">
                          <span className="text-lg font-bold text-irctc-orange-600">
                            ₹{parseFloat(item.price).toFixed(2)}
                          </span>
                          <Badge variant="outline" className="text-green-600 border-green-600">
                            Available
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        {getItemQuantity(item.mealID) > 0 ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeFromCart(item.mealID)}
                            >
                              <Minus className="w-4 h-4" />
                            </Button>
                            <span className="w-8 text-center font-medium">
                              {getItemQuantity(item.mealID)}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => addToCart(item)}
                            >
                              <Plus className="w-4 h-4" />
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => addToCart(item)}
                            className="bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Add
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {meals.filter(item => item.category === activeTab && item.isAvailable).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Utensils className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No items available in this category</p>
                </div>
              )}
            </div>
          </div>

          {/* Cart Section */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <ShoppingCart className="w-5 h-5 mr-2" />
                    Your Order
                  </span>
                  {cart.length > 0 && (
                    <Badge variant="secondary">
                      {cart.reduce((total, item) => total + item.quantity, 0)}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <div className="text-center py-8">
                    <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-gray-500">Your cart is empty</p>
                    <p className="text-sm text-gray-400">Add items to get started</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-3 mb-4">
                      {cart.map((item) => (
                        <div key={item.mealID} className="flex justify-between items-center">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{item.name}</p>
                            <p className="text-gray-600 text-xs">₹{parseFloat(item.price).toFixed(2)} each</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeFromCart(item.mealID)}
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-6 text-center text-sm">{item.quantity}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => addToCart(item)}
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className="border-t pt-3 mb-4">
                      <div className="flex justify-between font-semibold">
                        <span>Total</span>
                        <span>₹{getCartTotal().toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Button
                        onClick={handlePlaceOrder}
                        className="w-full bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                        disabled={loading}
                      >
                        {loading ? 'Processing...' : 'Place Order'}
                      </Button>
                      <Button
                        onClick={clearCart}
                        variant="outline"
                        className="w-full"
                      >
                        Clear Cart
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Order Modal */}
        {showOrderModal && (
          <Dialog open={showOrderModal} onOpenChange={setShowOrderModal}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold text-gray-800">
                  Complete Your Order
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                {/* Order Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-800 mb-2">Order Summary</h3>
                  <div className="space-y-2">
                    {cart.map((item) => (
                      <div key={item.mealID} className="flex justify-between text-sm">
                        <span>{item.quantity}x {item.name}</span>
                        <span>₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                    <div className="border-t pt-2 flex justify-between font-semibold">
                      <span>Total Amount</span>
                      <span>₹{getCartTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Delivery Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Delivery Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        PNR Number *
                      </Label>
                      <Input
                        type="text"
                        placeholder="Enter 10-digit PNR"
                        value={orderForm.pnrNumber}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, pnrNumber: e.target.value }))}
                        maxLength={10}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Delivery Station *
                      </Label>
                      <Select
                        value={orderForm.deliveryStation}
                        onValueChange={(value) => setOrderForm(prev => ({ ...prev, deliveryStation: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select delivery station" />
                        </SelectTrigger>
                        <SelectContent>
                          {stations.map((station) => (
                            <SelectItem key={station.stationID} value={station.stationName}>
                              {station.stationName} ({station.stationCode})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Delivery Date *
                      </Label>
                      <Input
                        type="date"
                        value={orderForm.deliveryDate}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, deliveryDate: e.target.value }))}
                        min={getTomorrowDate()}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Delivery Time *
                      </Label>
                      <Select
                        value={orderForm.deliveryTime}
                        onValueChange={(value) => setOrderForm(prev => ({ ...prev, deliveryTime: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select delivery time" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="08:00">08:00 AM</SelectItem>
                          <SelectItem value="10:00">10:00 AM</SelectItem>
                          <SelectItem value="12:00">12:00 PM</SelectItem>
                          <SelectItem value="14:00">02:00 PM</SelectItem>
                          <SelectItem value="16:00">04:00 PM</SelectItem>
                          <SelectItem value="18:00">06:00 PM</SelectItem>
                          <SelectItem value="20:00">08:00 PM</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Contact Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Contact Name *
                      </Label>
                      <Input
                        type="text"
                        placeholder="Enter full name"
                        value={orderForm.contactName}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, contactName: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Phone Number *
                      </Label>
                      <Input
                        type="tel"
                        placeholder="Enter 10-digit mobile number"
                        value={orderForm.contactPhone}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, contactPhone: e.target.value }))}
                        maxLength={10}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Coach Number *
                      </Label>
                      <Input
                        type="text"
                        placeholder="e.g., S1, B1, A1"
                        value={orderForm.coachNumber}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, coachNumber: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-1">
                        Seat Number *
                      </Label>
                      <Input
                        type="text"
                        placeholder="e.g., 25, 14LB, 8UB"
                        value={orderForm.seatNumber}
                        onChange={(e) => setOrderForm(prev => ({ ...prev, seatNumber: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Special Instructions */}
                <div>
                  <Label className="block text-sm font-medium text-gray-700 mb-1">
                    Special Instructions (Optional)
                  </Label>
                  <textarea
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-irctc-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="Any special delivery instructions..."
                    value={orderForm.specialInstructions}
                    onChange={(e) => setOrderForm(prev => ({ ...prev, specialInstructions: e.target.value }))}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowOrderModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={submitOrder}
                    className="flex-1 bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                    disabled={loading}
                  >
                    {loading ? 'Placing Order...' : `Place Order (₹${getCartTotal().toFixed(2)})`}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Info Section */}
        <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-irctc-blue-900 mb-2">Why Order with IRCTC?</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-irctc-blue-800">
            <div>
              <Clock className="w-5 h-5 mx-auto mb-2" />
              <p>Timely Delivery</p>
            </div>
            <div>
              <Utensils className="w-5 h-5 mx-auto mb-2" />
              <p>Quality Food</p>
            </div>
            <div>
              <MapPin className="w-5 h-5 mx-auto mb-2" />
              <p>Seat Delivery</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Meals;