import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('flowguard_user');
    return saved ? JSON.parse(saved) : { id: 1, name: 'Officer Sarah Davis', whatsapp_number: '+15550192831', role: 'police' };
  });

  const [token, setToken] = useState(() => localStorage.getItem('flowguard_token') || 'demo_token');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showWhatsAppDrawer, setShowWhatsAppDrawer] = useState(false);
  const [latestWaMessage, setLatestWaMessage] = useState(null);

  useEffect(() => {
    if (user) {
      localStorage.setItem('flowguard_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('flowguard_user');
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('flowguard_token', token);
    } else {
      localStorage.removeItem('flowguard_token');
    }
  }, [token]);

  // Quick Role Swapper for Hackathon Demo Mode
  const switchRole = (newRole) => {
    if (user) {
      const updated = { ...user, role: newRole };
      setUser(updated);
    }
  };

  const loginWithOtp = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    setShowAuthModal(false);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      switchRole,
      loginWithOtp,
      logout,
      showAuthModal,
      setShowAuthModal,
      showWhatsAppDrawer,
      setShowWhatsAppDrawer,
      latestWaMessage,
      setLatestWaMessage
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
