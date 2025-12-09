-- ======================================================
-- SCRIPT COMPLETO: Base de datos "fortybank" (MySQL / InnoDB)
-- - Tablas, funciones (Luhn), triggers, procedimientos
-- - Generación automática de tarjeta (16 dígitos con Luhn),
--   CVV y fecha de expiración
-- - Triggers para actualizar saldos al insertar transacciones
-- - Procedimientos para crear usuario, depositar, retirar,
--   transferir (en tiempo real) y pagar servicios
-- ======================================================

-- ---------- 1) Crear base de datos ----------
DROP DATABASE IF EXISTS fortybank;
CREATE DATABASE fortybank CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE fortybank;

-- ---------- 2) Configuración por defecto ----------
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION';

-- ---------- 3) TABLAS ----------
-- usuarios
CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  apellido VARCHAR(100) NOT NULL,
  dni VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  telefono VARCHAR(20),
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- cuentas
CREATE TABLE cuentas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  numero_cuenta VARCHAR(30) NOT NULL UNIQUE,
  tipo_cuenta ENUM('ahorros','corriente') DEFAULT 'ahorros',
  saldo DECIMAL(18,2) DEFAULT 0.00,
  moneda ENUM('PEN','USD') DEFAULT 'PEN',
  estado ENUM('activa','bloqueada','cerrada') DEFAULT 'activa',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- tarjetas (relacionada a cuenta)
CREATE TABLE tarjetas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  cuenta_id INT NOT NULL,
  numero_tarjeta VARCHAR(16) NOT NULL UNIQUE,
  tipo ENUM('debito','credito') DEFAULT 'debito',
  cvv CHAR(3) NOT NULL,
  fecha_expiracion DATE NOT NULL,
  estado ENUM('activa','bloqueada','vencida') DEFAULT 'activa',
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (cuenta_id) REFERENCES cuentas(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- servicios (para pagos)
CREATE TABLE servicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  descripcion TEXT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- transacciones
CREATE TABLE transacciones (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  cuenta_origen INT NULL,
  cuenta_destino INT NULL,
  servicio_id INT NULL,
  tipo ENUM('deposito','retiro','transferencia','pago') NOT NULL,
  monto DECIMAL(18,2) NOT NULL,
  descripcion TEXT,
  fecha_transaccion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cuenta_origen) REFERENCES cuentas(id),
  FOREIGN KEY (cuenta_destino) REFERENCES cuentas(id),
  FOREIGN KEY (servicio_id) REFERENCES servicios(id)
) ENGINE=InnoDB;

-- ---------- 4) ÍNDICES para optimizar historial y búsquedas ----------
CREATE INDEX idx_trans_fecha ON transacciones(fecha_transaccion);
CREATE INDEX idx_trans_origen ON transacciones(cuenta_origen);
CREATE INDEX idx_trans_destino ON transacciones(cuenta_destino);
CREATE INDEX idx_tarjeta_numero ON tarjetas(numero_tarjeta);
CREATE INDEX idx_cuenta_numero ON cuentas(numero_cuenta);

-- ---------- 5) FUNCIONES AUXILIARES (Luhn) ----------
-- Función para calcular dígito de verificación Luhn para 15 dígitos -> 1 dígito
DROP FUNCTION IF EXISTS luhn_calc_digit;
DELIMITER $$
CREATE FUNCTION luhn_calc_digit(in_num VARCHAR(15)) RETURNS INT
DETERMINISTIC
BEGIN
  DECLARE i INT DEFAULT 1;
  DECLARE len INT;
  DECLARE digit INT;
  DECLARE sum INT DEFAULT 0;
  DECLARE dbl INT;
  SET len = CHAR_LENGTH(in_num);
  -- Process from right to left: but easier to iterate left->right adjusting parity
  -- We'll map positions from left; parity = (len + 1) % 2 yields whether to double
  DECLARE pos INT DEFAULT 1;
  DECLARE parity INT DEFAULT ((len + 1) % 2);
  WHILE pos <= len DO
    SET digit = CAST(SUBSTRING(in_num, pos, 1) AS UNSIGNED);
    IF (pos % 2) = parity THEN
      SET dbl = digit * 2;
      IF dbl > 9 THEN SET dbl = dbl - 9; END IF;
      SET sum = sum + dbl;
    ELSE
      SET sum = sum + digit;
    END IF;
    SET pos = pos + 1;
  END WHILE;
  RETURN (10 - (sum % 10)) % 10;
