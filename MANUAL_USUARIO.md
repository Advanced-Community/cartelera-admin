# Manual de Usuario — Sistema Cartelera Digital

Sistema de administración de carteleras (TV) industriales para **MORROCEL** y **CUREX**. Este manual documenta todos los componentes del panel de administración, con especial profundidad en los módulos de **MORROCEL**, y explica cómo acceder y configurar las pantallas (TVs).

---

## Índice

1. [Introducción y arquitectura](#1-introducción-y-arquitectura)
2. [Acceso al sistema (Login)](#2-acceso-al-sistema-login)
3. [Roles y permisos](#3-roles-y-permisos)
4. [Barra lateral (menú)](#4-barra-lateral-menú)
5. [⭐ Módulos MORROCEL (sección principal)](#5-módulos-morrocel-sección-principal)
   - [5.1 Inicio (Home)](#51-inicio-home)
   - [5.2 Producción / Trabajos](#52-producción--trabajos)
   - [5.3 Información Diaria](#53-información-diaria)
   - [5.4 Producción Informativa](#54-producción-informativa)
   - [5.5 TVs (Carteleras)](#55-tvs-carteleras)
   - [5.6 Usuarios](#56-usuarios)
   - [5.7 Historial (Logs)](#57-historial-logs)
   - [5.8 Ajustes](#58-ajustes)
6. [Panel de TVs / Dispositivos (general)](#6-panel-de-tvs--dispositivos-general)
7. [Módulos CUREX](#7-módulos-curex)
   - [Producción General](#71-producción-general)
   - [Información Diaria](#72-información-diaria)
   - [Producción Informativa](#73-producción-informativa)
   - [Usuarios](#74-usuarios)
   - [Historial (Logs)](#75-historial-logs)
   - [Ajustes](#76-ajustes)
   - [Catálogos](#77-catálogos)
8. [Acceso a las TVs / Carteleras](#8-acceso-a-las-tvs--carteleras)
9. [Preguntas frecuentes](#9-preguntas-frecuentes)

---

## 1. Introducción y arquitectura

El sistema consta de **tres componentes** que trabajan juntos:

| Componente | Función | Puerto |
|-----------|---------|--------|
| **Panel Admin (Next.js)** | Interfaz de administración web | `3000` |
| **API Server (Node/Express + Socket.io)** | Lógica de negocio, datos y conexión en tiempo real con las TVs | `8000` |
| **Cartelera / TV Display (Vite)** | Pantalla que se muestra en cada TV física | `5173` |

- El **panel admin** sirve para gestionar TVs, producción, información, usuarios, etc.
- La **cartelera** (puerto `5173`) es lo que se ejecuta en cada TV física y muestra la información en pantalla.
- El **API** conecta ambos: el admin guarda datos y el socket notifica a las TVs en tiempo real.

### Empresas del sistema

| ID | Empresa |
|----|---------|
| 1 | **MORROCEL C.A** |
| 2 | CUREX C.A |
| 3 | MANTENIMIENTO |

Cada empresa tiene su **propio panel** y **sus propias TVs**. El sistema separa los datos por empresa de forma automática según el usuario que inició sesión.

> Una TV puede configurarse en modo **CUREX / MORROCEL** para mostrar en rotación la producción de **todas las máquinas de ambas empresas** ([sección 8.7](#87-modo-curex--morrocel-super-cartelera)).

---

## 2. Acceso al sistema (Login)

1. Abra el navegador y diríjase a la URL del panel admin (por ejemplo `http://localhost:3000` o la IP del servidor).
2. Introduzca su **correo electrónico** y **contraseña**.
3. Pulse **INICIAR SESIÓN**.

Tras el inicio de sesión, el sistema lo dirige automáticamente según su empresa y rol:

- **Usuario MORROCEL** → va directamente al **panel morrocel** (`/admin/morrocel`).
- **Usuario CUREX / otro**:
  - **Administrador** → Panel de TVs (`/admin`).
  - **Editor** → Producción General (`/admin/production`).
  - **Operador** → Producción General (`/admin/production`).
  - **Visualizador** → Panel de TVs (`/admin`).

> Si la contraseña es incorrecta, se muestra el error "Credenciales incorrectas" y no se ingresa.

---

## 3. Roles y permisos

| Rol | Descripción |
|-----|-------------|
| **ADMINISTRADOR** | Acceso total: gestiona usuarios, TVs (crear/editar/eliminar) y todos los módulos. Puede operar indistintamente los paneles de **CUREX** y **MORROCEL**. |
| **EDITOR** | Edita producción, información, producción informativa y ajustes. **No** gestiona usuarios. |
| **OPERADOR** | Importa archivos Excel, carga totales manuales y ve/edita producción. **No** edita avisos ni tareas informativas. |
| **VISUALIZADOR** | Solo lectura: ve TVs, información, producción informativa, historial y ajustes. |

### Permisos específicos de MORROCEL

| Módulo MORROCEL | admin | editor | operador | visor |
|-----------------|:-----:|:------:|:--------:|:-----:|
| Inicio (Home) | ✔ | ✔ | ✔ | ✔ |
| **Producción (Trabajos)**: Lista | ✔ | ✔ | ✔ | ✔ |
| **Producción (Trabajos)**: Importar Excel | ✔ | ✔ | ✔ | — |
| **Producción (Trabajos)**: Totales Manuales | ✔ | ✔ | — | — |
| **Producción (Trabajos)**: Exportar | ✔ | ✔ | ✔ | ✔ |
| Información Diaria | ✔ | ✔ | — | lectura |
| Producción Informativa | ✔ | ✔ | — | lectura |
| **TVs (Carteleras)** | ✔ | — | — | — |
| **Usuarios** | ✔ | — | — | — |
| **Historial (Logs)** | ✔ | — | — | lectura |
| **Ajustes** | ✔ | ✔ | — | ✔ |

> ⚠️ En MORROCEL, la gestión de **TVs** y **Usuarios** es **exclusiva del administrador**. Editor/operador/visor no ven estas opciones en el menú. **Historial** lo ven admin y visor; **Ajustes** lo ven admin, editor y visor.

### Permisos específicos de CUREX

| Módulo CUREX | admin | editor | operador | visor |
|--------------|:-----:|:------:|:--------:|:-----:|
| Panel TVs | Ver + CRUD + Encender | Ver | Ver | Ver |
| Producción General | Lista + Importar + Totales + Exportar | Lista + Importar + Totales + Exportar | Lista + Importar + Totales + Exportar | Lista + Exportar |
| Información Diaria | CRUD | CRUD | — | lectura |
| Producción Informativa | CRUD + masivo | CRUD + masivo | — | lectura |
| Usuarios | CRUD | — | — | — |
| Historial (Logs) | Ver + Eliminar | — | — | Ver |
| Ajustes | Tema | Tema | — | Tema |
| Catálogos | CRUD | — | — | — |

> **Admin multi-empresa**: un administrador puede **importar Excel** y **modificar** datos tanto en el panel de **CUREX** como en el de **MORROCEL**, sin importar a qué empresa pertenezca su cuenta. Al entrar a cada panel, sus acciones se aplican a la empresa del panel que tenga activo.

---

## 4. Barra lateral (menú)

La barra lateral muestra solo las opciones que corresponden a la empresa y al rol del usuario.

### Menú MORROCEL

| Opción | Acceso |
|--------|--------|
| Inicio | admin, editor, operador, visor |
| Información Diaria | admin, editor, visor |
| Producción Informativa | admin, editor, visor |
| Producción (Trabajos) | admin, editor, operador |
| TVs | **solo admin** |
| Usuarios | **solo admin** |
| Historial | admin, visor |
| Ajustes | admin, editor, visor |

### Menú CUREX

| Opción | Acceso |
|--------|--------|
| TVs | admin, editor, operador, visor |
| Producción General | admin, editor, operador |
| Información Diaria | admin, editor, visor |
| Producción Informativa | admin, editor, visor |
| Usuarios | **solo admin** |
| Historial | admin, visor |
| Ajustes | admin, editor, visor |

---

# 5. Módulos MORROCEL (sección principal)

Esta es la sección central del manual. MORROCEL C.A tiene su propio panel dentro del sistema, con módulos y datos específicos de sus 5 máquinas de producción.

### Máquinas de MORROCEL

| ID | Máquina | Proceso |
|----|---------|---------|
| 1 | **LAMINEX** | LAMINACIÓN |
| 2 | **VARICOTER** | LAMINACIÓN |
| 3 | **COMEXI** | CORTE |
| 4 | **KAMPF** | CORTE |
| 5 | **TITAN** | CORTE |

> LAMINEX y VARICOTER operan el proceso de **LAMINACIÓN**; COMEXI, KAMPF y TITAN el de **CORTE**.

---

## 5.1 Inicio (Home)

> Ruta: `/admin/morrocel`

Tablero de bienvenida para MORROCEL. Muestra las tarjetas de acceso rápido a los módulos:

1. **Información Diaria** — Publicación y control de avisos para la cartelera.
2. **Producción Informativa** — Asignación, seguimiento y control de metas y tareas diarias por máquina.
3. **TV Gestión** — Pantallas registradas y acceso directo a la cartelera digital de cada TV.

![Flujo de acceso MORROCEL]
El acceso a los módulos también está disponible desde la **barra lateral** (Inicio, Información Diaria, Producción Informativa, Producción, TVs).

> **Nota**: El módulo **Producción** (trabajos) no aparece como tarjeta en el inicio, pero sí está disponible en la **barra lateral** y es uno de los más importantes.

---

## 5.2 Producción / Trabajos

> Ruta: `/admin/morrocel/trabajos`

Es el módulo de **bitácora de producción** de MORROCEL. Su cabecera indica «PRODUCCION MORROCEL // BITACORA — REGISTROS DE PLANTA» e incluye un botón **Exportar** y un indicador verde «Sincronizado».

Contiene **3 pestañas** (según permisos):

| Pestaña | admin | editor | operador |
|---------|:-----:|:------:|:--------:|
| Lista de Trabajos | ✔ | ✔ | ✔ |
| Importar Excel | ✔ | ✔ | ✔ |
| Totales Manuales | ✔ | ✔ | — |

### 5.2.1 Lista de Trabajos

Tabla paginada (20 registros por página) con las columnas:

- **Fecha**
- **Máquina** (LAMINEX, VARICOTER, COMEXI, KAMPF, TITAN)
- **Proceso** — badge con color: **LAMINACION** (azul) o **CORTE** (naranja)
- **Pedido / OP**
- **Producto**
- **Metros** (m)
- **Kg**
- **Vel Real** (m/min)
- **Paradas** (horas, en ámbar)
- **Efectividad %** — color según valor: verde (≥80), ámbar (50-79), rojo (<50)

**Filtros**:
- Buscador por **pedido, producto, cliente o máquina**.
- Selector de **máquina** («TODAS LAS MÁQUINAS» o una específica).
- Selector de **mes** («TODOS LOS MESES» o un mes concreto).
- Botón **Actualizar** para recargar.

**Detalle de un trabajo**: pulse el icono **ojo** (👁) al final de la fila (aparece al pasar el cursor). Se abre una ventana modal «Detalle del Trabajo» con:

- **Datos generales**: máquina, proceso, fecha, pedido, OP, producto, cliente.
- **KPIs**: metros, kg, velocidad real, paradas y efectividad.
- **Desglose de paradas**: barras de progreso por cada motivo con horas y porcentaje.
- **Observaciones** (si existen).

> La efectividad mostrada con color semáforo permite identificar de un vistazo los trabajos con bajo rendimiento.

### 5.2.2 Importar Excel

Carga el archivo de producción «KPI MACROS PROD. MCL» (se leen las hojas **LAMINACION** y **CORTE**).

**Pasos**:
1. **Seleccione el archivo** — acepta `.xlsm`, `.xlsx`, `.xls`.
2. Pulse **Previsualizar** — analiza el archivo sin importarlo y muestra:
   - Resumen: total de trabajos, cantidad de LAMINACION, de CORTE y errores.
   - Conteo por máquina (chips: `MAQUINA: N`).
   - Tabla de vista previa (fecha, máquina, proceso, pedido, OP, producto, metros, kg, vel real, paradas).
   - **Errores detectados** (por fila) en recuadro ámbar, si los hay.
3. Pulse **Importar** — ejecuta la importación y muestra:
   - Resultado: total, **insertados**, **actualizados** y errores.
   - Resumen por máquina/mes (chips: `M3 2026-07 — Xm · Ykg`).
   - Un toast confirmando «Importación completada: N insertados, M actualizados».

> **Importante**: la importación **actualiza los registros existentes** (misma máquina + fecha + pedido + OP) y **recalcula los resúmenes mensuales** automáticamente.

**Trabajos importados** (lista inferior de la misma pestaña):
- Filtros por **mes** y **máquina**.
- Botón de recarga.
- Tabla con fecha, máquina, pedido, OP, producto, metros, kg, vel real, paradas y efectividad.

### 5.2.3 Totales Manuales

Permite corregir o completar los totales mensuales de cada máquina.

**Selectores**:
- **Máquina** — desplegable con las 5 máquinas.
- **Mes** — selector de mes (formato AAAA-MM).
- Botón **Recargar** (carga automática al cambiar máquina o mes).

**Sección «KPIs del Mes»** — 11 campos editables:
1. Trabajos Totales
2. Metros Producidos (m)
3. Kg Producidos (kg)
4. Tiempo Efectivo (h)
5. Total Paradas (h)
6. Total Tiempo (h)
7. Vel Teórica (m/min)
8. Vel Real (m/min)
9. Desperdicio (kg)
10. Desperdicio ML (ml)
11. Efectividad (%)

> En el encabezado se muestra la **Eficiencia** calculada en tiempo real (`vel real / vel teórica × 100`).

**Sección «Paradas Mensuales por Motivo (horas)»** — grid de motivos según el proceso de la máquina:

- **LAMINACIÓN** (16 motivos): PREPARACION, PRODUCCION, IMPRESIÓN, ADHESIVO, LOGISTICA, MANTENIMIENTO, CAMBIOS MANUALES, CALIDAD, PRUEBAS, PLANIFCACION, PROVEEDOR, FALLAS ELECTRICA, LIMPIEZA, FALTA DE INSUMOS, FALTA DE PERSONAL, RECURSOS HUMANOS.
- **CORTE** (17 motivos): igual que laminación pero reemplaza «CAMBIOS MANUALES» por «FALLA DEL SISTEMA BANDA» (exclusivo de corte) y «FALLAS ELECTRICA» por «FALLA ELECTRICA».

En el encabezado se muestra el **Total de paradas** acumulado en horas (se suma solo).

**Guardar**: pulse **Guardar Totales**. El sistema muestra un toast de progreso y luego confirmación («Totales de COMEXI — 2026-07 guardados»).

> **Consejo**: use los Totales Manuales solo para corregir/ajustar valores puntuales. El flujo normal es cargar la producción vía **Importar Excel**, que calcula los resúmenes mensuales automáticamente.

### 5.2.4 Exportar

- Pulse el botón **Exportar** (en la cabecera de la página).
- Seleccione **máquina** (las 5 + «Todas») y **mes**.
- Se descarga un archivo `.xlsx` con los datos.

---

## 5.3 Información Diaria

> Ruta: `/admin/morrocel/informacion`

Gestión de los **avisos** que se publican en las carteleras de morrocel (noticias, anuncios, avisos de planta).

Cada aviso tiene: **título**, **contenido**, **prioridad** (alta/media/baja), **fecha de publicación**, **fecha de expiración** (opcional) y **estado** (activo/inactivo «Live»/«Off»).

### Acciones (solo admin y editor)
- **Nuevo Aviso**: botón "Nuevo Aviso" → complete título, contenido, prioridad y fechas → **Publicar**.
- **Editar**: icono de lápiz → modifique → **Actualizar Registro**.
- **Pausar/Activar**: alterna el estado activo sin eliminar.
- **Eliminar**: icono de papelera → confirme en el modal "Proceder con Borrado".

---

## 5.4 Producción Informativa

> Ruta: `/admin/morrocel/produccion-informativa`

Planificación de **metas y tareas diarias por máquina** de morrocel. Cada tarea muestra: orden, estado, máquina, descripción, descripción secundaria y meta en metros (MTS).

### Acciones (solo admin y editor)
- **GENERAR TAREA**: completa máquina, meta (MTS), descripción, orden (auto), estado y fecha.
- **Editar**: icono de lápiz.
- **Marcar completado/pendiente**: icono de check verde.
- **Editar orden** inline: haga clic en el número de orden, escriba y pulse Enter (Esc cancela).
- **Eliminar individual**: papelera + confirmación.
- **Eliminar masivo**: active el modo selección, marque varias y pulse **ELIMINAR (N)**.

### Filtros y paginación
- Pestañas **Tareas Activas** / **Historial Completado**.
- Filtro por **máquina** y por **rango de fechas** (en historial).
- Paginación de 5 elementos por página.

---

## 5.5 TVs (Carteleras)

> Ruta: `/admin/morrocel/tvs` — **solo administrador**

Panel de gestión de las pantallas de MORROCEL. Funciona con el mismo modelo que en CUREX, pero **filtrado automáticamente a las TVs de morrocel** (empresa_id = 1).

Aquí es donde el administrador:
- Ve las TVs de morrocel y su estado de conexión.
- Accede a la **vista previa en vivo** y al **link de la cartelera** de cada TV.
- Asigna la **máquina** a cada TV (ej. COMEXI).
- Edita, enciende/apaga y elimina TVs.

> Ver el detalle completo de este panel en la [sección 6](#6-panel-de-tvs--dispositivos-general) y el acceso a las TVs en la [sección 8](#8-acceso-a-las-tvs--carteleras).

### Ejemplo: TVs registradas de MORROCEL

| UID | Máquina | Estado |
|-----|---------|--------|
| `TV-VAMKPQ5` | CUREX / MORROCEL (todas las máquinas) | desconectado |

> El ejemplo refleja la configuración actual: la TV `TV-VAMKPQ5` está en modo **CUREX / MORROCEL**, por lo que muestra la producción de todas las máquinas de ambas empresas.

---

# 6. Panel de TVs / Dispositivos (general)

> Ruta: CUREX `/admin` · MORROCEL `/admin/morrocel/tvs`

Este módulo es el **corazón de la gestión de pantallas**. Muestra una tarjeta por cada TV registrada, con su aspecto de "pantalla física".

> En MORROCEL, el mismo panel pero filtrado a sus TVs; **solo admin** lo ve.

### Qué muestra cada tarjeta de TV

- **UID** de la TV (identificador único, ej. `TV-H2VL4HP`).
- **Empresa** y **departamento**.
- **Máquina asignada** (si tiene), ej. `COMEXI`, `TITAN`, o **`CUREX / MORROCEL`** (muestra todas las máquinas de ambas empresas).
- **Estado de conexión**:
  - `● EN LÍNEA` (verde) — la TV está conectada.
  - `○ DESCONECTADO` — la TV está apagada o sin conexión.
  - `◉ MANTENIMIENTO` — en mantenimiento.
- **Dirección IP**.
- **Última sincronización** (`Sinc HH:MM`).

### Acciones

#### Ver detalles y vista previa en vivo
Haga clic en la tarjeta de una TV. Se abre un **panel lateral** (drawer) con:
- Estado del sistema (conexión, IP).
- Máquina asignada, empresa, departamento y último acceso.
- Notas adicionales.
- **Vista previa en vivo**: reproduce en miniatura lo que se muestra realmente en esa TV (con el logo correcto: MORROCEL o CUREX).
- Botón **Sincronizar Nodo Real**: fuerza la actualización de la pantalla física.
- Botón **Editar Datos**: abre el formulario de edición.

#### Crear una TV (regístrala)
*(Solo administrador)*
1. Abra el formulario de registro.
2. Complete: **Dirección IP**, **Estado**, **Máquina asignada** (opcional) y **Notas**.
3. La **empresa** queda fijada automáticamente a la del usuario logueado.
4. Pulse **Vincular**.

> **Importante**: para que una TV física se registre, lo más habitual es dejar que se **auto-registre por su UID** al conectarse (ver [sección 8](#8-acceso-a-las-tvs--carteleras)). El registro manual es complementario.

#### Editar una TV
*(Solo administrador)*
- Pulse el icono de **lápiz** (✏️) sobre la tarjeta (o "Editar Datos" en el panel de detalles).
- Modifique IP, estado, **máquina asignada** o notas y pulse **Guardar**.

#### Encender / Apagar
*(Solo administrador)*
- Pulse el botón de **encendido** (⏻) sobre la tarjeta para alternar entre `online` y `offline`.

> **Máquinas disponibles en el selector**: el desplegable de **Máquina Asignada** muestra las **7 máquinas** de ambas empresas agrupadas por empresa — **CUREX C.A**: OLYMPIA, NOVOFLEX; **MORROCEL C.A**: LAMINEX, VARICOTER, COMEXI, KAMPF, TITAN —, además de:
> - **General** — sin máquina específica; muestra solo contenidos generales de la empresa de la TV.
> - **CUREX / MORROCEL** — todas las máquinas de ambas empresas en rotación ([sección 8.7](#87-modo-curex--morrocel-super-cartelera)).

#### Eliminar una TV
*(Solo administrador)*
1. Abra el formulario de edición de la TV.
2. Pulse **Eliminar** y confirme.

> ⚠️ Si una TV aparece en la empresa equivocada (por ejemplo en CUREX cuando debería ser de MORROCEL), **bórrela** de la empresa incorrecta y déjela **re-registrarse** abriéndola con el `empresa_id` correcto (ver [sección 8](#8-acceso-a-las-tvs--carteleras)).

### Pie del panel
Muestra el recuento de TVs **online** y **total**.

---

# 7. Módulos CUREX

## 7.1 Producción General

> Ruta: `/admin/production`

Módulo de producción de CUREX con **3 pestañas** y un botón de exportación.

### Lista de Trabajos
- Tabla con registros de producción: fecha, máquina (**OLYMPIA**/**NOVOFLEX**), producto/cliente, metros producidos y estado.
- **Buscador** por producto, cliente o máquina.
- Botón **Actualizar**.

### Importar Excel
1. Seleccione/arrastre un archivo `.xlsx` / `.xls`.
2. Elija la **máquina** (OLYMPIA o NOVOFLEX).
3. **PREVISUALIZAR DATOS** para validar sin importar (pedido, fecha, cliente, velocidad, desperdicio, paradas, estado).
4. **CONFIRMAR IMPORTACION**. Muestra: insertados, velocidades, desperdicios, duplicados omitidos y errores.

### Carga Manual de Totales
Formulario extenso con secciones:
1. **Identificación**: máquina y mes (YYYY-MM).
2. **Volúmenes y tiempos**: metas, producción, tiempo marcha/parada (total auto).
3. **Velocidad**: vel. real y teórica (m/min).
4. **Desperdicio**: metros, kg, %.
5. **Tintas**: blanco, varias, total (kg).
6. **Distribución de paradas**: minutos por motivo.
7. **Metas de parada** (opcional): límite % por motivo.

Panel resumen superior: tiempo total, desperdicio y eficiencia%. Pulse **Guardar Totales**.

### Exportar
- **Exportar** → máquina (todas/una) + fecha inicio + fecha fin → descarga `.xlsx`.

## 7.2 Información Diaria

> Ruta: `/admin/informations`

Igual que el módulo de morrocel ([5.3](#53-información-diaria)) pero con datos de CUREX. Avisos con título, contenido, prioridad, fechas y estado. Acciones (admin/editor): Nuevo, Editar, Pausar/Activar, Eliminar.

## 7.3 Producción Informativa

> Ruta: `/admin/produccion-informativa`

Igual que el módulo de morrocel ([5.4](#54-producción-informativa)). Tareas/metas por máquina con orden, estado, meta MTS, edición inline de orden, borrado individual y masivo, filtros y paginación.

## 7.4 Usuarios

> Ruta: `/admin/usuarios` — **solo administrador**

Gestión de cuentas del sistema.
- **CREAR USUARIO**: nombre, apellido, correo, contraseña, empresa, departamento, rol (Administrador/Editor/Operador/Visualizador).
- **Listado**: tarjetas con iniciales, nombre, correo, rol, empresa, departamento.
- **Eliminar**: papelera al pasar el cursor + confirmación.

> No hay edición de usuarios desde la interfaz (solo crear y eliminar).

## 7.5 Historial (Logs)

> Ruta: `/admin/logs` — **admin y visor**

Bitácora de acciones: fecha/hora, usuario, tipo (info/success/warning/error) y descripción.
- Tabla **paginada** (15 registros/página).
- **Buscador** por acción, usuario o descripción.
- Botón **Sincronizar/Recargar**.
- **Eliminar** registro individual.

## 7.6 Ajustes

> Ruta: `/admin/settings`

- **Modo Oscuro** (default, optimizado para entornos industriales).
- **Modo Claro**.
- Pie con indicadores: "Encryption: Active" y "Admin Node: Secured".

## 7.7 Catálogos

> Ruta: `/admin/catalogs`

Mantenimiento de tablas de referencia con 3 pestañas: **Clientes**, **Productos**, **Razones de Parada**.
- **Agregar**: botón (+) + nombre → Enter.
- **Eliminar**: papelera.
- Tabla: ID, Nombre, Acciones. Con buscador.

---

# 8. Acceso a las TVs / Carteleras

Esta es la sección clave para configurar las pantallas físicas (tanto de MORROCEL como de CUREX).

## 8.1 Conceptos clave

- **UID de la TV**: identificador único de cada pantalla, del tipo `TV-XXXXXXXX`. Se genera automáticamente la primera vez que la pantalla se conecta y se guarda en el navegador/dispositivo (localStorage).
- **Empresa**: cada TV pertenece a una empresa (**MORROCEL = 1**, CUREX = 2). Se detecta por el parámetro de la URL o por la configuración.
- **Máquina asignada**: permite que la TV muestre solo los datos de una máquina concreta (ej. `COMEXI`). Se define desde el panel de TVs.

## 8.2 URL de la cartelera

La cartelera (lo que se muestra en la TV) se sirve desde el puerto **5173**:

```
http://<IP_DEL_SERVIDOR>:5173/
```

La empresa se define con el parámetro `empresa_id`:

| Empresa | URL de la cartelera |
|---------|---------------------|
| **MORROCEL** | `http://<servidor>:5173/?empresa_id=1` |
| CUREX | `http://<servidor>:5173/?empresa_id=2` |

> ⚠️ **CRÍTICO para MORROCEL**: si se abre la cartelera **sin** `?empresa_id=1`, el sistema toma CUREX (2) por defecto. La TV de morrocel **debe abrirse con `?empresa_id=1`** para registrarse en morrocel y mostrar su logo y datos correctos.

## 8.3 Cómo configurar una TV física por primera vez

1. **Preparar el dispositivo**: abra el navegador del dispositivo en modo pantalla completa (idealmente como aplicación instalada / PWA).
2. **Abrir con la URL correcta de empresa**:
   - TV de **MORROCEL** → `http://<servidor>:5173/?empresa_id=1`
   - TV de **CUREX** → `http://<servidor>:5173/?empresa_id=2`
3. **Auto-registro**: al conectarse, la pantalla genera (o reutiliza) su `uid`, se comunica con el API (socket) y se **registra automáticamente** en la BD con su empresa e IP.
4. **Verificar en el admin**: entre al panel de TVs de la empresa correspondiente (`/admin/morrocel/tvs` para morrocel) y confirme que la nueva TV aparece.

## 8.4 Asignar una máquina a una TV

1. En el panel de TVs de la empresa, haga clic en la tarjeta de la TV.
2. Pulse **Editar Datos** (o el lápiz en la tarjeta).
3. En **Máquina Asignada** seleccione la máquina (ej. `COMEXI` para morrocel), o **`CUREX / MORROCEL`** para mostrar todas las máquinas de ambas empresas ([sección 8.7](#87-modo-curex--morrocel-super-cartelera)).
4. Guarde. La TV recibirá la nueva configuración en tiempo real (socket) y mostrará los datos de esa máquina.

## 8.5 Vista previa desde el admin

Desde el panel de TVs, al hacer clic en una tarjeta se muestra una **vista previa en vivo** (iframe) de lo que transmite esa TV, usando la URL de vista previa:

```
http://<servidor>:5173/?preview_uid=<UID_DEL_TV>&empresa_id=<ID_EMPRESA>
```

Ejemplo (morrocel — TV-H2VL4HP, máquina COMEXI):
```
http://localhost:5173/?preview_uid=TV-H2VL4HP&empresa_id=1
```

## 8.6 Solución de problemas comunes

| Problema | Causa probable | Solución |
|----------|----------------|----------|
| La TV no aparece en el panel de **morrocel** | Se abrió sin `?empresa_id=1` y se registró como CUREX | Bórrela de la empresa incorrecta y ábrala con `?empresa_id=1` |
| Sale el **logo de CUREX** en una TV de morrocel | El `empresa_id` no quedó definido como 1 | Ábrala con `?empresa_id=1` y verifique la barra superior |
| La TV figura "desconectada" | Pantalla apagada o sin red | Encienda la pantalla / verifique la red |
| La TV no muestra la **máquina correcta** | No tiene máquina asignada | Asigne la máquina desde "Editar Datos" |
| Global/logo no coincide con la máquina | Confusión empresa MORROCEL (1) / CUREX (2) | Verifique el `empresa_id` correcto de la URL |

## 8.7 Modo CUREX / MORROCEL (super cartelera)

Una TV puede mostrar en rotación la producción de **todas las máquinas de CUREX y MORROCEL** en una sola pantalla.

**Cómo activarlo**
1. En el panel de TVs (de CUREX o de MORROCEL), abra la TV que quiera configurar.
2. Pulse **Editar Datos** (o el lápiz sobre la tarjeta).
3. En **Máquina Asignada** seleccione **`CUREX / MORROCEL`**.
4. Guarde. La TV recibirá la nueva configuración en tiempo real (socket).

**Qué se muestra**
- Alterna slides por cada máquina de ambas empresas: **OLYMPIA, NOVOFLEX** (CUREX) y **LAMINEX, VARICOTER, COMEXI, KAMPF, TITAN** (MORROCEL), incluyendo la producción informativa de cada una.
- El pie de pantalla indica `EMPRESA: CUREX / MORROCEL` y `LOCATION: TODAS LAS MAQUINAS`, y la barra superior muestra **ambos logotipos**.
- Si ninguna máquina tiene datos, la pantalla muestra el panel de configuración pendiente.

## 8.8 Duración de los slides

Se configuran dos tiempos de rotación (aplican a **todas las pantallas, máquinas y empresas**):

| Contenido | Duración |
|-----------|----------|
| **Cada slide** (VISTA GENERAL, VELOCIDAD UNITARIA, PRODUCCIÓN, INFORMACIÓN, etc.) | **16 segundos** |
| **Carruseles internos** (páginas dentro de un slide: detalles de la vista general, producción informativa e información/comunicados) | **4 segundos** por página |

- El avance automático se pausa mientras se interactúa con la pantalla (teclado/foco).
- La **barra de progreso** inferior muestra el tiempo restante de cada slide.

---

# 9. Preguntas frecuentes

**¿Cómo cambio la contraseña de un usuario?**
Actualmente el panel de usuarios permite crear y eliminar, no editar. Contacte al administrador del sistema.

**¿Puedo ver la producción de una sola máquina en la TV de morrocel?**
Sí. Asigne la máquina a la TV desde "Editar Datos" en el panel de TVs de morrocel. La pantalla mostrará solo la información de esa máquina.

**¿Cómo hago que una TV muestre todas las máquinas de ambas empresas?**
Asigne la máquina **CUREX / MORROCEL** a la TV desde "Editar Datos" (ver [sección 8.7](#87-modo-curex--morrocel-super-cartelera)). La pantalla rotará por todas las máquinas de CUREX y MORROCEL.

**¿Cuánto dura cada slide en la cartelera?**
Cada slide dura **16 segundos**; los carruseles internos (páginas de detalle) rotan cada **4 segundos** (ver [sección 8.8](#88-duración-de-los-slides)).

**¿Un administrador de MORROCEL puede trabajar en el panel de CUREX?**
Sí. Los administradores pueden operar ambos paneles sin importar la empresa de su cuenta: importar Excel, gestionar TVs y modificar datos del panel activo (ver [sección 3](#3-roles-y-permisos)).

**¿Qué puertos necesita el sistema?**
- `3000` — panel admin.
- `8000` — API + socket.
- `5173` — cartelera (TV).
Asegúrese de que la TV pueda alcanzar los puertos `8000` y `5173` del servidor.

**¿Cómo instalo la cartelera como aplicación (PWA) en la TV?**
En la barra superior de la cartelera hay un botón de descarga/instalar. Navegadores compatibles (Chrome/Edge) permiten instalar la app para que se abra en pantalla completa.

**¿Cuál es el flujo normal para cargar la producción de morrocel?**
1. **Importar Excel** del archivo "KPI MACROS PROD. MCL" → recalcula los resúmenes mensuales automáticamente.
2. Usar **Totales Manuales** solo para ajustes puntuales.
3. La TV muestra el resumen en la cartelera (velocidades, desperdicio, paradas) calculado de los TOTALES GENERALES del mes.

---

*Documento generado para el Sistema Cartelera Digital — MORROCEL / CUREX.*
