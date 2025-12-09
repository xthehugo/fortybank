import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/Auth.css';

export const BancaVerificar = () => {
  const navigate = useNavigate();
  const { bancaVerificar, user } = useAuth();
  const [formData, setFormData] = useState({
    email: user?.email || '',
    numero_tarjeta: '',
    cvv: '',
    fecha_expiracion: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      await bancaVerificar(
        formData.email,
        formData.numero_tarjeta,
        formData.cvv,
        formData.fecha_expiracion
      );
      navigate('/dashboard');
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h2>Verificación Banca por Internet</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="numero_tarjeta"
            placeholder="Número de tarjeta (16 dígitos)"
            value={formData.numero_tarjeta}
            maxLength="16"
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="cvv"
            placeholder="CVV (3 dígitos)"
            value={formData.cvv}
            maxLength="3"
            onChange={handleChange}
            required
          />
          <input
            type="text"
            name="fecha_expiracion"
            placeholder="Fecha de expiración (YYYY-MM-DD)"
            value={formData.fecha_expiracion}
            onChange={handleChange}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Verificando...' : 'Verificar'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BancaVerificar;
