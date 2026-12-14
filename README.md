# Space&Venue - Cliente Web Frontend

Cliente web de Space&Venue, una aplicación para descubrir espacios, consultar su disponibilidad y gestionar reservas y publicaciones. Este repositorio contiene exclusivamente el frontend Angular; la API y su infraestructura se mantienen por separado.

## 1. Información del Sistema

- **Nombre**: Space&Venue (Cliente Web Frontend).
- **Tipo de sistema**: Single Page Application (SPA) responsive desarrollada con Angular.
- **Carácter del proyecto**: Proyecto Académico Integrador de las asignaturas **Programación IV** y **Gestión de Desarrollo de Software** de la **Universidad Tecnológica Nacional (UTN FRMDP)**, cursada 2026.
- **Descripción**: Interfaz gráfica para explorar espacios y sus ubicaciones, solicitar reservas de corta duración, administrar espacios propios, consultar reservas y moderar contenido y usuarios según el rol.
- **Problema que soluciona**: Ofrece una experiencia centralizada para encontrar espacios ociosos con criterios geográficos y gestionar visualmente publicaciones, agendas y reservas.
- **Visión y objetivos**: Brindar una experiencia de usuario clara y fluida, adaptable a pantallas móviles y con navegación protegida según la sesión. La carga dinámica en menos de 2 segundos es un objetivo de experiencia, no un SLA medido o garantizado por este repositorio.

## 2. Reglas de Negocio y Decisiones de Arquitectura Frontend

- **API desacoplada**: los componentes delegan las llamadas HTTP a servicios Angular que usan `HttpClient` y, para recursos reactivos, `httpResource`. La URL base se centraliza en `src/environments/enviroment.ts`.
- **Sesión en cliente**: el servicio `Session` mantiene el estado de autenticación con señales de Angular y persiste la respuesta de login como JSON en `localStorage`, bajo la clave `session`. Esto permite restaurar el estado al recargar la SPA; no sustituye la validación del servidor.
- **Autorización HTTP**: `authInterceptor` agrega `Authorization: <tipo> <token>` a solicitudes dirigidas a la API cuando hay una sesión. El tipo se toma del campo `tipo` de la respuesta de login (normalmente `Bearer`). Los flujos de autenticación tienen manejo propio; logout conserva el token para que el backend pueda invalidarlo. Ante una respuesta HTTP 401 limpia la sesión y redirige al login cuando corresponde según el código de error.
- **Rutas protegidas**: las funciones `logInGuard`, `adminGuard` y `publicadorGuard` controlan el acceso a reservas y perfil, administración y gestión de espacios, respectivamente. Son controles de navegación/UX; la API debe seguir validando permisos y propiedad de los recursos.
- **Roles reconocidos por el frontend**: `ROLE_CLIENT`, `ROLE_OFFERER` y `ROLE_ADMIN`. La aplicación habilita creación y gestión de espacios para oferentes y administradores.
- **Verificación de cuenta**: el registro queda pendiente hasta que el usuario confirme el correo mediante token. El login permite solicitar un reenvío cuando todavía no verificó la cuenta.
- **Reservas**: el formulario permite configurar una duración mínima de 10 minutos y rechaza eventos de 24 horas o más. Cada espacio puede definir duración mínima/máxima, horario diario y tiempo de preparación; el backend vuelve a validar disponibilidad, precio y cambios de estado.
- **Estados de reserva**: una solicitud puede estar en espera de validación, esperando pago, confirmada, en curso, completada, rechazada o cancelada. Las cancelaciones conservan el motivo y, cuando corresponde, el importe y porcentaje de reembolso.
- **Pagos**: las reservas aceptadas pasan a espera de pago. El frontend inicia el checkout de Mercado Pago, muestra la devolución configurada por el proveedor y sincroniza el pago hasta confirmar la reserva.
- **Cancelación**: el frontend consulta una vista previa antes de cancelar una reserva pagada. La política del negocio se aplica en el backend y contempla reembolso del 100%, del 50% o sin reembolso según la anticipación.
- **Imágenes y mapas**: las ubicaciones se representan con Leaflet y teselas de OpenStreetMap; el buscador de lugares usa Photon. La subida de imágenes solicita al backend una URL temporal firmada y la carga se realiza directamente en S3/CloudFront.
- **Notificaciones**: el usuario autenticado mantiene una suscripción SSE para recibir notificaciones nuevas y cambios en el contador de mensajes no vistos.
- **Cambios sin guardar**: los formularios sensibles usan un diálogo de confirmación para impedir navegación accidental mientras existan modificaciones pendientes.
- **Tema visual**: el encabezado permite alternar entre tema claro y oscuro y conserva la preferencia en `localStorage`.

