# Especificación de Requerimientos del Sistema (SRS) — SitePulse

## 1. Introducción
### 1.1 Propósito
**SitePulse** es una aplicación web progresiva (PWA) responsiva diseñada para optimizar las operaciones de soporte técnico en campo (*Field Service*). Centraliza la generación de reportes estandarizados, la geolocalización exacta de sucursales (CR), el control de tiempos de atención (SLA) y la automatización de formatos de cierre, operando con la misma fluidez desde un teléfono móvil en ruta como desde una computadora de escritorio.

### 1.2 Alcance
El sistema cubre el ciclo operativo diario de un ingeniero de campo:
1. Recepción y parseo rápido de asignaciones crudas (`PROYECTO`, `FOLIO`, `CR`, `EQUIPO`, `ACTIVIDAD`).
2. Consulta y registro de ubicaciones exactas en Google Maps por número de sucursal (`CR`).
3. Generación de mensajes estandarizados en mayúsculas según el proyecto o etapa del ticket.
4. Control de tiempos muertos, alertas de seguimiento cada 30 minutos y cálculo de horas efectivas.
5. Llenado automatizado de órdenes de servicio en PDF.

---

## 2. Usuarios y Entorno Operativo
* **Ingeniero de Campo (Usuario principal):** Opera desde dispositivo móvil Android en sucursales (con conectividad intermitente) y desde computadora de escritorio Windows en oficina/hogar para cierres administrativos y carga de catálogos.
* **Escalabilidad Multiusuario:** Aunque inicialmente opera para un solo técnico, la arquitectura y base de datos soportan múltiples cuentas individuales con aislamiento de bitácora y catálogos compartidos de sucursales y plantillas base.

---

## 3. Requerimientos Funcionales (RF)

### RF-01: Autenticación y Perfil Operativo
* **RF-01.1 Inicio de sesión persistente:** Acceso mediante correo electrónico y contraseña utilizando Supabase Auth, manteniendo la sesión activa localmente para evitar bloqueos en zonas sin cobertura celular (bóvedas, sótanos o plazas cerradas).
* **RF-01.2 Perfil del técnico:** Gestión de datos base (`Nombre completo`, `Nombre corto para reporte`, `Empresa`, `Teléfono`) para autocompletar automáticamente las plantillas y documentos.

### RF-02: Directorio Inteligente de Sucursales (CR + Google Maps)
* **RF-02.1 Catálogo de sucursales:** Registro, edición y búsqueda de sitios con los siguientes atributos:
  * Código CR / ID único (ej. `1840`, `1073`, `5762`, `873`).
  * Nombre oficial de la sucursal (ej. `EMPRESAS Y GOBIERNO PLAYA DEL CARMEN`).
  * Cliente / Cuenta (ej. `BBVA`, `BANORTE`, `ALSEA`).
  * Ciudad / Zona (ej. `CANCÚN`, `PLAYA DEL CARMEN`, `PUERTO MORELOS`, `PUERTO AVENTURAS`).
  * Enlace exacto de Google Maps (`https://maps.app.goo.gl/...` o coordenadas).
  * Notas operativas de acceso (ej. *requiere correo previo en recepción*, *acceso por caseta lateral*).
* **RF-02.2 Navegación en un toque:** Botón directo para abrir la ubicación guardada en la aplicación nativa de Google Maps (móvil) o navegador web (escritorio).
* **RF-02.3 Detección automática desde el parser:** Al pegar una ficha de asignación, el sistema identifica el código CR y verifica si existe en el catálogo:
  * *Si existe:* Muestra acceso inmediato a Google Maps y despliega las notas de acceso del sitio.
  * *Si no existe:* Permite registrar la sucursal y su ubicación al instante sin perder los datos del ticket actual.

