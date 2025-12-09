import pool from '../config/database.js';

// =======================
// OBTENER SALDO COMPLETO
// =======================
export const getBalance = async (cuenta_id) => {
  const [rows] = await pool.query(
    `SELECT c.saldo, c.moneda, c.tipo_cuenta, c.numero_cuenta, u.yape_code
     FROM cuentas c
     JOIN usuarios u ON u.id = c.usuario_id
     WHERE c.id = ?`,
    [cuenta_id]
  );

  if (!rows[0]) {
    return {
      saldo: 0,
      moneda: 'PEN',
      tipo_cuenta: '',
      numero_cuenta: '------',
      yape_code: '------'
    };
  }

  return {
    saldo: parseFloat(rows[0].saldo),
    moneda: rows[0].moneda,
    tipo_cuenta: rows[0].tipo_cuenta,
    numero_cuenta: rows[0].numero_cuenta || '------',
    yape_code: rows[0].yape_code || '------'
  };
};

// =======================
// OBTENER TRANSACCIONES
// =======================
export const getTransactions = async (cuenta_id) => {
  const [rows] = await pool.query(
    `SELECT t.* FROM transacciones t 
     WHERE t.cuenta_origen = ? OR t.cuenta_destino = ? 
     ORDER BY t.fecha_transaccion DESC`,
    [cuenta_id, cuenta_id]
  );
  return rows;
};

// =======================
// DEPOSITAR
// =======================
export const depositar = async (cuenta_destino, monto, descripcion) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'CALL sp_depositar(?, ?, ?, @out_trans_id)',
      [cuenta_destino, monto, descripcion]
    );
    const [result] = await connection.query('SELECT @out_trans_id as trans_id');
    await connection.commit();
    return result[0]?.trans_id;
  } catch (error) {
    await connection.rollback();
    console.error('Error en SP depositar:', error);
    throw error;
  } finally {
    await connection.release();
  }
};

// =======================
// RETIRAR
// =======================
export const retirar = async (cuenta_origen, monto, descripcion) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'CALL sp_retirar(?, ?, ?, @out_trans_id)',
      [cuenta_origen, monto, descripcion]
    );
    const [result] = await connection.query('SELECT @out_trans_id as trans_id');
    await connection.commit();
    return result[0]?.trans_id;
  } catch (error) {
    await connection.rollback();
    console.error('Error en SP retirar:', error);
    throw error;
  } finally {
    await connection.release();
  }
};

// =======================
// TRANSFERIR
// =======================
export const transferir = async (cuenta_origen, numero_cuenta_destino, monto, descripcion) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'CALL sp_transferir(?, ?, ?, ?, @out_trans_id)',
      [cuenta_origen, numero_cuenta_destino, monto, descripcion, null]
    );
    const [result] = await connection.query('SELECT @out_trans_id as trans_id');
    await connection.commit();
    return result[0]?.trans_id;
  } catch (error) {
    await connection.rollback();
    console.error('Error en SP transferir:', error);
    throw error;
  } finally {
    await connection.release();
  }
};

// =======================
// PAGO DE SERVICIO
// =======================
export const pagarServicio = async (cuenta_origen, servicio_id, monto, descripcion) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'CALL sp_pagar_servicio(?, ?, ?, ?, @out_trans_id)',
      [cuenta_origen, servicio_id, monto, descripcion, null]
    );
    const [result] = await connection.query('SELECT @out_trans_id as trans_id');
    await connection.commit();
    return result[0]?.trans_id;
  } catch (error) {
    await connection.rollback();
    console.error('Error en SP pagarServicio:', error);
    throw error;
  } finally {
    await connection.release();
  }
};

// =======================
// OBTENER SERVICIOS
// =======================
export const getServicios = async () => {
  const [rows] = await pool.query('SELECT * FROM servicios');
  return rows;
};

// =======================
// NOTIFICACIONES
// =======================
export const crearNotificacion = async (usuario_id, mensaje) => {
  await pool.query(
    'INSERT INTO notificaciones (usuario_id, mensaje, leido) VALUES (?, ?, 0)',
    [usuario_id, mensaje]
  );
};
