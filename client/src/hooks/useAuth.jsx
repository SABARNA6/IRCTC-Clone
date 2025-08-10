import { createContext, useContext, useState, useEffect } from 'react';
import { saveUser, getUsers, generateUserId } from '@/utils/storage';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    // Check if user is logged in on app start
    const savedUser = localStorage.getItem('irctc_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        localStorage.removeItem('irctc_user');
      }
    }
  }, []);

  const login = (username, password) => {
    const users = getUsers();
    const foundUser = users.find(u => u.username === username && u.password === password);
    
    if (foundUser) {
      setUser(foundUser);
      localStorage.setItem('irctc_user', JSON.stringify(foundUser));
      return true;
    }
    return false;
  };

  const register = (userData) => {
    const users = getUsers();
    
    // Check if username already exists
    if (users.some(u => u.username === userData.username)) {
      return false;
    }

    // Check if email already exists
    if (users.some(u => u.email === userData.email)) {
      return false;
    }

    const newUser = {
      id: generateUserId(),
      ...userData,
      createdAt: new Date().toISOString()
    };

    saveUser(newUser);
    setUser(newUser);
    localStorage.setItem('irctc_user', JSON.stringify(newUser));
    return true;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('irctc_user');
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
    showLogin,
    showRegister,
    showLoginModal,
    showRegisterModal,
    hideModals
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
