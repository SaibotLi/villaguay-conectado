# VillaguayConectado

## Roadmap de Servicios y lanzamiento local

Revisión del 17 de diciembre de 2026.

La primera versión pública reúne **eventos reales, un directorio gratuito de comercios y accesos rápidos a farmacias de turno y teléfonos útiles**. El recorrido principal es encontrar un lugar, contactarlo o llegar, y saber qué actividades organiza. Se conserva el inicio actual con accesos visibles a Eventos y Servicios, también en la PWA instalada.

## Qué aprendimos de los otros proyectos

| Referencia | Hallazgo | Decisión para VillaguayConectado |
| --- | --- | --- |
| Tu Negocio Villaguay | Guía por rubros, teléfonos municipales, farmacias, carga de CV y publicidad por suscripción. Sus términos distinguen el directorio de la contratación y explican qué datos publica con consentimiento. | Alta gratuita, acceso rápido a información útil, políticas propias y enlace exacto a cada establecimiento. |
| Mi Villaguay | Su directorio anuncia más de 800 comercios. También ofrece reclamo de fichas, mapa filtrable, agenda y secciones de noticias, ofertas y clasificados. Sus páginas de ofertas y clasificados mostraron resultados vacíos en la consulta. | Usar sus rubros y fichas como referencia de cobertura. Priorizar datos confirmados, un buen flujo móvil y moderación. Dejar los módulos nuevos fuera de la navegación hasta tener contenido para ellos. |
| MonitProp y MonitSystems | MonitProp muestra fichas de inmuebles con sus inmobiliarias. MonitSystems reúne sus productos en una web institucional e identifica allí a Mi Villaguay. | Probar alquileres con una inmobiliaria local y preparar una página profesional firmada por Tobías Linares que reúna Cards y VillaguayConectado. |

Un año de copyright, un número telefónico o una sección vacía no permiten determinar fecha de inicio, tamaño del equipo, relación con el municipio, tráfico ni ingresos. El volumen anunciado de fichas sirve para estimar cobertura de rubros. La prueba de lanzamiento será que la gente local encuentre lo que busca y vuelva a usar la app.

## V1 y sprints

| Etapa | Entrega | Criterio de salida |
| --- | --- | --- |
| 0 · Relevamiento y difusión | Preparar Instagram, ficha piloto de Isolina, formulario de relevamiento y una lista de comercios de cuatro rubros. Reunir 3–5 eventos próximos desde fuentes de los organizadores. | Hay datos confirmados, autorización para publicar y una ficha modelo para mostrar en el celular. |
| 1 · Lanzamiento | Directorio en `/servicios` con buscador, rubros y fichas compartibles. Alta y edición administrativa, acceso **Farmacia de turno** en inicio, pantalla **Teléfonos útiles**, enlaces exactos a Maps y primeros eventos vinculados por el admin. | Hay 10–15 fichas confirmadas y 3–5 eventos reales como meta de piloto. Se puede encontrar, llamar o llegar sin cuenta. El buscador, la vista móvil instalada y las rutas profundas funcionan. Los registros ficticios quedan fuera de la agenda pública de lanzamiento. |
| 2 · Gestión y mapa | Reclamo de fichas, gestor de negocio, propuesta de eventos vinculados, métricas de clics y mapa con filtros. Agregar ubicaciones municipales confirmadas, como corralones, Oficina de Empleo y centros de atención. | Un titular puede reclamar una ficha existente y proponer un evento sujeto a moderación. El mapa muestra solo puntos con ubicación comprobada y conserva una vista en lista. |
| 3 · Alquileres y promoción | Contactar inmobiliarias desde el sprint 0 y abrir piloto con una o dos que confirmen disponibilidad y se comprometan a informar bajas. Probar logo, destacados de comercios y promoción de eventos con registro de vigencia. | Las propiedades muestran fecha de verificación y contacto de la inmobiliaria. Las promociones tienen etiqueta visible, vencimiento y un informe de clics. |
| 4 · Empleo local | Publicar avisos moderados, con fuente, empleador, fecha y enlace o contacto de postulación. Evaluar perfiles y CV privados cuando haya negocios usando la sección. | Se pueden corregir, denunciar y vencer avisos. Las postulaciones con CV, si se habilitan, tienen acceso restringido, consentimiento, plazo de retención y retiro de datos. |
| 5 · Expansión | Ofertas de supermercado, noticias, asistente de navegación y clasificados generales. | Ofertas cuenta con comercios que actualizan datos, unidad comparable, fechas y fuente. Noticias tiene un responsable editorial. El asistente enlaza contenido vigente y los clasificados cuentan con moderación. |

