import { useState, useEffect } from 'react';
import { bancaService } from '../services/api.js';
import '../styles/Operations.css';

const PagarServicios = ({ onSuccess }) => {
  const [servicios, setServicios] = useState([]);
  const [formData, setFormData] = useState({ servicio_id: '', empresa: '', monto: '', descripcion: '' });
  const [moneda, setMoneda] = useState('PEN');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const cargarServicios = async () => {
      try {
        const response = await bancaService.getServicios();
        setServicios(response.data.servicios);
      } catch {
        setMessage('Error al cargar servicios');
      }
    };
    cargarServicios();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value, ...(name === 'servicio_id' ? { empresa: '' } : {}) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    if (!formData.empresa) {
      setMessage('Selecciona una empresa para el servicio');
      setLoading(false);
      return;
    }

    try {
      const response = await bancaService.pagarServicio(
        parseInt(formData.servicio_id),
        formData.empresa,
        parseFloat(formData.monto),
        formData.descripcion || 'Pago de servicio',
        moneda
      );
      setMessage(`Pago exitoso. Nuevo saldo: ${moneda} ${response.data.nuevo_saldo}`);
      setFormData({ servicio_id: '', empresa: '', monto: '', descripcion: '' });
      onSuccess();
    } catch (error) {
      setMessage('Error: ' + (error.response?.data?.error || 'Error en pago'));
    } finally {
      setLoading(false);
    }
  };

  const empresasDelServicio = formData.servicio_id
    ? (() => {
        const servicio = servicios.find(s => s.id === parseInt(formData.servicio_id));
        if (!servicio) return [];
        if (Array.isArray(servicio.empresas)) return servicio.empresas;
        try { return JSON.parse(servicio.empresas); } catch { return []; }
      })()
    : [];

  return (
    <div className="operation-form">
      <h3>Pagar Servicios</h3>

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
        <select name="servicio_id" value={formData.servicio_id} onChange={handleChange} required>
          <option value="">Selecciona un servicio</option>
          {servicios.map(s => (<option key={s.id} value={s.id}>{s.nombre}</option>))}
        </select>

        {formData.servicio_id && (
          <select name="empresa" value={formData.empresa} onChange={handleChange} required>
            <option value="">Selecciona una empresa</option>
            {empresasDelServicio.map(emp => (<option key={emp} value={emp}>{emp}</option>))}
          </select>
        )}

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
          {loading ? 'Procesando...' : `Pagar (${moneda})`}
        </button>
      </form>
    </div>
  );
};

export default PagarServicios;
