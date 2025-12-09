import { useState } from 'react';
import { bancaService } from '../services/api.js';
import '../styles/Operations.css';

const Depositar = ({ onSuccess }) => {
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
      let montoADepositar = parseFloat(formData.monto);
      const tasaCambio = 3.8;

      // Convertir USD a PEN si es necesario
      if (moneda === 'USD') {
        montoADepositar = montoADepositar * tasaCambio;
      }

      const response = await bancaService.depositar(
        montoADepositar,
        formData.descripcion || `Depósito (${moneda})`,
        moneda
      );
      
      // Mostrar mensaje con monto convertido si era USD
      const mensajeConversion = moneda === 'USD' 
        ? ` (${formData.monto} USD = ${montoADepositar.toFixed(2)} PEN)`
        : '';
      
      setMessage(`Depósito exitoso${mensajeConversion}. Nuevo saldo: PEN ${response.data.nuevo_saldo}`);
      setFormData({ monto: '', descripcion: '' });
      onSuccess();
    } catch (error) {
      setMessage('Error: ' + (error.response?.data?.error || 'Error en depósito'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="operation-form">
      <h3>Depositar Dinero</h3>

      {message && (
        <div className={message.includes('Error') ? 'error-message' : 'success-message'}>
          {message}
        </div>
      )}

      {/* Selector de moneda */}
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
          {loading ? 'Procesando...' : `Depositar (${moneda})`}
        </button>
      </form>
    </div>
  );
};

export default Depositar;
