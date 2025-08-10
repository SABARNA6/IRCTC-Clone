import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Minus, ShoppingCart, Utensils, Coffee } from 'lucide-react';
import mealsData from '@/data/meals.json';
import { useToast } from '@/hooks/use-toast';

const Meals = () => {
  const [cart, setCart] = useState([]);
  const [activeTab, setActiveTab] = useState('cooked');
  const { toast } = useToast();

  const addToCart = (item) => {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
      setCart(cart.map(cartItem =>
        cartItem.id === item.id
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
    const existingItem = cart.find(cartItem => cartItem.id === itemId);
    
    if (existingItem && existingItem.quantity > 1) {
      setCart(cart.map(cartItem =>
        cartItem.id === itemId
          ? { ...cartItem, quantity: cartItem.quantity - 1 }
          : cartItem
      ));
    } else {
      setCart(cart.filter(cartItem => cartItem.id !== itemId));
    }
  };

  const getCartTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const getItemQuantity = (itemId) => {
    const item = cart.find(cartItem => cartItem.id === itemId);
    return item ? item.quantity : 0;
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Please add items to your cart before placing an order",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Order Placed!",
      description: `Your order for ₹${getCartTotal()} has been placed successfully`,
    });

    setCart([]);
  };

  const clearCart = () => {
    setCart([]);
    toast({
      title: "Cart Cleared",
      description: "All items removed from cart",
    });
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
                    ? 'bg-white text-irctc-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Utensils className="w-4 h-4 inline mr-2" />
                Cooked Meals
              </button>
              <button
                onClick={() => setActiveTab('shop')}
                className={`flex-1 py-3 px-4 rounded-md font-medium transition-colors ${
                  activeTab === 'shop'
                    ? 'bg-white text-irctc-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <Coffee className="w-4 h-4 inline mr-2" />
                Shop Items
              </button>
            </div>

            {/* Menu Items */}
            <div className="space-y-4">
              {mealsData.meals[activeTab].map((item) => (
                <Card key={item.id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800 mb-1">{item.name}</h3>
                        <p className="text-sm text-gray-600 mb-3">{item.description}</p>
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-bold text-gray-800">₹{item.price}</span>
                          <Badge variant="outline" className="text-xs">
                            {activeTab === 'cooked' ? 'Fresh Cooked' : 'Ready to Serve'}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="ml-4">
                        {getItemQuantity(item.id) === 0 ? (
                          <Button
                            onClick={() => addToCart(item)}
                            className="bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                          >
                            <Plus className="w-4 h-4 mr-1" />
                            Add
                          </Button>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeFromCart(item.id)}
                              className="w-8 h-8 p-0"
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="font-medium w-8 text-center">
                              {getItemQuantity(item.id)}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => addToCart(item)}
                              className="w-8 h-8 p-0"
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Cart Section */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Your Order ({cart.length} items)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <div className="text-center py-8">
                    <ShoppingCart className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 text-sm">Your cart is empty</p>
                    <p className="text-gray-500 text-xs mt-1">Add items from the menu</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Cart Items */}
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {cart.map((item) => (
                        <div key={item.id} className="flex justify-between items-center bg-gray-50 rounded-lg p-3">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{item.name}</p>
                            <p className="text-xs text-gray-600">₹{item.price} each</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeFromCart(item.id)}
                              className="w-6 h-6 p-0"
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="font-medium w-6 text-center text-sm">
                              {item.quantity}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => addToCart(item)}
                              className="w-6 h-6 p-0"
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Cart Summary */}
                    <div className="border-t pt-4 space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal:</span>
                        <span>₹{getCartTotal()}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Delivery Charges:</span>
                        <span>₹20</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>GST (5%):</span>
                        <span>₹{Math.round(getCartTotal() * 0.05)}</span>
                      </div>
                      <div className="border-t pt-2 flex justify-between font-semibold">
                        <span>Total:</span>
                        <span>₹{getCartTotal() + 20 + Math.round(getCartTotal() * 0.05)}</span>
                      </div>
                    </div>

                    {/* Cart Actions */}
                    <div className="space-y-2">
                      <Button
                        onClick={handlePlaceOrder}
                        className="w-full bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white"
                      >
                        Place Order
                      </Button>
                      <Button
                        onClick={clearCart}
                        variant="outline"
                        className="w-full"
                      >
                        Clear Cart
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Delivery Info */}
            <Card className="mt-4">
              <CardContent className="p-4">
                <h4 className="font-semibold text-gray-800 mb-2">Delivery Information</h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <p>• Food will be delivered to your seat</p>
                  <p>• Delivery time: 20-30 minutes</p>
                  <p>• Payment: Cash on delivery</p>
                  <p>• Hot meals served fresh</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Information Section */}
        <div className="mt-12 bg-irctc-blue-50 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-irctc-blue-900 mb-4">Food Safety & Quality</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-irctc-blue-800">
            <div>
              <Utensils className="w-8 h-8 mx-auto mb-2" />
              <p className="font-medium">Fresh & Hygienic</p>
              <p>All meals prepared with highest hygiene standards</p>
            </div>
            <div>
              <ShoppingCart className="w-8 h-8 mx-auto mb-2" />
              <p className="font-medium">Seat Delivery</p>
              <p>Food delivered directly to your train seat</p>
            </div>
            <div>
              <Coffee className="w-8 h-8 mx-auto mb-2" />
              <p className="font-medium">Quality Assured</p>
              <p>FSSAI certified and quality tested</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Meals;