### RF-03: Motor Multi-Plantilla y Parser de Asignaciones
* **RF-03.1 Extracción inteligente (Parser):** Procesamiento de texto crudo pegado desde WhatsApp o correo para detectar automáticamente `Proyecto`, `Folio` (`SCTASK`, `INC`, `WO`), `CR`, `Actividad`, `Usuario` y `Metadatos de equipo` (`Serie`, `SIAF`, `Modelo`, `MB`).
* **RF-03.2 Selección de plantillas por escenario:** Soporte para múltiples formatos de salida según el cliente o fase del servicio:
  * *Seguimiento en grupo* (formato estándar en mayúsculas).
  * *Cierre / Conclusión técnica* (con desglose de serie, SIAF y diagnóstico).
  * *Solicitud de acceso / Correo* (para sucursales con control estricto de ingreso).
* **RF-03.3 Administración de plantillas:** Capacidad de crear y editar plantillas propias mediante variables dinámicas (`{{PROYECTO}}`, `{{FECHA}}`, `{{FOLIO}}`, `{{CR}}`, `{{INGENIERO}}`, `{{ESTATUS}}`, `{{ACTIVIDAD}}`, `{{SERIE}}`, `{{SIAF}}`).
* **RF-03.4 Salida estandarizada:** Conversión forzada a mayúsculas (configurable por plantilla), vista previa en tiempo real, copiado al portapapeles en un toque y apertura directa en WhatsApp (`wa.me`).

### RF-04: Bitácora Diaria, Alertas SLA (30 min) y Control de Horas
* **RF-04.1 Gestión multi-ticket diario:** Almacenamiento de los servicios atendidos en la jornada con cambio rápido entre tickets activos o en pausa.
* **RF-04.2 Temporizador SLA de 30 minutos:** Cuenta regresiva automática al seleccionar estatus de espera (*validando acceso*, *espera de usuario*, *en proceso*) con notificación visual/sonora para enviar actualización puntual al grupo.
* **RF-04.3 Cálculo de tiempos:** Registro de marcas horarias (`Inicio traslado`, `Llegada a sitio`, `Pausas de espera`, `Cierre`) para calcular automáticamente **Horas de Espera** y **Horas Efectivas en Sitio**.

### RF-05: Automatización de Documentos PDF
* **RF-05.1 Llenado de órdenes de servicio:** Inyección automática de los datos del ticket (folio, fecha, CR, serie, SIAF, horas y estatus) sobre plantillas PDF oficiales para descarga directa.

---

## 4. Requerimientos No Funcionales (RNF)
* **RNF-01 Diseño Responsivo Adaptativo:**
  * *Móvil (< 768px):* Diseño de columna única con barra de navegación inferior fija, áreas táctiles amplias y operación a una mano.
  * *Escritorio (≥ 768px):* Distribución a 2 columnas (panel de captura a la izquierda, vista previa y herramientas a la derecha) con menú lateral persistente.
* **RNF-02 Resiliencia Offline (Offline-First):** Caché local en navegador (`IndexedDB`) para consultar sucursales y generar reportes sin conexión a internet, sincronizando con Supabase al restablecerse la red.
* **RNF-03 Seguridad y Aislamiento:** Políticas *Row Level Security (RLS)* en PostgreSQL para proteger los datos personales y bitácoras de cada ingeniero.
* **RNF-04 Mantenibilidad y Despliegue:** Arquitectura modular (*Feature-Driven*), TypeScript estricto, commits atómicos y despliegue continuo en Vercel desde `main`.

---

## 5. Arquitectura y Hoja de Ruta

| Fase | Módulo | Entregable Principal |
| :--- | :--- | :--- |
| **Fase 1** | App Shell + Autenticación | Layout responsivo (Móvil/PC), Login persistente y conexión Supabase |
| **Fase 2** | Sucursales (CR + Maps) + Multi-Plantilla | Catálogo de CR con link a Maps, detección en parser y plantillas dinámicas |
| **Fase 3** | Bitácora + Temporizador SLA 30 min | Control de tickets del día, alertas de 30 min y cálculo de horas |
| **Fase 4** | Automatización PDF | Llenado y exportación de hojas de servicio en PDF |