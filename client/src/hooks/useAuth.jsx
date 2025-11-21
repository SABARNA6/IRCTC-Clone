import { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '@/services/authApi';

const AuthContext = createContext(null);

// Create the AuthProvider component
const AuthProvider = ({ children }) => {
  console.log('AuthProvider mounted');
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    console.log('AuthProvider useEffect running');
    // Check if user is logged in on app start
    try {
      const storedUser = authApi.getStoredUser();
      if (storedUser && authApi.isAuthenticated()) {
        setUser(storedUser);
        console.log('User restored from storage:', storedUser);
      }
    } catch (error) {
      console.error('Error restoring user from storage:', error);
    }
  }, []);

  const login = async (email, password) => {
    try {
      setLoading(true);
      const credentials = { email, password };
      const response = await authApi.login(credentials);
      
      if (response.user && response.sessionId) {
        setUser(response.user);
        return { success: true };
      }
      return { success: false, error: 'Invalid response format' };
    } catch (error) {
      console.error('Login failed:', error);
      return { 
        success: false, 
        error: error.message || 'Login failed. Please try again.' 
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    try {
      setLoading(true);
      const response = await authApi.register(userData);
      
      if (response.user) {
        // For registration, we might not automatically log them in
        // Just return success for now
        return { success: true };
      }
      return { success: false, error: 'Registration failed' };
    } catch (error) {
      console.error('Registration failed:', error);
      return { 
        success: false, 
        error: error.message || 'Registration failed. Please try again.' 
      };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authApi.logout();
    setUser(null);
  };

  const showLoginModal = () => {
    setShowLogin(true);
    setShowRegister(false);
  };

  const showRegisterModal = () => {
    setShowRegister(true);
    setShowLogin(false);
  };

  const hideModals = () => {
    setShowLogin(false);
    setShowRegister(false);
  };

  const value = {
    user,
    login,
    register,
    logout,
    loading,
    showLogin,
    showRegister,
    showLoginModal,
    showRegisterModal,
    hideModals,
    isAuthenticated: authApi.isAuthenticated
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Create the useAuth hook
const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    console.error('useAuth called outside of AuthProvider');
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Export both
export { AuthProvider, useAuth };