## 3. Convenciones de Programación y Guía de Estilo (Estándar Cátedra Angular 2026)

- Código organizado por características bajo `src/app` (autenticación, espacios, reservas, usuarios y componentes comunes).
- Componentes Angular con sus plantillas y estilos separados, servicios inyectables para lógica compartida y modelos TypeScript para las estructuras del dominio.
- Estado local y derivado mediante `signal()` y `computed()` donde corresponde; uso de `httpResource` para recursos vinculados a señales.
- Formularios implementados con la **API de Signal Forms** (`form`, `formField` y reglas de validación) en lugar de `ReactiveFormsModule`/`FormGroup`.
- Los componentes se desarrollan en el estilo standalone actual de Angular; no se usa una arquitectura basada en NgModules o *feature modules*.
- Mantener tipos y contratos del backend, validaciones y mensajes de interfaz en español, además de reutilizar servicios y modelos existentes.
- Las pruebas unitarias se ejecutan con Angular CLI y Vitest (`npm test`).

## 4. Roles del Sistema y Matriz de Vistas / Accesos

| Rol | Vistas y capacidades del frontend | Protección de rutas |
| --- | --- | --- |
| Público | Catálogo y buscador de espacios, filtros, cercanía, detalle, ubicación y mapa, política de cancelación, login y registro. También puede solicitar el reenvío o confirmar un correo mediante token. | Catálogo, detalle, política, login, registro y verificación son públicos. `/` redirige a `/espacios`. |
| Cliente (`ROLE_CLIENT`) | Solicitar reservas, seleccionar servicios, consultar y cancelar reservas, pagar reservas aceptadas y consultar el resultado del pago. Gestionar perfil y cuenta, consultar notificaciones, publicar comentarios y solicitar convertirse en oferente. | `logInGuard` en reservas, perfil, notificaciones y pago. |
| Oferente (`ROLE_OFFERER`) | Crear y editar espacios, administrar ubicación, servicios e imágenes, pausar/reactivar o eliminar publicaciones y revisar reservas propias o recibidas. Aceptar/rechazar reservas, conectar Mercado Pago y consultar el calendario. | `publicadorGuard` en creación, listado y edición de espacios propios, reservas recibidas y OAuth de Mercado Pago. |
| Administrador (`ROLE_ADMIN`) | Moderar espacios activos e inactivos, cambiar su estado, buscar y administrar cuentas, cambiar roles y consultar perfiles de usuarios. También puede gestionar espacios propios. | `adminGuard` en `/admin/espacios`, `/admin/usuarios` y `/admin/usuarios/:id`; `publicadorGuard` en la gestión de espacios propios. |

El rol se conserva en la sesión que devuelve la API. Las guardas del cliente mejoran la navegación, pero **no constituyen una frontera de seguridad**: los permisos efectivos deben verificarse en el backend. Las capacidades de interfaz pueden variar según el estado del recurso y los permisos del servidor.

## 5. Requisitos Funcionales y No Funcionales Consolidados

### Funcionales