END$$
DELIMITER ;

-- Función generadora de número de tarjeta Luhn (16 dígitos)
DROP FUNCTION IF EXISTS generar_numero_tarjeta_luhn;
DELIMITER $$
CREATE FUNCTION generar_numero_tarjeta_luhn() RETURNS VARCHAR(16)
DETERMINISTIC
BEGIN
  DECLARE base15 VARCHAR(15);
  DECLARE checkdigit INT;
  DECLARE result VARCHAR(16);
  -- Generamos 15 dígitos pseudoaleatorios
  SET base15 = CONCAT(
    LPAD(FLOOR(RAND()*1000000000),9,'0'),
    LPAD(FLOOR(RAND()*100000),5,'0'),
    LPAD(FLOOR(RAND()*100),1,'0')
  );
  -- base15 podría tener más de 15 caracteres por concatenación, recortamos
  SET base15 = LEFT(base15,15);
  SET checkdigit = luhn_calc_digit(base15);
  SET result = CONCAT(base15, CAST(checkdigit AS CHAR));
  RETURN result;
END$$
DELIMITER ;

-- ---------- 6) PROCEDIMIENTO: generar numero de tarjeta único (retry loop) ----------

-- 2. Activar permisos para funciones (solo una vez)
SET GLOBAL log_bin_trust_function_creators = 1;

-- 3. Crear la función
DELIMITER $$

CREATE FUNCTION generar_numero_tarjeta() 
RETURNS VARCHAR(16)
DETERMINISTIC
NO SQL
SQL SECURITY INVOKER
BEGIN
    DECLARE num VARCHAR(16) DEFAULT '';
    DECLARE i INT DEFAULT 1;

    WHILE i <= 16 DO
        SET num = CONCAT(num, FLOOR(RAND() * 10));
        SET i = i + 1;
    END WHILE;

    RETURN num;
END$$

DELIMITER ;


-- ---------- 7) PROCEDIMIENTO: crear usuario + cuenta + tarjeta ----------
DROP PROCEDURE IF EXISTS sp_crear_usuario_con_cuenta_y_tarjeta;
DELIMITER $$
CREATE PROCEDURE sp_crear_usuario_con_cuenta_y_tarjeta(
  IN p_nombre VARCHAR(100),
  IN p_apellido VARCHAR(100),
  IN p_dni VARCHAR(20),
  IN p_email VARCHAR(120),
  IN p_password_hash VARCHAR(255),
  IN p_telefono VARCHAR(20),
  OUT out_usuario_id INT,
  OUT out_cuenta_id INT,
  OUT out_tarjeta_numero VARCHAR(16),
  OUT out_cvv CHAR(3),
  OUT out_fecha_exp DATE
)
BEGIN
  DECLARE generated_num VARCHAR(16);
  DECLARE generated_cvv CHAR(3);
  DECLARE generated_fecha DATE;
  DECLARE generated_cuenta_num VARCHAR(20);
  DECLARE try INT DEFAULT 0;

  START TRANSACTION;
  -- 1) Insertar usuario
  INSERT INTO usuarios (nombre, apellido, dni, email, password_hash, telefono)
  VALUES (p_nombre, p_apellido, p_dni, p_email, p_password_hash, p_telefono);
  SET out_usuario_id = LAST_INSERT_ID();

  -- 2) Crear numero de cuenta único (ejemplo: 12 dígitos)
  account_loop: LOOP
    SET generated_cuenta_num = CONCAT(LPAD(FLOOR(RAND()*1000000000),9,'0'), LPAD(FLOOR(RAND()*1000),3,'0'));
    -- recortar a 12
    SET generated_cuenta_num = LEFT(generated_cuenta_num,12);
    IF (SELECT COUNT(*) FROM cuentas WHERE numero_cuenta = generated_cuenta_num) = 0 THEN
      LEAVE account_loop;
    END IF;
    SET try = try + 1;
    IF try > 10 THEN
      -- fallback: usar usuario_id como sufijo
      SET generated_cuenta_num = CONCAT('AC', out_usuario_id, LPAD(FLOOR(RAND()*1000),3,'0'));
      LEAVE account_loop;
    END IF;
  END LOOP;

  INSERT INTO cuentas (usuario_id, numero_cuenta, tipo_cuenta, saldo)
  VALUES (out_usuario_id, generated_cuenta_num, 'ahorros', 0.00);
  SET out_cuenta_id = LAST_INSERT_ID();

  -- 3) Generar tarjeta única y CVV y expiración
  SET generated_num = generar_numero_tarjeta();
  SET generated_cvv = LPAD(FLOOR(RAND()*1000),3,'0');
  SET generated_fecha = DATE_ADD(CURDATE(), INTERVAL 3 YEAR);

  INSERT INTO tarjetas (usuario_id, cuenta_id, numero_tarjeta, tipo, cvv, fecha_expiracion)
  VALUES (out_usuario_id, out_cuenta_id, generated_num, 'debito', generated_cvv, generated_fecha);

  SET out_tarjeta_numero = generated_num;
  SET out_cvv = generated_cvv;
  SET out_fecha_exp = generated_fecha;

  COMMIT;
