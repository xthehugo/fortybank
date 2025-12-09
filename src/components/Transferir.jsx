import { useState } from 'react';
import { bancaService } from '../services/api.js';
import '../styles/Operations.css';

const Transferir = ({ onSuccess }) => {
  const [formData, setFormData] = useState({ destino: '', monto: '', descripcion: '' });
  const [moneda, setMoneda] = useState('PEN');
  const [modo, setModo] = useState('cuenta'); // cuenta o yape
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
      
      const response = await bancaService.transferir(
        formData.destino,
        montoEnPEN,
        formData.descripcion || 'Transferencia',
        modo,
        moneda
      );
      
      const mensajeConversion = moneda === 'USD' 
        ? ` (${montoOriginal} USD = ${montoEnPEN.toFixed(2)} PEN)` 
        : '';
      
      setMessage(`Transferencia exitosa${mensajeConversion}. Nuevo saldo: PEN ${response.data.nuevo_saldo}`);
      setFormData({ destino: '', monto: '', descripcion: '' });
      onSuccess();
    } catch (error) {
      setMessage('Error: ' + (error.response?.data?.error || error.message || 'Error en transferencia'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="operation-form">
      <h3>Transferir Dinero</h3>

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

      {/* Botones modo */}
      <div className="modo-buttons">
        <button type="button" className={modo === 'cuenta' ? 'active' : ''} onClick={() => setModo('cuenta')}>Cuenta</button>
        <button type="button" className={modo === 'yape' ? 'active' : ''} onClick={() => setModo('yape')}>Yape</button>
      </div>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="destino"
          placeholder={modo === 'cuenta' ? "Número de cuenta destino" : "Código Yape destino"}
          value={formData.destino}
          onChange={handleChange}
          required
        />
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
          {loading ? 'Procesando...' : `Transferir (${moneda})`}
        </button>
      </form>
    </div>
  );
};

export default Transferir;