- Explorar el catálogo, buscar por nombre, filtrar por cercanía, capacidad, precio y puntuación, y ordenar por precio, nombre o rating.
- Consultar carruseles de espacios destacados, la ficha completa de cada publicación, ubicación, servicios, imágenes, disponibilidad, puntuación y reseñas.
- Crear y editar publicaciones propias con ubicación geográfica, capacidad, piso, precio, reglas de reserva y servicios.
- Subir hasta cinco imágenes por espacio mediante URL firmada de S3 y eliminar imágenes ya registradas.
- Activar, pausar, reactivar o eliminar espacios propios; las modificaciones vuelven a requerir moderación antes de publicarse.
- Consultar el calendario de reservas pendientes y confirmadas de un espacio dentro de un rango de fechas.
- Solicitar reservas con duración personalizada, servicios adicionales y reglas específicas del espacio.
- Consultar reservas propias o recibidas, filtrarlas por estado, texto y fecha, y visualizarlas en detalle.
- Aceptar o rechazar solicitudes, cancelarlas y consultar el resultado económico de una cancelación.
- Pagar reservas aceptadas mediante Mercado Pago y sincronizar el estado del pago al volver al frontend.
- Conectar o desconectar la cuenta Mercado Pago de un oferente.
- Crear, editar, desactivar y reactivar comentarios; filtrar reseñas por puntuación, usuario y estado.
- Puntuar al cliente en los flujos habilitados por el backend.
- Gestionar perfil, contraseña u otros datos editables y solicitar la baja de la cuenta.
- Solicitar el rol de oferente y administrar usuarios/roles desde las vistas administrativas.
- Activar o desactivar espacios y cuentas mediante moderación administrativa.
- Recibir notificaciones en tiempo real mediante SSE y marcar una notificación o todas como vistas.
- Verificar el correo electrónico, reenviar el enlace de confirmación y recuperar el destino protegido después del login.
- Alternar entre tema claro y oscuro y confirmar navegación al abandonar formularios modificados.
- Mostrar errores HTTP, estados de carga y páginas de recurso no encontrado.

### No funcionales y UX

- Diseño responsive con reglas de estilo adaptadas a distintos anchos de pantalla, incluidas vistas móviles. La adaptación desde 360 px es un requisito de diseño; no representa por sí sola una certificación automatizada para todos los dispositivos.
- Mapas interactivos con Leaflet y OpenStreetMap, y búsqueda geográfica mediante Photon.
- Validaciones visibles en formularios y estados de carga/error en los flujos que los implementan.
- Angular CLI define presupuestos de build de producción: 500 kB de advertencia y 1 MB de error para el bundle inicial, y 4 kB de advertencia/16 kB de error por estilo de componente.
- El objetivo de carga dinámica menor a 2 segundos debe medirse en el entorno desplegado; no se garantiza solamente mediante la compilación del frontend.

## 6. Modelo de Datos del Frontend (Interfaces & Modelos TypeScript)

Las interfaces y tipos del dominio se encuentran en `src/app/models/`:

| Modelo / tipo | Archivo | Uso |
| --- | --- | --- |
| `Space`, `NewSpace`, `SpaceUpdate` | `space.model.ts` | Publicaciones, detalle, alta y edición de espacios; incluye ubicación, propietario, políticas, servicios y puntuaciones. |
| `ReservationComplete`, `NewReservation`, `ReservationCalendarEntry` | `reservation.model.ts` | Reservas, altas, estados, motivos de cancelación y entradas del calendario. |
| `UserComplete`, `UserProfileData`, `LoginRequest`, `LoginResponse`, `Rol` | `user.model.ts` | Usuarios, autenticación, perfil y roles (`ROLE_CLIENT`, `ROLE_OFFERER`, `ROLE_ADMIN`). |
| `Location`, `Coordinates`, `NearbyFilter` | `location.model.ts` | Coordenadas y filtros geográficos. |
| `ServiceSpace`, `ServiceReg`, `ServiceSelected` | `service.model.ts` | Servicios publicados y servicios asociados a reservas. |
| `CommentComplete`, `CommentInsertion`, `CommentForm` | `comment.model.ts` | Reseñas, puntuación y datos de alta/edición. |
| `Notificacion`, `NotificacionCount` | `notification.model.ts` | Notificaciones y contador. |
| `CancellationRefund`, `POLITICA_CANCELACION` | `cancellation-refund.model.ts` | Vista previa de reembolsos, comisión de plataforma y texto de la política. |
| `SpaceImage`, `ImageUploadUrl` | `space-image.model.ts` | Imágenes de espacios y datos de la URL temporal de subida. |
| `ClienteRating`, `ClienteRatingNew` | `ClienteRating.ts` | Valoración del cliente realizada dentro de una reserva. |
| `Page<T>` | `page.model.ts` | Respuesta paginada reutilizada por catálogos, reservas, comentarios y administraciones. |

