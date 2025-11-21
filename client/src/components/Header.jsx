import { Link, useLocation } from 'wouter';
import { Search, List, Train, Menu, X } from 'lucide-react';
import { useState } from 'react';
import {  useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';

const Header = () => {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, showLoginModal, showRegisterModal, logout } = useAuth();

  const formatTime =()=> new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const [currentTime, setCurrentTime] = useState(() => formatTime());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(formatTime()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <header className="bg-irctc-blue-900 text-white shadow-lg">
      <div className="container mx-auto px-4">
        {/* Top Navigation */}
        <div className="flex justify-between items-center py-2 text-sm">
          <div className="hidden md:flex space-x-6">
            {!user ? (
              <>
                <button 
                  onClick={showLoginModal}
                  className="hover:text-irctc-orange-500 transition-colors"
                >
                  LOGIN
                </button>
                <button 
                  onClick={showRegisterModal}
                  className="hover:text-irctc-orange-500 transition-colors"
                >
                  REGISTER
                </button>
              </>
            ) : (
              <>
                <Link to="/bookings" className="hover:text-irctc-orange-500 transition-colors">
                  MY BOOKINGS
                </Link>
                <button 
                  onClick={logout}
                  className="hover:text-irctc-orange-500 transition-colors"
                >
                  LOGOUT ({user.username})
                </button>
              </>
            )}
            <Link to="/admin/login" className="hover:text-irctc-orange-500 transition-colors">
              ADMIN
            </Link>
            {/* <Link to="#" className="hover:text-irctc-orange-500 transition-colors">
              CONTACT US
            </Link> */}
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-xs hidden md:block">{currentTime}</span>
            {/* <button className="text-sm border border-white px-2 py-1 rounded hover:bg-white hover:text-irctc-blue-900 transition-colors">
              हिंदी
            </button> */}
          </div>
        </div>

        {/* Main Navigation */}
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
                <Train className="text-irctc-blue-900 text-xl" />
              </div>
              <div>
                <h1 className="text-xl font-bold">IRCTC</h1>
                <p className="text-xs opacity-80">Indian Railway</p>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6">
            <Link to="/pnr" className="flex items-center space-x-2 hover:text-irctc-orange-500 transition-colors">
              <Search className="w-4 h-4" />
              <span>PNR STATUS</span>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="text-white hover:text-irctc-orange-500 transition-colors"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-irctc-blue-700 py-4">
            <div className="space-y-2">
              {!user ? (
                <>
                  <button 
                    onClick={() => {
                      showLoginModal();
                      setIsMobileMenuOpen(false);
                    }}
                    className="block w-full text-left py-2 hover:text-irctc-orange-500 transition-colors"
                  >
                    LOGIN
                  </button>
                  <button 
                    onClick={() => {
                      showRegisterModal();
                      setIsMobileMenuOpen(false);
                    }}
                    className="block w-full text-left py-2 hover:text-irctc-orange-500 transition-colors"
                  >
                    REGISTER
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/bookings" 
                    className="block py-2 hover:text-irctc-orange-500 transition-colors"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    MY BOOKINGS
                  </Link>
                  <button 
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="block w-full text-left py-2 hover:text-irctc-orange-500 transition-colors"
                  >
                    LOGOUT ({user.username})
                  </button>
                </>
              )}
              <Link 
                to="/pnr" 
                className="block py-2 hover:text-irctc-orange-500 transition-colors"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                PNR STATUS
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
