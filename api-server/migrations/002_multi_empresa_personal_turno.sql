-- ============================================================
-- Migración 002: Multi-empresa (MANTENIMIENTO) + Personal de Turno
-- Fecha: 2026-08-11
-- ============================================================

-- 1) Nueva empresa: MANTENIMIENTO (id = 3)
INSERT INTO empresas (id, nombre, rif, color_hex) VALUES (3, 'MANTENIMIENTO', NULL, NULL);

-- 2) Tabla personal_turno (Personal de Turno por empresa y fecha)
CREATE TABLE IF NOT EXISTS personal_turno (
  id int(11) NOT NULL AUTO_INCREMENT,
  empresa_id int(11) NOT NULL,
  maquina_id int(11) DEFAULT NULL,
  nombre varchar(100) NOT NULL,
  cargo varchar(100) DEFAULT NULL,
  turno_id int(11) DEFAULT NULL,
  fecha date NOT NULL DEFAULT curdate(),
  activo tinyint(1) NOT NULL DEFAULT 1,
  created_at timestamp NOT NULL DEFAULT current_timestamp(),
  updated_at timestamp NULL DEFAULT NULL ON UPDATE current_timestamp(),
  PRIMARY KEY (id),
  KEY fk_personal_turno_empresa (empresa_id),
  KEY fk_personal_turno_maquina (maquina_id),
  KEY fk_personal_turno_turno (turno_id),
  CONSTRAINT fk_personal_turno_empresa FOREIGN KEY (empresa_id) REFERENCES empresas (id) ON DELETE CASCADE,
  CONSTRAINT fk_personal_turno_maquina FOREIGN KEY (maquina_id) REFERENCES maquinas (id) ON DELETE SET NULL,
  CONSTRAINT fk_personal_turno_turno FOREIGN KEY (turno_id) REFERENCES turnos (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
