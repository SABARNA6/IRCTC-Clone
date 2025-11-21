import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const AuthModals = () => {
  const { 
    showLogin, 
    showRegister, 
    hideModals, 
    login, 
    register,
    showRegisterModal,
    showLoginModal 
  } = useAuth();
  const { toast } = useToast();

  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
    remember: false
  });

  const [registerData, setRegisterData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    mobile: '',
    username: '',
    password: '',
    confirmPassword: '',
    agree: false
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!loginData.email || !loginData.password) {
      toast({
        title: "Error",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }

    const result = await login(loginData.email, loginData.password);
    
    if (result.success) {
      toast({
        title: "Success", 
        description: "Login successful!",
      });
      hideModals();
      setLoginData({ email: '', password: '', remember: false });
    } else {
      toast({
        title: "Error",
        description: result.error || "Login failed",
        variant: "destructive"
      });
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!registerData.firstName || !registerData.lastName || !registerData.email || 
        !registerData.mobile || !registerData.username || !registerData.password) {
      toast({
        title: "Error",
        description: "Please fill all required fields",
        variant: "destructive"
      });
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      toast({
        title: "Error", 
        description: "Passwords do not match",
        variant: "destructive"
      });
      return;
    }

    if (registerData.password.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters long",
        variant: "destructive"
      });
      return;
    }

    // Validate Indian phone number format (10 digits starting with 6-9)
    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(registerData.mobile)) {
      toast({
        title: "Error",
        description: "Please enter a valid 10-digit Indian mobile number starting with 6-9",
        variant: "destructive"
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(registerData.email)) {
      toast({
        title: "Error",
        description: "Please enter a valid email address",
        variant: "destructive"
      });
      return;
    }

    if (!registerData.agree) {
      toast({
        title: "Error",
        description: "Please agree to the Terms and Conditions",
        variant: "destructive"
      });
      return;
    }

    const result = await register({
      firstName: registerData.firstName,
      lastName: registerData.lastName,
      email: registerData.email,
      phoneNumber: registerData.mobile,
      username: registerData.username,
      password: registerData.password,
      confirmPassword: registerData.confirmPassword
    });

    if (result.success) {
      toast({
        title: "Success",
        description: "Registration successful! You are now logged in.",
      });
      hideModals();
      setRegisterData({
        firstName: '',
        lastName: '',
        email: '',
        mobile: '',
        username: '',
        password: '',
        confirmPassword: '',
        agree: false
      });
    } else {
      toast({
        title: "Error",
        description: result.error || "Registration failed",
        variant: "destructive"
      });
    }
  };

  return (
    <>
      {/* Login Modal */}
      <Dialog open={showLogin} onOpenChange={hideModals}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-800">Login</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </Label>
              <Input
                type="email"
                placeholder="Enter email"
                value={loginData.email}
                onChange={(e) => setLoginData(prev => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Password *
              </Label>
              <Input
                type="password"
                placeholder="Enter password"
                value={loginData.password}
                onChange={(e) => setLoginData(prev => ({ ...prev, password: e.target.value }))}
                required
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={loginData.remember}
                  onCheckedChange={(checked) => setLoginData(prev => ({ ...prev, remember: checked }))}
                />
                <Label htmlFor="remember" className="text-sm text-gray-600">Remember me</Label>
              </div>
              <a href="#" className="text-sm text-irctc-blue-600 hover:text-irctc-blue-700">
                Forgot password?
              </a>
            </div>
            <Button
              type="submit"
              className="w-full bg-irctc-blue-600 hover:bg-irctc-blue-700 text-white font-semibold py-3 h-auto"
            >
              Login
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Don't have an account?{' '}
              <button
                onClick={showRegisterModal}
                className="text-irctc-blue-600 hover:text-irctc-blue-700 font-medium"
              >
                Register here
              </button>
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Register Modal */}
      <Dialog open={showRegister} onOpenChange={hideModals}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-gray-800">Register</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name *
                </Label>
                <Input
                  type="text"
                  placeholder="First name"
                  value={registerData.firstName}
                  onChange={(e) => setRegisterData(prev => ({ ...prev, firstName: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name *
                </Label>
                <Input
                  type="text"
                  placeholder="Last name"
                  value={registerData.lastName}
                  onChange={(e) => setRegisterData(prev => ({ ...prev, lastName: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address *
              </Label>
              <Input
                type="email"
                placeholder="Enter email address"
                value={registerData.email}
                onChange={(e) => setRegisterData(prev => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Mobile Number *
              </Label>
              <Input
                type="tel"
                placeholder="10-digit mobile (e.g., 9876543210)"
                value={registerData.mobile}
                onChange={(e) => {
                  // Only allow numbers and limit to 10 digits
                  const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  setRegisterData(prev => ({ ...prev, mobile: value }));
                }}
                maxLength={10}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Indian mobile number starting with 6, 7, 8, or 9
              </p>
            </div>

            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Username *
              </Label>
              <Input
                type="text"
                placeholder="Choose username"
                value={registerData.username}
                onChange={(e) => setRegisterData(prev => ({ ...prev, username: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Password *
              </Label>
              <Input
                type="password"
                placeholder="Create password"
                value={registerData.password}
                onChange={(e) => setRegisterData(prev => ({ ...prev, password: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password *
              </Label>
              <Input
                type="password"
                placeholder="Confirm password"
                value={registerData.confirmPassword}
                onChange={(e) => setRegisterData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                required
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="agree"
                checked={registerData.agree}
                onCheckedChange={(checked) => setRegisterData(prev => ({ ...prev, agree: checked }))}
                required
              />
              <Label htmlFor="agree" className="text-sm text-gray-600">
                I agree to the Terms and Conditions *
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full bg-irctc-orange-600 hover:bg-irctc-orange-700 text-white font-semibold py-3 h-auto"
            >
              Register
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600">
              Already have an account?{' '}
              <button
                onClick={showLoginModal}
                className="text-irctc-blue-600 hover:text-irctc-blue-700 font-medium"
              >
                Login here
              </button>
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AuthModals;
