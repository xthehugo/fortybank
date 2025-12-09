import { createContext, useState, useContext } from 'react';
import { authService } from '../services/api.js';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [cuenta, setCuenta] = useState(null);
  const [bancaVerificada, setBancaVerificada] = useState(false);
  const [tarjetaRegistro, setTarjetaRegistro] = useState(null);

  // Ahora register recibe codigoYape como parámetro
  const register = async (nombre, apellido, dni, email, password, telefono, codigoYape) => {
    try {
      const response = await authService.register({
        nombre,
        apellido,
        dni,
        email,
        password,
        telefono,
        yape_code: codigoYape
      });
      setTarjetaRegistro(response.data.tarjeta);
      return response.data;
    } catch (error) {
      console.error('Error en register context:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Error en registro';
      throw errorMsg;
    }
  };

  const login = async (email, password) => {
    try {
      const response = await authService.login(email, password);
      setUser(response.data.usuario);
      setCuenta(response.data.cuenta);
      return response.data;
    } catch (error) {
      console.error('Error en login context:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Error en login';
      throw errorMsg;
    }
  };

  const bancaVerificar = async (email, numero_tarjeta, cvv, fecha_expiracion) => {
    try {
      const response = await authService.bancaVerificar({
        email,
        numero_tarjeta,
        cvv,
        fecha_expiracion
      });
      setBancaVerificada(true);
      setUser(response.data.usuario);
      setCuenta(response.data.cuenta);
      return response.data;
    } catch (error) {
      console.error('Error en bancaVerificar context:', error);
      const errorMsg = error.response?.data?.error || error.message || 'Datos no coinciden';
      throw errorMsg;
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
      setUser(null);
      setCuenta(null);
      setBancaVerificada(false);
      setTarjetaRegistro(null);
    } catch (error) {
      console.error('Error al logout:', error);
      setUser(null);
      setCuenta(null);
      setBancaVerificada(false);
      setTarjetaRegistro(null);
    }
  };

  const restoreSession = async () => {
    try {
      const response = await authService.checkSession();
      setUser(response.data.usuario);
      setCuenta(response.data.cuenta);
      setBancaVerificada(response.data.banca_verificada);
      return response.data;
    } catch (error) {
      console.log('No hay sesión activa o error:', error.message);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      cuenta,
      bancaVerificada,
      tarjetaRegistro,
      register,
      login,
      bancaVerificar,
      logout,
      restoreSession
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider');
  }
  return context;
};
