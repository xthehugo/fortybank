import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/BancaInternet.css';

export const BancaInternet = () => {
  const navigate = useNavigate();
  const { user, login, restoreSession } = useAuth();
  // Si el usuario ya está logueado, mostrar verificación directamente
  const [step, setStep] = useState(user ? 'verificar' : 'login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Restaurar sesión cuando la página se monta
  useEffect(() => {
    console.log('BancaInternet montado. User actual:', user);
    restoreSession();
  }, []);

  // Actualizar el step cuando user cambia (por si entra sin autenticar)
  useEffect(() => {
    if (user) {
      setStep('verificar');
    }
  }, [user]);

  const handleLoginChange = (e) => {
    setLoginForm({
      ...loginForm,
      [e.target.name]: e.target.value
    });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(loginForm.email, loginForm.password);
      console.log('Login exitoso:', result);
      if (result) {
        setStep('verificar');
      }
    } catch (err) {
      const errorMessage = typeof err === 'string' ? err : err?.message || 'Error en login';
      setError(errorMessage);
      console.error('Error en login banca:', err);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'login') {
    return (
      <>
        <nav style={{
          background: '#667eea',
          color: 'white',
          padding: '1rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
        }}>
          <h1 style={{ margin: 0, fontSize: '1.8rem' }}>FortyBank</h1>
          <button 
            onClick={() => navigate('/')}
            style={{
              padding: '0.5rem 1.5rem',
              border: '2px solid white',
              background: 'transparent',
              color: 'white',
              cursor: 'pointer',
              borderRadius: '4px',
              fontWeight: 'bold',
              transition: 'all 0.3s'
            }}
            onMouseOver={(e) => {
              e.target.style.background = 'white';
              e.target.style.color = '#667eea';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'transparent';
              e.target.style.color = 'white';
            }}
          >
            Volver al Inicio
          </button>
        </nav>
        <div className="banca-internet-container">
          <div className="banca-internet-box">
            <h2>Iniciar Sesión - Banca por Internet</h2>
            {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleLoginSubmit}>
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={loginForm.email}
              onChange={handleLoginChange}
              maxLength="120"
              required
              title="Ingresa un email válido"
            />
            <input
              type="password"
              name="password"
              placeholder="Contraseña"
              value={loginForm.password}
              onChange={handleLoginChange}
              minLength="6"
              maxLength="50"
              required
              title="Contraseña debe tener al menos 6 caracteres"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Iniciando...' : 'Iniciar Sesión'}
            </button>
          </form>
          <p>¿No tienes cuenta? <a href="/register">Regístrate aquí</a></p>
        </div>
      </div>
      </>
    );
  }

  return <BancaVerificar onSuccess={() => navigate('/dashboard')} />;
};

const BancaVerificar = ({ onSuccess }) => {
  const { user, bancaVerificar } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: user?.email || '',
    numero_tarjeta: '',
    cvv: '',
    fecha_expiracion: '',
    robot: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Actualizar email cuando user cambia
  useEffect(() => {
    console.log('BancaVerificar montado. User:', user);
    if (user?.email) {
      console.log('Actualizando email a:', user.email);
      setFormData(prev => ({
        ...prev,
        email: user.email
      }));
    }
  }, [user?.email]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.numero_tarjeta || !formData.cvv || !formData.fecha_expiracion) {
      setError('Por favor completa todos los campos');
      return;
    }

    if (!formData.robot) {
      setError('Por favor confirma que no eres un robot');
      return;
    }

    setLoading(true);

    try {
      console.log('Enviando verificación:', {
        email: formData.email,
        tarjeta: formData.numero_tarjeta,
        cvv: formData.cvv,
        fecha: formData.fecha_expiracion
      });

      await bancaVerificar(
        formData.email,
        formData.numero_tarjeta,
        formData.cvv,
        formData.fecha_expiracion
      );
      console.log('Verificación exitosa, redirigiendo...');
      onSuccess();
    } catch (err) {
      const errorMessage = typeof err === 'string' ? err : err?.message || 'Error en verificación';
      setError(errorMessage);
      console.error('Error en verificación:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <nav style={{
        background: '#667eea',
        color: 'white',
        padding: '1rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
      }}>
        <h1 style={{ margin: 0, fontSize: '1.8rem' }}>FortyBank</h1>
        <button 
          onClick={() => navigate('/')}
          style={{
            padding: '0.5rem 1.5rem',
            border: '2px solid white',
            background: 'transparent',
            color: 'white',
            cursor: 'pointer',
            borderRadius: '4px',
            fontWeight: 'bold',
            transition: 'all 0.3s'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'white';
            e.target.style.color = '#667eea';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'transparent';
            e.target.style.color = 'white';
          }}
        >
          Volver al Inicio
        </button>
      </nav>
      <div className="banca-internet-container">
        <div className="banca-internet-box">
          <h2>Verificación de Banca por Internet</h2>
          <p className="info-text">Ingresa tus datos de tarjeta para acceder a tu banca</p>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Correo</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Número de Tarjeta</label>
            <input
              type="text"
              name="numero_tarjeta"
              placeholder="16 dígitos"
              value={formData.numero_tarjeta}
              maxLength="16"
              minLength="16"
              pattern="\d{16}"
              onChange={handleChange}
              required
              title="Tarjeta debe tener exactamente 16 dígitos"
              inputMode="numeric"
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>CVV</label>
              <input
                type="text"
                name="cvv"
                placeholder="3 dígitos"
                value={formData.cvv}
                maxLength="3"
                minLength="3"
                pattern="\d{3}"
                onChange={handleChange}
                required
                title="CVV debe tener exactamente 3 dígitos"
                inputMode="numeric"
              />
            </div>
            <div className="form-group">
              <label>Fecha de Expiración</label>
              <input
                type="date"
                name="fecha_expiracion"
                value={formData.fecha_expiracion}
                min={new Date().toISOString().split('T')[0]}
                onChange={handleChange}
                required
                title="Selecciona una fecha válida"
              />
            </div>
          </div>
          <div className="robot-check">
            <input
              type="checkbox"
              name="robot"
              id="robot"
              checked={formData.robot}
              onChange={handleChange}
            />
            <label htmlFor="robot">No soy un robot</label>
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Verificando...' : 'Verificar y Acceder'}
          </button>
        </form>
      </div>
    </div>
    </>
  );
};

export default BancaInternet;
