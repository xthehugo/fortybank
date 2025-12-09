import { useState, useEffect } from 'react';
import { 
  registerBiometric, 
  hasBiometricRegistered,
  isBiometricAvailable,
  getBiometricType,
  removeBiometric,
  getBiometricEmail
} from '../utils/biometricAuth.js';
import { useAuth } from '../context/AuthContext.jsx';

export const BiometricConfig = () => {
  const { user } = useAuth();
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState('Huella Digital');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [registeredEmail, setRegisteredEmail] = useState('');

  useEffect(() => {
    checkBiometricStatus();
  }, []);

  const checkBiometricStatus = async () => {
    const { available: isAvailable, reason } = await isBiometricAvailable();
    setAvailable(isAvailable);
    
    if (isAvailable) {
      setEnabled(hasBiometricRegistered());
      setBiometricType(getBiometricType());
      setRegisteredEmail(getBiometricEmail() || '');
    } else {
      setMessage({ type: 'info', text: reason });
    }
  };

  const handleEnableBiometric = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      // Solicitar email primero
      const email = user?.email || prompt('Ingresa tu email:');
      
      if (!email) {
        setMessage({ type: 'info', text: 'Activación cancelada' });
        setLoading(false);
        return;
      }

      // Solicitar contraseña para guardar
      const password = prompt('Ingresa tu contraseña para activar la huella digital:');
      
      if (!password) {
        setMessage({ type: 'info', text: 'Activación cancelada' });
        setLoading(false);
        return;
      }

      // Registrar huella
      const result = await registerBiometric(email, password);
      
      if (result.success) {
        setEnabled(true);
        setRegisteredEmail(email);
        setMessage({ 
          type: 'success', 
          text: '✅ ' + result.message + ' Ahora puedes iniciar sesión con tu huella digital.' 
        });
      } else {
        setMessage({ type: 'error', text: '❌ ' + result.message });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Error al configurar la huella digital' });
    } finally {
      setLoading(false);
    }
  };

  const handleDisableBiometric = () => {
    const confirm = window.confirm(
      '¿Estás seguro de desactivar la autenticación biométrica?\n\n' +
      'Tendrás que volver a configurarla si deseas usarla nuevamente.'
    );

    if (confirm) {
      const result = removeBiometric();
      setEnabled(false);
      setRegisteredEmail('');
      setMessage({ type: 'success', text: '✅ ' + result.message });
    }
  };

  if (!available) {
    return (
      <div className="biometric-config">
        <h3>
          <span>🔒</span>
          Autenticación Biométrica
        </h3>
        <div className="biometric-unavailable">
          <p>⚠️ {message.text || 'Tu dispositivo no soporta autenticación biométrica'}</p>
          <p style={{ fontSize: '0.9rem', marginTop: '0.5rem', color: 'var(--text-light)' }}>
            Esta función requiere un dispositivo con sensor de huella digital, Face ID, o Windows Hello.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="biometric-config">
      <h3>
        <span>👆</span>
        Autenticación con {biometricType}
      </h3>
      
      <p>
        Activa la autenticación biométrica para acceder a tu cuenta de forma rápida y segura 
        usando {biometricType.toLowerCase()} de tu dispositivo.
      </p>

      <div className="biometric-status">
        <div className={`status-indicator ${enabled ? '' : 'inactive'}`}></div>
        <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
          Estado: {enabled ? 'Activa' : 'Inactiva'}
        </span>
      </div>

      {enabled && registeredEmail && (
        <div style={{ 
          padding: '0.75rem', 
          background: 'var(--bg-secondary)', 
          borderRadius: '6px',
          marginBottom: '1rem',
          fontSize: '0.9rem'
        }}>
          <strong>Cuenta vinculada:</strong> {registeredEmail}
        </div>
      )}

      {message.text && (
        <div className={`${message.type}-message`} style={{ marginBottom: '1rem' }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'flex', gap: '1rem' }}>
        {!enabled ? (
          <button
            className="btn-biometric-toggle btn-biometric-enable"
            onClick={handleEnableBiometric}
            disabled={loading}
          >
            {loading ? 'Configurando...' : `✨ Activar ${biometricType}`}
          </button>
        ) : (
          <button
            className="btn-biometric-toggle btn-biometric-disable"
            onClick={handleDisableBiometric}
          >
            🗑️ Desactivar
          </button>
        )}
      </div>

      {!enabled && (
        <div style={{ 
          marginTop: '1.5rem', 
          padding: '1rem', 
          background: 'var(--bg-secondary)',
          borderRadius: '8px',
          fontSize: '0.85rem',
          color: 'var(--text-secondary)'
        }}>
          <strong style={{ color: 'var(--text-primary)' }}>ℹ️ ¿Cómo funciona?</strong>
          <ul style={{ marginTop: '0.5rem', paddingLeft: '1.5rem' }}>
            <li>Registra tu {biometricType.toLowerCase()} para acceso rápido</li>
            <li>Inicia sesión sin escribir contraseña</li>
            <li>Tus datos se guardan de forma segura en tu dispositivo</li>
            <li>Puedes desactivarlo en cualquier momento</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default BiometricConfig;