Los tipos son el contrato del cliente y no implican que todos los campos sean modificables desde el navegador. El backend sigue siendo responsable de validar y persistir las operaciones.

## 7. Rutas del Sistema (Angular Router)

Las rutas activas están definidas en `src/app/app.routes.ts`. Se documentan las rutas reales del cliente; no hay alias configurados para las rutas en inglés indicadas en algunas consignas.

| Ruta | Vista / uso | Acceso |
| --- | --- | --- |
| `/` | Redirección a `/espacios`. | Público |
| `/login` | Autenticación. | Público |
| `/registro` | Registro. | Público |
| `/verificar-email?token=...` | Confirmación del correo electrónico mediante token. | Público |
| `/espacios` | Catálogo principal. | Público |
| `/espacios/todos` | Listado completo. | Público |
| `/espacios/:id` | Detalle del espacio. | Público |
| `/espacios/crear` | Alta de espacio. | `publicadorGuard` |
| `/espacios/espaciospropios` | Gestión/listado de espacios propios. | `publicadorGuard` |
| `/espacios/:id/editar` | Edición de espacio propio. | `publicadorGuard` |
| `/reservas` | Listado de reservas. | `logInGuard` |
| `/reservas/recibidas` | Reservas recibidas por el oferente. | `publicadorGuard` |
| `/reservas/:idReservation` | Detalle de una reserva. | `logInGuard` |
| `/reservas/byspace/:idSpace` | Reservas asociadas a un espacio. | `publicadorGuard` |
| `/perfil` | Perfil de usuario. | `logInGuard` |
| `/perfil/editar` | Edición de perfil. | `logInGuard` |
| `/notificaciones` | Notificaciones del usuario. | `logInGuard` |
| `/admin/espacios` | Administración y moderación de espacios. | `adminGuard` |
| `/admin/usuarios` | Administración de usuarios. | `adminGuard` |
| `/admin/usuarios/:id` | Perfil de usuario desde administración. | `adminGuard` |
| `/politica-de-cancelacion` | Política pública de cancelación y reembolsos. | Público |
| `/mercadopago/callback` | Finalización de la conexión OAuth con Mercado Pago. | `publicadorGuard` |
| `/pago/resultado` | Resultado y sincronización del pago de una reserva. | `logInGuard` |
| `**` | Página de ruta inexistente. | Público |

Por lo tanto, `/catalog`, `/space-detail/:id`, `/ownedspace`, `/my-reservations` y `/admin/spaces/pending` **no son rutas configuradas**: sus vistas correspondientes, cuando existen, se sirven en las rutas reales de la tabla.

## 8. Tecnologías Utilizadas y Requisitos de Versionado

- **Angular**: dependencias `^22.1.0`; Angular CLI y `@angular/build` `^22.1.8` en desarrollo.
- **TypeScript**: `~6.0.2`.
- **RxJS**: `~7.8.0`.
- **Leaflet**: `^1.9.4`, con tipos de `@types/leaflet`.
- **HTML5 y CSS3** para vistas y estilos.
- **Angular Router**, `HttpClient`, señales, `httpResource` y Signal Forms.
- **Angular CLI** para servidor de desarrollo, build y pruebas; Vitest como runner de pruebas.
- **Node.js**: la configuración de Amplify instala Node 22. Para desarrollo local se recomienda Node.js 22.x y una versión de npm compatible con el `package-lock.json`; el manifiesto declara `npm@12.0.2`.
- **Mercado Pago**: integración mediante OAuth para oferentes y checkout para el pago de reservas.
- **Server-Sent Events (SSE)**: flujo persistente usado por las notificaciones autenticadas.

## 9. Dependencias Externas