En Alquileres, empezar con una página de lista. Cada aviso tendrá zona, tipo, ambientes, precio y gastos si están informados, contacto profesional, fecha de confirmación y estado. Mostrar dirección exacta y fotos solo cuando la inmobiliaria autorice su uso. Retirar de la vista pública las propiedades vencidas, reservadas o alquiladas. La logística de compra, venta entre particulares y catálogo inmobiliario completo queda para Clasificados.

La página profesional puede salir en paralelo como una landing breve con nombre, Cards, VillaguayConectado y correo de contacto. Instagram puede empezar con tres publicaciones concretas sobre cómo usar la agenda, cómo sumar un comercio y una ficha real. Para acercarse al municipio, llevar una demostración con datos confirmados y abrir la conversación por una fuente regular de actividades.

## Incorporación de comercios y datos

1. Partir del [catálogo de Servicios](servicios-villaguay.csv) y de las [fichas pendientes de revisión](servicios-por-revisar.csv). El catálogo reúne 539 fichas, incluida Isolina, con IDs numéricos propios. Se excluyeron 100 registros por ubicación ajena o pertenencia a la plataforma de origen. Otras 246 fichas esperan confirmación de localidad o domicilio. Las búsquedas de Maps se generan a partir de nombre y dirección. Isolina tiene un enlace de ubicación por coordenadas. Mantener los IDs al editar o incorporar nuevas fichas y verificar una muestra de direcciones antes de la primera publicación. Las fichas importadas quedan sin titular vinculado.
2. Empezar con Isolina y comercios de deporte, belleza, gastronomía y panadería. En cada visita, mostrar la ficha modelo y confirmar nombre, rubro, qué ofrecen, domicilio o zona, horarios, contacto público y fuente. Agregar WhatsApp, Instagram, carta y enlaces de Maps y reseñas cuando estén disponibles.
3. Guardar confirmación del titular, fecha, canal de correcciones y procedencia de los datos. Usar solo imágenes autorizadas. Una ficha sin foto ni logo propio mostrará el isotipo de VillaguayConectado como imagen genérica.
4. Cargar un borrador, controlar duplicados por nombre y dirección, revisar campos y compartir vista previa con el titular. Publicar después de validar el contenido. Para ampliar el catálogo, un importador CSV debería admitir vista previa, validación, detección de duplicados y reimportación sin crear copias.
5. Si el negocio quiere una cuenta, se registra o entra con Google y vos vinculás su usuario al comercio que ya existe. Si solo quiere figurar, el admin mantiene la ficha. Ofrecer un canal visible para corregir o retirar datos.

> Hola, soy Tobías. Estoy sumando comercios de Villaguay a una guía gratuita que también tiene agenda de eventos. Te puedo preparar una ficha con tus horarios, lo que ofrecés, tu WhatsApp y cómo llegar. Primero te la muestro para que confirmes los datos. Si después querés gestionar la ficha o difundir un evento, te vinculo una cuenta.

## Farmacias, teléfonos y mapa

