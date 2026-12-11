-- ============================================================================
-- JSoft System Ventas - Script de Datos de Prueba (MySQL 8+)
-- Base de datos: `jsoftsystemventa`
-- ============================================================================
-- Notas importantes de diseño y compatibilidad con el DDL original:
-- 1. Todas las llaves primarias CHAR(36) se generan dinámicamente con UUID()
--    usando variables de sesión (@var := UUID()).
-- 2. Se respetan las relaciones y llaves foráneas en orden topológico
--    (sin desactivar FOREIGN_KEY_CHECKS). Los catálogos base se insertan con
--    auditoría NULL inicialmente y se actualizan tras crear a @pers_admin.
-- 3. Se excluyen las 7 tablas que serán retiradas del sistema de ventas:
--    evento, evento_turno, reservacion, reservacion_detalle,
--    usuario_evento, maid_promocion y promocion.
-- 4. Datos geográficos reales de Perú (Departamento -> Provincia -> Distrito).
-- 5. Compatibilidad con los ajustes del esquema actualizado:
--    - `persona` centraliza `DESC_RAZON_SOCIAL` y unifica DNI/RUC en
--      `TIPO_DOCUMENTO` + `NUMERO_DOCUMENTO` (VARCHAR(20)) con índice único
--      `unq_PERSONA_TIPO_NUM_DOC` (sin columna `NUMERO_RUC`).
--    - `proveedor` hereda ahora de `persona` (`fk_PROVEEDOR_PERSONA`), por lo
--      que cada proveedor se registra primero en `persona` (`TIPO_ACTOR='PRV'`).
--    - `cliente` y `proveedor` usan `NOMBRE_CONTACTO` (ortografía corregida) y
--      ya no duplican `DESC_RAZON_SOCIAL`, `NUMERO_RUC`, `DESC_MAIL` ni `NU_FONO_OFICINA1`.
--    - `producto.CODIGO_EXTERNO_PRODUCTO` y `producto_almacen.STOCK_MINIMO`
--      con nombres corregidos.
--    - `pago.ID_CUOTA` permite NULL (usado en ventas al contado e iniciales).
--    - `motivo_movimiento.DESC_MOTIVO` es VARCHAR(100) NOT NULL.
-- ============================================================================

USE `jsoftsystemventa`;

SET NAMES utf8mb4;
START TRANSACTION;

-- ============================================================================
-- 1. ESTADOS GLOBALES (`estado`)
-- ============================================================================
INSERT INTO `estado` (`TI_ESTADO`, `DESC_ESTADO`, `FE_PERSONA_CREACION`) VALUES
  ('ACT', 'Activo', NOW()),
  ('INA', 'Inactivo', NOW()),
  ('PAG', 'Pagado', NOW()),
  ('PEN', 'Pendiente', NOW()),
  ('VEN', 'Vencido', NOW()),
  ('APR', 'Aprobado', NOW()),
  ('REC', 'Recibido', NOW()),
  ('ANU', 'Anulado', NOW());

-- ============================================================================
-- 2. UBIGEO PERÚ (`departamento` -> `provincia` -> `distrito`)
-- ============================================================================
INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Lima', 'ACT', NOW());
SET @dep_lima := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Callao', 'ACT', NOW());
SET @dep_callao := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Arequipa', 'ACT', NOW());
SET @dep_arequipa := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Cusco', 'ACT', NOW());
SET @dep_cusco := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('La Libertad', 'ACT', NOW());
SET @dep_libertad := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Piura', 'ACT', NOW());
SET @dep_piura := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Lambayeque', 'ACT', NOW());
SET @dep_lambayeque := LAST_INSERT_ID();

INSERT INTO `departamento` (`DESC_DEPARTAMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES ('Junín', 'ACT', NOW());
SET @dep_junin := LAST_INSERT_ID();

-- Provincias de Perú
INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_lima, 'Lima', 'ACT', NOW());
SET @prov_lima := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_lima, 'Huaura', 'ACT', NOW());
SET @prov_huaura := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_lima, 'Cañete', 'ACT', NOW());
SET @prov_canete := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_callao, 'Callao', 'ACT', NOW());
SET @prov_callao := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_arequipa, 'Arequipa', 'ACT', NOW());
SET @prov_arequipa := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_cusco, 'Cusco', 'ACT', NOW());
SET @prov_cusco := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_libertad, 'Trujillo', 'ACT', NOW());
SET @prov_trujillo := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_piura, 'Piura', 'ACT', NOW());
SET @prov_piura := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_lambayeque, 'Chiclayo', 'ACT', NOW());
SET @prov_chiclayo := LAST_INSERT_ID();

INSERT INTO `provincia` (`ID_DEPARTAMENTO`, `DESC_PROVINCIA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@dep_junin, 'Huancayo', 'ACT', NOW());
SET @prov_huancayo := LAST_INSERT_ID();

-- Distritos de Perú
INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'Miraflores', 'ACT', NOW());
SET @dist_miraflores := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'San Isidro', 'ACT', NOW());
SET @dist_san_isidro := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'Independencia', 'ACT', NOW());
SET @dist_independencia := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'Los Olivos', 'ACT', NOW());
SET @dist_los_olivos := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'Santiago de Surco', 'ACT', NOW());
SET @dist_surco := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'San Borja', 'ACT', NOW());
SET @dist_san_borja := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_lima, 'Lima Cercado', 'ACT', NOW());
SET @dist_lima_cercado := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_huaura, 'Huacho', 'ACT', NOW());
SET @dist_huacho := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_canete, 'San Vicente de Cañete', 'ACT', NOW());
SET @dist_canete := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_callao, 'Bellavista', 'ACT', NOW());
SET @dist_bellavista := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_callao, 'La Perla', 'ACT', NOW());
SET @dist_la_perla := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_arequipa, 'Cayma', 'ACT', NOW());
SET @dist_cayma := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_arequipa, 'Yanahuara', 'ACT', NOW());
SET @dist_yanahuara := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_cusco, 'Wanchaq', 'ACT', NOW());
SET @dist_wanchaq := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_trujillo, 'Víctor Larco Herrera', 'ACT', NOW());
SET @dist_victor_larco := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_piura, 'Castilla', 'ACT', NOW());
SET @dist_castilla := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_chiclayo, 'Chiclayo', 'ACT', NOW());
SET @dist_chiclayo := LAST_INSERT_ID();

