import { useState, useEffect } from 'react';
import { bancaService } from '../services/api.js';
import '../styles/Historial.css';

const MisMovimientos = () => {
  const [transacciones, setTransacciones] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    cargarHistorial();
  }, []);

  const cargarHistorial = async () => {
    try {
      setLoading(true);
      const response = await bancaService.getHistorial();
      setTransacciones(response.data.transacciones || []);
    } catch (error) {
      console.error('Error al cargar historial:', error);
    } finally {
      setLoading(false);
    }
  };

  const tipoColor = (tipo) => {
    switch(tipo) {
      case 'deposito': return '#4caf50';
      case 'retiro': return '#f44336';
      case 'transferencia': return '#2196f3';
      case 'transferencia yape': return '#9c27b0'; // color diferente para Yape
      case 'pago': return '#ff9800';
      default: return '#666';
    }
  };

  return (
    <div className="historial-container">
      <h3>Mis Movimientos</h3>
      {loading ? (
        <p>Cargando...</p>
      ) : transacciones.length === 0 ? (
        <p>Sin movimientos</p>
      ) : (
        <table className="historial-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Monto</th>
              <th>Descripción</th>
            </tr>
          </thead>
          <tbody>
            {transacciones.map(t => (
              <tr key={t.id}>
                <td>{new Date(t.fecha_transaccion).toLocaleDateString()}</td>
                <td style={{ color: tipoColor(t.tipo_mostrar || t.tipo) }}>
                  {t.tipo_mostrar || t.tipo}
                </td>
                <td>${parseFloat(t.monto).toFixed(2)}</td>
                <td>{t.descripcion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button onClick={cargarHistorial} disabled={loading}>
        {loading ? 'Actualizando...' : 'Actualizar'}
      </button>
    </div>
  );
};

export default MisMovimientos;