- **Leaflet 1.9.4**: mapas, marcadores y selección visual de coordenadas. Se carga de forma dinámica cuando se necesita un mapa.
- **Photon** (`photon.komoot.io`): geocodificación y autocompletado de lugares; servicio público basado en datos de OpenStreetMap. No es una dependencia npm del proyecto.
- **OpenStreetMap**: proveedor de teselas cartográficas mostrado mediante Leaflet. Respetar su atribución y las condiciones de uso del servicio.
- **AWS Amplify, CloudFront y S3**: infraestructura usada para publicación web, distribución de medios y almacenamiento de imágenes. La subida utiliza URLs firmadas emitidas por el backend.
- **Mercado Pago**: proveedor externo para autorización de cuentas oferentes, checkout de reservas y sincronización de pagos.

## 10. Pasos de Instalación y Requisitos de Runtime Local

### Requisitos

- Git.
- Node.js 22.x y npm compatible con el lockfile del repositorio.
- Backend disponible en `http://localhost:8080` si se quieren probar operaciones que consumen la API local, o en `https://d3l047wlzqnbc6.cloudfront.net/api`.

### Instalación y ejecución

```bash
git clone https://github.com/Marc0sH/space-venue-front.git
cd space-venue-front
npm ci
npm start
```

La aplicación queda disponible en `http://localhost:4200`. El script `npm start` ejecuta `ng serve`; también se puede iniciar directamente con `npx ng serve`.

Antes de ejecutar o publicar, revisar `src/environments/enviroment.ts` (el nombre del archivo está escrito así en el repositorio). Actualmente declara `apiUrl: 'http://localhost:8080/api'` y `mediaUrl: 'https://d3l047wlzqnbc6.cloudfront.net'`. Para usar la API local, el backend debe estar activo en ese host/puerto. Para publicar, cambiar `apiUrl` al endpoint público disponible y mantener `mediaUrl` alineado con el servidor de imágenes. No se debe hardcodear ninguna de estas URLs en componentes o servicios.

Comandos útiles:

```bash
npm test
npm run build
```

Las pruebas unitarias usan Angular CLI con Vitest y están distribuidas junto a componentes, servicios, guardas e interceptores.

## 11. Pasos de Build y Despliegue Continuo (AWS Amplify)

### Build de producción

```bash
ng build --configuration production
```

El build también se ejecuta con `npm run build`. Angular usa producción como configuración por defecto y genera los artefactos en `dist/space-venue-front/browser`. La configuración de producción habilita hash de archivos y presupuestos de tamaño.

### Infraestructura y publicación

El frontend se publica en AWS Amplify Hosting desde la rama `master` del repositorio `Marc0sH/space-venue-front`. La URL pública documentada es:

- **Frontend**: [https://master.d37a6k8i0ni70h.amplifyapp.com](https://master.d37a6k8i0ni70h.amplifyapp.com)
- **API de producción documentada**: [https://d3l047wlzqnbc6.cloudfront.net/api](https://d3l047wlzqnbc6.cloudfront.net/api)

El flujo automático se inicia al recibir cambios en la rama conectada. La configuración del repositorio en [`amplify.yml`](amplify.yml):

1. Instala y usa Node 22.
2. Ejecuta `npm ci`.
3. Ejecuta `npm run build`.
4. Publica `dist/space-venue-front/browser` y cachea `node_modules`.

### Rewrites para navegación SPA

Amplify debe tener una regla de *Rewrites and redirects* que reescriba `/<*>` a `/index.html` con tipo **404-200** (según la configuración documentada). Esto permite que rutas internas como `/espacios/12` entreguen la aplicación Angular al refrescar o al abrirse directamente; luego Angular Router resuelve la vista. No confundir la respuesta **404-200** con un redirect HTTP **404**.

### Configuración de URL de API: verificar antes de publicar

`angular.json` no define reemplazos de environment entre desarrollo y producción, y `amplify.yml` no establece una URL. Por eso, **verificar y configurar el endpoint de API de producción antes de desplegar**; de lo contrario, el bundle publicado podría intentar llamar a un `localhost` en el navegador de cada usuario. `mediaUrl` debe revisarse junto con la configuración del backend.

## 12. Detalles del Equipo de Desarrollo

- Ciro Luciano Feijoo
- Marcos Hoyuelos
- Federico Facundo Huergo
- Lautaro Daniel Perez
