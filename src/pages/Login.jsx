import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  authenticateWithBiometric, 
  hasBiometricRegistered, 
  isBiometricAvailable,
  getBiometricType,
  getBiometricEmail
} from '../utils/biometricAuth.js';
import '../styles/Auth.css';

export const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);
  const [biometricType, setBiometricType] = useState('Huella Digital');
  const [biometricEmail, setBiometricEmail] = useState('');

  useEffect(() => {
    // Verificar disponibilidad de biometría al cargar
    const checkBiometric = async () => {
      const { available } = await isBiometricAvailable();
      setBiometricAvailable(available);
      
      if (available) {
        const hasRegistered = hasBiometricRegistered();
        setHasBiometric(hasRegistered);
        setBiometricType(getBiometricType());
        setBiometricEmail(getBiometricEmail() || '');
        
        // Si tiene huella registrada, intentar login automático
        if (hasRegistered) {
          setTimeout(() => {
            handleBiometricLogin();
          }, 500); // Pequeño delay para que cargue la UI
        }
      }
    };
    
    checkBiometric();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(formData.email, formData.password);
      if (result) {
        // Redirigir a Home después del login exitoso
        setTimeout(() => {
          navigate('/');
        }, 500);
      }
    } catch (err) {
      const errorMessage = typeof err === 'string' ? err : err?.message || 'Error en login';
      setError(errorMessage);
      console.error('Error en login:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    setError('');
    setLoading(true);

    try {
      // Autenticar con huella
      const result = await authenticateWithBiometric();
      
      if (result.success) {
        // Usar las credenciales guardadas para hacer login
        const loginResult = await login(result.email, result.password);
        if (loginResult) {
          setTimeout(() => {
            navigate('/');
          }, 500);
        }
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError('Error al autenticar con huella digital');
      console.error('Error en biometric login:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Iniciar Sesión</h2>
        {error && <div className="error-message">{error}</div>}
        
        {/* Login con huella digital */}
        {biometricAvailable && hasBiometric && (
          <div className="biometric-section">
            <p className="biometric-info">
              {biometricEmail && <span className="biometric-email">{biometricEmail}</span>}
            </p>
            <button 
              type="button" 
              className="btn-biometric"
              onClick={handleBiometricLogin}
              disabled={loading}
            >
              <span className="fingerprint-icon">👆</span>
              <span>Usar {biometricType}</span>
            </button>
            <div className="divider">
              <span>o ingresa tus credenciales</span>
            </div>
          </div>
        )}

        {/* Login tradicional */}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            maxLength="120"
            required
            title="Ingresa un email válido"
          />
          <input
            type="password"
            name="password"
            placeholder="Contraseña"
            value={formData.password}
            onChange={handleChange}
            minLength="6"
            maxLength="50"
            required
            title="Contraseña debe tener al menos 6 caracteres"
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Iniciando...' : 'Iniciar Sesión'}
          </button>
        </form>
        <p>¿No tienes cuenta? <a href="/register">Regístrate</a></p>
      </div>
    </div>
  );
};

export default Login;
