import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/Home.css'; // Asegúrate de que esta ruta sea correcta

export const Home = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  return (
    <div className="home-container">
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-brand">
          <h1>FortyBank</h1>
        </div>
        <div className="nav-buttons">
          {user ? (
            <>
              <span className="user-name">{user.nombre} {user.apellido}</span>
              <button onClick={() => navigate('/banca-internet')} className="btn-nav btn-primary">
                Banca por Internet
              </button>
              <button onClick={logout} className="btn-logout">Cerrar Sesión</button>
            </>
          ) : (
            <>
              <button onClick={() => navigate('/login')} className="btn-nav">Iniciar Sesión</button>
              <button onClick={() => navigate('/register')} className="btn-nav btn-primary">Abrir Cuenta</button>
            </>
          )}
        </div>
      </nav>

      {/* HERO */}
      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-text">
            <h2>Bienvenido a FortyBank</h2>
            <p>Tu banco digital confiable, moderno y seguro. Gestiona tu dinero sin complicaciones desde cualquier lugar.</p>
            {!user && (
              <button onClick={() => navigate('/register')} className="btn-hero">
                Abre tu cuenta ahora
              </button>
            )}
          </div>
          <div className="hero-image">
            {/* Imagen de ejemplo. Reemplaza con una imagen local o bancaria */}
            <img src="https://universidadeuropea.com/resources/media/images/que-es-banca-digital-1200x630.original.jpg" alt="Banca digital" />
          </div>
        </div>
      </section>

      {/* BENEFICIOS */}
      <section className="benefits-section">
        <h2>Servicios que te hacen la vida más fácil</h2>
        <div className="benefit-row">
          <div className="benefit-image">
            {/* Imagen de ejemplo */}
            <img src="https://media.istockphoto.com/id/1410007281/es/foto/cambio-de-divisas-transferencia-de-dinero-negocios-globales-tecnolog%C3%ADa-financiera-fintech.jpg?s=612x612&w=0&k=20&c=uaxoV5PeY3qq8sIdjjoqL7LEzG7mNZB5i0Z_urIMJ0s=" alt="Transferencias rápidas" />
          </div>
          <div className="benefit-text">
            <h3>Transferencias rápidas</h3>
            <p>Envía y recibe dinero al instante, sin filas ni complicaciones. Controla tus transacciones desde tu app de manera segura y confiable.
              Además, recibe notificaciones en tiempo real de cada movimiento, para que siempre tengas el control de tu dinero.</p>
          </div>
        </div>
        <div className="benefit-row reverse">
          <div className="benefit-image">
            {/* Imagen de ejemplo */}
            <img src="https://images.unsplash.com/photo-1556740749-887f6717d7e4?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80" alt="Pagos y servicios" />
          </div>
          <div className="benefit-text">
            <h3>Pagos de servicios</h3>
            <p>Paga luz, agua, internet, telefonía y otros servicios de manera rápida y sencilla. Programa pagos automáticos, recibe recordatorios y olvídate de retrasos o recargos.
              Todo desde tu dispositivo, en cualquier lugar y a cualquier hora.</p>
          </div>
        </div>
        <div className="benefit-row">
          <div className="benefit-image">
            {/* Imagen de ejemplo */}
            <img src="https://rappicard.mx/wp-content/uploads/2025/11/image-2.jpg" alt="Consultas y reportes" />
          </div>
          <div className="benefit-text">
            <h3>Consultas y reportes</h3>
            <p>Visualiza tus movimientos, historial de operaciones y resúmenes financieros con gráficos claros y fáciles de entender. Analiza tus gastos e ingresos, descarga reportes en PDF y
              toma decisiones inteligentes sobre tu dinero sin complicaciones.</p>
          </div>
        </div>
      </section>

      {/* SEGURIDAD */}
      <section className="security-section">
        <h2>Tu seguridad es nuestra prioridad</h2>
        <div className="security-grid">
          <div className="security-box">
            <h3>Protección de datos</h3>
            <p>Ciframos toda tu información con la última tecnología en seguridad bancaria.</p>
          </div>
          <div className="security-box">
            <h3>Autenticación segura</h3>
            <p>Verificación en dos pasos y alertas en tiempo real para cada transacción.</p>
          </div>
          <div className="security-box">
            <h3>Soporte 24/7</h3>
            <p>Nuestro equipo está siempre disponible para resolver cualquier problema de forma inmediata.</p>
          </div>
        </div>
      </section>

      {/* TESTIMONIOS */}
      <section className="testimonials">
        <h2>Lo que opinan nuestros clientes</h2>
        <div className="testimonial-grid">
          <div className="testimonial-box">
            <p>"FortyBank me permite manejar mi dinero sin complicaciones. ¡Rápido y seguro!"</p>
            <span>- Ana P.</span>
          </div>
          <div className="testimonial-box">
            <p>"Excelente soporte 24/7 y funcionalidades muy intuitivas."</p>
            <span>- Carlos G.</span>
          </div>
          <div className="testimonial-box">
            <p>"Recomiendo FortyBank para todos los que buscan comodidad y confianza."</p>
            <span>- Luis R.</span>
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      {!user && (
        <section className="cta-final">
          <h2>Abre tu cuenta y transforma tu experiencia bancaria</h2>
          <button onClick={() => navigate('/register')} className="btn-cta-final">
            Crear Cuenta
          </button>
        </section>
      )}

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-content">
          <div className="footer-column">
            <h4>Servicios</h4>
            <ul>
              <li>Transferencias</li>
              <li>Pagos</li>
              <li>Préstamos</li>
              <li>Tarjetas</li>
            </ul>
          </div>
          <div className="footer-column">
            <h4>Ayuda</h4>
            <ul>
              <li>Contacto</li>
              <li>Preguntas frecuentes</li>
              <li>Seguridad</li>
            </ul>
          </div>
          <div className="footer-column">
            <h4>Síguenos</h4>
            <ul>
              <li>Facebook</li>
              <li>Twitter</li>
              <li>Instagram</li>
            </ul>
          </div>
        </div>
        <p className="footer-copy">&copy; 2025 FortyBank. Todos los derechos reservados.</p>
      </footer>
    </div>
  );
};

export default Home;