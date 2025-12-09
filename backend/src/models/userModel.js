import pool from '../config/database.js';

export const findUserByEmail = async (email) => {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  return rows[0];
};

export const findUserByDNI = async (dni) => {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE dni = ?', [dni]);
  return rows[0];
};

export const findUserById = async (id) => {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [id]);
  return rows[0];
};

export const getUserAccount = async (usuario_id) => {
  const [rows] = await pool.query('SELECT * FROM cuentas WHERE usuario_id = ?', [usuario_id]);
  return rows[0];
};

export const getUserCard = async (usuario_id) => {
  const [rows] = await pool.query('SELECT * FROM tarjetas WHERE usuario_id = ? LIMIT 1', [usuario_id]);
  return rows[0];
};

export const findUserByCard = async (numero_tarjeta) => {
  const [rows] = await pool.query(
    'SELECT u.* FROM usuarios u JOIN tarjetas t ON u.id = t.usuario_id WHERE t.numero_tarjeta = ?',
    [numero_tarjeta]
  );
  return rows[0];
};

export const findCardByNumber = async (numero_tarjeta) => {
  const [rows] = await pool.query('SELECT * FROM tarjetas WHERE numero_tarjeta = ?', [numero_tarjeta]);
  return rows[0];
};

export const cardExists = async (numero_tarjeta) => {
  const [rows] = await pool.query('SELECT id FROM tarjetas WHERE numero_tarjeta = ?', [numero_tarjeta]);
  return rows.length > 0;
};

export const validateCard = async (numero_tarjeta, cvv, fecha_expiracion) => {
  const [rows] = await pool.query(
    'SELECT * FROM tarjetas WHERE numero_tarjeta = ? AND cvv = ? AND fecha_expiracion = ?',
    [numero_tarjeta, cvv, fecha_expiracion]
  );
  return rows[0];
};
