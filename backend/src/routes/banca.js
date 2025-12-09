import express from 'express';
import { sessionRequired, bancaValidated } from '../middleware/auth.js';
import { validateAmount } from '../utils/validators.js';
import * as transactionModel from '../models/transactionModel.js';
import pool from '../config/database.js';
import { crearNotificacion } from '../models/transactionModel.js';

const router = express.Router();

// =======================
// OBTENER SALDO CORREGIDO
// =======================
router.get('/saldo', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const usuario_id = req.session.usuario_id;

    // Traer la cuenta activa del usuario junto con código Yape
    const [rows] = await pool.query(
      `SELECT c.id AS cuenta_id, c.saldo, c.moneda, c.tipo_cuenta, c.numero_cuenta, u.yape_code
       FROM cuentas c
       JOIN usuarios u ON u.id = c.usuario_id
       WHERE c.usuario_id = ? AND c.estado = 'activa'
       LIMIT 1`,
      [usuario_id]
    );
    

    if (!rows[0]) {
      return res.status(404).json({
        error: 'Cuenta activa no encontrada',
        saldo: 0,
        numero_cuenta: '------',
        yape_code: '------'
      });
    }

    const cuenta = rows[0];

    // Guardar cuenta_id en sesión para otras operaciones
    req.session.cuenta_id = cuenta.cuenta_id;

    res.json({
      saldo: parseFloat(cuenta.saldo),
      moneda: cuenta.moneda,
      tipo_cuenta: cuenta.tipo_cuenta,
      numero_cuenta: cuenta.numero_cuenta || '------',
      yape_code: cuenta.yape_code || '------'
    });

  } catch (error) {
    console.error('Error al obtener saldo:', error);
    res.status(500).json({ error: 'Error al obtener saldo' });
  }
});


// =======================
// DEPOSITAR
// =======================
router.post('/depositar', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const { monto, descripcion, moneda } = req.body;
    const cuenta_id = req.session.cuenta_id;

    if (!validateAmount(monto)) {
      return res.status(400).json({ error: 'Monto no válido' });
    }

    const trans_id = await transactionModel.depositar(
      cuenta_id,
      monto,
      descripcion || 'Depósito'
    );

    const nuevoSaldo = await transactionModel.getBalance(cuenta_id);

    res.json({
      mensaje: 'Depósito realizado exitosamente',
      transaccion_id: trans_id,
      monto,
      moneda,
      nuevo_saldo: nuevoSaldo.saldo
    });
  } catch (error) {
    console.error('Error en depósito:', error);
    res.status(500).json({ error: 'Error al realizar depósito' });
  }
});

// =======================
// RETIRAR
// =======================
router.post('/retirar', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const { monto, descripcion, moneda } = req.body;
    const cuenta_id = req.session.cuenta_id;

    if (!validateAmount(monto)) {
      return res.status(400).json({ error: 'Monto no válido' });
    }

    const trans_id = await transactionModel.retirar(
      cuenta_id,
      monto,
      descripcion || 'Retiro'
    );

    const nuevoSaldo = await transactionModel.getBalance(cuenta_id);

    res.json({
  mensaje: 'Retiro exitoso',
  trans_id,
  monto,
  moneda,
  nuevo_saldo: nuevoSaldo.saldo
});

  } catch (error) {
    console.error('Error en retiro:', error);
    if (error.message.includes('Saldo insuficiente')) {
      return res.status(400).json({ error: 'Saldo insuficiente' });
    }
    res.status(500).json({ error: 'Error al realizar retiro' });
  }
});