- **Farmacia de turno en V1.** Mostrar en inicio un acceso directo a [Farmacias de Turno Villaguay](https://farmaciasdeturnovillaguay.com/). La web consultada ya presenta la farmacia del día y próximas fechas. Confirmar quién mantiene el calendario antes de describirla como fuente oficial.
- **Farmacia en portada con datos propios.** Priorizar un calendario compartido, feed autorizado o planilla que entregue el responsable. Guardar inicio, fin, zona `America/Argentina/Buenos_Aires`, farmacia, fuente y última confirmación. Usar el intervalo que comunique la fuente, incluso si atraviesa medianoche. Con datos ausentes, vencidos o sin conexión, mostrar el enlace de consulta y evitar presentar el último turno guardado como vigente. Una importación mensual autorizada puede ser un paso intermedio si incluye revisión de cambios y suplencias. Antes de programar un recordatorio, definir quién entrega el calendario y cuándo.
- **Teléfonos útiles desde V1.** Mostrar emergencias en un bloque visible y contactos de dependencias municipales en una lista con nombre, función y botón de llamada. Verificar número, servicio y vigencia con el municipio o la institución antes de publicar. El portal municipal y Tu Negocio Villaguay muestran números distintos para Defensa Civil, por lo que ese registro requiere confirmación. Agregar domicilio y enlace exacto de cada dependencia cuando estén comprobados.
- **Mapa en sprint 2.** Cada ficha puede tener enlace de Maps desde V1 y conservar coordenadas verificadas para el mapa propio. Primera versión del mapa con categorías básicas, puntos confirmados y ficha abreviada al tocarlos. Separar enlace de indicaciones y enlace oficial de reseñas, ya que cumplen acciones distintas.

## Modelo técnico y costos

El primer directorio funciona con un JSON público que se carga al entrar a Servicios. Para actualizarlo, editar el CSV de trabajo y ejecutar `./scripts/update-services-catalog.ps1`. Los teléfonos del relevamiento se conservan en el CSV mientras se verifican y se omiten del JSON público. El panel de edición en Firestore y la relación con eventos corresponden a la siguiente implementación.

| Datos o componente | Diseño propuesto |
| --- | --- |
| Fichas | `businesses/{id}` con ID estable, slug único, rubro, ofertas, contacto público, horarios, dirección, enlaces, imagen opcional y estado. Procedencia interna y contacto del responsable en documentos privados. |
| Cuentas | Membresía por negocio y UID. El admin concede o revoca acceso después de confirmar titularidad. Una ficha puede existir sin miembros. Las reglas aplican permisos sobre el negocio concreto. |
| Eventos | `businessId` opcional. Preservar ubicación y hora propias del evento. La ficha muestra ocurrencias próximas según la lógica existente. El admin puede vincular un comercio con o sin cuenta. Los datos anteriores siguen funcionando con el campo ausente. |
| Contactos y turnos | Colecciones de contactos institucionales y turnos con fuente, fecha de validación, coordenadas opcionales y estado. El panel permite corrección, vista previa y retiro. |
| Promociones y métricas | Registro privado de tipo, destino, fecha de inicio y fin. Mostrar únicamente promociones activas y etiquetadas. Medir vistas y clics de WhatsApp, indicaciones, carta y reseñas. Un clic en el enlace de Google mide una apertura, independientemente de si se publica una reseña. |
| Frontend y PWA | React Router, formularios y componentes actuales, CSS Modules, tokens e iconos del proyecto. Probar menú móvil, navegación por teclado, enlaces profundos y comportamiento del service worker al actualizar. |

El repositorio actual de VillaguayConectado usa Firebase Auth y Firestore, y su código de carga de flyers apunta al Worker de Cloudflare. El tier de Supabase corresponde a Cards según la arquitectura actual. Propuesta para V1: conservar esas bases, servir un único isotipo desde los recursos estáticos y usar listados paginados y consultas acotadas. En Firestore se cobran lecturas además de almacenamiento. Una pantalla que leyera 800 documentos en cada visita agotaría 50.000 lecturas con unas 63 visitas, incluso con todas las fichas en texto. Para el piloto, medir el consumo real antes de elegir buscador externo o cambiar de plan.

Consolidar la base de Eventos antes de incorporar Servicios. La revisión encontró cambios locales pendientes en recurrencias, agenda y estilos. En el trabajo de implementación, confirmar el contenido de cada commit, validar `npm run lint`, `npm run build` y probar la PWA y reglas de acceso. Hacer commits pequeños directo a `main` como se acordó.

## Precios piloto y términos propios

| Oferta | Propuesta del piloto |
| --- | --- |
| Ficha básica | Gratis y sin cuenta obligatoria. Incluye datos públicos, mapa, contacto y enlace a la carta si existe. |
| Logo propio | $5.000 ARS. Propuesta de pago único por preparar y subir el logo, a validar en las visitas. |
| Comercio destacado | $5.000 ARS adicionales como precio de prueba. Definir duración antes de ofrecerlo. $8.000 ARS mensuales queda como hipótesis a evaluar cuando haya tráfico medible. |
| Evento promocionado | Flyer y publicación normal gratuitos. $5.000 ARS como prueba de promoción para una fecha o período definidos. |
| Google y Cards | La asistencia para configurar el Perfil de Negocio puede probarse por $15.000 ARS por única vez. Google ofrece el perfil gratis y el dueño conserva el control. Cards se cotiza aparte y su carta puede enlazarse desde la ficha. |

Redactar términos propios con estos temas: rol del directorio y de los organizadores, autorización sobre datos e imágenes, exactitud y correcciones, moderación y retiro, promociones identificadas y sus condiciones, responsable de datos y canal para ejercer derechos. Para empleo, las primeras ofertas pueden derivar al canal del empleador. Los CV requieren un flujo privado con finalidad, destinatarios, consentimiento y eliminación. Un tablón público de PDF expondría datos de contacto personales y dificultaría su retiro efectivo.

## Fuentes consultadas

- [Directorio de Mi Villaguay](https://mivillaguay.com/Servicios) · [Agenda](https://mivillaguay.com/Eventos) · [Mapa](https://mivillaguay.com/Mapa) · [Ofertas](https://mivillaguay.com/Ofertas) · [Clasificados](https://mivillaguay.com/Clasificados)
- [Tu Negocio Villaguay](https://www.tunegociovillaguay.com.ar/) · [Términos](https://www.tunegociovillaguay.com.ar/t%C3%A9rminos-y-condiciones) · [Municipales](https://www.tunegociovillaguay.com.ar/municipales) · [Carga de CV](https://www.tunegociovillaguay.com.ar/cargamos-tu-curriculum-gratis-aqui)
- [MonitProp](https://monitprop.com/) · [MonitSystems](https://monitsystems.com/)
- [Municipalidad de Villaguay](https://www.villaguay.gob.ar/contacto/) · [Farmacias de Turno Villaguay](https://farmaciasdeturnovillaguay.com/)
- [Facturación de Firestore](https://firebase.google.com/docs/firestore/pricing?hl=es) · [Políticas de terceros de Perfil de Negocio de Google](https://support.google.com/business/answer/7353941) · [AAIP y derechos sobre datos personales](https://www.argentina.gob.ar/aaip/datospersonales/derechos)


## Noticias con varias fuentes

- Primera tanda: Infor Villaguay y Diario Villaguay por RSS, y AP Noticias desde su portada pública. Los RSS publican solo con señales locales claras y sin términos sensibles. AP Noticias entra a revisión porque se lee el listado HTML.
- Una ejecución del cron procesa toda la tanda. El panel muestra fecha y resultados por medio. `/api/import-news?dryRun=1` con `Authorization: Bearer $CRON_SECRET` permite previsualizar la tanda y detectar URL ya registradas sin escribir.
- Publicar las reglas de Firestore, comprobar la simulación en Vercel y habilitar `allowWrites` en `news_import_config/infor-villaguay` para activar los tres medios con la identidad técnica existente.
- Imágenes: conservar las fotos opcionales provistas por RSS y permitidas por su origen, sin copiar archivos al almacenamiento. Evaluar Cloudflare para miniaturas autorizadas si las mediciones de rendimiento o disponibilidad lo justifican.
- Siguiente mejora: evaluar El Pueblo y Noticias y Hechos por frescura y estabilidad, y agrupar coberturas del mismo hecho entre medios.