END$$
DELIMITER ;

-- ---------- 8) TRIGGER: actualizar saldos AUTOMÁTICAMENTE al insertar transaccion ----------
-- Nota: el trigger actualiza cuentas.saldo en función del tipo y de los campos cuenta_origen / cuenta_destino.
DROP TRIGGER IF EXISTS trg_transacciones_after_insert;
DELIMITER $$
CREATE TRIGGER trg_transacciones_after_insert
AFTER INSERT ON transacciones
FOR EACH ROW
BEGIN
  DECLARE v_tipo ENUM('deposito','retiro','transferencia','pago');
  SET v_tipo = NEW.tipo;

  IF v_tipo = 'deposito' THEN
    -- depósito: cuenta_destino recibe monto
    IF NEW.cuenta_destino IS NOT NULL THEN
      UPDATE cuentas
      SET saldo = saldo + NEW.monto
      WHERE id = NEW.cuenta_destino;
    END IF;

  ELSEIF v_tipo = 'retiro' THEN
    -- retiro: cuenta_origen pierde monto
    IF NEW.cuenta_origen IS NOT NULL THEN
      UPDATE cuentas
      SET saldo = saldo - NEW.monto
      WHERE id = NEW.cuenta_origen;
    END IF;

  ELSEIF v_tipo = 'transferencia' THEN
    -- transferencia: origen resta, destino suma
    IF NEW.cuenta_origen IS NOT NULL THEN
      UPDATE cuentas
      SET saldo = saldo - NEW.monto
      WHERE id = NEW.cuenta_origen;
    END IF;
    IF NEW.cuenta_destino IS NOT NULL THEN
      UPDATE cuentas
      SET saldo = saldo + NEW.monto
      WHERE id = NEW.cuenta_destino;
    END IF;

  ELSEIF v_tipo = 'pago' THEN
    -- pago de servicio: cuenta_origen pierde monto
    IF NEW.cuenta_origen IS NOT NULL THEN
      UPDATE cuentas
      SET saldo = saldo - NEW.monto
      WHERE id = NEW.cuenta_origen;
    END IF;
  END IF;
END$$
DELIMITER ;

-- ---------- 9) PROCEDIMIENTOS para operaciones (usando transacciones ACID y bloqueo FOR UPDATE) ----------

-- 9.1 Depositar (inserta transaccion tipo 'deposito' con cuenta_destino)
DROP PROCEDURE IF EXISTS sp_depositar;
DELIMITER $$
CREATE PROCEDURE sp_depositar(
  IN p_cuenta_destino INT,
  IN p_monto DECIMAL(18,2),
  IN p_descripcion TEXT,
  OUT out_trans_id BIGINT
)
BEGIN
  IF p_monto <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Monto debe ser mayor a 0';
  END IF;

  START TRANSACTION;
    -- Verificar cuenta existe (lock)
    SELECT saldo INTO @tmp FROM cuentas WHERE id = p_cuenta_destino FOR UPDATE;
    IF @tmp IS NULL THEN
      ROLLBACK;
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cuenta destino no existe';
    END IF;

    INSERT INTO transacciones (cuenta_destino, tipo, monto, descripcion)
    VALUES (p_cuenta_destino, 'deposito', p_monto, p_descripcion);
    SET out_trans_id = LAST_INSERT_ID();
  COMMIT;