// =======================
// TRANSFERIR
// =======================
router.post('/transferir', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const { destino, monto, descripcion, moneda } = req.body;
    const cuenta_origen = req.session.cuenta_id;

    if (!destino) {
      return res.status(400).json({ error: 'Número de cuenta o código Yape destino requerido' });
    }

    if (!validateAmount(monto)) {
      return res.status(400).json({ error: 'Monto no válido' });
    }

    const destinoTrim = String(destino).trim();

    // Buscar cuenta destino por número de cuenta o Yape
    const [cuentasDestino] = await pool.query(
      `SELECT c.* 
       FROM cuentas c
       LEFT JOIN usuarios u ON c.usuario_id = u.id
       WHERE (c.numero_cuenta = ? OR u.yape_code = ?)
         AND c.estado = 'activa'
       LIMIT 1`,
      [destinoTrim, destinoTrim]
    );

    if (cuentasDestino.length === 0) {
      return res.status(404).json({ error: 'Cuenta destino no encontrada o bloqueada' });
    }

    const cuentaDestino = cuentasDestino[0];

    if (cuentaDestino.id === cuenta_origen) {
      return res.status(400).json({ error: 'No puedes transferir a tu misma cuenta' });
    }

    // Ejecutar procedimiento almacenado
    const trans_id = await transactionModel.transferir(
      cuenta_origen,
      destinoTrim,
      monto,
      descripcion || 'Transferencia'
    );

    // Obtener usuario destinatario
    const [rowsDestino] = await pool.query(
      'SELECT usuario_id FROM cuentas WHERE id = ?',
      [cuentaDestino.id]
    );
    const usuario_destino = rowsDestino[0].usuario_id;

    // Obtener datos del remitente
    const [remitenteRows] = await pool.query(
      `SELECT u.nombre, u.apellido, c.numero_cuenta
       FROM usuarios u
       JOIN cuentas c ON u.id = c.usuario_id
       WHERE c.id = ?`,
      [cuenta_origen]
    );
    const remitente = remitenteRows[0];

    // Crear notificación para el receptor
    await crearNotificacion(
      usuario_destino,
      `💸 Transferencia recibida
Monto: S/ ${monto.toFixed(2)}
Remitente: ${remitente.nombre} ${remitente.apellido}
Cuenta: ${remitente.numero_cuenta}
Fecha: ${new Date().toLocaleDateString('es-PE')}
Hora: ${new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`
    );

    // Obtener nuevo saldo del remitente
    const nuevoSaldo = await transactionModel.getBalance(cuenta_origen);




    res.json({
  mensaje: 'Transferencia exitosa',
  transaccion_id: trans_id,
  monto,
  moneda,
  nuevo_saldo: nuevoSaldo.saldo,
  cuenta_destino: cuentaDestino.numero_cuenta
});


  } catch (error) {
    console.error('Error en transferencia:', error);
    if (error.message.includes('Saldo insuficiente')) {
      return res.status(400).json({ error: 'Saldo insuficiente' });
    }
    res.status(500).json({ error: 'Error al realizar transferencia' });
  }
});

// =======================
// PAGO DE SERVICIOS
// =======================
router.post('/pagos', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const { servicio_id, monto, descripcion } = req.body;
    const cuenta_id = req.session.cuenta_id;

    if (!servicio_id || !validateAmount(monto)) {
      return res.status(400).json({ error: 'Servicio y monto requeridos' });
    }

    const trans_id = await transactionModel.pagarServicio(
      cuenta_id,
      servicio_id,
      monto,
      descripcion || 'Pago de servicio'
    );

    const nuevoSaldo = await transactionModel.getBalance(cuenta_id);

    res.json({
      mensaje: 'Pago realizado exitosamente',
      transaccion_id: trans_id,
      monto,
      nuevo_saldo: nuevoSaldo.saldo
    });
  } catch (error) {
    console.error('Error en pago:', error);
    res.status(500).json({ error: 'Error al realizar pago' });
  }
});

// =======================
// HISTORIAL
// =======================
router.get('/historial', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const cuenta_id = req.session.cuenta_id;

    const [transacciones] = await pool.query(
      `SELECT * FROM transacciones
       WHERE (cuenta_origen = ? OR cuenta_destino = ?)
       ORDER BY fecha_transaccion DESC`,
      [cuenta_id, cuenta_id]
    );

    res.json({ transacciones });
  } catch (error) {
    console.error('Error al obtener historial:', error);
    res.status(500).json({ error: 'Error al obtener historial' });
  }
});

// =======================
// SERVICIOS
// =======================
router.get('/servicios', sessionRequired, bancaValidated, async (req, res) => {
  try {
    const servicios = await transactionModel.getServicios();
    res.json({ servicios });
  } catch (error) {
    console.error('Error al obtener servicios:', error);
    res.status(500).json({ error: 'Error al obtener servicios' });
  }
});

// =======================
// NOTIFICACIONES
// =======================
router.get('/notificaciones', sessionRequired, async (req, res) => {
  try {
    const usuario_id = req.session.usuario_id;

    const [rows] = await pool.query(
      'SELECT mensaje, fecha_creacion FROM notificaciones WHERE usuario_id = ? ORDER BY fecha_creacion DESC',
      [usuario_id]
    );

    res.json({ notificaciones: rows });
  } catch (error) {
    console.error('Error al obtener notificaciones:', error);
    res.status(500).json({ error: 'Error al obtener notificaciones' });
  }
});

export default router;
