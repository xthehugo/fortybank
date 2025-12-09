import express from 'express';
import { hashPassword, comparePassword } from '../utils/bcryptHelper.js';
import {
  validateEmail,
  validatePhoneNumber,
  validateDNI,
  validatePassword
} from '../utils/validators.js';
import * as userModel from '../models/userModel.js';
import pool from '../config/database.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { nombre, apellido, dni, email, password, telefono, yape_code } = req.body;

    if (!nombre || !apellido || !dni || !email || !password || !telefono || !yape_code) {
      return res.status(400).json({ error: 'Todos los campos son requeridos' });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ error: 'Email no válido' });
    }

    if (!validateDNI(dni)) {
      return res.status(400).json({ error: 'DNI no válido' });
    }

    if (!validatePhoneNumber(telefono)) {
      return res.status(400).json({ error: 'Teléfono no válido' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ error: 'Contraseña debe tener al menos 6 caracteres' });
    }

    const existingUser = await userModel.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ error: 'Email ya registrado' });
    }

    const existingDNI = await userModel.findUserByDNI(dni);
    if (existingDNI) {
      return res.status(400).json({ error: 'DNI ya registrado' });
    }

    const hashedPassword = await hashPassword(password);

    let connection;
    try {
      connection = await pool.getConnection();
      console.log('Conexión adquirida, ejecutando procedimiento...');
      
      await connection.query(
        'CALL sp_crear_usuario_con_cuenta_y_tarjeta(?, ?, ?, ?, ?, ?, ?, @out_usuario_id, @out_cuenta_id, @out_tarjeta_numero, @out_cvv, @out_fecha_exp)',
        [nombre, apellido, dni, email, hashedPassword, telefono, yape_code]
      );
      
      console.log('Procedimiento ejecutado, recuperando datos...');

      const [result] = await connection.query(
        'SELECT @out_usuario_id as usuario_id, @out_cuenta_id as cuenta_id, @out_tarjeta_numero as numero_tarjeta, @out_cvv as cvv, @out_fecha_exp as fecha_expiracion'
      );

      const userData = result[0];
      
      if (!userData || !userData.usuario_id) {
        throw new Error('No se recibieron datos del procedimiento');
      }

      console.log('Usuario registrado exitosamente:', userData.usuario_id);

      res.status(201).json({
        mensaje: 'Usuario registrado exitosamente',
        usuario_id: userData.usuario_id,
        cuenta_id: userData.cuenta_id,
        tarjeta: {
          numero: userData.numero_tarjeta,
          cvv: userData.cvv,
          fecha_expiracion: userData.fecha_expiracion
        }
      });
    } catch (innerError) {
      console.error('Error en procedimiento:', innerError.message);
      console.error('Stack:', innerError.stack);
      res.status(500).json({ error: innerError.message || 'Error al crear usuario en base de datos' });
    } finally {
      if (connection) {
        await connection.release();
      }
    }
  } catch (error) {
    console.error('Error en registro (validación):', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: error.message || 'Error al registrar usuario' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contraseña requeridos' });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const account = await userModel.getUserAccount(user.id);
    const card = await userModel.getUserCard(user.id);

    req.session.usuario_id = user.id;
    req.session.cuenta_id = account.id;

    res.json({
      mensaje: 'Sesión iniciada',
      usuario: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email
      },
      cuenta: {
        id: account.id,
        numero_cuenta: account.numero_cuenta,
        saldo: account.saldo
      },
      tarjeta: {
        numero: card.numero_tarjeta,
        fecha_expiracion: card.fecha_expiracion
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

router.post('/banca-verificar', async (req, res) => {
  try {
    const { email, numero_tarjeta, cvv, fecha_expiracion } = req.body;

    if (!email || !numero_tarjeta || !cvv || !fecha_expiracion) {
      return res.status(400).json({ error: 'Todos los campos requeridos' });
    }

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Datos no coinciden' });
    }

    const card = await userModel.validateCard(numero_tarjeta, cvv, fecha_expiracion);
    if (!card || card.usuario_id !== user.id) {
      return res.status(401).json({ error: 'Datos no coinciden' });
    }

    req.session.usuario_id = user.id;
    req.session.cuenta_id = card.cuenta_id;
    req.session.banca_verificada = true;

    const account = await userModel.getUserAccount(user.id);

    res.json({
      mensaje: 'Banca por internet verificada',
      usuario: {
        nombre: user.nombre,
        apellido: user.apellido
      },
      cuenta: {
        id: account.id,
        numero_cuenta: account.numero_cuenta,
        saldo: account.saldo
      }
    });
  } catch (error) {
    console.error('Error en verificación banca:', error);
    res.status(500).json({ error: 'Error en verificación' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Error al cerrar sesión' });
    }
    res.json({ mensaje: 'Sesión cerrada' });
  });
});

router.get('/session', async (req, res) => {
  try {
    if (!req.session.usuario_id) {
      return res.status(401).json({ error: 'No hay sesión activa' });
    }

    const user = await userModel.findUserById(req.session.usuario_id);
    if (!user) {
      return res.status(401).json({ error: 'Usuario no encontrado' });
    }

    const account = await userModel.getUserAccount(user.id);
    if (!account) {
      return res.status(401).json({ error: 'Cuenta no encontrada' });
    }

    res.json({
      usuario: user,
      cuenta: account,
      banca_verificada: req.session.banca_verificada || false
    });
  } catch (error) {
    console.error('Error al verificar sesión:', error);
    res.status(500).json({ error: 'Error al verificar sesión' });
  }
});

// ========== ENDPOINTS PARA AUTENTICACIÓN BIOMÉTRICA ==========

// Registrar credencial biométrica
router.post('/biometric/register', async (req, res) => {
  try {
    const { userId, credentialId, credentialData } = req.body;

    if (!userId || !credentialId || !credentialData) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    // Verificar que el usuario existe
    const user = await userModel.findUserById(userId);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // Guardar credencial en la base de datos
    const [result] = await pool.query(
      `UPDATE usuarios 
       SET biometric_credential_id = ?, 
           biometric_credential_data = ?,
           biometric_enabled = 1
       WHERE id = ?`,
      [credentialId, JSON.stringify(credentialData), userId]
    );

    if (result.affectedRows === 0) {
      return res.status(500).json({ error: 'No se pudo registrar la credencial' });
    }

    res.json({ 
      success: true,
      mensaje: 'Credencial biométrica registrada exitosamente' 
    });

  } catch (error) {
    console.error('Error al registrar biometría:', error);
    res.status(500).json({ error: 'Error al registrar credencial biométrica' });
  }
});

// Verificar si usuario tiene biometría habilitada
router.get('/biometric/status/:email', async (req, res) => {
  try {
    const { email } = req.params;

    const user = await userModel.findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({
      enabled: user.biometric_enabled === 1,
      credentialId: user.biometric_credential_id || null,
      userId: user.id
    });

  } catch (error) {
    console.error('Error al verificar estado biométrico:', error);
    res.status(500).json({ error: 'Error al verificar estado' });
  }
});

// Login con biometría
router.post('/biometric/login', async (req, res) => {
  try {
    const { credentialId, assertionData } = req.body;

    if (!credentialId || !assertionData) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    // Buscar usuario por credencial biométrica
    const [users] = await pool.query(
      'SELECT * FROM usuarios WHERE biometric_credential_id = ? AND biometric_enabled = 1',
      [credentialId]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Credencial biométrica no encontrada' });
    }

    const user = users[0];

    // En producción, aquí deberías verificar la firma de la assertion
    // Por ahora, simplificamos asumiendo que WebAuthn ya validó en el cliente

    const account = await userModel.getUserAccount(user.id);
    const card = await userModel.getUserCard(user.id);

    req.session.usuario_id = user.id;
    req.session.cuenta_id = account.id;
    req.session.biometric_login = true;

    res.json({
      mensaje: 'Sesión iniciada con biometría',
      usuario: {
        id: user.id,
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email
      },
      cuenta: {
        id: account.id,
        numero_cuenta: account.numero_cuenta,
        saldo: account.saldo
      },
      tarjeta: {
        numero: card.numero_tarjeta,
        fecha_expiracion: card.fecha_expiracion
      }
    });

  } catch (error) {
    console.error('Error en login biométrico:', error);
    res.status(500).json({ error: 'Error al autenticar con biometría' });
  }
});

// Desactivar biometría
router.post('/biometric/disable', async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ error: 'Usuario requerido' });
    }

    const [result] = await pool.query(
      `UPDATE usuarios 
       SET biometric_credential_id = NULL,
           biometric_credential_data = NULL,
           biometric_enabled = 0
       WHERE id = ?`,
      [userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ 
      success: true,
      mensaje: 'Autenticación biométrica desactivada' 
    });

  } catch (error) {
    console.error('Error al desactivar biometría:', error);
    res.status(500).json({ error: 'Error al desactivar biometría' });
  }
});

export default router;
