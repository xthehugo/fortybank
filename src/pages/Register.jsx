import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/Auth.css';

export const Register = () => {
  const navigate = useNavigate();
  const { register, tarjetaRegistro } = useAuth();
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    dni: '',
    email: '',
    password: '',
    telefono: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registroExitoso, setRegistroExitoso] = useState(false);

  // Generar código Yape único: 5 dígitos + 1 letra
  const generarCodigoYape = () => {
    const numero = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
    const letra = String.fromCharCode(65 + Math.floor(Math.random() * 26));
    return numero + letra;
  };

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
      const codigoYape = generarCodigoYape();

      await register(
        formData.nombre,
        formData.apellido,
        formData.dni,
        formData.email,
        formData.password,
        formData.telefono,
        codigoYape // <-- Nuevo parámetro para Yape
      );

      setRegistroExitoso(true);
    } catch (err) {
      const errorMessage = typeof err === 'string' ? err : err?.message || 'Error en registro';
      setError(errorMessage);
      console.error('Error en registro:', err);
    } finally {
      setLoading(false);
    }
  };

  if (registroExitoso && tarjetaRegistro) {
    return (
      <div className="auth-container">
        <div className="auth-box">
          <h2>Registro Exitoso</h2>
          <div className="success-box">
            <p>¡Bienvenido! Tu cuenta ha sido creada exitosamente.</p>
            <p className="warning">Guarda tus datos de tarjeta con seguridad. No los volverás a ver.</p>
            <div className="tarjeta-info">
              <div className="info-item">
                <label>Número de Tarjeta:</label>
                <p className="value">{tarjetaRegistro.numero}</p>
              </div>
              <div className="info-item">
                <label>CVV:</label>
                <p className="value">{tarjetaRegistro.cvv}</p>
              </div>
              <div className="info-item">
                <label>Fecha de Expiración:</label>
                <p className="value">{tarjetaRegistro.fecha_expiracion}</p>
              </div>
            </div>
            <button onClick={() => navigate('/login')} className="btn-success">
              Continuar al Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Registro</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input type="text" name="nombre" placeholder="Nombre" value={formData.nombre} onChange={handleChange} minLength="2" maxLength="100" pattern="[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+" required />
          <input type="text" name="apellido" placeholder="Apellido" value={formData.apellido} onChange={handleChange} minLength="2" maxLength="100" pattern="[a-zA-ZáéíóúÁÉÍÓÚñÑ ]+" required />
          <input type="text" name="dni" placeholder="DNI (8 dígitos)" value={formData.dni} onChange={handleChange} pattern="\d{8}" minLength="8" maxLength="8" required />
          <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleChange} maxLength="120" required />
          <input type="password" name="password" placeholder="Contraseña (mínimo 6 caracteres)" value={formData.password} onChange={handleChange} minLength="6" maxLength="50" required />
          <input type="tel" name="telefono" placeholder="Teléfono (7-15 dígitos)" value={formData.telefono} onChange={handleChange} pattern="\d{7,15}" minLength="7" maxLength="15" required />
          <button type="submit" disabled={loading}>
            {loading ? 'Registrando...' : 'Registrarse'}
          </button>
        </form>
        <p>¿Ya tienes cuenta? <a href="/login">Inicia sesión</a></p>
      </div>
    </div>
  );
};

export default Register;
