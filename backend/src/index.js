import express from 'express';
import session from 'express-session';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import bancaRoutes from './routes/banca.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

// Necesario detrás de Cloudflare
app.set("trust proxy", 1);

// === CORS CORRECTO ===
const allowedOrigins = [
  "https://wisconsin-album-carter-topic.trycloudflare.com", // FRONT
];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["set-cookie"],
}));

// Preflight OPTIONS
app.options("*", cors());

// Logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Body
app.use(express.json());

// === SESIÓN ===
app.use(session({
  secret: process.env.SESSION_SECRET || "dev-secret",
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 3600000,
    httpOnly: true,
    sameSite: 'lax',
    secure: false, // IMPORTANTE: Cloudflare ya pone HTTPS por ti
  }
}));

// Rutas
app.use('/auth', authRoutes);
app.use('/banca', bancaRoutes);

app.get('/', (req, res) => {
  res.json({ message: "Bienvenido a Fortybank API" });
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
