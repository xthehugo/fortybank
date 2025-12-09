import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { bancaService } from '../services/api.js';
import Depositar from '../components/Depositar.jsx';
import Retirar from '../components/Retirar.jsx';
import Transferir from '../components/Transferir.jsx';
import PagarServicios from '../components/PagarServicios.jsx';
import MisMovimientos from '../components/MisMovimientos.jsx';
import BiometricConfig from '../components/BiometricConfig.jsx';
import { iniciarTutorial, shouldShowTutorial, resetTutorial } from '../components/TutorialOnboarding.jsx';
import '../styles/Dashboard.css';

export const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [saldo, setSaldo] = useState(0);
  const [saldoUSD, setSaldoUSD] = useState(0);
  const [moneda, setMoneda] = useState('PEN');
  const [numeroCuenta, setNumeroCuenta] = useState('------');
  const [yapeCode, setYapeCode] = useState('------');
  const [tipoCuenta, setTipoCuenta] = useState('Ahorros');

  const [activeTab, setActiveTab] = useState('saldo');
  const [loading, setLoading] = useState(false);

  const [notificaciones, setNotificaciones] = useState([]);
  const [mostrarNotif, setMostrarNotif] = useState(false);
  const notifRef = useRef(null);

  const TIPO_CAMBIO = 3.8;

  useEffect(() => {
    obtenerSaldo();
    cargarNotificaciones();
    
    // Mostrar tutorial solo en la primera visita
    const timer = setTimeout(() => {
      if (shouldShowTutorial()) {
        iniciarTutorial();
      }
    }, 1000); // Esperar 1 segundo para que cargue el contenido
    
    return () => clearTimeout(timer);
  }, []);

  // Polling automático para notificaciones en tiempo real
  useEffect(() => {
    const interval = setInterval(() => {
      cargarNotificaciones();
    }, 10000); // Recargar cada 10 segundos

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setMostrarNotif(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const obtenerSaldo = async () => {
    try {
      setLoading(true);
      const response = await bancaService.getSaldo();
      const data = response.data;

      setSaldo(parseFloat(data.saldo));
      setMoneda(data.moneda || 'PEN');
      setNumeroCuenta(data.numero_cuenta || '------');
      setYapeCode(data.yape_code || '------');
      setTipoCuenta(data.tipo_cuenta || 'Ahorros');

      let saldoEnUSD = data.moneda === 'USD' ? data.saldo : data.saldo / TIPO_CAMBIO;
      setSaldoUSD(saldoEnUSD);
    } catch (error) {
      console.error('Error al obtener saldo:', error);
    } finally {
      setLoading(false);
    }
  };

  const cargarNotificaciones = async () => {
    try {
      const res = await bancaService.getNotificaciones();
      setNotificaciones(res.data.notificaciones || []);
    } catch (error) {
      console.error("Error al cargar notificaciones:", error);
    }
  };

  const handleOperationSuccess = () => {
    obtenerSaldo();
    cargarNotificaciones();
  };

  return (
    <div className="dashboard">
      {/* HEADER */}
      <div className="dashboard-header">
        <h1>Banca por Internet</h1>
        <div className="user-info">
          <span>{user?.nombre} {user?.apellido}</span>
          <button 
            className="help-button" 
            onClick={resetTutorial}
            title="Ver tutorial de ayuda"
          >
            ?
          </button>
          <div className="notif-icon" onClick={() => setMostrarNotif(!mostrarNotif)}>
            🔔
            {notificaciones.length > 0 && (
              <span className="notif-count">{notificaciones.length}</span>
            )}
          </div>
          {mostrarNotif && (
            <div ref={notifRef} className="notif-panel">
              <h4>Notificaciones</h4>
              {notificaciones.length === 0 ? (
                <p>No tienes notificaciones</p>
              ) : (
                notificaciones.map((n, i) => (
                  <div key={i}>{n.mensaje}</div>
                ))
              )}
            </div>
          )}
          <button onClick={() => navigate('/')}>
            Volver al Inicio
          </button>
        </div>
      </div>

      {/* ===== CARDS SEPARADAS HORIZONTALES ===== */}
      <div className="saldos-container">
        <div className="saldo-card">
          <p>Saldo Disponible</p>
          <h2>{moneda} {saldo.toFixed(2)}</h2>
        </div>
        <div className="saldo-card">
          <p>Saldo en USD</p>
          <h2>USD {saldoUSD.toFixed(2)}</h2>
        </div>
        <div className="saldo-card">
          <p>Cuenta</p>
          <h3>{numeroCuenta}</h3>
        </div>
        <div className="saldo-card">
          <p>Código Yape</p>
          <h3>{yapeCode}</h3>
        </div>
      </div>

      {/* TABS */}
      <div className="tabs">
        <button className={activeTab === 'saldo' ? 'active' : ''} onClick={() => setActiveTab('saldo')}>Saldo</button>
        <button className={activeTab === 'depositar' ? 'active' : ''} onClick={() => setActiveTab('depositar')}>Depositar</button>
        <button className={activeTab === 'retirar' ? 'active' : ''} onClick={() => setActiveTab('retirar')}>Retirar</button>
        <button className={activeTab === 'transferir' ? 'active' : ''} onClick={() => setActiveTab('transferir')}>Transferir</button>
        <button className={activeTab === 'pagos' ? 'active' : ''} onClick={() => setActiveTab('pagos')}>Pagos</button>
        <button className={activeTab === 'historial' ? 'active' : ''} onClick={() => setActiveTab('historial')}>Mis Movimientos</button>
        <button className={activeTab === 'seguridad' ? 'active' : ''} onClick={() => setActiveTab('seguridad')}>Seguridad</button>
      </div>

      {/* CONTENIDO */}
      <div className="tab-content">
        {activeTab === 'saldo' && (
          <div className="saldo-detail">
            <h3>Detalles de Saldo</h3>
            <p>Saldo actual: {moneda} {saldo.toFixed(2)}</p>
            <p>Saldo en USD: {saldoUSD.toFixed(2)}</p>
            <p>Tipo de cuenta: {tipoCuenta}</p>
            <p>Cuenta: {numeroCuenta}</p>
            <p>Código Yape: {yapeCode}</p>
            <button onClick={obtenerSaldo} disabled={loading}>
              {loading ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>
        )}
        {activeTab === 'depositar' && <Depositar onSuccess={handleOperationSuccess} />}
        {activeTab === 'retirar' && <Retirar onSuccess={handleOperationSuccess} />}
        {activeTab === 'transferir' && <Transferir onSuccess={handleOperationSuccess} />}
        {activeTab === 'pagos' && <PagarServicios onSuccess={handleOperationSuccess} />}
        {activeTab === 'historial' && <MisMovimientos />}
        {activeTab === 'seguridad' && <BiometricConfig />}
      </div>
    </div>
  );
};

export default Dashboard;
