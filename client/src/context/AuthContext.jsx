import { createContext, useContext, useState, useEffect } from 'react';
import api, { BASE_URL } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [logo, setLogo] = useState(null);

  const updateFavicon = (url) => {
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.getElementsByTagName('head')[0].appendChild(link);
    }
    const fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
    link.href = fullUrl;

    // Also update shortcut icon
    let shortcutLink = document.querySelector("link[rel='shortcut icon']");
    if (shortcutLink) {
      shortcutLink.href = fullUrl;
    }
  };

  useEffect(() => {
    fetchLogo();
    if (token) {
      fetchUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchLogo = async () => {
    try {
      const response = await api.get('/content/logo');
      if (response.data.url) {
        const logoUrl = response.data.url;
        setLogo(logoUrl);
        updateFavicon(logoUrl);
      }
    } catch (error) {
      console.error('Failed to fetch logo:', error);
    }
  };

  const fetchUser = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data.user);
    } catch (error) {
      console.error('Failed to fetch user:', error);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password
    });
    const { token, user } = response.data;
    localStorage.setItem('token', token);
    setToken(token);
    setUser(user);
    return user;
  };

  const register = async (userData) => {
    console.log('AuthContext register called with:', userData);
    const response = await api.post('/auth/register', userData);
    console.log('Register API response:', response.data);
    const { token, user } = response.data;
    localStorage.setItem('token', token);
    setToken(token);
    setUser(user);
    return user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser: fetchUser, logo, refreshLogo: fetchLogo }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};