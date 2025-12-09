import { useState } from 'react';
import { bancaService } from '../services/api.js';
import '../styles/Operations.css';

const Retirar = ({ onSuccess }) => {
  const [formData, setFormData] = useState({ monto: '', descripcion: '' });
  const [moneda, setMoneda] = useState('PEN');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const TIPO_CAMBIO = 3.8;
      const montoOriginal = parseFloat(formData.monto);
      const montoEnPEN = moneda === 'USD' ? montoOriginal * TIPO_CAMBIO : montoOriginal;
      
      const response = await bancaService.retirar(
        montoEnPEN,
        formData.descripcion || 'Retiro',
        moneda
      );
      
      const mensajeConversion = moneda === 'USD' 
        ? ` (${montoOriginal} USD = ${montoEnPEN.toFixed(2)} PEN)` 
        : '';
      
      setMessage(`Retiro exitoso${mensajeConversion}. Nuevo saldo: PEN ${response.data.nuevo_saldo}`);
      setFormData({ monto: '', descripcion: '' });
      onSuccess();
    } catch (error) {
      setMessage('Error: ' + (error.response?.data?.error || 'Error en retiro'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="operation-form">
      <h3>Retirar Dinero</h3>

      {message && (
        <div className={message.includes('Error') ? 'error-message' : 'success-message'}>
          {message}
        </div>
      )}

      <div className="moneda-selector">
        <button type="button" className={moneda === 'PEN' ? 'active' : ''} onClick={() => setMoneda('PEN')}>PEN</button>
        <button type="button" className={moneda === 'USD' ? 'active' : ''} onClick={() => setMoneda('USD')}>USD</button>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="number"
          name="monto"
          placeholder={`Monto en ${moneda} (máximo 999999.99)`}
          value={formData.monto}
          onChange={handleChange}
          step="0.01"
          min="0.01"
          max="999999.99"
          required
        />
        <textarea
          name="descripcion"
          placeholder="Descripción (opcional)"
          value={formData.descripcion}
          onChange={handleChange}
          rows="3"
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Procesando...' : `Retirar (${moneda})`}
        </button>
      </form>
    </div>
  );
};

export default Retirar;