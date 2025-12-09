import pool from './src/config/database.js';

async function updateProcedure() {
  try {
    console.log('Actualizando stored procedure sp_transferir...');
    
    // Primero, dropear el procedimiento existente
    await pool.query('DROP PROCEDURE IF EXISTS sp_transferir');
    console.log('Procedimiento anterior eliminado');
    
    // Crear el nuevo procedimiento
    const procedure = `
CREATE PROCEDURE sp_transferir(
  IN p_cuenta_origen INT,
  IN p_numero_cuenta_destino VARCHAR(30),
  IN p_monto DECIMAL(18,2),
  IN p_descripcion TEXT,
  OUT out_trans_id BIGINT
)
BEGIN
  DECLARE cuenta_dest_id INT;

  IF p_monto <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Monto debe ser mayor a 0';
  END IF;

  START TRANSACTION;
    -- Lock origen
    SELECT saldo INTO @saldo_act FROM cuentas WHERE id = p_cuenta_origen FOR UPDATE;
    IF @saldo_act IS NULL THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cuenta origen no existe';
    END IF;
    IF @saldo_act < p_monto THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Saldo insuficiente';
    END IF;

    -- Buscar cuenta destino por numero de cuenta (lock fila)
    SELECT id INTO cuenta_dest_id FROM cuentas WHERE numero_cuenta = p_numero_cuenta_destino FOR UPDATE;
    IF cuenta_dest_id IS NULL THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cuenta destino no encontrada';
    END IF;

    -- Validar que no sea la misma cuenta
    IF cuenta_dest_id = p_cuenta_origen THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'No puedes transferir a tu misma cuenta';
    END IF;

    -- Insertar una transaccion de tipo 'transferencia' que incluye origen y destino
    INSERT INTO transacciones (cuenta_origen, cuenta_destino, tipo, monto, descripcion)
    VALUES (p_cuenta_origen, cuenta_dest_id, 'transferencia', p_monto, p_descripcion);
    SET out_trans_id = LAST_INSERT_ID();
  COMMIT;
END
    `;
    
    await pool.query(procedure);
    console.log('✅ Stored procedure sp_transferir actualizado exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error actualizando procedimiento:', error);
    process.exit(1);
  }
}

updateProcedure();