INSERT INTO `distrito` (`ID_PROVINCIA`, `DESC_DISTRITO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES (@prov_huancayo, 'El Tambo', 'ACT', NOW());
SET @dist_el_tambo := LAST_INSERT_ID();

-- ============================================================================
-- 3. CATEGORÍAS DE DOCUMENTO, TIPOS DE DOCUMENTO Y TIPOS DE PERSONA
-- ============================================================================
INSERT INTO `categoria_documento` (`OP_CATEGORIA_DOCUMENTO`, `DESC_CATEGORIA_DOCUMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES
  ('IDE', 'Documento de Identidad', 'ACT', NOW()),
  ('VEN', 'Comprobante de Venta', 'ACT', NOW()),
  ('COM', 'Documento de Compra / Almacén', 'ACT', NOW());

INSERT INTO `tipo_documento` (`TIPO_DOCUMENTO`, `DESC_DOCUMENTO`, `SI_SERIE`, `NUMERO_SERIE`, `NUMERO_CORRELATIVO`, `OP_CATEGORIA_DOCUMENTO`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES
  ('DNI', 'Documento Nacional de Identidad', 'N', NULL, NULL, 'IDE', 'ACT', NOW()),
  ('RUC', 'Registro Único de Contribuyentes', 'N', NULL, NULL, 'IDE', 'ACT', NOW()),
  ('CE',  'Carné de Extranjería', 'N', NULL, NULL, 'IDE', 'ACT', NOW()),
  ('FAC', 'Factura Electrónica', 'S', 'F001', '000841', 'VEN', 'ACT', NOW()),
  ('BOL', 'Boleta de Venta Electrónica', 'S', 'B001', '002319', 'VEN', 'ACT', NOW()),
  ('NCR', 'Nota de Crédito Electrónica', 'S', 'FC01', '000018', 'VEN', 'ACT', NOW()),
  ('OC',  'Orden de Compra', 'S', 'OC01', '000149', 'COM', 'ACT', NOW());

INSERT INTO `tipo_persona` (`TI_PERSONA`, `DESC_PERSONA`, `TI_ESTADO`, `FE_PERSONA_CREACION`) VALUES
  ('NAT', 'Persona Natural', 'ACT', NOW()),
  ('JUR', 'Persona Jurídica (Empresa)', 'ACT', NOW());

-- ============================================================================
-- 4. PERSONAS BASE (`persona`) CON UUID() — Usuarios, Clientes y Proveedores
-- ============================================================================
SET @pers_admin   := UUID();
SET @pers_vend1   := UUID();
SET @pers_vend2   := UUID();
SET @pers_cli1    := UUID(); -- Inversiones Andinas S.A.C.
SET @pers_cli2    := UUID(); -- Valeria Mendoza Paredes
SET @pers_cli3    := UUID(); -- Clínica San Gabriel E.I.R.L.
SET @pers_cli4    := UUID(); -- Distribuidora Sur Logistics S.A.
SET @pers_cli5    := UUID(); -- Carlos Quiroz Navarro
SET @pers_cli6    := UUID(); -- Constructora Horizonte S.A.
SET @prov_tech    := UUID(); -- TechWholesale Perú S.A.C.
SET @prov_dell    := UUID(); -- Dell Partner Distribution S.A.
SET @prov_glob    := UUID(); -- Importadora Global Periféricos S.R.L.

INSERT INTO `persona` (
  `ID_PERSONA`, `TIPO_ACTOR`, `PRIMER_NOMBRE`, `SEGUNDO_NOMBRE`, `PRIMER_APELLIDO`, `SEGUNDO_APELLIDO`,
  `DESC_RAZON_SOCIAL`, `DESC_MAIL`, `TIPO_DOCUMENTO`, `NUMERO_DOCUMENTO`, `ID_DISTRITO`, `DESC_DIRECCION`,
  `TI_PERSONA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`
) VALUES
  (@pers_admin, 'USR', 'Carlos', 'Alberto', 'Becerra', 'Rojas', NULL, 'admin@jsoft.pe', 'DNI', '44112233', @dist_miraflores, 'Av. José Pardo 640, Miraflores', 'NAT', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_vend1, 'USR', 'Andrea', 'Lucía', 'Paredes', 'Quispe', NULL, 'aparedes@jsoft.pe', 'DNI', '47881209', @dist_independencia, 'Av. Alfredo Mendiola 3698, Independencia', 'NAT', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_vend2, 'USR', 'Diego', 'Martín', 'Huamán', 'Torres', NULL, 'dhuaman@jsoft.pe', 'DNI', '70239145', @dist_cayma, 'Av. Ejército 793, Cayma', 'NAT', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli1,  'CLI', NULL, NULL, NULL, NULL, 'Inversiones Andinas S.A.C.', 'compras@andinas.pe', 'RUC', '20548912031', @dist_san_isidro, 'Calle Las Begonias 475, San Isidro', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli2,  'CLI', 'Valeria', NULL, 'Mendoza', 'Paredes', NULL, 'valeria.mendoza@gmail.com', 'DNI', '46819204', @dist_miraflores, 'Calle Berlín 312, Miraflores', 'NAT', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli3,  'CLI', NULL, NULL, NULL, NULL, 'Clínica San Gabriel E.I.R.L.', 'logistica@clinicasangabriel.pe', 'RUC', '20601944218', @dist_los_olivos, 'Av. Universitaria 2140, Los Olivos', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli4,  'CLI', NULL, NULL, NULL, NULL, 'Distribuidora Sur Logistics S.A.', 'finanzas@surlogistics.pe', 'RUC', '20451988341', @dist_cayma, 'Av. Trinidad Morán 118, Cayma', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli5,  'CLI', 'Carlos', 'Enrique', 'Quiroz', 'Navarro', NULL, 'carlos.quiroz@outlook.com', 'DNI', '71904412', @dist_surco, 'Av. Caminos del Inca 1420, Surco', 'NAT', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli6,  'CLI', NULL, NULL, NULL, NULL, 'Constructora Horizonte S.A.', 'gerencia@constructorahorizonte.pe', 'RUC', '20118745009', @dist_san_borja, 'Av. Aviación 2980, San Borja', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@prov_tech,  'PRV', NULL, NULL, NULL, NULL, 'TechWholesale Perú S.A.C.', 'ventas@techwholesale.pe', 'RUC', '20512890334', @dist_san_isidro, 'Av. Rivera Navarrete 510, San Isidro', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@prov_dell,  'PRV', NULL, NULL, NULL, NULL, 'Dell Partner Distribution S.A.', 'canales@dellpartner.pe', 'RUC', '20499812011', @dist_miraflores, 'Av. Larco 1301, Miraflores', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@prov_glob,  'PRV', NULL, NULL, NULL, NULL, 'Importadora Global Periféricos S.R.L.', 'pedidos@globalperifericos.pe', 'RUC', '20603318920', @dist_los_olivos, 'Av. Alfredo Mendiola 1840, Los Olivos', 'JUR', 'ACT', @pers_admin, NOW(), @pers_admin, NOW());

-- Completamos auditoría de creación en los catálogos base
UPDATE `estado`              SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `departamento`        SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `provincia`           SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `distrito`            SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `categoria_documento` SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `tipo_documento`      SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();
UPDATE `tipo_persona`        SET `ID_PERSONA_CREACION` = @pers_admin, `ID_PERSONA_MODIFICACION` = @pers_admin, `FE_PERSONA_MODIFICACION` = NOW();

-- ============================================================================
-- 5. CATÁLOGOS COMPLEMENTARIOS (Telefonía, Cargos, Profesiones, Locales, Almacenes)
-- ============================================================================
INSERT INTO `compania_telefonia` (`CO_COMPANIA_TELEFONO`, `DESC_COMPANIA_TELEFONO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('CLR', 'Claro Perú', 'ACT', @pers_admin, NOW()),
  ('MOV', 'Movistar Perú', 'ACT', @pers_admin, NOW()),
  ('ENT', 'Entel Perú', 'ACT', @pers_admin, NOW()),
  ('BIT', 'Bitel Perú', 'ACT', @pers_admin, NOW());

INSERT INTO `telefono` (`ID_PERSONA`, `NUMERO_TELEFONO`, `CO_COMPANIA_TELEFONO`, `TIPO_TELEFONO`, `DESC_OBSERVACION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@pers_admin, '999111222', 'CLR', 'M', 'Celular principal administración', 'ACT', @pers_admin, NOW()),
  (@pers_cli1,  '987654321', 'ENT', 'M', 'Contacto compras corporativas', 'ACT', @pers_admin, NOW()),
  (@pers_cli2,  '945112098', 'MOV', 'M', 'WhatsApp cliente', 'ACT', @pers_admin, NOW()),
  (@pers_cli3,  '014852210', 'MOV', 'F', 'Central telefónica clínica', 'ACT', @pers_admin, NOW()),
  (@pers_cli4,  '954320119', 'CLR', 'M', 'Logística Arequipa', 'ACT', @pers_admin, NOW());

INSERT INTO `cargo` (`DESC_CARGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Gerente de Compras', 'ACT', @pers_admin, NOW());
SET @cargo_compras := LAST_INSERT_ID();
INSERT INTO `cargo` (`DESC_CARGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Jefe de Logística', 'ACT', @pers_admin, NOW());
SET @cargo_logistica := LAST_INSERT_ID();
INSERT INTO `cargo` (`DESC_CARGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Administrador General', 'ACT', @pers_admin, NOW());
SET @cargo_admin := LAST_INSERT_ID();
INSERT INTO `cargo` (`DESC_CARGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Ejecutivo de Ventas', 'ACT', @pers_admin, NOW());
SET @cargo_ventas := LAST_INSERT_ID();

INSERT INTO `profesion` (`DESC_PROFESION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Ingeniería de Sistemas', 'ACT', @pers_admin, NOW());
SET @prof_sis := LAST_INSERT_ID();
INSERT INTO `profesion` (`DESC_PROFESION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Administración de Empresas', 'ACT', @pers_admin, NOW());
SET @prof_adm := LAST_INSERT_ID();
INSERT INTO `profesion` (`DESC_PROFESION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Contabilidad y Finanzas', 'ACT', @pers_admin, NOW());
SET @prof_cont := LAST_INSERT_ID();
INSERT INTO `profesion` (`DESC_PROFESION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Arquitectura', 'ACT', @pers_admin, NOW());
SET @prof_arq := LAST_INSERT_ID();

INSERT INTO `local_empresa` (`DESC_LOCAL`, `ID_DISTRITO`, `DESC_DIRECCION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Sede Central Miraflores', @dist_miraflores, 'Av. José Pardo 640, Miraflores', 'ACT', @pers_admin, NOW());
SET @local_central := LAST_INSERT_ID();
INSERT INTO `local_empresa` (`DESC_LOCAL`, `ID_DISTRITO`, `DESC_DIRECCION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Tienda MegaPlaza Norte', @dist_independencia, 'Av. Alfredo Mendiola 3698, Independencia', 'ACT', @pers_admin, NOW());
SET @local_norte := LAST_INSERT_ID();
INSERT INTO `local_empresa` (`DESC_LOCAL`, `ID_DISTRITO`, `DESC_DIRECCION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Sucursal Arequipa Cayma', @dist_cayma, 'Av. Ejército 793, Cayma', 'ACT', @pers_admin, NOW());
SET @local_sur := LAST_INSERT_ID();

INSERT INTO `almacen` (`DESC_ALMACEN`, `ID_DISTRITO`, `DESC_DIRECCION_ALMACEN`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Almacén Central Lima', @dist_miraflores, 'Av. José Pardo 640 - Sótano 1', 'ACT', @pers_admin, NOW());
SET @alm_central := LAST_INSERT_ID();
INSERT INTO `almacen` (`DESC_ALMACEN`, `ID_DISTRITO`, `DESC_DIRECCION_ALMACEN`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Almacén Norte', @dist_independencia, 'Av. Alfredo Mendiola 3698 - Lote B', 'ACT', @pers_admin, NOW());
SET @alm_norte := LAST_INSERT_ID();
INSERT INTO `almacen` (`DESC_ALMACEN`, `ID_DISTRITO`, `DESC_DIRECCION_ALMACEN`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('Almacén Sur', @dist_cayma, 'Av. Ejército 793 - Interior 4', 'ACT', @pers_admin, NOW());
SET @alm_sur := LAST_INSERT_ID();

INSERT INTO `local_almacen` (`ID_LOCAL`, `ID_ALMACEN`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@local_central, @alm_central, 'ACT', @pers_admin, NOW()),
  (@local_norte,   @alm_norte,   'ACT', @pers_admin, NOW()),
  (@local_sur,     @alm_sur,     'ACT', @pers_admin, NOW());

-- ============================================================================
-- 6. SEGURIDAD RBAC (`usuario`, `modulo`, `opcion`, `operacion`, `perfil`)
-- ============================================================================
INSERT INTO `usuario` (
  `ID_USUARIO`, `CODIGO_USUARIO`, `DESC_PASSWORD`, `ID_PROFESION`, `TIPO_SANGUINEO`,
  `DESC_IMAGEN_FOTO`, `ID_LOCAL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`
) VALUES
  (@pers_admin, 'ADMIN01', '$2b$10$DemoHashJSoftAdmin2026', @prof_sis, 'O+', '/assets/avatars/admin.png', @local_central, 'ACT', @pers_admin, NOW()),
  (@pers_vend1, 'VEND04',  '$2b$10$DemoHashJSoftVend04',   @prof_adm, 'A+', '/assets/avatars/vend1.png', @local_norte,   'ACT', @pers_admin, NOW()),
  (@pers_vend2, 'VEND05',  '$2b$10$DemoHashJSoftVend05',   @prof_cont,'O+', '/assets/avatars/vend2.png', @local_sur,     'ACT', @pers_admin, NOW());

INSERT INTO `modulo` (`CO_MODULO`, `DESC_MODULO`, `NUMERO_NIVEL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('VENTAS', 'Módulo Comercial y Facturación', 1, 'ACT', @pers_admin, NOW());
SET @mod_ventas := LAST_INSERT_ID();
INSERT INTO `modulo` (`CO_MODULO`, `DESC_MODULO`, `NUMERO_NIVEL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('ALMACEN', 'Inventario y Kardex', 1, 'ACT', @pers_admin, NOW());
SET @mod_almacen := LAST_INSERT_ID();
INSERT INTO `modulo` (`CO_MODULO`, `DESC_MODULO`, `NUMERO_NIVEL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('COBRANZA', 'Cuotas y Medios de Pago', 1, 'ACT', @pers_admin, NOW());
SET @mod_cobranza := LAST_INSERT_ID();

INSERT INTO `opcion` (`CO_ITEM`, `ID_MODULO`, `ID_OPCION_SUPERIOR`, `DESC_PANTALLA`, `NUMERO_NIVEL`, `DESC_OPCION`, `DESC_OPCION_CORTA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('001', @mod_ventas, NULL, '/dashboard', 1, 'Resumen Comercial y Comprobantes', 'Comprobantes', 'ACT', @pers_admin, NOW());
SET @opc_comp := LAST_INSERT_ID();
INSERT INTO `opcion` (`CO_ITEM`, `ID_MODULO`, `ID_OPCION_SUPERIOR`, `DESC_PANTALLA`, `NUMERO_NIVEL`, `DESC_OPCION`, `DESC_OPCION_CORTA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('002', @mod_almacen, NULL, '/dashboard', 1, 'Control de Stock y Kardex', 'Inventario', 'ACT', @pers_admin, NOW());
SET @opc_inv := LAST_INSERT_ID();
INSERT INTO `opcion` (`CO_ITEM`, `ID_MODULO`, `ID_OPCION_SUPERIOR`, `DESC_PANTALLA`, `NUMERO_NIVEL`, `DESC_OPCION`, `DESC_OPCION_CORTA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('003', @mod_cobranza, NULL, '/dashboard', 1, 'Gestión de Cuotas y Pagos', 'Cobranzas', 'ACT', @pers_admin, NOW());
SET @opc_cob := LAST_INSERT_ID();

INSERT INTO `operacion` (`ID_OPERACION`, `DESC_OPERACION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (1, 'Consultar', 'ACT', @pers_admin, NOW()),
  (2, 'Registrar', 'ACT', @pers_admin, NOW()),
  (3, 'Editar', 'ACT', @pers_admin, NOW()),
  (4, 'Anular', 'ACT', @pers_admin, NOW());

INSERT INTO `operacion_opcion` (`ID_OPERACION`, `ID_OPCION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (1, @opc_comp, 'ACT', @pers_admin, NOW()),
  (2, @opc_comp, 'ACT', @pers_admin, NOW()),
  (1, @opc_inv,  'ACT', @pers_admin, NOW()),
  (2, @opc_cob,  'ACT', @pers_admin, NOW());

INSERT INTO `perfil` (`ID_MODULO`, `DESC_PERFIL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@mod_ventas, 'Administrador General', 'ACT', @pers_admin, NOW());
SET @perf_admin := LAST_INSERT_ID();
INSERT INTO `perfil` (`ID_MODULO`, `DESC_PERFIL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@mod_ventas, 'Cajero / Vendedor de Tienda', 'ACT', @pers_admin, NOW());
SET @perf_vend := LAST_INSERT_ID();

INSERT INTO `perfil_opcion` (`ID_PERFIL`, `ID_OPCION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@perf_admin, @opc_comp, 'ACT', @pers_admin, NOW()),
  (@perf_admin, @opc_inv,  'ACT', @pers_admin, NOW()),
  (@perf_admin, @opc_cob,  'ACT', @pers_admin, NOW()),
  (@perf_vend,  @opc_comp, 'ACT', @pers_admin, NOW());

INSERT INTO `usuario_perfil` (`ID_PERFIL`, `ID_USUARIO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@perf_admin, @pers_admin, 'ACT', @pers_admin, NOW()),
  (@perf_vend,  @pers_vend1, 'ACT', @pers_admin, NOW()),
  (@perf_vend,  @pers_vend2, 'ACT', @pers_admin, NOW());

-- ============================================================================
-- 7. CLIENTES (`cliente`)
-- ============================================================================
INSERT INTO `cliente` (
  `ID_CLIENTE`, `CO_CLIENTE`, `FE_NACIMIENTO`, `OP_SEXO`,
  `NOMBRE_CONTACTO`, `NUMERO_TELEFONO_CONTACTO`, `ID_DISTRITO_CONTACTO`, `DESC_DIRECCION_CONTACTO`,
  `ID_PROFESION`, `ID_CARGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`
) VALUES
  (@pers_cli1, 'CLI-2026-001', '1988-04-12 00:00:00', 'M', 'Jorge Salazar', '987654321', @dist_san_isidro, 'Las Begonias 475, San Isidro', @prof_adm, @cargo_compras, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli2, 'CLI-2026-002', '1994-09-23 00:00:00', 'F', 'Valeria Mendoza', '945112098', @dist_miraflores, 'Calle Berlín 312, Miraflores', @prof_arq, NULL, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli3, 'CLI-2026-003', '1982-11-05 00:00:00', 'F', 'Rosa Castillo', '991230445', @dist_los_olivos, 'Av. Universitaria 2140, Los Olivos', @prof_cont, @cargo_logistica, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli4, 'CLI-2026-004', '1985-07-19 00:00:00', 'M', 'Héctor Zegarra', '954320119', @dist_cayma, 'Av. Trinidad Morán 118, Cayma', @prof_adm, @cargo_logistica, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli5, 'CLI-2026-005', '1996-02-14 00:00:00', 'M', 'Carlos Quiroz', '981223344', @dist_surco, 'Av. Caminos del Inca 1420, Surco', @prof_sis, NULL, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@pers_cli6, 'CLI-2026-006', '1979-06-30 00:00:00', 'M', 'Fernando Alarcón', '998877665', @dist_san_borja, 'Av. Aviación 2980, San Borja', @prof_arq, @cargo_admin, 'ACT', @pers_admin, NOW(), @pers_admin, NOW());

-- ============================================================================
-- 8. MONEDA, FACTOR DE CONVERSIÓN, UNIDADES, CATEGORÍAS, MARCAS, PRODUCTOS Y STOCK
-- ============================================================================
INSERT INTO `moneda` (`CO_MONEDA`, `DESC_MONEDA`, `DESC_SIMBOLO_MONEDA`, `DESC_CULTURE_INFO`, `ST_PREDETERMINADO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('PEN', 'Sol Peruano', 'S/', 'es-PE', 'S', 'ACT', @pers_admin, NOW()),
  ('USD', 'Dólar Americano', '$', 'en-US', 'N', 'ACT', @pers_admin, NOW());

INSERT INTO `factor_conversion_moneda` (`CO_MONE_ORIG`, `CO_MONE_DEST`, `IMPORTE_FACTOR_CONVERSION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`) VALUES
  ('USD', 'PEN', 3.7400, 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  ('PEN', 'USD', 0.2674, 'ACT', @pers_admin, NOW(), @pers_admin, NOW());

INSERT INTO `unidad_medida` (`CO_UNIDAD_MEDIDA`, `DESC_UNIDAD_MEDIDA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('UND', 'Unidad', 'ACT', @pers_admin, NOW()),
  ('CJA', 'Caja', 'ACT', @pers_admin, NOW()),
  ('PQT', 'Paquete', 'ACT', @pers_admin, NOW());

INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('TEC', 'Tecnología', NULL, 'ACT', @pers_admin, NOW());
SET @cat_tec := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('MOB', 'Mobiliario', NULL, 'ACT', @pers_admin, NOW());
SET @cat_mob := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('RED', 'Redes y POS', NULL, 'ACT', @pers_admin, NOW());
SET @cat_red := LAST_INSERT_ID();

INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('LAP', 'Cómputo Empresarial', @cat_tec, 'ACT', @pers_admin, NOW());
SET @cat_lap := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('MON', 'Monitores', @cat_tec, 'ACT', @pers_admin, NOW());
SET @cat_mon := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('PER', 'Periféricos', @cat_tec, 'ACT', @pers_admin, NOW());
SET @cat_per := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('SIL', 'Sillas Ejecutivas', @cat_mob, 'ACT', @pers_admin, NOW());
SET @cat_sil := LAST_INSERT_ID();
INSERT INTO `categoria` (`CODIGO_CATEGORIA`, `DESC_CATEGORIA`, `ID_CATEGORIA_PADRE`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  ('POS', 'Impresión y Puntos de Venta', @cat_red, 'ACT', @pers_admin, NOW());
SET @cat_pos := LAST_INSERT_ID();

INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Lenovo', 'ACT', @pers_admin, NOW());
SET @mar_lenovo := LAST_INSERT_ID();
INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Dell', 'ACT', @pers_admin, NOW());
SET @mar_dell := LAST_INSERT_ID();
INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Epson', 'ACT', @pers_admin, NOW());
SET @mar_epson := LAST_INSERT_ID();
INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('ErgonPro', 'ACT', @pers_admin, NOW());
SET @mar_ergonpro := LAST_INSERT_ID();
INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('Logitech', 'ACT', @pers_admin, NOW());
SET @mar_logitech := LAST_INSERT_ID();
INSERT INTO `marca` (`DESC_MARCA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('TP-Link', 'ACT', @pers_admin, NOW());
SET @mar_tplink := LAST_INSERT_ID();

SET @prod_laptop  := UUID();
SET @prod_monitor := UUID();
SET @prod_epson   := UUID();
SET @prod_silla   := UUID();
SET @prod_mouse   := UUID();
SET @prod_pos     := UUID();
SET @prod_router  := UUID();

INSERT INTO `producto` (
  `ID_PRODUCTO`, `CODIGO_PRODUCTO`, `CODIGO_BARRA_PRODUCTO`, `CODIGO_EXTERNO_PRODUCTO`, `DESC_PRODUCTO`,
  `ID_CATEGORIA`, `CO_UNIDAD_MEDIDA`, `NUMERO_TALLA`, `ID_MARCA`, `DESC_COLOR`, `CO_MONEDA`,
  `IMPORTE_PRECIO_VENTA`, `IMPORTE_PRECIO_COSTO`, `DESC_OBSERVACION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`
) VALUES
  (@prod_laptop,  'LAP-LEN-T14', '7751200011042', 'LEN-E14G6', 'Laptop Lenovo ThinkPad E14 Gen 6', @cat_lap, 'UND', '14p-16GB', @mar_lenovo, 'Negro Grafito', 'PEN', 3490.00, 2740.00, 'Garantía 1 año Perú', 'ACT', @pers_admin, NOW()),
  (@prod_monitor, 'MON-DEL-27Q', '7751200011097', 'DEL-U27Q',  'Monitor Dell UltraSharp 27 QHD', @cat_mon, 'UND', '27 pulg', @mar_dell, 'Plata / Negro', 'PEN', 1680.00, 1290.00, 'Panel IPS calibrado', 'ACT', @pers_admin, NOW()),
  (@prod_epson,   'IMP-EPS-L55', '7751200011189', 'EPS-L5590', 'Impresora Epson EcoTank L5590 WiFi', @cat_pos, 'UND', 'ADF-WiFi', @mar_epson, 'Negro', 'PEN', 1120.00, 860.00, 'Sistema continuo original', 'ACT', @pers_admin, NOW()),
  (@prod_silla,   'SIL-ERG-PRO', '7751200011226', 'ERG-PRO1',  'Silla Ergonómica ErgonPro Mesh Lumbar', @cat_sil, 'UND', 'Estándar', @mar_ergonpro, 'Azul Cobalto', 'PEN', 790.00, 510.00, 'Soporte lumbar regulable', 'ACT', @pers_admin, NOW()),
  (@prod_mouse,   'PER-LOG-MX3', '7751200011349', 'LOG-MX3S',  'Mouse Inalámbrico Logitech MX Master 3S', @cat_per, 'UND', '8000DPI', @mar_logitech, 'Grafito', 'PEN', 429.00, 305.00, 'USB-C recargable', 'ACT', @pers_admin, NOW()),
  (@prod_pos,     'POS-TER-80M', '7751200011479', 'EPS-TM80',  'Impresora Térmica POS 80mm USB Red', @cat_pos, 'UND', '80 mm', @mar_epson, 'Negro Mate', 'PEN', 640.00, 445.00, 'Corte automático para caja', 'ACT', @pers_admin, NOW()),
  (@prod_router,  'RED-TPL-AX5', '7751200011585', 'TPL-AX30',  'Router Empresarial TP-Link Omada WiFi 6', @cat_pos, 'CJA', 'AX3000', @mar_tplink, 'Blanco', 'PEN', 560.00, 400.00, 'Cobertura oficina', 'ACT', @pers_admin, NOW());

-- Existencias por almacén (incluye ítems por debajo de `STOCK_MINIMO` para alertas)
INSERT INTO `producto_almacen` (`ID_ALMACEN`, `ID_PRODUCTO`, `STOCK_MINIMO`, `STOCK_ACTUAL`, `TI_ESTADO`, `DESC_OBSERVACION`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@alm_central, @prod_laptop,  6,  4,  'ACT', 'Requiere reposición urgente', @pers_admin, NOW()),
  (@alm_central, @prod_monitor, 5,  14, 'ACT', 'Stock saludable', @pers_admin, NOW()),
  (@alm_central, @prod_silla,   8,  19, 'ACT', 'Stock saludable', @pers_admin, NOW()),
  (@alm_norte,   @prod_epson,   5,  3,  'ACT', 'Stock bajo en MegaPlaza', @pers_admin, NOW()),
  (@alm_norte,   @prod_mouse,   10, 2,  'ACT', 'Quiebre próximo', @pers_admin, NOW()),
  (@alm_sur,     @prod_pos,     6,  5,  'ACT', 'Stock bajo en Arequipa', @pers_admin, NOW()),
  (@alm_sur,     @prod_router,  4,  12, 'ACT', 'Stock saludable', @pers_admin, NOW());

-- Ofertas comerciales de catálogo (`oferta` + `ofertas_productos`)
SET @oferta_corp  := UUID();
SET @oferta_epson := UUID();

INSERT INTO `oferta` (`ID_OFERTA`, `DESC_OFERTA`, `FE_INICIO`, `FE_FINAL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@oferta_corp,  'Campaña Corporativa Q4', '2026-11-01 00:00:00', '2026-12-31 23:59:59', 'ACT', @pers_admin, NOW()),
  (@oferta_epson, 'Bono Proveedor Epson',   '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'ACT', @pers_admin, NOW());

INSERT INTO `ofertas_productos` (`ID_PRODUCTO`, `ID_OFERTA`, `NUMERO_CANTIDAD_0001`, `NUMERO_CANTIDAD_0002`, `NUMERO_PORCENTAJE`, `FE_INICIO`, `FE_FINAL`, `DESC_OBSERVACION`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@prod_laptop, @oferta_corp,  2, 10, 8.00, '2026-11-01 00:00:00', '2026-12-31 23:59:59', 'Descuento corporativo desde 2 unidades', 'ACT', @pers_admin, NOW()),
  (@prod_epson,  @oferta_epson, 2, 20, 5.00, '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'Rebate del 5% cubierto por Epson', 'ACT', @pers_admin, NOW());

-- ============================================================================
-- 9. MEDIOS DE PAGO Y TIPOS DE PAGO (`medio_pago`, `tipo_pago`)
-- ============================================================================
INSERT INTO `medio_pago` (`ID_MEDI_PAGO`, `DESC_MEDIO_PAGO`, `DESC_IMAGEN_QR`, `ST_PREDETERMINADO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (1, 'Yape / Plin QR', '/assets/qr/yape-jsoft.png', 'S', 'ACT', @pers_admin, NOW()),
  (2, 'Transferencia Bancaria BCP/BBVA', NULL, 'N', 'ACT', @pers_admin, NOW()),
  (3, 'Tarjeta POS Visa / Mastercard', NULL, 'N', 'ACT', @pers_admin, NOW()),
  (4, 'Efectivo Caja', NULL, 'N', 'ACT', @pers_admin, NOW());

INSERT INTO `tipo_pago` (`CODIGO_TIPO_PAGO`, `DESC_TIPO_PAGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('CON', 'Al Contado', 'ACT', @pers_admin, NOW());
SET @tp_contado := LAST_INSERT_ID();
INSERT INTO `tipo_pago` (`CODIGO_TIPO_PAGO`, `DESC_TIPO_PAGO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES ('CRE', 'Crédito en Cuotas', 'ACT', @pers_admin, NOW());
SET @tp_credito := LAST_INSERT_ID();

-- ============================================================================
-- 10. COMPROBANTES, DETALLES, CUOTAS Y PAGOS
-- ============================================================================
SET @comp_01 := UUID(); -- F001-000841 (Inversiones Andinas - Crédito)
SET @comp_02 := UUID(); -- B001-002319 (Valeria Mendoza - Contado Yape)
SET @comp_03 := UUID(); -- F002-000514 (Clínica San Gabriel - Contado POS)
SET @comp_04 := UUID(); -- F003-000192 (Distribuidora Sur Logistics - Crédito)
SET @comp_05 := UUID(); -- F001-000825 (Constructora Horizonte - Crédito con cuota vencida)

INSERT INTO `comprobante` (
  `ID_COMPROBANTE`, `TIPO_DOCUMENTO`, `NUMERO_COMPROBANTE`, `ID_CLIENTE`, `FECHA_EMISION`,
  `IMPORTE_SUBX_TOTAL`, `IMPORTE_IGVX`, `IMPORTE_TOTAL`, `ID_MEDI_PAGO`, `ID_TIPO_PAGO`,
  `IMPORTE_PENDIENTE`, `MONTO_INICIAL`, `TI_ESTADO`, `ID_LOCAL`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`
) VALUES
  (@comp_01, 'FAC', 'F001-000841', @pers_cli1, '2026-12-06 19:42:00', 7850.85, 1413.15, 9264.00, 2, @tp_credito, 6000.00, 3264.00, 'ACT', @local_central, @pers_admin, NOW(), @pers_admin, NOW()),
  (@comp_02, 'BOL', 'B001-002319', @pers_cli2, '2026-12-06 17:15:00', 1423.73,  256.27, 1680.00, 1, @tp_contado,    0.00, 1680.00, 'PAG', @local_central, @pers_admin, NOW(), @pers_admin, NOW()),
  (@comp_03, 'FAC', 'F002-000514', @pers_cli3, '2026-12-06 14:08:00', 2561.02,  460.98, 3022.00, 3, @tp_contado,    0.00, 3022.00, 'PAG', @local_norte,   @pers_vend1, NOW(), @pers_vend1, NOW()),
  (@comp_04, 'FAC', 'F003-000192', @pers_cli4, '2026-12-05 16:50:00', 3050.85,  549.15, 3600.00, 2, @tp_credito, 2400.00, 1200.00, 'ACT', @local_sur,     @pers_vend2, NOW(), @pers_vend2, NOW()),
  (@comp_05, 'FAC', 'F001-000825', @pers_cli6, '2026-11-24 10:15:00', 8872.88, 1597.12,10470.00, 2, @tp_credito, 3000.00, 4470.00, 'ACT', @local_central, @pers_admin, NOW(), @pers_admin, NOW());

INSERT INTO `detalle_comprobante` (
  `ID_COMPROBANTE`, `ID_PRODUCTO`, `NUMERO_CANTIDAD`, `IMPORTE_PRECIO`,
  `PORCENTAJE_DESCUENTO`, `IMPORTE_DESCUENTO`, `PORCENTAJE_DESCUENTO_PROVEEDOR`, `IMPORTE_DESCUENTO_PROVEEDOR`,
  `IMPORTE_DESCUENTO_TOTAL`, `IMPORTE_FINAL`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`
) VALUES
  (@comp_01, @prod_laptop,  2, 3490.00,  5.00, 349.00, 3.00, 209.40, 558.40, 6421.60, @pers_admin, NOW(), @pers_admin, NOW()),
  (@comp_01, @prod_silla,   4,  790.00, 10.00, 317.60, 0.00,   0.00, 317.60, 2842.40, @pers_admin, NOW(), @pers_admin, NOW()),
  (@comp_02, @prod_monitor, 1, 1680.00,  0.00,   0.00, 0.00,   0.00,   0.00, 1680.00, @pers_admin, NOW(), @pers_admin, NOW()),
  (@comp_03, @prod_epson,   2, 1120.00,  0.00,   0.00, 5.00, 112.00, 112.00, 2128.00, @pers_vend1, NOW(), @pers_vend1, NOW()),
  (@comp_03, @prod_mouse,   2,  429.00,  0.00,   0.00, 0.00,   0.00,   0.00,  858.00, @pers_vend1, NOW(), @pers_vend1, NOW()),
  (@comp_04, @prod_pos,     3,  640.00,  0.00,   0.00, 0.00,   0.00,   0.00, 1920.00, @pers_vend2, NOW(), @pers_vend2, NOW()),
  (@comp_04, @prod_router,  3,  560.00,  0.00,   0.00, 0.00,   0.00,   0.00, 1680.00, @pers_vend2, NOW(), @pers_vend2, NOW()),
  (@comp_05, @prod_laptop,  3, 3490.00,  0.00,   0.00, 0.00,   0.00,   0.00,10470.00, @pers_admin, NOW(), @pers_admin, NOW());

-- Cuotas de crédito (`pago.ID_CUOTA` acepta NULL para contado e iniciales)
SET @cuo_01_c1  := UUID();
SET @cuo_01_c2  := UUID();
SET @cuo_04_c1  := UUID();
SET @cuo_04_c2  := UUID();
SET @cuo_05_c1  := UUID();
SET @cuo_05_c2  := UUID();

INSERT INTO `cuota` (`ID_CUOTA`, `ID_COMPROBANTE`, `NUMERO_CUOTA`, `IMPORTE_VALOR_CUOTA`, `FECHA_EMISION`, `FE_VENCIMIENTO`, `TI_ESTADO`, `MORA`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@cuo_01_c1, @comp_01, 1, 3000.00, '2026-12-06 19:42:00', '2026-12-20 23:59:59', 'PEN',  0.00, @pers_admin, NOW()),
  (@cuo_01_c2, @comp_01, 2, 3000.00, '2026-12-06 19:42:00', '2027-01-05 23:59:59', 'PEN',  0.00, @pers_admin, NOW()),
  (@cuo_04_c1, @comp_04, 1, 1200.00, '2026-12-05 16:50:00', '2026-12-19 23:59:59', 'PEN',  0.00, @pers_vend2, NOW()),
  (@cuo_04_c2, @comp_04, 2, 1200.00, '2026-12-05 16:50:00', '2027-01-04 23:59:59', 'PEN',  0.00, @pers_vend2, NOW()),
  (@cuo_05_c1, @comp_05, 1, 3000.00, '2026-11-24 10:15:00', '2026-11-28 23:59:59', 'PAG',  0.00, @pers_admin, NOW()),
  (@cuo_05_c2, @comp_05, 2, 3000.00, '2026-11-24 10:15:00', '2026-12-01 23:59:59', 'VEN', 45.00, @pers_admin, NOW());

-- Pagos: ID_CUOTA = NULL en ventas al contado o monto inicial; con ID_CUOTA al amortizar cuota
INSERT INTO `pago` (`ID_PAGO`, `ID_COMPROBANTE`, `ID_CUOTA`, `IMPORTE_PAGO`, `FECHA_PAGO`, `ID_MEDI_PAGO`, `NRO_OPERACION`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`) VALUES
  (UUID(), @comp_02, NULL,       1680.00, '2026-12-06 17:15:00', 1, 'YP-88349201',    @pers_admin, NOW(), @pers_admin, NOW()),
  (UUID(), @comp_03, NULL,       3022.00, '2026-12-06 14:09:00', 3, 'POS-441029',     @pers_vend1, NOW(), @pers_vend1, NOW()),
  (UUID(), @comp_01, NULL,       3264.00, '2026-12-06 19:45:00', 2, 'BCP-1938829104', @pers_admin, NOW(), @pers_admin, NOW()),
  (UUID(), @comp_05, NULL,       4470.00, '2026-11-24 10:18:00', 2, 'BCP-1937701200', @pers_admin, NOW(), @pers_admin, NOW()),
  (UUID(), @comp_05, @cuo_05_c1, 3000.00, '2026-11-28 11:10:00', 2, 'BBVA-7721903',   @pers_admin, NOW(), @pers_admin, NOW());

-- ============================================================================
-- 11. PROVEEDORES, ÓRDENES DE COMPRA Y KARDEX
-- ============================================================================
-- Nota: @prov_tech, @prov_dell y @prov_glob ya existen en `persona` (fk_PROVEEDOR_PERSONA)
INSERT INTO `proveedor` (
  `ID_PROVEEDOR`, `NOMBRE_CONTACTO`,
  `NUMERO_TELEFONO_CONTACTO`, `ID_PROFESION_CONTACTO`, `ID_CARGO_CONTACTO`, `ID_DISTRITO_CONTACTO`,
  `DESC_DIRECCION_CONTACTO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`, `ID_PERSONA_MODIFICACION`, `FE_PERSONA_MODIFICACION`
) VALUES
  (@prov_tech, 'Ricardo Salinas', '987451203', @prof_adm, @cargo_ventas, @dist_san_isidro, 'Av. Rivera Navarrete 510, San Isidro', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@prov_dell, 'Lucía Chávez', '994120554', @prof_sis, @cargo_ventas, @dist_miraflores, 'Av. Larco 1301, Miraflores', 'ACT', @pers_admin, NOW(), @pers_admin, NOW()),
  (@prov_glob, 'Marco Paredes', '955801239', @prof_adm, @cargo_logistica, @dist_los_olivos, 'Av. Alfredo Mendiola 1840, Los Olivos', 'ACT', @pers_admin, NOW(), @pers_admin, NOW());

SET @oc_01 := UUID();
SET @oc_02 := UUID();
SET @oc_03 := UUID();

INSERT INTO `orden_compra` (
  `ID_ORDEN_COMPRA`, `ID_PROVEEDOR`, `TIPO_DOCUMENTO`, `NUMERO_DOCUMENTO`, `ID_TIPO_PAGO`,
  `FECHA_EMISION`, `ID_LOCAL`, `ID_ALMACEN`, `IMPORTE_SUBX_TOTAL`, `IMPORTE_IGVX`,
  `PORCENTAJE_DESCUENTO`, `IMPORTE_DESCUENTO`, `IMPORTE_TOTAL`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`
) VALUES
  (@oc_01, @prov_tech, 'OC', 'OC01-000149', @tp_credito, '2026-12-06 09:00:00', @local_central, @alm_central, 13932.20, 2507.80, 2.74, 450.00, 15990.00, 'APR', @pers_admin, NOW()),
  (@oc_02, @prov_dell, 'OC', 'OC01-000148', @tp_contado, '2026-12-05 09:30:00', @local_central, @alm_central,  8745.76, 1574.24, 0.00,   0.00, 10320.00, 'REC', @pers_admin, NOW()),
  (@oc_03, @prov_glob, 'OC', 'OC02-000088', @tp_contado, '2026-12-06 11:20:00', @local_norte,   @alm_norte,    4237.29,  762.71, 3.60, 180.00,  4820.00, 'PEN', @pers_vend1, NOW());

INSERT INTO `detalle_orden_compra` (`ID_ORDEN_COMPRA`, `ID_PRODUCTO`, `NUMERO_CANTIDAD`, `IMPORTE_PRECIO`, `PORCENTAJE_DESCUENTO`, `IMPORTE_DESCUENTO`, `IMPORTE_FINAL`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (@oc_01, @prod_laptop,  6, 2740.00, 2.74, 450.00, 15990.00, @pers_admin, NOW()),
  (@oc_02, @prod_monitor, 8, 1290.00, 0.00,   0.00, 10320.00, @pers_admin, NOW()),
  (@oc_03, @prod_mouse,  14,  305.00, 3.60, 180.00,  4820.00, @pers_vend1, NOW());

INSERT INTO `motivo_movimiento` (`ID_MOTIVO`, `DESC_MOTIVO`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`) VALUES
  (1, 'Ingreso a almacén por Orden de Compra', 'ACT', @pers_admin, NOW()),
  (2, 'Salida de almacén por Venta (Comprobante)', 'ACT', @pers_admin, NOW()),
  (3, 'Ajuste de inventario físico', 'ACT', @pers_admin, NOW()),
  (4, 'Devolución de cliente por Nota de Crédito', 'ACT', @pers_admin, NOW());

INSERT INTO `kardex` (
  `ID_LOCAL`, `ID_PRODUCTO`, `TIPO_KARDEX`, `FE_MOVIMIENTO`, `ID_MOTIVO`, `TIPO_DOCUMENTO`,
  `NUMERO_DOCUMENTO`, `NUMERO_CANTIDAD`, `IMPORTE_PRECIO_COSTO`, `IMPORTE_PRECIO_TOTAL`,
  `LOCAL_CANTIDAD_EXISTENCIA`, `TI_ESTADO`, `ID_PERSONA_CREACION`, `FE_PERSONA_CREACION`
) VALUES
  (@local_central, @prod_monitor, 'E', '2026-12-05 09:30:00', 1, 'OC',  'OC01-000148', 8, 1290.00, 10320.00, 15, 'ACT', @pers_admin, NOW()),
  (@local_norte,   @prod_epson,   'S', '2026-12-06 14:08:00', 2, 'FAC', 'F002-000514', 2,  860.00,  1720.00,  3, 'ACT', @pers_vend1, NOW()),
  (@local_central, @prod_laptop,  'S', '2026-12-06 19:42:00', 2, 'FAC', 'F001-000841', 2, 2740.00,  5480.00,  4, 'ACT', @pers_admin, NOW()),
  (@local_central, @prod_silla,   'S', '2026-12-06 19:42:00', 2, 'FAC', 'F001-000841', 4,  510.00,  2040.00, 19, 'ACT', @pers_admin, NOW());

COMMIT;
