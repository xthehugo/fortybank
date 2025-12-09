import { Router } from "express";

const router = Router();

// MIDDLEWARES ----------------------------------------------------
export const sessionRequired = (req, res, next) => {
  if (!req.session.usuario_id) {
    return res.status(401).json({ error: 'Sesión requerida' });
  }
  next();
};

export const bancaValidated = (req, res, next) => {
  if (!req.session.banca_verificada) {
    return res.status(403).json({ error: 'Banca por internet no verificada' });
  }
  next();
};

// RUTAS -----------------------------------------------------------

// Ruta para verificar sesión
router.get("/session", (req, res) => {
  return res.json({
    logged: !!req.session.usuario_id,
    usuario_id: req.session.usuario_id || null,
    banca_verificada: req.session.banca_verificada || false
  });
});

export default router;