END$$
DELIMITER ;

-- 9.2 Retirar (tipo 'retiro' con cuenta_origen)
DROP PROCEDURE IF EXISTS sp_retirar;
DELIMITER $$
CREATE PROCEDURE sp_retirar(
  IN p_cuenta_origen INT,
  IN p_monto DECIMAL(18,2),
  IN p_descripcion TEXT,
  OUT out_trans_id BIGINT
)
BEGIN
  IF p_monto <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Monto debe ser mayor a 0';
  END IF;

  START TRANSACTION;
    SELECT saldo INTO @saldo_act FROM cuentas WHERE id = p_cuenta_origen FOR UPDATE;
    IF @saldo_act IS NULL THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cuenta no existe';
    END IF;
    IF @saldo_act < p_monto THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Saldo insuficiente';
    END IF;

    INSERT INTO transacciones (cuenta_origen, tipo, monto, descripcion)
    VALUES (p_cuenta_origen, 'retiro', p_monto, p_descripcion);
    SET out_trans_id = LAST_INSERT_ID();
  COMMIT;
END$$
DELIMITER ;

-- 9.3 Transferencia (tiempo real): inserta UNA transacción tipo 'transferencia' (trigger actualizará saldos)
DROP PROCEDURE IF EXISTS sp_transferir;
DELIMITER $$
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
END$$
DELIMITER ;

-- 9.4 Pago de servicio (tipo 'pago') — reduce saldo de cuenta_origen y referencia servicio_id
DROP PROCEDURE IF EXISTS sp_pagar_servicio;
DELIMITER $$
CREATE PROCEDURE sp_pagar_servicio(
  IN p_cuenta_origen INT,
  IN p_servicio_id INT,
  IN p_monto DECIMAL(18,2),
  IN p_descripcion TEXT,
  OUT out_trans_id BIGINT
)
BEGIN
  IF p_monto <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Monto debe ser mayor a 0';
  END IF;

  START TRANSACTION;
    -- verificar saldo
    SELECT saldo INTO @saldo_act FROM cuentas WHERE id = p_cuenta_origen FOR UPDATE;
    IF @saldo_act IS NULL THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cuenta origen no existe';
    END IF;
    IF @saldo_act < p_monto THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Saldo insuficiente';
    END IF;

    -- verificar servicio existe
    IF (SELECT COUNT(*) FROM servicios WHERE id = p_servicio_id) = 0 THEN
      ROLLBACK; SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Servicio no encontrado';
    END IF;

    INSERT INTO transacciones (cuenta_origen, servicio_id, tipo, monto, descripcion)
    VALUES (p_cuenta_origen, p_servicio_id, 'pago', p_monto, p_descripcion);
    SET out_trans_id = LAST_INSERT_ID();
  COMMIT;
END$$
DELIMITER ;

-- ---------- 10) EJEMPLOS (cómo usar los procedimientos) ----------
-- 10.1 Crear un usuario (ejemplo)
-- CALL sp_crear_usuario_con_cuenta_y_tarjeta('Juan','Perez','12345678','juan@mail.com','$2y$10$hashedpassword','999999999', @u,@c,@t,@cvv,@exp);
-- SELECT @u AS usuario_id, @c AS cuenta_id, @t AS numero_tarjeta, @cvv AS cvv, @exp AS expiracion;

-- 10.2 Depositar
-- CALL sp_depositar(1, 500.00, 'Depósito inicial', @tid);
-- SELECT @tid;

-- 10.3 Retirar
-- CALL sp_retirar(1, 50.00, 'Retiro cajero', @tid); SELECT @tid;

-- 10.4 Transferir (por número de tarjeta)
-- CALL sp_transferir(1, '1234567812345678', 100.00, 'Pago a amigo', @tid); SELECT @tid;

-- 10.5 Pagar servicio
-- CALL sp_pagar_servicio(1, 1, 200.00, 'Pago luz', @tid); SELECT @tid;

-- ---------- 11) Datos iniciales de ejemplo ----------
INSERT INTO servicios (nombre, descripcion) VALUES
('Luz', 'Pago de suministro eléctrico'),
('Agua', 'Pago de suministro de agua'),
('Internet', 'Pago de servicio de internet');

-- FIN DEL SCRIPT
