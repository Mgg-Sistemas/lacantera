# Manual de usuario — La Cantera

**Sistema de control interno · Minería Internacional TS, C.A.**

**Versión 1.6 · 6 de octubre de 2026**

---

## Cómo leer este manual

Está escrito para quien trabaja con el sistema todos los días. No hace falta saber de computación para seguirlo.

Cada capítulo corresponde a un módulo y sigue siempre el mismo orden: para qué sirve, quién puede entrar, qué se ve en cada pantalla, cómo se hace cada tarea paso a paso, y una tabla final con los mensajes que puede mostrar el sistema y qué hacer ante cada uno.

Tres convenciones que se repiten en todo el documento:

- Lo que aparece **en negrita** es texto que va a ver escrito en la pantalla: un botón, el nombre de un campo, el título de una columna.
- Lo que aparece «entre comillas angulares» es un mensaje que muestra el sistema, copiado tal cual.
- Las rutas se escriben como se recorre el menú: **Operación › Inventario › Almacenes y talleres**.

**Este manual describe el sistema tal como funciona hoy.** El capítulo 15 reúne lo que el sistema no hace, para que nadie planifique su trabajo contando con ello.

**Si algo no coincide con lo que ve en la pantalla, mande la pantalla.**

### El orden de los capítulos

**El orden es el del camino del material:** primero se extrae, luego se almacena, después sale por el portón, y por último se administra lo que eso genera. Describe cómo funciona la cantera, no lo que muestra el menú, y por eso no cambia cuando cambia el menú.

También tienen capítulo, en su sitio, las pantallas que hoy no están en el menú: el módulo **Despachos** entero y tres pantallas de **Explotación** —**Frentes y bancos**, **Voladuras** y **Producción por turno**—, contadas en 1.5. Cada capítulo lo dice al principio, y el índice lleva una columna que se lee de un vistazo.

---

## Índice

| | Capítulo | ¿Está en el menú? |
| --- | --- | --- |
| 1 | Qué es este sistema y qué no es | — |
| 2 | Cómo entrar | Sí |
| 3 | Cómo moverse por el sistema | Sí |
| 4 | El panel | Sí |
| 5 | Tasas de cambio | Sí |
| 6 | Explotación | En parte: **Frentes y bancos**, **Voladuras** y **Producción por turno** están escondidas |
| 7 | Inventario | Sí |
| 8 | Despachos | No: el módulo entero está escondido |
| 9 | Compras | Sí |
| 10 | Ventas | Sí |
| 11 | Nómina | Sí |
| 12 | Tesorería | Sí |
| 13 | Configuración | Sí |
| 14 | Las reglas que el sistema impone | — |
| 15 | Lo que el sistema no hace, y dónde tener cuidado | — |
| 16 | Preguntas frecuentes | — |
| 17 | A quién acudir | — |
| 18 | Asignaciones | Sí |
| 19 | Maquinaria | Sí |
| 20 | Combustible | Sí |
| 21 | Facturación | Sí |
| 22 | Control de despacho | Sí |
| 23 | Control de asistencia | Sí |
| 24 | Contactos | Sí |
| 25 | Alimentación | Sí |
| 26 | Salidas y traslados | Sí |
| 27 | Gastos | Sí |

**Que un módulo esté en el menú no quiere decir que lo vea todo el mundo.** A cada persona le sale solo lo que su permiso alcanza (3.1).

**Los capítulos 18 a 27 van al final**, y no intercalados donde les tocaría: meterlos en medio correría diez números debajo de quien tiene el manual impreso, y rompería las remisiones repartidas por todo el documento. El **Organigrama** tiene apartado propio, el 11.13.

---

## 1. Qué es este sistema y qué no es

Es el sistema de **control interno** de la cantera. Sirve para saber, en cualquier momento y sin depender de la memoria de nadie:

- Cuánta piedra se produjo, en qué turno y de qué frente salió.
- Cuánto material hay en cada patio y en cada almacén.
- Qué cruzó el portón, con qué peso y con qué papeles.
- Qué se compró, quién lo pidió y quién lo aprobó.
- Cuánto se le debe a los proveedores y cuánto deben los clientes.
- Qué se le paga a cada trabajador y por qué concepto.

**No es un sistema de contabilidad.** No sustituye al contador, no emite los libros fiscales y no presenta declaraciones. Lo que hace es que cada cifra tenga un documento detrás, y que ese documento diga quién lo registró, cuándo y con qué explicación.

### 1.1 La idea que hay que entender antes de empezar

El sistema está hecho para que ciertas cosas **no** se puedan hacer.

No se puede borrar un movimiento de inventario. No se puede editar una nómina ya pagada. No se puede sacar material que no está. No se puede despachar mineral sin guía. No se puede cambiar el saldo de una cuenta a mano.

Cuando el sistema lo detiene, en la enorme mayoría de los casos es a propósito. La restricción no está para complicarle el trabajo: está para que dentro de seis meses, cuando alguien pregunte por qué faltaban cuarenta toneladas o por qué se le pagó de más a un trabajador, la respuesta esté escrita y no dependa de que alguien se acuerde.

El capítulo 14 reúne esas reglas y explica el motivo de cada una. Vale la pena leerlo antes que los capítulos de los módulos.

### 1.2 Cómo se organiza el trabajo

El sistema no reparte el trabajo por persona sino por **módulo**, y a cada usuario se le habilitan los módulos que necesita.

Los módulos son quince. La última columna dice cuáles se ofrecen hoy en el menú lateral y cuáles están en obra; el apartado 1.5 explica qué significa eso exactamente.

| Módulo | De qué se ocupa | Hoy |
| --- | --- | --- |
| **Panel** | La pantalla de inicio: qué hay que atender hoy | En el menú |
| **Explotación** | El acarreo de los camiones, las plantas y rutas, y las salidas de planta; también los frentes y bancos, las voladuras y el parte de cada turno | En el menú, salvo frentes, voladuras y el parte de turno, que están en obra |
| **Maquinaria** | Los equipos de la cantera, su horómetro y lo que ha pasado por el taller | En el menú |
| **Combustible** | El gasoil y la gasolina que se despachan a cada máquina | En el menú |
| **Inventario** | Lo que hay en cada patio y almacén, y todo lo que entra y sale | En el menú |
| **Asignaciones** | Lo que se le entrega a una persona y hay que recuperar, y lo que se pierde o se daña | En el menú |
| **Despachos** | El pesaje en la romana y las guías de movilización | En obra |
| **Compras** | Pedir, cotizar, aprobar, recibir, facturar y **pagar** lo que la empresa compra | En el menú |
| **Ventas** | Clientes, precios, cotizaciones, notas de entrega y facturas | En el menú |
| **Nómina** | Personal, novedades, cálculo, recibos, pagos, prestaciones sociales y el organigrama | En el menú |
| **Tesorería** | Bancos y cajas, el libro de tesorería, los reportes y el Libro Mayor | En el menú |
| **Tasas de cambio** | Las tasas del día, que valorizan todo lo que se registre | En el menú |
| **Configuración** | Datos de la empresa, documentos legales y auditoría | En el menú |
| **Usuarios y roles** | Quién entra al sistema y a qué llega cada quien | En el menú |
| **Respaldo de la base** | La copia completa de los datos, para guardarla fuera | En el menú |

**Usuarios y roles** y **Respaldo de la base** cuelgan de Configuración en el menú, pero son módulos aparte a la hora de repartir permisos: quien mantiene el catálogo de artículos no tiene por qué poder crear cuentas ni llevarse la base entera en un archivo. El capítulo 13 lo explica.

El **Organigrama** no es un módulo propio: se reparte con el permiso de Nómina, porque quien lleva el personal es quien sabe de quién depende quién.

El **Manual de usuario** aparece siempre al final del menú y **no es un módulo**: no se reparte por permisos y no figura en la tabla. Quien acaba de entrar y todavía no tiene nada asignado lo ve igual, y es a propósito — es lo único que tiene mientras espera que administración le reparta lo demás. No contiene ningún dato de la empresa: solo explica cómo se usa el sistema.

**Tesorería** tiene cinco pantallas: Tablero, Bancos y cajas, Reportes, Libro Mayor y Libro de tesorería. **Pagos por hacer** cuelga de **Compras**, que es donde se usa. El capítulo 12 las cuenta.

### 1.3 Por dónde entra y por dónde sale el material

Conviene tener este recorrido en la cabeza antes de leer los capítulos, porque explica por qué el sistema pide lo que pide en cada paso:

1. Se registra el **frente** donde se trabaja.
2. Se registra la **voladura**, contra ese frente.
3. Al cierre del turno se carga el **parte de producción**, que escribe la entrada del material al patio.
4. El material se guarda, se traslada entre patios y se cuenta, en **Inventario**.
5. Cuando se vende, el despacho se pide y **otra persona lo aprueba**. En ese momento nace la **nota de entrega** y **el patio se descuenta**.
6. El camión se pesa en la **romana** y sale con esa nota. Si hay **guía de movilización** vigente, se le engancha.
7. Se **factura** y se **cobra**. Facturar es opcional: la nota de entrega vale por sí sola (10).

**El parte de producción no es la única entrada al patio.** **Registrar entrada**, en Inventario › Inventario › Existencias, admite también los productos de cantera (6.6).

**El frente, la voladura y el parte de turno no están hoy en el menú** (1.5).

### 1.4 Bolívares y dólares

La empresa cobra y paga en las dos monedas, y el sistema está hecho para eso.

Cada documento se emite en la moneda en que se pactó la operación, y **guarda para siempre la tasa de cambio del día en que se emitió**. Si mañana la tasa cambia, ese documento no cambia. La tasa usada forma parte del hecho, igual que la fecha o el monto: no es un dato que se actualice.

Por eso la tasa del día está siempre visible en la parte de arriba de la pantalla, y por eso importa que esté correcta antes de empezar a registrar. El capítulo 5 lo explica.

### 1.5 Lo que hoy se ofrece, y lo que está en obra

Esto es lo primero que hay que saber antes de buscar una pantalla: qué ofrece hoy el menú, y qué cuenta este manual que no está en él.

**Hoy el menú lateral ofrece esto**, en tres secciones y con el **Panel** arriba del todo:

- **Operación:** Explotación · Maquinaria · Inventario · Salidas y traslados · Combustible · Asignaciones
- **Administración:** Compras · Ventas · Control de asistencia · Alimentación · Facturación · Nómina · Organigrama · Tesorería
- **Sistema:** Tasas de cambio · Configuración · Manual de usuario

Cada persona ve solo los módulos sobre los que tiene permiso (3.1), así que su menú puede ser más corto que esta lista. Si tiene un manual impreso de otra fecha, esta lista es la que manda.

**Hoy quedan fuera del menú un módulo entero y tres pantallas de otro:**

- **Despachos**, entero: **Tablero**, **Tickets de romana** y **Guías de movilización**.
- De **Explotación**: **Frentes y bancos**, **Voladuras** y **Producción por turno**.

Ahora la parte que hay que entender bien, porque no es lo que parece:

**Lo que está fuera del menú no está borrado ni cerrado.** Sus pantallas existen y sus direcciones responden; lo que pasa es que no se ofrecen desde el menú, y la barra buscadora tampoco las ofrece.

Y para que nadie tropiece con una pantalla a medio afinar sin saberlo, **quien llegue a una de esas direcciones —escribiéndola a mano, por un enlace que le pasaron o porque quedó en el historial del navegador— se encuentra primero un cartel de obra**:

> **En construcción.** *Esta parte del sistema todavía se está trabajando y no forma parte de lo que hoy está en uso. Lo que se haga aquí puede perderse o no cuadrar con el resto.* Y debajo, en letra más pequeña: *Esta pantalla está en obra.* El botón es **Volver al panel**.

**El cartel se le pone a todo el mundo, incluida la administración.** Quien tiene el rol de administrador ve además, en letra pequeña y en tono menor, un enlace **Entrar de todos modos**, que deja pasar el cartel. **Vale mientras la pestaña esté abierta y se olvida al cerrarla**, así que nadie se deja esa puerta abierta sin darse cuenta.

**No es un problema de permisos.** Un candado —**Ventas no está a su alcance**— significa que a su rol no le abrieron ese módulo, y se resuelve pidiéndoselo a la administración. El cartel de obra significa otra cosa: que esa parte todavía no está entregada, y pedir el permiso no lo cambia. Si una dirección está a la vez escondida y fuera de su permiso, sale el cartel de obra.

**Este manual cuenta también lo que está fuera del menú**, en el capítulo de su módulo. Cada capítulo afectado lo dice al principio.

**El manual sí está en el menú**, al final, en **Sistema**, con un icono de libro. Y es la única entrada que no comprueba permisos: quien acaba de entrar y todavía no tiene ningún módulo asignado la ve igual. Es lo único que tiene mientras espera que la administración le reparta lo demás.

#### La pantalla que se abre sin entrar

Hay una sola, y conviene conocerla porque no se parece a nada más del sistema: **la página que abre el QR del carnet**.

Su dirección es **/v** seguida del código del carnet, y **no pide usuario ni clave**. Es deliberado: quien la abre es un vigilante en un portón o un fiscal en la carretera, con el plástico en una mano y el teléfono en la otra, y no tiene cuenta en el sistema ni la va a tener. Tampoco da el cartel de obra, y se ve igual con sesión abierta y sin ella.

Enseña si el carnet vale, la foto y los datos de la persona que hacen falta en un portón o en un accidente. **No enseña el sueldo, ni la cuenta bancaria, ni las incidencias.** Está contada entera en 11.4.

Escribiendo **/v** a secas, sin código, se abre la misma página con un campo para teclearlo a mano: es lo que se usa cuando el plástico está rayado y el QR no lee.

---

## 2. Cómo entrar

El sistema no es anónimo. Cada movimiento de inventario, cada compra y cada pago quedan escritos con el nombre de la persona que los registró, y esa persona es la que entró con su usuario y su clave. De ahí sale la única regla que hay que entender antes de nada:

**La clave es de una sola persona.** Si dos personas usan el mismo usuario, lo que se registre con él no identifica a ninguna de las dos, y el rastro que hace útil al sistema deja de valer. Por eso, en cuanto la administración entrega una clave, el sistema obliga a cambiarla antes de dejar trabajar.

### 2.1 La portada

Es la puerta de la calle. Se ve al abrir la dirección del sistema, con sesión y sin ella, y también es donde cae cualquier dirección equivocada que se escriba.

**No muestra ningún dato de la operación.** Es una presentación de la empresa —la actividad, lo que sale del patio, las fotos del frente— que termina en el botón **Entrar al sistema**. Debajo quedan la razón social, el **RIF** y el aviso **El acceso lo asigna la administración de la empresa.**

Dos cosas de esta pantalla que conviene saber. La primera: **con la sesión ya abierta, la portada se sigue viendo**; no devuelve al panel. Es intencional. La segunda: es la única pantalla del sistema que no cambia con el tema claro u oscuro.

El botón **Entrar al sistema** lleva a la pantalla de entrar.

### 2.2 La pantalla de entrar

Es donde el sistema comprueba quién entra y abre la sesión de trabajo. Con la sesión ya abierta, esta pantalla no se ve: lleva directo al panel.

Su título es **Entrar al sistema**. Si algo falla, aparece una caja roja encima del formulario con el motivo.

#### Los datos que se piden

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Usuario** | Sí | Se escribe en minúscula. Es el único campo de texto del sistema que **no** se convierte a mayúsculas, porque subirlo dejaría a todo el mundo fuera. Aparece con el ejemplo **su.usuario** |
| **Clave** | Sí | Se ve por puntos. Tiene un botón de ojo para mostrarla y ocultarla |
| **Mantener sesión abierta** | No | Casilla, viene desmarcada |

#### Entrar con usuario y clave

1. Escriba el **Usuario**.
2. Escriba la **Clave**.
3. Pulse **Entrar**. Mientras comprueba, el botón dice **Entrando…** y no se puede volver a pulsar.
4. Si todo va bien, entra directo al panel.

Al pie queda siempre el aviso **El acceso lo asigna la administración de la empresa. Si no tienes credenciales, escribe a sistemas.**

**El sistema no dice si el error fue el usuario o la clave.** Ante los dos casos responde «Usuario o clave incorrectos.» Es a propósito: si lo dijera, cualquiera podría averiguar qué usuarios existen probando nombres.

Si se deja un campo en blanco y se pulsa **Entrar**, quien avisa es el navegador con su propio texto, no el sistema.

#### Dos cosas de esta pantalla que hoy no funcionan

Conviene decirlas claro, porque están a la vista y parece que hacen algo:

- **La casilla Mantener sesión abierta no cambia nada.** Marcarla o dejarla en blanco da el mismo resultado: la sesión se guarda igual en ese aparato. Está en pantalla, pero nadie la lee.
- **El enlace Olvidé mi contraseña no lleva a ninguna parte.** No hay recuperación por cuenta propia. Quien olvide la clave se la pide a la administración; entrará con la que le den y el sistema le pedirá cambiarla enseguida.

### 2.3 Entrar con la huella

Sirve para entrar poniendo el dedo en lugar de teclear la clave. Se activa **en un equipo concreto**, y hay que activarla otra vez en cada aparato: activarla en la oficina no la activa en el teléfono.

#### Cómo se registra

Se hace desde **Mi cuenta**, en la tarjeta **Entrar con la huella**, cuyo subtítulo lo resume: **Se activa por equipo. En el teléfono hay que activarla aparte.**

1. Entre al sistema con su usuario y su clave.
2. Abra el menú del usuario, arriba a la derecha, y pulse **Mi cuenta**.
3. Baje a la tarjeta **Entrar con la huella** y pulse **Activar la huella**.
4. El botón pasa a **Esperando el dedo…** y se abre el diálogo del propio equipo pidiendo la huella, la cara o el PIN. Hay un minuto para responder.
5. Al reconocer a la persona, la tarjeta avisa en verde de que en ese equipo ya se puede entrar con la huella.

Si el equipo no tiene lector, **la tarjeta no muestra ningún botón** y lo dice: **Este equipo o este navegador no admite la huella.** Mientras el sistema averigua si hay lector, la tarjeta directamente no aparece.

Cuando aún no está activada y el equipo sí tiene lector, la tarjeta explica qué se guarda: **Su huella no sale del aparato**, y lo que queda guardado es el pase de sesión cifrado, que necesita el dedo para abrirse.

Una vez activada, dice **Activada en este equipo.** Si el pase guardado es de otra persona, lo indica con su nombre. Y debajo queda el aviso que más importa: **perdido el equipo, hay que cambiar la clave** — eso la desactiva ahí y en cualquier otro aparato donde se haya puesto.

Para quitarla, se pulsa **Quitar de este equipo**.

#### Cómo se usa

1. Al abrir la pantalla de entrar, si la huella está activada en ese equipo, debajo del botón **Entrar** aparece un separador con la letra **o** y el botón **Entrar con la huella de** seguido del nombre de usuario. Si no se guardó el nombre, dice solo **Entrar con la huella**.
2. Se pulsa. El botón pasa a **Esperando el dedo…**
3. Se pone el dedo cuando el equipo lo pide. Si lo reconoce, entra directo al panel.

Si se cancela el diálogo del dedo, **no aparece ningún error**: cancelar no es equivocarse.

La huella no sustituye a la clave, es un camino aparte. Si falla, el acceso con usuario y clave sigue justo encima, intacto.

#### Lo que conviene entender de la huella

- **La huella nunca sale del aparato.** El sistema no la ve ni la guarda en ningún sitio: no hay nada que robar. Lo que se guarda en el equipo es el pase de sesión, cifrado, y hace falta el dedo para abrirlo.
- **Se mantiene sola.** El pase se renueva en silencio mientras se usa el sistema, así que mañana sigue funcionando sin volver a activarla.
- **Es un cierre serio de la puerta, no un búnker.** Quien tenga el equipo desbloqueado y el dedo entra. Se trata como se trata la llave de la oficina.
- **Cerrar sesión no quita la huella** de ese equipo. Solo la quitan **Quitar de este equipo** o un cambio de clave.
- **Perdido el equipo o el teléfono, se cambia la clave desde cualquier otro sitio.** Eso cierra las demás sesiones y deja sin valor el pase guardado en el aparato perdido. Es la única forma de desactivar la huella a distancia.
- Quitar la huella aquí no borra la llave de acceso que Windows o el teléfono guardaron por su cuenta; eso se hace en los ajustes del propio equipo. Pero sin el pase cifrado ya no sirve para entrar.

### 2.4 El primer ingreso: ponerle su propia clave

La primera vez, el sistema no deja pasar a ninguna pantalla hasta que se cambie la clave. Ocupa la pantalla entera, sin menú y sin barra superior:

- Título **Póngale su propia clave**.
- El texto **Hola,** con el nombre, y después: **La clave con la que acaba de entrar se la dio la administración, así que la saben dos personas. Elija una que sepa solo usted para seguir.**
- El formulario de clave, con el botón rotulado **Guardar y entrar**.

Aparece en tres casos: al crear el usuario, cuando la administración repone la clave, y a todo el mundo la vez que se implantó esta regla.

**No se puede posponer.** No hay botón de «más tarde» ni de cerrar, y como no hay barra superior tampoco hay **Cerrar sesión**: se sale cambiando la clave o cerrando el navegador. La razón es la del principio del capítulo: mientras la clave siga siendo la que dio la administración, la saben dos personas, y lo que se registre con ella no prueba quién fue.

Aunque se llegue obligado, **el sistema sigue pidiendo la clave actual**. Es para que alguien que se encuentre una sesión abierta no pueda quedarse con la cuenta cambiándole la clave.

Los campos y los avisos de este formulario son los mismos de **Mi cuenta**; están en el apartado 3.7.

### 2.5 Desde el teléfono

El sistema se usa igual desde el teléfono, con tres diferencias que conviene conocer para no buscar lo que no está:

- El menú lateral no está fijo: se abre como un cajón por encima de la pantalla, con el botón **☰** de la barra superior, y se cierra con la **X** o pulsando fuera. Mientras está abierto, la página del fondo no se mueve.
- **Contraer el menú solo existe en pantallas grandes.** En el teléfono no hace falta: el menú ya está escondido.
- El indicador de la tasa y el nombre completo no caben y no se muestran; el círculo con las iniciales sí.

La huella suele funcionar mejor en el teléfono que en un equipo de oficina, pero **hay que activarla ahí también**, entrando primero con la clave.

### 2.6 Cuando no se puede entrar

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Usuario o clave incorrectos.» | El usuario no existe o la clave está mal. El sistema no distingue cuál de los dos, para que nadie averigüe qué usuarios existen | Revise el usuario y vuelva a escribir la clave. Si sigue, pida a la administración que la reponga |
| «El usuario solo admite letras, números, punto, guion y guion bajo.» | El nombre escrito lleva espacios, tildes u otros signos | Escríbalo tal como lo entregó la administración |
| «No se pudo entrar.» | Falló el acceso y no vino ninguna explicación | Reintente. Si se repite, avise a sistemas |
| «No se pudo entrar: …» seguido de un detalle | Falló algo fuera de su control | Reintente. Si se repite, pase el detalle a sistemas |
| «Su sesión guardada caducó. Entre con su clave y vuelva a activar la huella.» | El pase guardado en ese equipo dejó de valer | Entre con la clave y active la huella otra vez en **Mi cuenta** |
| «No se reconoció la huella.» | El lector no identificó el dedo | Vuelva a intentarlo o entre con la clave |
| «La huella no está activada en este equipo.» | No hay pase guardado aquí | Entre con la clave y actívela en **Mi cuenta** |
| «Se perdió la llave de este equipo. Entre con su clave.» | El equipo ya no tiene con qué abrir el pase guardado | Entre con la clave y vuelva a activar la huella |
| «No se pudo abrir la sesión.» | El pase se abrió pero la sesión no llegó a crearse | Entre con la clave |
| «Este equipo o este navegador no admite la huella.» | Ese aparato no puede usar la huella | Entre con la clave. En el teléfono suele funcionar |
| «No hay una sesión abierta que guardar. Vuelva a entrar.» | Se intentó activar la huella sin sesión válida | Vuelva a entrar y actívela |
| «No se registró la huella.» | El registro no llegó a completarse | Repita **Activar la huella** |
| «Este navegador no deja guardar la llave de cifrado.» / «No se pudo abrir el almacén de llaves.» | Ese navegador no puede guardar el pase | Entre con la clave, o use el sistema desde otro navegador |
| **El sistema no pudo arrancar** en una pantalla blanca sin diseño | El sistema no llegó a cargar | Recargue. Si se repite, pase a sistemas el detalle que aparece debajo del título |

---

## 3. Cómo moverse por el sistema

Dentro, todas las pantallas comparten el mismo marco: el menú a la izquierda, la barra superior arriba y el contenido en el medio. Al cambiar de pantalla, el menú y la barra se quedan quietos y solo el centro muestra **Cargando…**

### 3.1 El menú lateral

Está organizado en tres secciones —**Operación**, **Administración** y **Sistema**— y, dentro de ellas, en módulos. Los que tienen varias pantallas se despliegan; los que tienen una sola son un enlace directo.

Arriba del todo, sin rótulo de sección, está **Panel**, que lleva a la pantalla de inicio.

Esto es todo lo que ofrece el menú hoy. Cada persona ve solo la parte sobre la que tiene permiso, así que el suyo puede ser más corto.

**Operación**

| Módulo | Pantallas |
| --- | --- |
| **Explotación** | **Tablero**, **Acarreos internos**, **Plantas y rutas**, **Salidas de planta** |
| **Maquinaria** | **Equipos**, **Historial de taller** |
| **Inventario** | **Inventario**, **Almacenes y talleres**, **Solicitudes de pedido** |
| **Salidas y traslados** | Enlace directo |
| **Combustible** | Enlace directo |
| **Asignaciones** | **Bienes asignados**, **Dotación por cargo**, **Incidencias** |

**Administración**

| Módulo | Pantallas |
| --- | --- |
| **Centro de costo** | **Desactivado desde el 12/11/2026, hasta nuevo aviso.** Ya no sale en el menú y su dirección lleva al Panel. Lo que tenía (la caja de septiembre, los viajes aceptados y los gastos anotados) sigue guardado, sin borrar. |
| **Compras** | **Tablero**, **Compra directa**, **Historial de directas**, **Proveedores**, **Recepciones**, **Pagos por hacer**, **Gasto por unidad** |
| **Ventas** | **Tablero**, **Clientes**, **Lista de precios**, **Cotizaciones** |
| **Control de despacho** | **Desactivado desde el 12/11/2026, hasta nuevo aviso.** Ya no sale en el menú y su dirección lleva al Panel. |
| **Control de asistencia** | Enlace directo |
| **Contactos** | **Desactivado desde el 12/11/2026, hasta nuevo aviso.** Ya no sale en el menú y su dirección lleva al Panel. La libreta sigue guardada y se sigue usando en Asistencia › Visitantes. |
| **Alimentación** | Enlace directo |
| **Facturación** | **Notas de entrega**, **Facturas**, **Notas de crédito**, **Cuentas por cobrar** |
| **Nómina** | **Tablero**, **Personal**, **Nómina del período**, **Prestaciones y parámetros** |
| **Organigrama** | Enlace directo |
| **Tesorería** | **Tablero**, **Bancos y cajas**, **Reportes**, **Libro Mayor**, **Libro de tesorería** |

**Sistema**

| Módulo | Pantallas |
| --- | --- |
| **Tasas de cambio** | Enlace directo |
| **Configuración** | **Tablero**, **Usuarios y roles**, **Datos de la empresa**, **Documentos legales**, **Auditoría** —solo la ve el administrador—, **Respaldo de la base** |
| **Manual de usuario** | Enlace directo. **Es la única entrada que se ve sin tener ningún permiso** |

**Muchas pantallas no están en el menú: están en pestañas.** El menú se quedó con la puerta de cada cosa y el resto se agrupó por dentro, arriba de la pantalla. Es lo que hay que saber para no darlas por perdidas:

| Si busca | Está en |
| --- | --- |
| **Existencias**, **Catálogo de artículos**, **Movimientos** | Pestañas de **Inventario › Inventario**, al lado de la primera, que se llama **Inventario**. La del catálogo dice **Catálogo** |
| **Historial**, **Salidas** y **Traslados** de Salidas y traslados | La cabecera de la pantalla: **↘ Salidas** / **↔ Traslados** arriba y **🗂 Solicitudes** / **📚 Histórico** / **📜 Historial** / **📊 Resumen** debajo (capítulo 26) |
| **Talleres**, **Dueños del material** | Pestañas de **Inventario › Almacenes y talleres**, cuya primera pestaña se llama **Almacenes y patios** |
| **Facturas de proveedor** | **Compras › Proveedores**, segunda pestaña. Ahí se llama **Facturas recibidas** |
| **Cuentas por pagar** | **Compras › Pagos por hacer**, segunda pestaña. Ahí se llama **Por proveedor** |
| **Tabulador de cargos**, **Carnets** | Pestañas de **Nómina › Personal** |
| **Novedades del período**, **Procesar nómina**, **Recibos de pago** | Las tres pestañas de **Nómina › Nómina del período**, numeradas **1 · Novedades**, **2 · Procesar** y **3 · Recibos**, en el orden en que se hacen |
| **Prestaciones sociales**, **Parámetros de nómina**, **Bonos y descuentos** | Pestañas de **Nómina › Prestaciones y parámetros** |
| El libro de compras y el de ventas | Las pestañas **Compras** y **Ventas** de **Tesorería › Libro Mayor** |
| **Cargar por planilla** —artículos, personal o proveedores— | No es pestaña: es un botón, **Cargar por planilla**, dentro del catálogo de artículos, de **Personal** y de **Proveedores**. El **Panel** tiene además atajos para cargar el catálogo y el personal, y el **Tablero** de Compras uno para cargar los proveedores |
| La vista de teléfono del surtidor de **Combustible**, de la cocina de **Alimentación** y del almacén de **Inventario** | El botón **Vista de teléfono** de cada módulo; en Inventario se llama **📱 Vista teléfono**. Quien tiene la casilla de usar el surtidor, la cocina o el almacén desde el teléfono, y no es administrador, entra directamente ahí al abrir el sistema |

**La lupa (Ctrl+K) encuentra casi todas por su nombre corriente**, aunque no estén en el menú: escribir *cargar artículo* lleva a la carga de artículos. Las que no encuentra son **Carnets**, **Por proveedor**, **Dueños del material**, **Bonos y descuentos** y el libro de ventas: a esas se llega solo por su pestaña.

**Todas las entradas de este menú están construidas.** Ninguna abre el cartel de obra. Si una pantalla no se abre, es por permisos o por conexión, no porque falte.

#### Lo que no sale en el menú

Hoy hay escondidos un módulo entero y tres pantallas de otro. El apartado 1.5 dice cuáles son y qué se encuentra quien llega a ellas.

| Módulo | Pantallas escondidas | Capítulo |
| --- | --- | --- |
| **Despachos** | El módulo entero: **Tablero**, **Tickets de romana** y **Guías de movilización** | 8 |
| **Explotación** | **Frentes y bancos**, **Voladuras** y **Producción por turno** | 6 |

**Se esconden para todo el mundo, incluido el administrador.** No es un permiso: el sistema se enseña desde una cuenta con todos los permisos, y si al administrador le siguiera saliendo el menú entero, esconderlo no habría servido de nada. La lupa tampoco las ofrece, y quien llega a su dirección se encuentra el cartel de obra.

La primera entrada de casi todos los módulos se llama **Tablero**: es el resumen del módulo y el sitio por donde se empieza.

Cómo se comporta el menú:

- **Solo hay un módulo abierto a la vez.** Abrir uno cierra el anterior. Con más de veinte entradas, varios abiertos convertirían el menú en una lista interminable.
- Al entrar en una pantalla, **se abre solo el módulo al que pertenece**.
- La pantalla en la que está se ve resaltada en naranja: un enlace directo, relleno y con letra blanca; una pantalla dentro de un módulo, con un tinte suave y la letra más marcada.
- Al pie, siempre a la vista, está **quién está dentro**: el círculo con sus iniciales, su nombre completo y su usuario debajo. Está ahí a propósito: es lo que evita que alguien registre algo sin darse cuenta de que quedó abierta la sesión de otra persona.

**Los módulos sobre los que no tiene permiso no aparecen en el menú.** Y si a un módulo se le ocultan todas sus pantallas, desaparece entero; si a una sección se le vacían los módulos, desaparece la sección. No es pudor: sin permiso, esas pantallas se abrirían vacías, y una lista vacía miente.

Durante el primer instante después de entrar, mientras los permisos aún no han llegado, **se ve el menú completo**, incluidas por un momento las entradas escondidas. Un menú vacío durante medio segundo se lee como que el sistema se rompió.

Si escribe a mano la dirección de un módulo que no le toca, o llega por un enlace que alguien le pasó, no ve una pantalla vacía sino una explicación con un candado: el nombre del módulo seguido de **no está a su alcance**, el texto **Su rol no tiene acceso a este módulo. Solicítelo a la administración.** y el botón **Volver al panel**.

**Auditoría** tiene su propio mensaje, porque es solo del administrador: **Esto lo ve la administración**, con el texto **Solo para el rol de administrador.**

Los permisos son una escalera de cuatro peldaños, no cuatro opciones sueltas: ninguno, lectura, escritura y total. El control total incluye escribir, y escribir incluye leer. Para ver una pantalla basta con lectura.

**Mi cuenta** es la excepción: se abre siempre, aunque le hayan quitado todos los permisos, porque nadie debe quedarse sin poder cambiarse la clave.

#### Contraer el menú

En pantallas de escritorio, el botón de la barra superior contrae el menú a una tira de iconos. Su etiqueta alterna entre **Contraer menú** y **Expandir menú**.

Contraído, cada icono muestra su nombre al pasar el ratón por encima, y **los módulos no se despliegan**: no hay ancho para el texto. Pulsar el icono de un módulo lleva a su **Tablero**, o a su primera pantalla si no tiene tablero. Al pie queda solo el círculo con las iniciales, y el nombre sale al pasar el ratón.

**El sistema recuerda cómo lo dejó**, en ese navegador, incluso después de cerrarlo. Quien trabaja con tablas anchas lo deja contraído y ya no lo repite cada mañana.

En el teléfono el menú no está fijo: se abre con **☰** y se cierra con la **✕** de su esquina o pulsando fuera.

### 3.2 La barra superior

De izquierda a derecha:

1. **☰** para abrir el menú, en el teléfono y en las pantallas que no llegan a ser de escritorio. Su etiqueta es **Abrir menú**.
2. El botón de **Contraer menú** / **Expandir menú**, solo en escritorio.
3. **Buscar**, con una lupa y la tecla sugerida **Ctrl K**. En el teléfono queda solo la lupa.
4. El aviso **Sin conexión en vivo**, que solo aparece cuando hace falta.
5. El indicador **Tasa BCV**, que no sale en el teléfono.
6. La campana de notificaciones.
7. Su círculo con las iniciales —en pantallas anchas, también su nombre y una flecha—, que abre el menú del usuario.

**Sin conexión en vivo** aparece únicamente si se pierde el enlace con el sistema o el equipo se queda sin red. Al pasar el ratón por encima explica qué implica: **Se perdió el enlace con el servidor. Recargue la página para actualizar los datos.** En pantallas chicas se reduce al icono de la señal tachada, pero no desaparece: se esconde justo donde la señal se cae, que es el patio.

El indicador **Tasa BCV** tiene estos estados. Al pasar el ratón, cada uno lo explica en un globo:

| Lo que ve | Qué significa | El globo dice |
| --- | --- | --- |
| Punto gris parpadeando | Todavía está consultando | — |
| Punto rojo y **No disponible** | No se pudo consultar | **No se pudo consultar la tasa. Verifique la conexión antes de emitir documentos.** |
| Punto verde, **Tasa BCV · hoy** y la cifra en bolívares | La tasa publicada es de hoy y además está registrada | **Tasa publicada hoy y registrada en el sistema. Abra para ver las demás monedas y convertir.** |
| Punto naranja y **Tasa BCV** seguido de una fecha anterior | La última publicada es de otro día | **La última tasa publicada es del** y la fecha, seguido de **Confirme antes de emitir documentos.** |
| Punto naranja y **Tasa BCV · hoy · sin registrar** | El BCV ya publicó la de hoy, pero el sistema todavía valora con otra | **El BCV ya publicó la tasa de hoy y el sistema todavía valora con otra. Abra para arreglarlo.** |

**El indicador solo enseña el dólar, pero se despliega.** Al pulsarlo se abre un panel con cuatro cosas:

- El aviso **La tasa de hoy no está registrada**, cuando toca. Debajo dice con qué está valorando el sistema —**El sistema valora con la del** y la fecha, seguido de **Regístrela antes de emitir.**—, o **Sin ninguna tasa registrada no se puede emitir nada.** si no hay ninguna. Pulsar el aviso lleva a Tasas de cambio.
- La lista **Con lo que valora el sistema**: el dólar y cada una de las demás monedas que lleva el sistema, con su cifra en bolívares o la palabra **sin registrar**.
- La calculadora.
- Al pie, el enlace **Ver y registrar tasas →**.

Se cierra pulsando fuera o con la tecla Escape.

**La cifra de la barra es la que publicó el BCV; la que usa el sistema para valorar los documentos es la registrada en Tasas de cambio**, que se explica en el capítulo 5. El color del punto dice si las dos coinciden, y el panel enseña las registradas.

#### La barra buscadora

**El buscador es la forma más rápida de llegar a cualquier sitio** sin recorrer el menú, y encuentra dos cosas distintas: **pantallas** y **documentos**.

Se abre de dos formas: pulsando **Buscar** en la barra, o con **Ctrl+K** desde cualquier pantalla —en un Mac, **Cmd+K**—. El mismo atajo la cierra, y también la cierran la tecla Escape y pulsar fuera de la caja. Al abrirse, el campo aparece vacío y con el cursor puesto.

El campo dice **Una pantalla, un número de documento, un nombre…** Se escribe, se sube y se baja con las flechas **↑** y **↓** —o pasando el ratón—, y se abre lo resaltado con **Enter**.

**Qué encuentra:**

- **Pantallas.** Con el campo vacío ofrece las primeras ocho; al escribir, hasta seis. Cada una lleva a su derecha, en gris, su módulo y su sección, para distinguir dos pantallas con nombre parecido.
- **Documentos y fichas**, bajo ese encabezado. Diez clases: **Orden de compra** por su número; **Proveedor** y **Cliente** por nombre o RIF; **Factura**, **Nota de entrega** y **Nota de salida** por su número; **Artículo** por código o nombre; **Trabajador** por nombres, apellidos, cédula o número de ficha; **Máquina** por código o nombre; y **Camión** por su placa. Cada resultado lleva a la izquierda su clase y a la derecha un detalle —el estado, el RIF, el cargo, la fecha…—. Salen hasta cuatro por clase y doce en total.

**Entiende cómo habla la gente, no cómo se rotula el menú.** El menú dice **Tasas de cambio** y quien necesita la calculadora escribe *convertir*. Cada pantalla tiene detrás una lista de palabras equivalentes: *stock* lleva a Existencias, *gasoil* a Combustible, *excel* o *planilla* a la carga por planilla —entre otras pantallas que también reciben planillas—, *liquidación* a Prestaciones sociales. Las palabras se pueden escribir en cualquier orden, a medias y sin tildes: *rep taller* encuentra el historial de taller.

Cuatro cosas de su funcionamiento que evitan malentendidos:

- **Los documentos se buscan a partir de dos letras.** Las pantallas se filtran desde la primera; si con una sola letra no coincide ninguna, dice **Escriba al menos dos letras.**
- Los documentos se buscan en la base, así que tardan un instante después de que deje de teclear. Mientras todavía no hay nada que enseñar, dice **Buscando…**
- **Solo encuentra lo que su permiso alcanza.** Ofrecer un atajo a una pantalla que va a rebotar por falta de permiso es enseñar una puerta cerrada. Si no hay nada, dice **Sin resultados en las pantallas ni en los documentos a su alcance.**
- **Las pantallas escondidas del menú tampoco salen aquí.** La lupa es otra puerta al mismo menú, y un módulo escondido que se encontrara escribiendo su nombre no estaría escondido.

Casi todos los documentos llevan a su ficha: la orden de compra, el proveedor, el artículo, el trabajador, la máquina y el camión —este último, en Maquinaria—. La nota de entrega abre su detalle y la nota de salida su papel en el historial de Salidas. El cliente deja en la lista de clientes, ya filtrada por su nombre, y la factura en la lista de facturas.

#### El menú del usuario

Se abre pulsando el círculo con sus iniciales, y se cierra pulsando fuera o con la tecla Escape. Contiene:

1. Su nombre completo y, debajo en gris, su usuario.
2. El bloque **Apariencia**, con los tres botones del tema.
3. **Mi cuenta**.
4. **Cerrar sesión**.

**Cerrar sesión cierra la sesión al instante, sin preguntar.** No hay confirmación, así que no lo pulse con algo a medio escribir: lo que no se guardó, no quedó.

**Cierra solo este equipo.** Si la misma cuenta está abierta en otro aparato, allí sigue abierta: varias personas comparten algunas cuentas, y salir de una no debe echar a las demás.

Cerrar sesión **no quita la huella** de ese equipo.

### 3.3 Las notificaciones

Sirven para enterarse de lo que pasa en el sistema —pedidos, entradas de inventario, pagos— sin tener que ir a mirar módulo por módulo. Se abren con la campana de la barra superior; no tienen pantalla propia.

Si hay avisos sin leer, la campana lleva una burbuja roja con el número.

#### Un asunto por línea, no un aviso por línea

Una compra no genera un aviso: genera varios. El sistema anota cada paso —el pedido, la confirmación, la aprobación de gerencia, la orden sin método de pago— y cada paso es un aviso. Puestos en fila, varias líneas seguidas hablando de la misma compra parecerían el mismo aviso repetido.

Por eso **los avisos se agrupan por asunto**: una compra, una línea. La línea enseña **en qué estado está la cosa ahora** —su último paso— y, si llegó ahí dando varios, dice cuántos fueron: **· 4 movimientos**.

La cuenta de la campana cuenta **asuntos** sin leer, no avisos. Es la misma cuenta que va a encontrar debajo.

**La campana mira los cuarenta avisos más recientes.** De ahí salen su cuenta y su lista. Para ir más atrás está **Ver todas**.

#### Qué se ve en el panel

- La cabecera **Movimientos** y, debajo, cuántos hay sin leer —**3 sin leer**— o **Todo al día**.
- El botón de silencio a la derecha de la cabecera, con el globo **Silenciar el sonido de aviso** o **Activar el sonido de aviso**. Silenciado, su campana sale tachada.
- Los ocho asuntos más recientes. La campana es un vistazo, no un archivo.
- Al pie, **Ver todas** —con el número de asuntos entre paréntesis si hay más de ocho— y, si queda algo sin leer, el botón de marcarlo todo, un icono con el globo **Marcar todas como leídas**.

Cada línea lleva un círculo con el icono de su módulo, el título del último movimiento —en negrita si no lo ha leído—, un detalle en letra pequeña y una última línea con el tiempo transcurrido, quién lo provocó y cuántos movimientos lleva el asunto. El tiempo se escribe **ahora mismo**, **hace 5 min**, **hace 2 h**, **hace 3 d**, **hace 1 mes** o **hace 2 meses**. Los asuntos con algo sin leer tienen el fondo ligeramente teñido y un punto naranja.

El color del círculo indica la importancia: **naranja** es informativo, **amarillo** pide atención y **rojo** es urgente. **La importancia que manda es la del último movimiento**, no la más alta que haya tenido: una compra que pasó por un momento urgente y después se resolvió ya no apura.

#### El orden

**Lo más reciente, arriba.** Cada asunto se coloca por su último movimiento: una compra de la que se habló ayer y otra vez esta mañana va arriba por lo de esta mañana.

Lo que no se ha leído no sube por estar sin leer: se distingue por su punto y por la cuenta de la campana. La importancia tampoco ordena: se ve en el color.

#### Ver todas

El botón del pie abre una ventana titulada **Movimientos**, con el archivo: **los doscientos avisos más recientes**, agrupados por asunto igual que en la campana. Es donde se averigua qué quedó pendiente de compras o qué pasó con aquella orden.

Trae dos filtros, y solo dos:

- **Todos** y **Sin leer**. El segundo lleva la cuenta entre paréntesis, y se apaga si no queda nada sin leer.
- **Todo** y una pastilla por cada módulo que tenga avisos, con cuántos —**Compras (12)**—, de más a menos. Las pastillas salen de lo que hay, no de la lista de módulos posibles, y solo aparecen si hay avisos de más de un módulo. Pulsar otra vez la elegida la quita.

Los dos filtros se combinan.

*No hay filtro por importancia a propósito*: la importancia ya colorea el icono —al pasar el ratón dice **Urgente**, **Requiere atención** o **Informativo**—, y filtrar por ella esconde justo lo que uno no sabía que tenía que mirar.

Cada asunto trae hasta tres botones:

- **Abrir**, si el asunto lleva a algún sitio. Lo marca leído, lleva al documento y cierra la ventana.
- **N pasos antes** —**1 paso antes** si es uno—, que despliega la historia sin salir de la lista. Cada paso dice qué pasó, cuándo y quién. Desplegado, el botón dice **Ocultar los pasos**.
- **Marcar leída**, si queda algo sin leer. Marca el asunto entero y no lleva a ninguna parte.

Abrir la historia y abrir el documento son dos preguntas distintas —qué pasó con esto, y llévame allí—, y por eso son dos botones: mezclarlas obligaría a salir de la lista para volver a entrar.

La ventana se cierra con **Cerrar**.

#### Qué se puede hacer

1. **Leer un asunto**: púlselo en la campana. Queda leído **entero**, con todos sus pasos, aunque no lleve a ninguna pantalla: haber abierto la compra es haberse enterado de cómo está. El panel se cierra y, si el asunto lleva a algún sitio, lo deja allí.
2. **Ver el archivo**: **Ver todas**.
3. **Marcar todas como leídas**: el botón del pie del panel, o **Marcar todas como leídas** en la ventana. Mientras trabaja queda desactivado.
4. **Silenciar el sonido**: el botón de la cabecera. La decisión se recuerda en ese navegador.

Sobre el sonido, tres cosas que evitan malentendidos:

- Son dos notas cortas, la segunda más aguda, a volumen bajo y generadas por el propio sistema.
- **No suena al abrir el sistema**, aunque tenga avisos acumulados de ayer. Solo suena por los que llegan sin leer con la pantalla ya abierta, esté en la pantalla que esté.
- **Puede no sonar la primera vez**: los navegadores no dejan sonar nada hasta que la persona ha pulsado algo en la página.

Si no hay nada, el panel dice **Sin movimientos todavía** y **Aquí entran los pedidos, las entradas de inventario y los pagos.**, y la ventana, **Sin notificaciones** y **Aquí se notifican los pedidos, las entradas de inventario y los pagos.** Mientras carga, **Cargando…** Y si se filtra en la ventana y no queda nada, **Sin resultados** y **Quite el filtro para ver el resto.**

La lista se refresca sola cada cinco minutos y cada vez que se vuelve a la pestaña, además del enlace en vivo que trae los avisos en el momento.

#### Los avisos de stock

**Estos avisos no los provoca nadie: los deja el sistema solo.** Cada media hora repasa el inventario con la misma regla de la pantalla de Inventario —la política ABC, el umbral y el mínimo de cada artículo (7.3)— y, por cada artículo que cayó en alerta, deja un aviso a **almacén** y a **compras**:

- **⚠ Stock crítico**, en rojo, cuando el artículo está por debajo de su mínimo: **REP-0012 · BOMBA DE AGUA: stock 3 UND POR DEBAJO del mínimo (10 UND)**.
- **Reabastecimiento requerido**, en amarillo, cuando está en su umbral o por debajo sin llegar a crítico: **REP-0012 · BOMBA DE AGUA: stock 11 UND ≤ umbral 12 UND (clase A)**.

**Un aviso por artículo y por estado.** Mientras el artículo siga igual, no se repite. Si pasa de reabastecer a crítico, avisa otra vez; si se repone y después vuelve a caer, también. Pulsarlo abre la trazabilidad del artículo (7.9), con su kardex.

No avisa lo que no tiene mínimo, ni lo que es solo de otros dueños, ni el combustible, ni lo que va de camino.

### 3.4 El tema claro y oscuro

En el menú del usuario, el bloque **Apariencia** tiene tres botones: **Claro**, **Oscuro** y **Sistema**, con un sol, una luna y una pantalla. El activo se ve resaltado.

**Sistema** es lo que viene puesto de fábrica: sigue lo que tenga configurado Windows o el teléfono, y cambia solo si el equipo cambia al anochecer con el sistema abierto.

El cambio es inmediato, sin recargar. Y **es por aparato y por navegador**: no viaja con su cuenta. Ponerlo en oscuro en la oficina no lo cambia en el teléfono.

La portada y la pantalla de entrar llevan un fondo oscuro fijo, en el tono tierra de la casa, que no cambia con el tema.

### 3.5 El aviso de versión nueva

De vez en cuando se publica una versión nueva del sistema. El sistema lo comprueba al abrirlo, cada cinco minutos, cada vez que se vuelve a la pestaña y cuando una pantalla no llega a cargarse. **No se recarga solo**: avisa y usted elige cuándo actualizar, para que pueda terminar y guardar lo que esté haciendo.

El aviso es un recuadro amarillo, abajo a la derecha —abajo y centrado en el teléfono—, por encima de todo lo demás:

- Título **Hay una versión nueva del sistema**
- Detalle **Guarde lo que esté haciendo y pulse Actualizar. La página no se recarga sola.**
- Botones **Actualizar** y **Más tarde**

**Más tarde** no lo quita: lo reduce a una etiqueta pequeña, **Versión nueva**, abajo a la derecha, y pulsándola se vuelve a abrir. Mientras no actualice sigue trabajando con la versión que tenía abierta. Si mientras tanto se publica otra, el aviso se vuelve a abrir solo.

Si entra a una pantalla que cambió con la versión nueva y ya no se puede traer desde la que tiene abierta, en su lugar aparece **Esta pantalla es de la versión nueva del sistema**, con el texto **Hay una versión nueva del sistema. Pulse Actualizar para abrir esta pantalla.** y los botones **Volver** y **Actualizar**. Si lo que falló es la conexión, dice **No se pudo abrir esta pantalla** y **No llegó desde el servidor. Revise la conexión y pulse Recargar.**, con los botones **Volver** y **Recargar**.

Si pulsa **Actualizar** y el navegador sigue trayendo la versión vieja, el aviso cambia:

- Título **Está viendo una versión antigua del sistema**
- Detalle **Hay una más reciente publicada y su navegador sigue trayendo la anterior. Recargue con Ctrl+Shift+R, o abra el sistema en una ventana de incógnito.**
- Botón **Recargar**

**Ese no se puede cerrar ni posponer**: trabajar sobre una versión vieja creyendo que está al día es peor que la molestia del recuadro. Se va cuando una recarga consigue traer la versión nueva.

El aviso aparece en cualquier pantalla, incluidas la portada y la de entrar. Y sin conexión no avisa de nada, porque no saber no es motivo para molestar.

### 3.6 Mi cuenta

**Menú del usuario › Mi cuenta**

Es donde consulta sus datos y hace lo que es suyo y de nadie más: cambiar su clave, activar o quitar la huella en su equipo y guardar su firma. No está en el menú lateral, y se abre siempre, aunque no tenga permiso sobre ningún módulo.

El encabezado dice **Mi cuenta** y **Datos personales y clave de acceso.** Debajo hay cuatro tarjetas.

**Sus datos.** Llevan por título su nombre completo y por subtítulo **Estos datos los cambia la administración.**

| Dato | Qué muestra |
| --- | --- |
| **Usuario** | Su nombre de acceso |
| **Cargo** | Su cargo. Si no está puesto, una raya |
| **Cédula** | Su cédula. Si no está puesta, una raya |
| **Teléfono** | Su teléfono. Si no está puesto, una raya |
| **En el sistema desde** | La fecha en que le dieron de alta, escrita completa |

Debajo, bajo el rótulo **Roles**, están los roles que tiene. El de administrador se pinta en naranja y el resto en gris. Si no tiene ninguno, dice **Sin roles asignados**.

**Ninguno de estos datos se edita aquí.** No hay campos ni botón de guardar para el nombre, el cargo, la cédula ni el teléfono. La razón es que identifican a la persona en todo lo que firma, y quien los cambia es quien administra el sistema, no cada quien sobre sí mismo. Si algo está mal, pídalo a la administración.

**Cambiar la clave.** Con el subtítulo **Nadie más debería saberla, ni siquiera quien administra el sistema.** El formulario se explica en 3.7.

**Entrar con la huella.** Es la tercera tarjeta, explicada en el apartado 2.3. Mientras el sistema comprueba si el equipo tiene lector, no se ve.

**Mi firma.** Con el subtítulo **Los papeles que emita salen firmados con ella: órdenes de compra, actas, recibos.** Si todavía no tiene ninguna, lo dice —**Sin firma guardada. Los papeles salen con la raya en blanco.**— y ofrece **Guardar mi firma**. La ventana para guardarla, **Guardar la firma**, deja trazarla, escribirla o cargar una foto de la que ya usa en papel.

Con la firma guardada, la tarjeta la enseña sobre la raya, como saldrá en el papel, con su estado —**En uso** o **Sin usar**— y los botones **Cambiarla** y **Quitar la firma**. Apagada, la firma sigue guardada pero los papeles salen con la raya en blanco, para firmarlos a mano.

### 3.7 Cambiar la clave

Es el mismo formulario en **Mi cuenta** y en la pantalla obligatoria del primer día; solo cambia el rótulo del botón.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Clave actual** | Sí | Oculta, con botón de ojo para verla |
| **Clave nueva** | Sí | Oculta, con botón de ojo. Debajo, la ayuda **Mínimo 8 caracteres.** |
| **Repita la clave nueva** | Sí | Oculta, con botón de ojo |

1. Escriba su **Clave actual**.
2. Escriba la **Clave nueva**, de ocho caracteres o más.
3. Repítala en **Repita la clave nueva**.
4. Pulse **Cambiar la clave**, o **Guardar y entrar** si es su primer ingreso. Mientras guarda dice **Cambiando…**

**El botón está apagado hasta que las cuatro condiciones se cumplen**: que haya algo escrito en **Clave actual**, que la nueva llegue a ocho caracteres, que la nueva y su repetición sean idénticas, y que la nueva sea distinta de la actual. Mientras escribe, los avisos salen en rojo debajo del campo, en el lugar de la ayuda: **Faltan 3 caracteres.**, **Tiene que ser distinta de la actual.** y **Las dos claves no son iguales.** Este último no aparece hasta que haya escrito algo en la repetición, porque señalar el error mientras se teclea es ruido.

Al terminar sale en verde **Clave cambiada. La próxima vez entre con la nueva.** y los tres campos se vacían.

Si su clave sigue siendo la que le dio la administración, el sistema no le deja trabajar hasta cambiarla: al entrar le lleva a la pantalla del primer día, con este mismo formulario.

#### Qué le pasa a sus otras sesiones

Esto es lo más importante de la pantalla y conviene saberlo de antemano:

**Cambiar su clave cierra todas sus demás sesiones abiertas**, en cualquier otro equipo o teléfono, sin aviso para quien las tuviera delante.

**La sesión desde la que está cambiando la clave se respeta**: usted no sale de su propia pantalla.

**Y desactiva la huella en los demás aparatos.** El pase guardado en cualquier otro equipo deja de servir en cuanto cambia la clave. Es la única forma de desactivarla a distancia, y por eso es lo primero que hay que hacer si se pierde un teléfono o un equipo: cámbiese la clave desde otro sitio y con eso echa a quien esté dentro y anula la huella allí.

Cuando la administración le repone la clave a alguien, a esa persona se le cierran todas sus sesiones, y la clave nueva nace marcada como prestada, así que tendrá que ponerse la suya al entrar.

### 3.8 Cuando algo no sale

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «La clave actual no es correcta.» | La clave que escribió arriba no es la que tiene puesta | Vuelva a escribirla. Si no la recuerda, pida a la administración que se la reponga |
| «Sesión no válida. Vuelva a entrar.» | Su sesión caducó mientras estaba en la pantalla | Vuelva a entrar y repita el cambio |
| «Su sesión venció. Vuelva a entrar y repita lo que estaba haciendo.» | Lo mismo, dicho por la pantalla | Vuelva a entrar y repita el cambio |
| «No se encontró su perfil.» | El sistema no encuentra sus datos | Avise a la administración |
| **Nombre del módulo** seguido de **no está a su alcance** | Abrió una dirección de un módulo que no le toca | Pulse **Volver al panel**. Si lo necesita para su trabajo, pida el permiso a la administración |
| **Esto lo ve la administración** | Intentó abrir Auditoría sin ser administrador | Pulse **Volver al panel** |
| **En construcción** | Abrió una pantalla que hoy está escondida del menú (1.5) | Pulse **Volver al panel**. No es cosa de permisos |
| «Su usuario no tiene permiso para esta acción.» | Falta el permiso para lo que intentó hacer | Pida el permiso a la administración, o que lo haga quien lo tenga |
| «Esa operación todavía no está disponible en la base de datos. Avise a soporte.» | Esa parte del sistema todavía no está instalada | Avise a soporte. No es algo que pueda resolver desde la pantalla |
| «La base cambió hace un momento. Recargue la página e inténtelo otra vez.» | El sistema se actualizó mientras esta pantalla estaba abierta | Recargue la página y repita lo que estaba haciendo |
| «Falta algo en la base de datos para esta pantalla. Avise a soporte.» | A la pantalla le falta algo que el sistema todavía no tiene | Avise a soporte |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Reintente cuando vuelva la señal |
| **Sin conexión en vivo** en la barra superior | El enlace en vivo se cortó; lo que ve puede estar viejo | Recargue la página para ponerla al día |
| «Algo salió mal. Vuelva a intentarlo; si se repite, avise a soporte.» | Un fallo que el sistema no reconoce | Vuelva a intentarlo; si se repite, avise a soporte |

---

## 4. El panel

**Panel** es la primera entrada del menú y adonde llega quien entra al sistema. Sirve para ver de un vistazo lo que hay que atender hoy y cómo va la operación.

La idea que hay que entender es esta: **el panel no se administra, se lee.** No hay ningún formulario ni botón de guardar; lo que se puede pulsar lleva a la pantalla donde el asunto se resuelve. Cada aviso nace de una condición del sistema y desaparece solo cuando esa condición deja de cumplirse. No se apagan a mano: el aviso de que falta la tasa se va cuando hay tasa, no cuando alguien lo descarta.

El encabezado dice **Panel** y debajo **Operación de** seguido del día de la semana y la fecha. Las cifras se refrescan solas cada cinco minutos.

### 4.1 De dónde salen las cifras

Todas las cifras del panel salen de lo registrado en el sistema. Ninguna es de ejemplo: lo que aquí dice cero, es cero.

Con dos salvedades que hay que conocer:

- Lo que la cantera produce **entra al inventario valorado en cero**, porque el sistema no calcula lo que cuesta producir una tonelada. El **Valor del inventario** en dólares del material producido no es una cifra en la que apoyarse; las cantidades sí.
- **El panel enseña solo lo que su permiso alcanza.** Eso se explica enseguida.

**El panel no muestra ningún porcentaje de variación.** No hay flechas de subida o bajada, ni comparaciones con ayer o con el mes pasado. Las cifras son la foto de ahora mismo, no una tendencia.

### 4.2 Los indicadores

Son las tarjetas de arriba. Cada una lleva un rótulo, una cifra y una línea de abajo que la explica, y pulsarla lleva a su pantalla.

| Rótulo | Qué mide | La línea de abajo | Se ve con |
| --- | --- | --- | --- |
| **Esperan aprobación** | Cuántas compras esperan la firma de la gerencia | **Sin Compras por Autorizar**, o cuántos días lleva la más vieja | Compras |
| **Por pagar a proveedores** | Lo que se le debe a los proveedores | **Sin pendientes**, o cuántos pagos están autorizados | Tesorería |
| **Pagado sin recibir** | Dinero que ya salió por material que todavía no llegó | **Todo lo pagado llegó**, o cuántas órdenes vienen en camino | Tesorería |
| **Valor del inventario** | Lo que vale el material que hay | **Sin artículos bajo el mínimo**, o cuántos están bajo el mínimo | Inventario |
| **Acarreado en 7 días** | Metros cúbicos acarreados en la última semana | **Sin viajes esta semana**, o cuántos viajes | Explotación |
| **Máquinas activas** | Cuántas máquinas están activas | **Ninguna parada**, o cuántas están fuera de servicio y en el taller | Maquinaria |
| **Trabajadores activos** | Cuántos trabajadores hay activos | **Sin período abierto**, o cuántos períodos de nómina están sin pagar | Nómina |

**Cuando hay material de otros dueños, el valor del inventario se parte.** La tarjeta pasa a decir **Valor del inventario, todo**, con el total en grande —lo que se custodia—, y debajo cuánto es de La Cantera y cuánto de otros.

**Una tarjeta que no ve no es una tarjeta en cero.** Sin permiso, el sistema no devuelve los datos y el indicador saldría en cero, y **un cero se lee como «no hay nada», que es una afirmación falsa**. Es preferible no mostrar nada que mostrar una mentira. Por la misma razón, lo que se le debe a los proveedores cuelga de Tesorería y no de Compras: quien solo pide material escribe en Compras, y lo que debe la empresa no es asunto suyo.

#### Los colores

El color de estas tarjetas no es decoración, avisa de algo:

- **Esperan aprobación** se pone naranja si hay compras esperando, y verde si no.
- **Por pagar a proveedores** se pone naranja cuando el pago más viejo lleva más de siete días esperando.
- **Pagado sin recibir** se pone naranja si hay compras atrasadas, y verde si no hay ninguna.
- **Máquinas activas** se pone naranja si hay máquinas fuera de servicio.

### 4.3 Requiere atención

Es la tarjeta que dice qué está detenido. Su subtítulo es **Sin pendientes detenidos** o cuántos asuntos hay abiertos. Si no hay nada: **Sin compras atrasadas, pagos en espera ni artículos bajo el mínimo.**

Si hay algo, aparece una lista, **lo rojo arriba**, y cada aviso lleva a la pantalla donde se resuelve:

| Color | Lo que ve | Qué dice | Adónde lleva |
| --- | --- | --- | --- |
| Rojo | **La tasa de hoy no está cargada** | **Los documentos de hoy se valoran con la última tasa registrada.** | **Tasas de cambio** (5) |
| Rojo | Cuántas **compras pagadas sin recibir** | **Figuran como pagadas y no constan recibidas del todo desde hace más de una semana.** | **Compras** |
| Naranja | **Un pago lleva** tantos **días autorizado sin salir** | Sale a partir de los tres días | **Pagos por hacer** |
| Naranja | Cuántas **compras esperando al gerente** | | **Compras** |
| Naranja | Cuántos **artículos bajo el mínimo** | | **Existencias** |
| Naranja | Cuántas **salidas esperando aprobación** | | **Salidas y traslados › ↘ Salidas** (26.2) |
| Naranja | Cuántos **despachos pedidos sin aprobar** | **Se aprueban desde la nota de entrega.** | **Notas de entrega** (10.6) |
| Naranja | Cuántas **notas de entrega sin facturar** | Solo las que se pueden facturar | **Notas de entrega** |
| Naranja | Cuántas **máquinas fuera de servicio** | **No incluye las que están en el taller.** | **Maquinaria** |

**Los avisos también se filtran por su permiso.** Si el aviso lleva a un módulo que usted no puede abrir, no se le muestra: avisar de algo que no se puede ir a resolver solo sirve para inquietar. Consecuencia práctica: **el panel de cada persona es distinto**, y que usted no vea un asunto no significa que no exista.

### 4.4 Compras en curso

Esta tarjeta solo se ve con permiso de Compras. Su subtítulo es **Dónde está detenida cada una**, y muestra cinco filas con su número al lado, en este orden:

1. **Pedidos por confirmar**
2. **Buscando precios**
3. **Esperando al gerente**
4. **Por indicar el pago**
5. **Pagadas, por recibir**

Los ceros se ven más apagados, para que la vista se vaya sola a lo que tiene número. Al final, **Ver el tablero** lleva al tablero de Compras. Sin permiso de Compras, la tarjeta **Requiere atención** ocupa el ancho completo.

### 4.5 Despachos y ventas

Esta tarjeta solo se ve con permiso de Salidas o de Facturación. Su subtítulo cuenta cuántas notas de entrega no anuladas hay, cuántos movimientos de salida y, si los hay, cuántos traslados.

Debajo van dos cifras: **Total facturado**, en dólares, y **Total en bolívares**. **Las dos suman todas las notas de entrega que no están anuladas, se hayan facturado o no** —incluidas las pendientes por completar, que no suman mientras no tengan precio—. El rótulo dice «facturado», pero lo que cuenta es lo despachado.

Y dos botones, que arman un papel con el mismo desglose: cuánto salió de cada producto —solo lo que en el catálogo es producto, sin combustible, repuestos ni insumos—, a qué destinos fue —contado en movimientos, porque sumar metros cúbicos de arena con otra unidad no diría nada— y quiénes fueron los principales clientes, en dólares.

- **Generar informe** arma el papel formal, con la misma plantilla que los demás papeles del sistema.
- **Presentación** arma el mismo contenido con otro lenguaje visual —portada oscura, cifras en tarjetas de colores—, pensado para enseñar o proyectar y no para archivar.

Ninguno de los dos clasifica a los clientes: solo nombres, cantidades y montos tal como están en el sistema. Mientras se arma cualquiera de los dos, su botón dice **Generando…** y los dos se bloquean; cuando termina, se abre en el visor de documentos, listo para descargar o imprimir.

### 4.6 Esperando aprobación del gerente

Este bloque **solo aparece si hay compras pendientes de aprobar**. Su subtítulo es **Lo que lleva más tiempo detenido, primero**, y ese es exactamente el orden.

Cada tarjeta muestra el número de la compra, la etiqueta roja **Urgente** si lo es, el título, y una línea con quién la solicitó, el proveedor y cuánto tiempo lleva esperando. Si falta el solicitante dice **Sin solicitante**; si falta el proveedor, **sin proveedor**. A la derecha va el total en dólares, o un guion si todavía no lo tiene. Cada tarjeta lleva al detalle de esa compra.

### 4.7 Qué hacer

Al final, dos grupos de atajos a lo que más se hace desde aquí, en el orden en que suele venir:

- **Poner el sistema en marcha** —**Se carga una sola vez.**—: **Cargar el catálogo de artículos**, **Cargar el personal** y **Poner la tasa del día**.
- **Lo del día**: **Pedir algo que hace falta**, **Ver cómo está el almacén** y **Procesar la quincena**.

Cada persona ve solo los atajos que puede abrir: los que escriben piden escritura sobre su módulo.

### 4.8 Cuando algo no sale

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| **Cargando…** | Todavía está trayendo las cifras | Espere unos segundos |
| Una caja roja con un mensaje | No se pudieron traer las cifras | Recargue. Los mensajes más frecuentes están en la tabla del apartado 3.8 |
| Una tarjeta o un aviso que no aparece | No tiene permiso sobre ese módulo, y por eso no se muestra en lugar de mostrar un cero falso | Pida el permiso a la administración si lo necesita para su trabajo |

El panel no se descarga ni se imprime, salvo el informe de despachos y ventas (4.5), que es un papel aparte.

---

## 5. Tasas de cambio

**Sistema › Tasas de cambio**

Esta pantalla lleva las tasas del día, que son con las que el sistema valora todos los documentos que se emiten. La propia pantalla marca la diferencia con el indicador de la barra superior: **Tasa de cambio aplicada a los documentos. No es la del indicador de la barra superior, que solo informa.**

**Las tasas se registran solas.** Una tarea del sistema las toma varias veces al día de su fuente pública: el dólar y el euro, de lo que publica el **BCV**; el USDT, de la **mediana del P2P de Binance**, que se registra con fuente **PARALELO** porque no hay fuente oficial. Lo que queda para las personas es revisarlas, corregir la de hoy si la fuente se leyó mal, y cargar a mano las monedas que no tienen fuente pública. El bolívar no aparece en la lista porque su tasa contra sí mismo es uno por definición.

Antes de tocar nada hay que entender esto: **una tasa de un día cerrado no se corrige ni se borra.** No hay botón de editar ni de eliminar. La tasa es evidencia: con ella se valoró lo que se cotizó, se aprobó y se pagó ese día, y cambiarla después alteraría de golpe documentos ya emitidos. **La única excepción es la de hoy, si la tomó el sistema solo**: esa se puede enmendar el mismo día, una única vez (5.2).

### 5.1 Qué se ve

Lo primero de la pantalla es **la fila de monedas**: una píldora por cada una, con su nombre y su símbolo al lado en gris. **Todo lo que hay debajo —el formulario, los avisos y el historial— es de la moneda que esté elegida.** Abre siempre en el dólar, porque es con lo que se mide todo el sistema. Cambiar de moneda **vacía el campo del valor** a propósito: la cifra escrita para el dólar no vale para el euro.

**Registrar la tasa del día · $** es la tarjeta ancha de arriba, y el símbolo del final cambia con la moneda elegida. Su subtítulo lo resume: **Se registra automáticamente varias veces al día: dólar y euro del BCV, USDT de Binance. Aquí se revisa, se corrige la de hoy y se cargan las monedas sin fuente pública.** Con permiso de consulta, el título dice solo **La tasa del día · $**, el subtítulo dice de dónde sale —**Se registra automáticamente, del BCV.**— y no hay formulario.

Debajo hay un aviso de estado, siempre uno de los dos:

- En verde, si ya hay tasa de hoy: **La tasa de hoy ya está registrada: Bs** seguido de la cifra **por $. Los documentos que se emitan hoy en $ se valoran con esta.** Si la tomó el sistema, añade a qué hora y de dónde, y **Solo se puede corregir hoy.**
- En naranja, si no: **Todavía no se ha registrado la tasa de hoy en $.**, seguido de **Los documentos se están valorando con la del** y la fecha de la última. Si no hay ninguna tasa registrada de esa moneda: **Sin ninguna tasa registrada no se puede emitir nada en $.** Para las monedas con fuente pública, quien puede registrar tiene ahí el botón **Tomarla del BCV ahora** —o **Tomarla de Binance ahora**—, que la pide en el momento sin esperar a la próxima pasada.

**Ahora mismo** es la tarjeta estrecha, y muestra las dos tasas una encima de la otra para que no se confundan:

- Arriba, la de la calle: **Publicada por el BCV** para el dólar y el euro, **Mediana del P2P de Binance** para el USDT, con la etiqueta **De hoy** o **De un día anterior** —o **De ahora mismo**, en el caso de Binance—. Una moneda sin fuente pública dice su fuente y **Sin fuente oficial: se carga a mano.**
- Abajo, **Con la que valora el sistema**: la cifra registrada, o **Sin registros.** Debajo, **Registrada el** y la fecha, con **arrastrada** si viene de un día anterior.

Y debajo de esa tarjeta está la calculadora, que tiene su propio apartado (5.5).

**Historial** es la tercera tarjeta: **Últimas tasas registradas en $.**

| Columna | Qué muestra |
| --- | --- |
| **Fecha** | El día de la semana abreviado, el día, el mes y el año |
| **Bs por $** | El valor, con cuatro decimales |
| **Fuente** | De dónde salió: **BCV**, **PARALELO** u otra |

Los cuatro decimales no son un capricho: a más de doscientos bolívares por dólar, el cuarto decimal ya mueve céntimos en una factura.

La tabla va de la más reciente a la más antigua, es solo de la moneda elegida y muestra hasta sesenta filas, sin buscador ni filtros: una tasa muy antigua deja de aparecer aquí. Si no hay ninguna, **Sin tasas registradas en $**.

### 5.2 Cómo se carga o se corrige una tasa

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Fecha** | Sí | Viene puesta la de hoy en Venezuela. **No admite días futuros** |
| **Bolívares por $** | Sí | El rótulo cambia con la moneda: **Bolívares por €**, **Bolívares por USDT**. Admite decimales |

1. Elija la **moneda** en la fila de píldoras.
2. Revise la **Fecha**. Normalmente es la de hoy y no hay que tocarla.
3. Escriba el valor. Si el sistema pudo consultar la fuente pública, tiene un botón que la copia de un golpe: **Usar la del BCV**, o **Usar la de Binance** para el USDT. Ese botón no aparece si la consulta falló.
4. Pulse **Registrar**. Mientras guarda dice **Guardando…**.

Debajo del campo del valor, la ayuda dice qué se pudo consultar: **Según el BCV: Bs** con la cifra —**(no es de hoy)** si la publicada es de otro día— o, si no se pudo, **No se pudo consultar el BCV; escriba el valor a mano.** Para una moneda sin fuente pública: **Se registra como PARALELO: no hay fuente pública que consultar.**

**Si la de hoy la tomó el sistema y la fuente se leyó mal**, el botón dice **Corregir la de hoy**: se escribe el valor bueno y se guarda. **Solo se puede enmendar la tasa que tomó sola la tarea diaria, el mismo día y una única vez.** Una tasa que registró una persona no se corrige, y la de un día cerrado tampoco, porque ya valoró documentos.

**El botón está apagado mientras el campo del valor esté vacío**, y la fecha no deja elegir mañana ni después: una tasa futura valoraría documentos con un número que todavía no se ha publicado.

**Cargar una tasa pide escritura sobre Tasas de cambio** (13.1). Quien solo la consulta ve la pantalla completa —las monedas, el historial y la calculadora— pero sin el formulario.

### 5.3 De dónde salen las tasas

Hay dos tasas distintas en el sistema y no hay que confundirlas.

**La de la calle** se consulta a una fuente pública en internet. Es solo para mirar: el indicador de la barra superior y la parte de arriba de **Ahora mismo**. Para el USDT es la mediana de las diez primeras ofertas del mercado entre particulares de Binance, consultada desde el servidor.

**La registrada** es la que el sistema usa para valorar los documentos. Normalmente la registra el propio sistema; también puede escribirse a mano. Mientras no esté registrada, para el sistema no existe.

Si las dos no coinciden —arriba dice una cosa y **Con la que valora el sistema** dice otra—, lo más probable es que la de hoy todavía no se haya registrado: la tarea no ha pasado, o no pudo consultar la fuente.

**El USDT no tiene tasa oficial, y eso hay que saberlo.** El dólar y el euro los publica el BCV y se registran con fuente **BCV**; el USDT se registra con fuente **PARALELO**, porque nadie lo publica oficialmente. La cifra de Binance es una referencia de mercado, no una publicación con respaldo.

#### La tasa que se arrastra

El BCV no publica los fines de semana ni los feriados. Un documento emitido en sábado tiene que valorarse con algo, y ese algo es la última tasa registrada. Por eso **Ahora mismo** dice **arrastrada** cuando la que está valorando es de un día anterior: no es un error, es el sistema trabajando con lo último publicado.

**Cada moneda se arrastra por su cuenta.** Si un día no hay euro registrado, lo que se emita en euros se valora con el último euro que haya.

#### Feriados bancarios (SUDEBAN) y tasa del día siguiente (23/11/2026)

En Venezuela, según el calendario oficial de la **SUDEBAN** (Superintendencia de las Instituciones del Sector Bancario), durante los feriados bancarios (como los **Lunes Bancarios**) las entidades financieras no abren ni se realizan mesas de cambio interbancarias ese día.

Por ello, tomando de referencia la tasa del día siguiente, en los feriados bancarios el sistema aplica y toma automáticamente como referencia oficial la tasa del **siguiente día hábil bancario** (por ejemplo, la del día **martes** cuando el lunes es bancario), emitida por el Banco Central de Venezuela (BCV) con fecha valor de dicho día. En la barra superior y en la pantalla de tasas se indica claramente que rige la tasa efectiva de dicho día con el distintivo **Bancario**.

### 5.4 Por qué cada documento congela la tasa del día

Cuando se emite una cotización, se aprueba una compra o se registra un pago, el documento **se queda con la tasa que había ese día**. No se recalcula después, aunque la tasa suba mañana.

La razón es la que sostiene toda la contabilidad de la empresa: una factura de hace tres meses tiene que valer hoy lo mismo que valía cuando se emitió. Si los documentos se revaloraran cada vez que cambia la tasa, ningún total cuadraría dos días seguidos, y una cotización que el cliente aceptó por una cifra pasaría a decir otra.

De ahí salen dos consecuencias prácticas:

- **Conviene mirar la tasa a primera hora.** Mientras no esté la de hoy, el panel avisa, porque todo lo que se emita antes se valorará con la del día anterior. Si hace falta emitir antes de que pase la tarea, **Tomarla del BCV ahora** la trae en el momento.
- **Una tasa mal cargada por una persona no se corrige en esta pantalla.** Los documentos ya emitidos con ella se revisan con la administración. Por eso vale la pena mirar dos veces la cifra antes de pulsar **Registrar**.

### 5.5 La calculadora

Está en dos sitios: en la tarjeta **Ahora mismo** de esta pantalla, y dentro del panel que se despliega al pulsar el indicador de tasa de la barra superior. Sirve para hacer una cuenta con monedas mezcladas sin buscar la tasa a mano.

Su rótulo es **Calcular** y el campo trae de ejemplo **(300 $ + 120 €) / 3**. Se escribe la cuenta como se diría en voz alta y el resultado sale debajo, en grande, mientras se teclea. Con el campo vacío ofrece tres ejemplos que se pueden pulsar: **(300 $ + 120 €) / 3**, **850 usdt \* 1,16** y **1200 $ - 340,50 €**.

Cuando el resultado es dinero aparece una fila **en** con una píldora por cada moneda, y pulsando una se convierte el resultado a esa moneda. Solo salen las monedas que tengan tasa registrada.

Debajo del resultado, la calculadora **repite cómo leyó la cuenta**, con los signos escritos como se escriben a mano. Es para que se vea si entendió lo que se quiso decir antes de apuntar el número.

**Cómo hay que escribirle:**

- La moneda se nombra por su símbolo, su código o su nombre: **$**, **USD**, **dólar**, **dólares**, **€**, **euro**, **Bs**, **USDT**. Da igual mayúscula o minúscula.
- El decimal puede ir con coma o con punto: **15,50** y **15.50** valen lo mismo.
- Se puede sumar, restar, multiplicar, dividir y agrupar con paréntesis.

**Cuatro reglas que explican casi todos sus avisos:**

- **Dinero más dinero da dinero**, aunque sean monedas distintas: todo pasa por bolívares, que es la única moneda contra la que hay tasas.
- **Dinero por un número da dinero.** Es lo que se usa para el IVA: **× 1,16**.
- **Dinero entre un número da dinero.** Es repartir.
- **Dinero entre dinero da un número**, que es una proporción. Y **dinero por dinero no existe**: el resultado no sería una cantidad de nada. Si se intenta, responde: «No se puede multiplicar dinero por dinero. Para un porcentaje use un número suelto, como «× 1,16».»

Si se escribe una moneda que no existe, lo dice y, cuando se parece a una que sí, la propone: ««bsb» no es una moneda. ¿Quiso escribir Bs?» Y si la moneda existe pero no tiene tasa registrada, avisa de lo que falta: «Falta registrar la tasa de Euro.»

**La calculadora no registra nada.** Es una cuenta hecha en pantalla: no queda guardada, no aparece en ningún documento y no valora nada.

### 5.6 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Ya existe una tasa BCV para USD/VES del …» con «Las tasas no se corrigen: si el valor cambió, consulte con administración.» | Ya hay tasa de ese día y esa moneda | Revise el historial: la de ese día ya está. Si la tomó el sistema hoy y está mal, use **Corregir la de hoy**; si no, hable con la administración |
| «Si la registró una persona, no se corrige: las tasas de un día cerrado son inmutables.» | Se quiso enmendar una tasa que no tomó el sistema | Hable con la administración |
| «No hay una tasa automática de hoy para … que corregir» | La de hoy no la tomó el sistema, o no hay tasa de hoy | Registre la tasa con **Registrar** |
| «Solo se puede enmendar la tasa que tomó sola la tarea diaria, el mismo día y una única vez.» | Esa tasa ya se corrigió una vez, o no es de hoy | Hable con la administración |
| «La tasa debe ser mayor que cero (recibido: …)» | Se escribió cero o un valor negativo | Escriba la tasa publicada |
| «No se puede registrar una tasa con fecha futura» | La fecha es de mañana o después | Corrija la fecha |
| «Su usuario no tiene acceso a ….» | Su permiso sobre Tasas de cambio es de consulta | Que la cargue quien tenga escritura |
| «Las tasas de cambio no se modifican ni se borran (operación: …). Inserte una tasa nueva.» | Se intentó cambiar o eliminar una tasa ya registrada | No se cambia: queda como está |
| **No disponible** en el indicador de la barra superior | No se pudo consultar la tasa pública | La registrada sigue valiendo. Si hace falta, escriba el valor a mano |
| «Falta registrar la tasa de Euro.» en la calculadora | Esa moneda no tiene tasa registrada | Regístrela arriba, eligiendo esa moneda |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Repita cuando vuelva la señal |

---

## 6. Explotación

**Operación › Explotación**

Explotación es el acarreo y lo que sale de la planta, camión por camión. El menú ofrece cuatro pantallas:

- **Tablero**: el resumen del día.
- **Salidas de planta**: cada camión que sale de la planta con producto, y cuántos metros cúbicos lleva.
- **Acarreos internos**: el acarreo diario y semanal, qué camión movió qué y de dónde a dónde, y lo que se le paga a cada compañía.
- **Plantas y rutas**: las minas, plantas, patios y bases, quién las opera, y las rutas entre ellos con su tarifa.

**Frentes y bancos**, **Voladuras** y **Producción por turno** existen pero están escondidas del menú (1.5). Se cuentan al final del capítulo, en 6.7.

Hay una idea que ordena las cuatro pantallas que se ofrecen: **miden y pagan, pero no mueven el inventario.** Una salida de planta no saca nada de Existencias y un viaje no mete nada. Lo que hacen es contar —metros cúbicos que salieron, viajes que se hicieron— y de esa cuenta salen el costo por m³ de **Centro de costo** y lo que se le debe a cada transportista.

### 6.1 Quién entra y quién puede hacer qué

Para entrar a cualquiera de las cuatro pantallas hace falta lectura sobre **Explotación**. Sin ella, el módulo no aparece en el menú, y quien escribe la dirección ve **Explotación no está a su alcance**.

Lo demás depende de casillas de la matriz de permisos (13.1):

| Casilla | Para |
| --- | --- |
| **Anotar lo que sale de la planta** | Anotar salidas de planta |
| **Anular una salida de planta** | Anularlas |
| **Cargar los viajes del dia** | Cargar viajes y corregir los que aún no se aprueban |
| **Anular un viaje** | Anularlos |
| **Aprobar o rechazar viajes** | Aprobar, rechazar y ajustar el precio de los viajes |
| **Ver cuanto se le paga a cada transportista** | Ver tarifas, precios y montos. No la da ningún nivel: se marca a propósito |
| **Crear rutas y cambiar lo que se paga por viaje** | Crear y corregir rutas, y ponerles tarifa |
| **Abrir, cerrar y ceder plantas** | Dar de alta, cerrar, reabrir y ceder los sitios |

Los nombres de las casillas se copian como salen en la pantalla de permisos, algunos sin tilde.

Quien no tiene la casilla de ver el pago ve una raya donde iría cada precio y cada monto, y los papeles lo dicen: **No se muestran: hace falta la casilla de ver el pago**.

**Quién aprueba los viajes de un sitio:** su **Responsable**, que se pone en Plantas y rutas, quien tenga la casilla **Aprobar o rechazar viajes**, o el gerente general.

En Plantas y rutas, lo que se escribe se guarda en mayúsculas.

### 6.2 El tablero

**Operación › Explotación › Tablero**

La pantalla de entrada: **Acarreo y salidas de planta, camión por camión. Los frentes y el parte de turno están en obra.**

Arriba, dos cifras del día: **Salidas de hoy**, con cuántos camiones salieron, y **Metros cúbicos de hoy**, **Estimados por la carga útil del camión**. Solo cuentan las salidas que no se anularon.

Debajo, tres atajos: **Anotar una salida**, **Acarreos internos** y **Plantas y rutas**, cada uno con lo que se hace ahí. A cada persona le salen los que su permiso alcanza.

### 6.3 Salidas de planta

**Operación › Explotación › Salidas de planta**

**Salidas de producto de la planta, camión por camión. Es la medición de referencia: los metros cúbicos corresponden a la carga útil estimada del camión.**

Se trabaja un día a la vez: arriba dice **Hoy** y la fecha, con el botón **Ver otro día**. Mirando otro día, lo avisa: **Está mirando otro día. Lo que anote se guarda con esa fecha.**

A la izquierda está el formulario y a la derecha la lista, **Lo que va saliendo**, con su total del día: cuántas salidas y cuántos metros cúbicos. Cada fila dice el camión, el producto, el número de la salida y los metros cúbicos, o **Sin medir**. Las anuladas se quedan en la lista, atenuadas, pero no suman.

#### Anotar una salida

1. Elija el **Camión**. Si hay pocos camiones salen como botones, uno por placa; si hay muchos, como una lista con buscador.
2. Elija el **Producto**: **Solo los que se miden en metros cúbicos: es lo que sale a granel de la planta.**
3. Revise los **Metros cúbicos (estimado)**: **Se llena solo al elegir el camión**, con su carga útil. Si trajo otra cosa, cámbielo. Si el camión no tiene carga útil cargada, póngalos a mano o la salida queda **Sin medir**.
4. Pulse **Anotar salida**.

El camión y el producto se quedan puestos para la siguiente, que es lo normal cuando el mismo camión va y viene con lo mismo.

**Las salidas de planta no se corrigen: se anulan.** Quien tiene la casilla de anular ve el botón en cada fila. La ventana pide un **Motivo** y dice lo que pasa: **No se borra: queda anulada con el motivo. Si ya entró al centro de costo, allí aparece para reversarla.**

**Para qué sirve todo esto.** Cada salida es el denominador del **Costo por m³** de **Centro de costo**: lo que costó la caja, dividido entre lo que salió de la planta. Sin salidas de planta anotadas, Centro de costo no puede dar ese número.

### 6.4 Acarreos internos

**Operación › Explotación › Acarreos internos**

**Control diario y semanal de viajes por camión, compañía y ruta. Cada viaje nuevo queda pendiente de aprobación del responsable antes de contar para el pago.**

Tiene tres pestañas: **Acarreos del día**, **Reporte semanal** y **Registro de pago**.

#### Acarreos del día

Arriba se elige la **Fecha de operación** (con flechas para moverse de día), junto a los botones **Imprimir el día**, **Reporte de operaciones**, **Tarifas vigentes** y **Registrar acarreo**, seguidos de cuatro tarjetas con el resumen del día (**Viajes aprobados**, **Volumen del día**, **Camiones activos hoy** y **Monto del día**).

Cuenta con una barra de búsqueda y desglose para localizar camiones por **placa**, **nombre o modelo** (p. ej. *Kodia rojo*), **chofer** o **compañía**, filtrar por **Ruta** o pulsar el botón **Solo con viajes** para ocultar los camiones en cero. Al tocar cualquier camión —tenga o no viajes ese día— se abre su ficha de **Historial y desglose de viajes**, donde puede consultar ese día, la semana (lunes a domingo), el mes o un rango libre, imprimir su PDF individual o descargar su CSV.

#### Cargar viajes

Lo hace quien puede cargar viajes (6.1), desde el bloque superior **Registrar acarreo rápido** (o pulsando **+** en la fila del camión):

1. Busque y elija el **Camión** (por placa, modelo, chofer o compañía) y la **Ruta**.
2. Elija la **Carga**: **Con la carga completa** (los metros cúbicos salen de la carga útil del camión), **Con carga parcial** (hay que decir cuántos traía) o **Vacío**.
3. Escriba la **Cant. viajes**. **La cantidad se suma a los que ya tenga** ese camión en esa ruta ese día; no los reemplaza.
4. Si la ruta es de precio libre o su tarifa es un rango, diga el **Precio por viaje (USD)**.
5. Pulse **Cargar**.

El precio lo pone la ruta. Si tiene tarifa fija, se copia la vigente en la fecha del viaje, y cambiar la tarifa después no toca los viajes ya cargados. Si es un rango, el precio tiene que caer dentro. Si es de precio libre —es lo que se hace con la coraza, que se cuadra con el pedido—, lo dice quien carga.

#### Reporte semanal (Lunes a Domingo)

La pestaña **Reporte semanal** arma el corte operativo de **lunes a domingo**:

- Permite navegar con **Anterior**, **Esta semana** o **Siguiente**, y filtrar por **camión/modelo/chofer**, **Compañía** o **Ruta**.
- Muestra las tarjetas de resumen semanal, el **desglose semanal por ruta** y la **matriz por compañía y camión** con las columnas **Lun, Mar, Mié, Jue, Vie, Sáb, Dom**, **Total**, **m³** y **Monto**, más el subtotal de cada compañía. Tocar cualquier camión o día abre sus viajes detallados.
- Permite exportar el **PDF semanal** en formato horizontal, **Descargar CSV** y copiar el **Resumen WhatsApp** de la semana.

#### Aprobar, rechazar y ajustar el precio

**Todo viaje nuevo nace «Por aprobar» y no cuenta para el pago hasta que alguien lo aprueba.** Los pendientes del día salen arriba, en el bloque **Por aprobar**, agrupados por camión y ruta, con los botones **Aprobar** y **Rechazar**, y **Ajustar precio** para quien ve el dinero. Quien no puede decidir sobre un grupo lee **Lo decide el responsable**.

- **Ajustar precio** sirve para el viaje que volvió a medias o vacío: se pone el precio nuevo a los viajes marcados, con un motivo, y queda escrito lo que traían de la ruta.
- **Rechazar** pide un motivo, que lee quien los cargó. **Un viaje rechazado no cuenta ni se paga, y no se puede volver a aprobar**: si fue un error de carga, se carga de nuevo.

El bloque solo enseña los pendientes del día elegido; los de otros días se ven cambiando la fecha.

#### Corregir y anular

En el detalle de un camión, cada viaje que aún no se aprueba tiene **Corregir**, para la hora y los metros cúbicos. **Solo se corrige lo que todavía no se ha aprobado.**

**Anular** está en cualquier viaje que siga contando, para quien puede anular (6.1): **El viaje deja de contar y de cobrarse, pero la fila se queda, y su número no se reutiliza.** El hueco queda a la vista para poder explicarlo. En la pantalla, sí. El papel del día, en cambio, por defecto deja fuera anulados y rechazados y vuelve a numerar los que quedan; para verlos en el papel hay que marcar **Incluir anulados y rechazados** en la vista previa.

#### Registro de pago

**No paga nada.** Es la consulta de lo que se le debe a cada empresa, para imprimirla o descargarla:

- **Ver**: **Un día** o **Rango de fechas**, con atajos (**Hoy**, **Ayer**, **Esta semana**, **Este mes**, **Mes pasado**), y la **Empresa**.
- **Imprimir el día** o **Imprimir el período**, en PDF.
- **Descargar el día** o **Descargar el período**, en hoja de cálculo.

Solo cuentan los viajes aprobados y los de antes de que existiera la aprobación. Lo que se paga de verdad pasa por **Centro de costo**, que es donde se aceptan los viajes como costo.

#### El reporte de operaciones

**Reporte de operaciones** arma el mensaje del día que se manda por WhatsApp: **Se copia y se pega tal cual: no se guarda en el sistema.** Se le añaden las **Novedades del día** —lo que el sistema no sabe— y se copia con **Copiar el mensaje** o se baja con **Descargar .txt**.

Conviene saber cómo cuenta, para leerlo bien:

- Cuenta los viajes **a planta fija, a lavado y de coraza**, que son los tres tramos de antes de que existieran las rutas. Los viajes de una ruta creada después no entran en esa cuenta.
- El número de viajes incluye los que esperan aprobación, pero **los metros cúbicos solo suman lo aprobado**. Si todo está por aprobar, el volumen sale como que no se puede calcular.

### 6.5 Plantas y rutas

**Operación › Explotación › Plantas y rutas**

**Minas, plantas, patios y bases de la operación, con su operador y las rutas entre ellos con su tarifa por viaje.**

#### Sitios

Un sitio es una **Mina**, una **Planta**, un **Patio**, una **Base** u **Otro**. Cada uno dice quién lo opera —la empresa, la gobernación o un aliado— y desde cuándo, quién es su **Responsable** y cuál es su **Patio de inventario**, que es el almacén de Inventario donde queda su material.

Bajo el nombre de cada sitio abierto, en otro color, sale lo que le falta para trabajar: sin patio, sin responsable, sin rutas encendidas, o una ruta sin tarifa.

- **Nuevo sitio** abre un formulario en dos pasos, **Identificación** y **Operación e inventario**. El código no se cambia después.
- **Ceder u operador** cambia quién lo opera desde una fecha. El de antes queda en la historia hasta el día anterior. El material del patio y las máquinas solo pasan al nuevo operador si se marcan.
- **Cerrar** pide fecha y motivo, y antes de cerrar enseña lo que lo impide —viajes por aprobar, traslados o salidas pendientes, mantenimientos abiertos— y lo que conviene tener presente. Desde esa fecha no se cargan viajes que salgan del sitio o lleguen a él. Su patio sigue abierto.
- **Reabrir** lo devuelve al instante, sin confirmación. Al reabrirlo, la fecha y el motivo del cierre dejan de verse en la pantalla; quedan solo en la auditoría.

#### Rutas

Una ruta une dos sitios, y es por donde se cargan los viajes. Entre los mismos dos sitios puede haber más de una. Cada ruta tiene **una tarifa fija, un rango** (cada viaje dice cuánto se paga dentro de él) **o precio libre**.

- **Nueva ruta** pide el **Origen**, el **Destino**, un **Nombre** si va a haber dos entre los mismos sitios, y si es de **Precio libre**. Una ruta con viajes no cambia de origen ni de destino: se apaga y se crea otra.
- **Tarifas** abre la historia de la tarifa de la ruta y deja poner una nueva, que **rige desde su fecha**. Los viajes ya cargados llevan copiado su precio y no cambian. **Si se pone una tarifa con la misma fecha que otra que ya había, la sustituye**: la historia guarda una por fecha.

El botón **Tarifas** solo sale a quien ve el dinero. Para ponerle tarifa a una ruta hacen falta las dos casillas, la de crear rutas y la de ver el pago.

### 6.6 Lo que conviene entender

#### Por dónde entra el material al patio

- **Registrar entrada**, en **Inventario › Inventario › Existencias**, admite cualquier artículo que lleve existencias, también los productos de cantera. Lo registra como una entrada sin compra, con su procedencia y su costo (7.4).
- **Salidas de planta** y **Acarreos internos** no mueven el inventario.
- **Producción por turno** también escribe entradas, pero no está en el menú (6.7).

#### Lo que se mide, se mide en metros cúbicos

Las salidas de planta se anotan en metros cúbicos, y solo con productos que se miden así. Las toneladas salen solo como equivalencia, con la densidad que tenga el artículo en el catálogo. Lo mismo el reporte de operaciones: su tonelaje es estimado.

#### Los metros cúbicos son estimados

Salvo que se escriban a mano, los metros cúbicos de una salida o de un viaje son **la carga útil del camión**, no una medición del material. Un camión sin carga útil cargada deja sus salidas **Sin medir**, y sus viajes no suman metros cúbicos aunque cuenten y cobren.

### 6.7 Frentes, voladuras y parte de turno

Estas tres pantallas llevan lo que pasa en el cerro: dónde se trabaja, cada disparo y lo que produjo cada turno. No se ofrecen desde el menú, y quien llega a su dirección ve el cartel de obra (1.5).

**Qué hacen, en corto:**

- **Frentes y bancos** anota los sitios del cerro donde se trabaja, y con qué se arranca: voladura, martillo o los dos.
- **Voladuras** registra cada disparo con su fecha, su explosivo, su responsable, su permiso y las toneladas estimadas. Se rechaza contra un frente de martillo.
- **Producción por turno** carga lo que produjo cada turno, un renglón por material, y es lo único del sistema que escribe una **Entrada de producción** en el inventario: al guardar el parte, cada renglón entra al patio elegido, con costo cero. Pide un frente activo, y cada renglón, un artículo de categoría producto. Un turno en un frente admite un solo parte. Anular un parte saca exactamente lo que ese parte metió, salvo que ya se haya despachado.

Las casillas de permiso de estas tres pantallas —ver la producción, abrir frentes, anotar y anular voladuras y partes— están en la matriz, pero no deciden nada: estas pantallas miran el nivel del módulo.

### 6.8 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| **Explotación no está a su alcance** | No tiene lectura sobre Explotación | Pulse **Volver al panel**. Si lo necesita para su trabajo, pídalo a la administración |
| «Su usuario no tiene permiso para esta acción.» | Le falta la casilla de lo que intentó hacer, y el mensaje no dice cuál | Mire en 6.1 qué casilla hace falta y pídala |
| **Su rol no registra salidas** en Salidas de planta | No tiene la casilla de anotar salidas | Pídala, o que las anote quien la tenga |
| **Sin productos medidos en metros cúbicos** | Los productos del catálogo usan otras unidades | Revise la unidad del producto en el catálogo de artículos |
| **Sin rutas abiertas** en Acarreos internos | No hay rutas encendidas con los dos sitios abiertos | Créelas o enciéndalas en **Plantas y rutas** |
| **Sin camiones registrados** | No hay camiones en la flota | Regístrelos en **Maquinaria › Equipos**, con su placa y su capacidad |
| Una ruta con **Sin tarifa: no se pueden cargar viajes** | La ruta no tiene tarifa vigente | Póngasela con **Tarifas**, en Plantas y rutas |
| **Lo decide el responsable** en un grupo por aprobar | Usted no responde por ninguno de los dos sitios de esa ruta | Que lo apruebe el responsable, quien tenga la casilla o el gerente general |
| **No se puede cerrar todavía** al cerrar un sitio | Hay algo pendiente en el sitio | La ventana dice qué y dónde se resuelve |
| «Ya existe un registro con ese dato, y no puede haber dos.» al crear una ruta | Ya hay una ruta con ese nombre entre esos dos sitios | Póngale un nombre distinto |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Reintente cuando vuelva la señal |

---

## 7. Inventario

El inventario es el libro de lo que hay. Todo lo que entra y todo lo que sale del patio, del almacén, del taller y del surtidor queda escrito en una sola lista, en orden, con la fecha, la hora, la cantidad y el nombre de quien lo registró.

Hay una idea que conviene entender antes de tocar nada, porque explica casi todo lo demás:

**La existencia no es un número guardado. Es una suma.** El sistema no tiene apuntado en ningún lado que hay 125 toneladas de granzón. Lo que tiene es la lista de movimientos, y cada vez que se abre la pantalla los suma. Por eso el número nunca puede quedar desactualizado ni desincronizarse: no existe hasta que se calcula.

De ahí se desprende la consecuencia práctica: **para cambiar una existencia hay que escribir un movimiento**. No hay otra forma. No se puede corregir el número directamente, ni siquiera siendo administrador.

En el menú, **Operación › Inventario** tiene tres entradas: **Inventario**, **Almacenes y talleres** y **Solicitudes de pedido** (9.6). **Inventario** es la pantalla principal, la de MGG (7.3), y lleva las pestañas **Inventario · Existencias · Catálogo · Movimientos**; Almacenes y talleres, las pestañas **Almacenes y patios · Talleres · Dueños del material**. El almacenista trabaja desde el teléfono, en **📦 Inventario y Almacenes** (7.14). Lo que sale del almacén —las salidas y los traslados— se pide y se sigue en su propio módulo, **Salidas y traslados** (capítulo 26).

**Cuando un artículo baja de su mínimo, el sistema avisa solo** en la campana, a almacén y a compras (3.3).

**Desde el 11/11/2026 el inventario lleva solo los materiales de venta** (las arenas, las piedras, la coraza, el gavión, el polvillo y el filtro) y el combustible. Quedan el **Almacén General** (ahí recibe Compras), los patios, los tanques y **En camino** (el de los traslados). Lo demás se borró a pedido de la gerencia, con respaldo en la base.

**Lo que se trajo de MGG ese día:**

- **La ficha del producto** pide también la **ubicación física** (estante, pasillo o pila), un **alias** con el que se le busca, **modelo**, **fabricante**, **color** y un **umbral de reabastecimiento propio** en % del mínimo. Si no se pone, manda la clase ABC (A 120 %, B 100 %, C 80 %). La tabla lo marca con **★** y el buscador mira también el alias, el modelo y la ubicación.
- **+ Nuevo producto** en la PC trae, como en el teléfono, el **stock inicial**: almacén, cuánto hay y el costo de cada uno.
- **Subalmacenes:** al crear o editar un almacén, **Es sección de** lo cuelga de otro (una sección, un estante o una pila). La lista de Almacenes los enseña en árbol, con **↳**.
- **✎ Editar** en Salidas y traslados (26.2): una solicitud se corrige antes de entregarla. Si ya estaba aprobada, vuelve a **Por aprobar**.

### 7.1 Quién entra y quién puede registrar

Hay dos puertas distintas, y conviene no confundirlas.

La primera es **ver el módulo**. Depende del permiso sobre Inventario que la administración le haya dado a su usuario. Sin él, Inventario no aparece en el menú, y quien escribe la dirección a mano ve una tarjeta con un candado: **Inventario no está a su alcance**.

La segunda es **poder registrar**, y no la decide una sola cosa:

| Qué se ve | Qué hace falta |
| --- | --- |
| En **Existencias**, la cabecera —**Acta de conteo físico**, **Registrar entrada**, **Solicitar salida**, **Trasladar** y **Mandar al taller**— y en cada fila **Solicitar salida**, **Contar** y **Al taller** | El rol **Almacén**, o ser administración |
| **Deshacer**, en **Movimientos** y en la trazabilidad, y **Llegó**, en **Material de clientes por recibir** | El rol **Almacén**, o ser administración |
| En la pantalla de inventario, **↕** y **⇄** en cada fila | **↕**: el rol **Almacén**, o lectura sobre Salidas y traslados. **⇄**: el rol **Almacén** |
| **↑ Importar Excel**, **+ Nuevo producto**, **Editar** y **✕** en la pantalla de inventario | Escritura sobre Inventario |
| **Cambiar de dueño**, en la fila de un almacén | Las dos cosas a la vez: el rol **Almacén** (o administración) y **control total** sobre Inventario |
| **Categorías**, en el catálogo, y **⚙ Categorías**, en la pantalla de inventario | **Control total** sobre Inventario |
| **Corregir el costo** | Una casilla propia de la matriz de permisos (13.1), aparte del rol y del nivel |
| **Eliminar duplicado** | Solo administración |
| **Editar**, en cada fila de Existencias | Solo administración |

**Los botones de almacén cuelgan del rol, no del nivel de permiso.** Quien tiene **Control total** sobre Inventario pero no el rol Almacén ve las pantallas y no ve ninguno de esos botones, tampoco el del acta. No es un error.

Si ve las pantallas pero no ve ningún botón de acción, su usuario consulta y no registra.

### 7.2 Dos cosas que pasan en todas las pantallas

**Los nombres y las notas se guardan en mayúsculas y sin tildes.** La eñe se conserva. Así, buscar «CAMIÓN» y «camion» encuentra lo mismo.

**Lo que registra otra persona aparece sin recargar la pantalla.** Si almacén registra una entrada mientras usted mira las existencias en la oficina, la cifra cambia sola.

### 7.3 La pantalla de inventario

**Operación › Inventario › Inventario**

Es la pantalla por la que se empieza, y es la de MGG con el aspecto de este sistema. Arriba dice **⬢ Inventario** y, debajo, **Catálogo de productos.** seguido de la regla con la que se encienden las alertas: **Política ABC · A 120% · B 100% · C 80% del stock mínimo** (se explica más abajo).

Debajo de la barra de botones van las pestañas **Inventario · Existencias · Catálogo · Movimientos**. Las otras tres son las de siempre (7.4, 7.8 y 7.6).

#### La barra de botones

| Botón | Qué hace | Quién lo ve |
| --- | --- | --- |
| **📱 Vista teléfono** | Abre la pantalla del almacenista, **📦 Inventario y Almacenes** (7.14) | Todos |
| **Recepciones** | Lleva a **Solicitudes de pedido › 📥 Recepciones por recibir** (9.13). Si hay órdenes esperando mercancía, lleva el número | Todos |
| **⚙ Categorías** | Abre **Categorías y medidas de inventario**: crear, depurar y eliminar categorías y unidades | **Control total** sobre Inventario |
| **↓ Plantilla** | Baja `plantilla-articulos.xlsx`, la misma de **Cargar artículos por planilla** (7.10) | Todos |
| **Planilla de entrada (PDF)** (12/11/2026) | Imprime en blanco la **Planilla de entrada de material**, para llenarla con bolígrafo y pasarla después a **Registrar entrada**. Ver **Planilla de entrada para llenar a mano**, más abajo en este capítulo | Todos |
| **↑ Importar Excel** | Abre **Importar inventario desde Excel** | Escritura sobre Inventario |
| **📊 Resumen** | Abre **📊 Resumen de Inventario** | Todos |
| **⚠ Sin costo** | Abre **Productos sin costo**. Sale solo si hay algo que entró sin valorar y sigue en un almacén, con cuántos | Todos; cargar el costo pide la casilla de corregir costos |
| **🗄 PRODUCTOS DESHABILITADOS** | Abre **Productos deshabilitados**. Sale solo si hay alguno, con cuántos | Todos |
| **↓ Exportar** | Abre **Exportar inventario** | Todos |
| **+ Nuevo producto** | Abre la ficha de un artículo nuevo, en el catálogo (7.8) | Escritura sobre Inventario |

#### Las cuatro cifras

| Rótulo | La línea de abajo |
| --- | --- |
| **Productos activos** | **SKUs en catálogo** |
| **Valor del inventario** | **stock × precio**. Sin permiso para ver el valor, la cifra es un guion y debajo dice **Sin permiso para ver el valor** |
| **En estado crítico** | **requieren atención**, en rojo, o **todo en orden** |
| **Movimientos de hoy** | **Entradas, salidas y traslados** |

Las tres primeras siguen a los filtros de almacén y de dueño: mirando un almacén, cuentan lo de ese almacén.

#### ⚠ Stock crítico y productos a reabastecer

Debajo de las cifras, y solo si hay algo, una tarjeta con borde rojo si hay críticos o amarillo si no. Se titula **⚠ Stock crítico** o **Productos a reabastecer**, y a la derecha dice cuántos: **3 críticos · 5 a reponer**.

- Los críticos son botones rojos con **código · stock/mínimo unidad**: **REP-0012 · 3/10 UND**. Al pasar el ratón: **Stock 3 < mínimo 10**.
- Los que hay que reponer son botones grises con su letra ABC delante y **código · stock unidad**. Al pasar el ratón: **Stock 11 ≤ umbral 12 (clase A)**.
- Salen ocho de cada grupo. Si hay más de dieciséis, al final dice **…y 4 más**: el filtro **Stock** los enseña todos.

**Pulsar un botón abre la trazabilidad del artículo** (7.9).

Al lado va la tarjeta **Material de clientes por recibir**, cuando la hay. Cuando un cliente paga una factura con material (21.2), aquí se ve lo que está por llegar: cuánto, de qué, de quién, a qué almacén y cuánto vale. Su subtítulo lo dice: **Pagos con material de facturas de venta. La factura no baja hasta que aquí se confirme que el material llegó al patio.** El botón **Llegó** lo ve el rol Almacén; los demás ven **Lo confirma almacén**. Al confirmar, el material entra con el costo acordado y la factura baja lo que el material vale. La ventana lo advierte: **Esto no se deshace: el material queda en el patio y el cobro registrado. Si no llegó completo, no lo confirme; que Facturación anule este cobro y lo registre con la cantidad real.**

#### La regla de las alertas

Es la de MGG, y es la misma que usan los avisos de la campana (3.3):

1. **Cada artículo tiene una clase, A, B o C, según lo que vale lo que hay.** Se ordenan de más a menos valor: los que suman el primer 80 % del valor del inventario son **A**, los que llevan hasta el 95 % son **B** y el resto, con lo que no tiene valor, **C**. Lo caro se vigila antes.
2. **El umbral es el mínimo multiplicado por el porcentaje de su clase**, redondeado hacia arriba: A 120 %, B 100 %, C 80 %. Un artículo A con mínimo 10 avisa al llegar a 12.
3. **Crítico** es estar por debajo del mínimo. **Reabastecer** es estar en el umbral o por debajo, sin llegar a crítico.

Tres cosas que conviene saber:

- **Un artículo con mínimo cero no avisa.** No está bajo mínimo: está sin configurar. El mínimo se pone en su ficha (7.8) o con la planilla (7.10).
- **La alerta cuenta solo lo propio.** «Bajo el mínimo» es una señal de compra, y solo se compra lo de la empresa: lo de la gobernación ni enciende ni apaga la alerta.
- **Sin permiso para ver el valor, todo es C**, porque la clase sale del valor.

#### Los filtros

- **Buscar**: **Buscar: nombre, código, medida, marca… (ej. clavo media pulgada)**. Busca por palabras, en cualquier orden.
- **Categoría**, con casillas: **Marcá una o varias categorías**. Sin ninguna marcada dice **Todas las categorías**.
- **Almacén**, que empieza en **Todos los almacenes**. Los talleres llevan **· taller** detrás. Mirando un almacén, solo salen los artículos que han pasado por él.
- **Dueño**, que empieza en **De todos**. Solo aparece si hay más de un dueño.
- **Clase ABC**: **Todas las clases**, **Clase A**, **Clase B** o **Clase C**.
- **Stock**: **Todo el stock**, **Crítico**, **Reabastecer (no crítico)**, **Stock óptimo** o **Sin existencias**.

**Los tanques de combustible y lo que va de camino no salen en esta pantalla**, ni en sus cifras: el combustible se lleva en su módulo (capítulo 20).

#### La tabla

| Columna | Qué muestra |
| --- | --- |
| **SKU** | El código del artículo |
| **Producto** | El nombre y, debajo, una barra que se llena hasta el umbral: verde, amarilla cuando baja de tres cuartos y roja en crítico |
| **Categoría** | |
| **ABC** | La clase |
| **Stock en todos los almacenes** | Cambia con los filtros: **Stock en ALMACÉN GENERAL**, **Stock en todos los almacenes · de GOBERNACIÓN**. Lleva **⚠ crítico** o **reabastecer** cuando toca, y **4 de otros dueños** si hay material ajeno |
| **Umbral** | **≤ 12**, o un guion si no tiene mínimo. Al pasar el ratón: **10 mín × 120%** |
| **Precio UND** | El costo promedio por unidad, en dólares |
| **Valor** | Stock por precio |
| **Estado** | **Activo**. Los deshabilitados no salen aquí: están en **🗄 PRODUCTOS DESHABILITADOS** |

La lista va en orden alfabético y se pinta de doscientos en doscientos, con el botón **Ver 200 más de 640** al pie.

#### Lo que se hace con cada fila

| Botón | Qué hace | Quién lo ve |
| --- | --- | --- |
| **📋** | **Trazabilidad**: el stock por almacén y por dueño y el kardex (7.9) | Todos |
| **↕** | **Movimiento**: entrada, salida, transferencia o ajuste de ese artículo | El rol Almacén, o lectura sobre Salidas y traslados |
| **⇄** | **Mover**: pasarlo de un almacén a otro, directo | El rol Almacén, si hay stock |
| **Editar** | La ficha de corrección del catálogo (7.8) | Escritura sobre Inventario |
| **✕** | **Borrar producto** | Escritura sobre Inventario |
| **⋯** | **Más acciones**, las propias de este sistema | Según cada una |

**↕ Movimiento.** La ventana **Movimiento · REP-0012** pregunta primero el **Tipo de movimiento**:

| Tipo | Qué hace |
| --- | --- |
| **Entrada (suma stock)** | Una entrada sin compra, como **Registrar entrada** (7.4): almacén, cantidad, **Costo unitario del proveedor**, **Moneda** y la casilla de lo que no se sabe cuánto costó. Compara el costo con el de siempre y avisa si se sale |
| **Salida (resta stock)** | Una salida de verdad, con para quién sale. Si usted puede aprobar salidas de ese almacén y entregarlas, el botón dice **Registrar salida** y sale en el acto, con su nota; si no, dice **Pedir salida** y queda **Por aprobar** (26.2). Al terminar, **Ver en Salidas** |
| **Transferencia a otro almacén** | Un traslado directo, con su **Almacén destino**. El botón dice **Transferir** |
| **Ajuste manual (cualquier signo)** | Un ajuste por conteo, con **Signo del ajuste**: **+ aumenta stock** o **− disminuye stock** |

El **Motivo del movimiento** es obligatorio en los cuatro, con atajos según el tipo —**Compra sin orden de compra**, **Entrega a personal**, **Reposición del almacén**, **Conteo físico**…—. Antes de guardar, la **Vista previa** dice cómo queda el almacén: **12 → 20 (+8)**, y en una entrada, cómo queda el costo promedio.

**⇄ Mover.** La ventana **Mover · BOMBA DE AGUA** pide **Desde**, **Almacén destino** y la cantidad, y se confirma con **Mover**. Es la misma transferencia directa del movimiento.

**✕ Borrar producto.** No borra la historia: deshabilita el producto. Pide **¿Por qué se da de baja?** y, para confirmar, escribir el nombre del producto. El producto pasa a **🗄 PRODUCTOS DESHABILITADOS**, de donde se reactiva.

**⋯ Más acciones** abre las que este sistema tiene y MGG no: **Contar** (conteo físico, 7.4), **Corregir el costo**, **Al taller**, **Cambiar de dueño**, **Ver dónde está** y, solo para administración, **Eliminar duplicado**. Si el artículo está en más de un almacén, primero pregunta en cuál.

#### Los botones de la cabecera, uno por uno

**📊 Resumen de Inventario.** El período se elige con **Hoy**, **Semana** o **Mes**, o con **Desde** y **Hasta**. Arriba, **VALOR TOTAL INVENTARIO** y las cifras de **PRODUCTOS NUEVOS**, **SALIDAS** y **TRASLADOS** del período; cada una se pulsa para ver su detalle. Debajo, **Total por almacén**: tocar un almacén enseña sus productos, y tocar un producto abre su trazabilidad. **↓ PDF (vista previa)** saca el resumen en papel.

**Exportar inventario.** Filtra por **Texto (SKU o nombre)**, **Almacén**, **Unidad** y **Estado**, y baja lo filtrado con **↓ PDF** o **↓ Excel**.

**Importar inventario desde Excel.** **↓ Plantilla** y **Elegir archivo**. Antes de escribir nada enseña cuatro cifras —**Total filas**, **Válidas**, **Ya existen / duplicadas** y **Con error**—, los **Errores por columna** y el **Detalle de filas**. La casilla **Actualizar precio y stock de los que ya existen** decide qué pasa con lo repetido. Se importa con **↑ Subir archivo**. Para corregir fila por fila está el enlace **Corregir fila por fila en la carga completa**, que lleva a 7.10.

**Productos sin costo.** Lo que entró sin valorar y sigue en algún almacén, con **Buscar** y **Almacén**. En cada fila se escribe el **Costo unitario** y la **Moneda**; si el artículo se compró antes, la fila propone el costo: **sugerido de OC-2026-0012**. **Guardar 3 con costo** les pone costo a todos los que lo tienen escrito. La existencia no cambia: el libro deja la corrección como un ajuste de costo. Lo hace quien tiene la casilla de corregir costos; los demás leen **Cargar el costo lo hace quien tiene permiso para corregir costos.**

**Productos deshabilitados.** Los productos dados de baja, con **Buscar**, **Categoría**, **Unidad**, **Último almacén**, **Dado de baja por** y fechas. **↻ Reactivar** pide **¿Por qué vuelve?** y lo devuelve a la lista.

**Categorías y medidas de inventario.** Las categorías y las unidades del catálogo, en una sola ventana. Las del sistema no se eliminan.

#### Qué hacer en el inventario y primera vez

Al pie, plegado, queda lo que antes era el tablero de inventario: los atajos agrupados por el orden en que hacen falta y una nota para quien empieza.

| Bloque | Atajos |
| --- | --- |
| **Poner el almacén en marcha** | Va numerado, 1 a 3: **Cargar el catálogo**, **Abrir los almacenes**, **Cargar el saldo inicial** |
| **El día a día** | **Llegó una compra**, **Sacar material** y **Trasladar a otro almacén**. Los dos últimos llevan a **Salidas y traslados** |
| **Revisar y cuadrar** | **Contar el almacén**; **Reponer lo que falta (3)** cuando hay artículos en el mínimo, o **Ver lo que está por debajo del mínimo** cuando no; y **Ver qué le pasó a un artículo** |

**La existencia no se escribe a mano: se deduce del libro.** Registrar una entrada no es escribir *hay cuarenta*: es anotar que entraron cuarenta y cuánto costaron, y la existencia sube como consecuencia. La diferencia importa el día que alguien pregunta de dónde salieron.

### 7.4 Existencias

**Operación › Inventario › Inventario**, pestaña **Existencias**

Es la segunda pestaña de la pantalla de inventario, y la mirada de siempre: cuánto hay de cada cosa, dónde está y cuánto vale, almacén por almacén. Desde el detalle de un almacén, **↕ Mover material** lleva aquí con ese almacén elegido (7.11), y el **Contar** de **⋯ Más acciones** también (7.3). Desde aquí se registra lo que entra sin una compra de por medio, se cuenta, se pide una salida, se traslada y se manda al taller.

**Primero todo, después dónde.** La pantalla abre con **el total de la empresa**: una fila por artículo, sumando todos los sitios. Su descripción lo dice: **Existencias totales de la empresa. Seleccione un almacén o taller para consultar y mover su contenido.** Con un almacén elegido, cada fila es lo que hay en ese sitio.

#### Qué se ve

Arriba, si hay artículos en el mínimo o por debajo, aparece una franja ámbar: **3 artículos en el mínimo o por debajo**, seguida del enlace **Ver solo esos**, que se convierte en **Ver todo** al pulsarlo. Solo se controlan los artículos que tengan una existencia mínima distinta de cero.

Los filtros son **Buscar**, que acepta el nombre o el código del artículo, y **Almacén**, que empieza en **Todo el inventario**; los talleres llevan un **· taller** detrás del nombre. Si hay material de más de un dueño aparece además **Dueño**, que empieza en **De todos**. **Lo que está en cero no se ve**, salvo lo que está en el mínimo o por debajo; el enlace **Mostrar lo que está en cero** lo enseña.

Encima de la lista, una franja con el nombre del sitio —o **Toda la empresa**— y cuatro cifras: **Tiene**, cuántos artículos; **Vale**, a costo promedio; **Por reponer**, que al pulsarlo deja solo lo bajo; y **Traslados**. Si el sitio es de otro dueño, la franja lo dice: **Este material está a disposición de la cantera pero no es suyo: lo que valga no suma al patrimonio de la empresa.**

La lista tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Artículo** | Nombre y, debajo, el código |
| **Existencia** | Cantidad y unidad. Con la etiqueta **Mínimo** si está bajo |
| **Almacén** | El sitio. Viendo el total se llama **Repartido en** y dice **3 sitios** |
| **Costo prom.** | Lo que cuesta en promedio cada unidad, en dólares |
| **Valor** | Existencia por costo promedio |

Debajo de la cantidad pueden salir más líneas, y solo cuando hace falta:

- **10 disponibles · 4 en manos de alguien**, si hay unidades entregadas a alguna persona. Es la distinción del apartado 7.12: existir no es estar disponible.
- Cuánto es de la empresa y cuánto de otros dueños, viendo el total.
- **≈ 45 M3**, la otra medida, en los materiales a los que se les cargó la densidad.

**El valor solo lo ve quien tiene permiso para verlo.** Sin él, en lugar de la cifra dice **Sin permiso para ver el valor**.

**Las acciones cuelgan de un sitio, no del total.** Viendo el total, la fila ofrece **Ver dónde está**, que abre el desglose: cada sitio con su cantidad y su costo por unidad, apagado si está en cero, y ahí los botones de cada sitio. Si el artículo está en un solo sitio, **Contar** sale ya en la fila. El material sale de un sitio concreto y de ahí se descuenta.

#### Registrar entrada

El botón **Registrar entrada** abre **Entrada de material**. Es **Para lo que entra sin una compra de por medio: el saldo con el que arranca el almacén, algo comprado por fuera, material que trae alguien.**

**Entran varios artículos de una vez.** El almacén se elige una sola vez y debajo van **Renglón 1**, **Renglón 2**… con el botón **Añadir otro artículo** y un enlace **Quitar** en cada uno.

1. Pulse **Registrar entrada**.
2. Elija el **Almacén**. Si el almacén es de otro dueño, la ventana avisa de que lo que entre será suyo.
3. En cada renglón: el **Artículo** —del catálogo entero, no solo de lo que ya tiene existencia—, la **Cantidad**, el costo por unidad y la **Moneda**.
4. Si viene al caso, llene la **Referencia**: **Quién lo trajo, o el número de una factura de fuera.**
5. Escriba la **Procedencia**, de al menos cuatro letras: **Queda en el libro y no se puede editar después.**
6. Pulse **Registrar**.

**El costo se escribe en la moneda en que se pagó, y el sistema convierte** a dólares con la tasa del día. La moneda nace vacía a propósito: hay que elegirla.

**Si no se sabe cuánto costó**, se marca **Donación, o no se sabe cuánto costó**: **Entra sin costo y queda pendiente de valorar.** No es lo mismo que costo cero.

**El sistema compara el costo con el que ya tiene ese artículo en ese almacén.** Si es la primera vez que entra ahí, o si el costo se sale mucho de lo de siempre, lo dice antes de guardar y pide marcar una casilla para seguir: **Lo comprobé con la factura, también la moneda**, o **Es correcto, guárdelo así — quedará anotado en el movimiento**. Es lo que evita el cero de más.

#### Solicitar salida

**Desde Existencias no se saca material: se pide.** **Solicitar salida**, en la cabecera o en la fila de un sitio, lleva a **Salidas y traslados › ↘ Salidas** con la solicitud abierta, y desde la fila ya con el artículo y el almacén puestos. La salida no descuenta nada hasta que la aprueba quien responde por el almacén y alguien de almacén la entrega. Todo el circuito está en 26.2.

#### Contar (conteo físico)

Contar no es corregir el sistema a mano. Es declarar lo que se contó y dejar que el sistema calcule y registre la diferencia.

1. Pulse **Contar** en la fila del artículo, o en su sitio dentro de **Ver dónde está**.
2. En **Cantidad contada** viene puesta la existencia que dice el sistema. **Escriba encima lo que contó de verdad.**
3. Debajo aparece la cuenta hecha: **Diferencia: −15 TON**.
4. Si en ese sitio hay material de varios dueños, elija de cuál es lo contado.
5. Escriba el **Motivo**.
6. Pulse **Registrar**.

Si hay diferencia, el sistema escribe un movimiento de ajuste **por la diferencia**, nunca por el total contado, y lo valora al costo promedio. Un faltante, por lo tanto, también baja el valor del inventario.

**Si lo contado coincide con lo que dice el sistema, el conteo se guarda igual**, y no se escribe ningún movimiento: no hay nada que corregir. Queda constancia de que se contó, que es justo lo que sirve para saber, por ejemplo, en qué envases está lo que hay. Por eso no hace falta tocar el número para registrar un conteo que cuadra; lo que no conviene es registrarlo sin haber contado.

La nota del ajuste queda compuesta sola, con lo contado, lo que decía el sistema y el motivo: «Conteo físico: 110 KG contra 125 KG en sistema. SE MOJÓ EL LOTE DEL FONDO». Si se contó por envases, lo contado va desglosado: «Conteo físico: 2 TAMBOR y 10 L = 410 L contra 425 L en sistema. SE DERRAMÓ AL TRASVASAR».

Se cuenta **un artículo y un sitio a la vez**. Si el artículo se lleva en varios envases, el enlace **¿Contó envases de varios tipos?** deja anotar cuántos de cada uno.

#### Trasladar

**Trasladar** abre **Nuevo traslado**, que es el mismo de **Salidas y traslados › ↔ Traslados** (26.3), con sus tres formas: **Pedir material de otro almacén**, **Enviar material a otro almacén** y **Traslado directo**. Si hay un almacén elegido, llega como origen.

#### Mandar al taller

**Mandar algo al taller no es sacarlo, porque vuelve.** Por eso tiene su propia operación.

Hay dos puertas: **Mandar al taller** en la cabecera, y **Al taller** en la fila. **El de la fila solo aparece en los artículos que se pueden mandar al taller**, según su ficha (7.8).

La ventana **Mandar material al taller** pide el **Taller**, la cantidad, el **Motivo** —**Lo que se sabe ahora. El trabajo realizado se anota al cerrarla.**—, la **Urgencia**, la **Especialidad**, la **Fecha de salida** y los **Días estimados**: **Si se pasa, el taller lo marca en su cola.** Desde la cabecera pide además el artículo y de dónde sale.

**El taller puede rechazar el trabajo por su oficio.** La ayuda lo advierte: **Si el taller declaró sus oficios y este no está, no lo acepta.** Los oficios de cada taller se editan en 7.5.

**La vuelta se registra desde Talleres** (7.5). Lo que no vuelva queda como merma del taller.

#### Cambiar de dueño

**El material no se mueve; cambia de dueño.** Sirve cuando lo que está en un almacén pasa a ser de otro, por ejemplo una donación con su acta. Pide el **Dueño anterior**, el **Dueño nuevo**, la cantidad, la **Fecha**, el **Valor acordado (USD)** —**Es el total, no el unitario. Solo se llena si el acta dice otra cifra.**— y un **Motivo** de al menos diez letras: **Con detalle: el acta, la factura o el acuerdo que lo respalda.** Solo aparece si hay más de un dueño registrado.

#### Corregir el costo

Cuando un costo se cargó mal. La ventana lo explica: **No se cambia ninguna cantidad: sale todo al costo de ahora y vuelve a entrar al correcto, y los dos renglones quedan en el historial.** Pide el **Costo correcto por unidad**, la **Moneda de la factura** y, si no es en dólares, la **Fecha de la factura**, y enseña antes de guardar el valor de ahora, el corregido y el ajuste en libros. Si parte del material ya salió al costo malo, lo dice: esa parte no se recupera, porque ya se cargó a una máquina o a un centro de costo. El **Motivo** lleva al menos diez letras: **Queda en el movimiento y se avisa a administración y gerencia.**

#### Cambiar de envase

Solo dentro de **Ver dónde está**, y en los artículos que se llevan en varios envases. **Los litros no cambian: cambia en qué están.** Se dice qué sale —**De aquí sale**— y cómo queda —**Y queda así**—, y las dos orillas tienen que sumar lo mismo; la cuenta lo dice con **Cuadra**. Cierra con **Anotar el cambio**.

#### Eliminar duplicado

Solo para administración, en la vista del total, para el artículo que se cargó dos veces. **Esto no genera una salida. Si el artículo nunca tuvo movimiento se borra entero; si ya tuvo, reversa cada movimiento (una corrección, no un consumo) y lo desactiva, dejando la existencia en cero. Si figura en una factura, una nota u otro documento, no se puede eliminar: se desactiva.** El motivo queda en la auditoría.

#### Editar

Solo para administración, en cualquier fila de Existencias —en el total o dentro de un almacén—. Abre la misma ficha de corrección que ya existe en **Catálogo de artículos** (7.8): nombre, categoría, unidad, mínimo y lo demás. Es un atajo para cuando el error se nota aquí, en vez de ir a buscarlo en el catálogo. **Cambiar la categoría no cambia el código**: un artículo cargado con el prefijo de otra categoría se corrige con nombre y categoría nuevos, pero el código sigue igual salvo que nunca haya salido en ningún papel —ahí es donde ayuda **Ponerle el código que le toca**, en la misma ficha (7.8).

#### La producción entra valorada en cero

**El material que produce la cantera entra al inventario sin valor.** Lo que cuesta producir una tonelada sale de la nómina, el gasoil y la voladura, y ese cálculo no pasa al inventario (15.2).

Consecuencia que hay que tener presente al mirar esta pantalla: la producción sube las toneladas del patio pero no sube el **Valor del inventario**, y arrastra el **Costo prom.** hacia abajo. El valor en dólares del material producido no es una cifra en la que apoyarse; las toneladas sí.

### 7.5 Talleres

**Operación › Inventario › Almacenes y talleres › Talleres**

Es la segunda pestaña de **Almacenes y talleres**. Un taller es un almacén más —los de tipo **Taller**—, pero se mira con otra pregunta: **Material asignado a cada taller y su consumo. El detalle por artículo está en Existencias.**

Hay una tarjeta por taller, con su nombre, su código y la etiqueta **Cerrado** si está inactivo.

**Arriba van los oficios**: unas etiquetas con lo que ahí se hace, o **Acepta cualquier trabajo** si no se declaró ninguno. El botón **Oficios** los edita, con escritura sobre Maquinaria. **Al mandar algo al taller el sistema comprueba contra esa lista**, y si el trabajo no está entre sus oficios no lo acepta.

Dentro, tres bloques:

- **En el taller ahora**: las órdenes abiertas, con su urgencia y los días que lleva dentro contra los estimados, en rojo si se pasaron. Una etiqueta dice **Sin sitio** o **Le queda sitio**, según los trabajos que admite a la vez.
- **Material asignado**: cuántos artículos tiene y cuánto valen, con la etiqueta **2 bajo mínimo** si la hay; o **Sin material recibido. Ingresa por traslado desde otro almacén o por compra recibida.**
- **Máquinas asignadas**: las que tienen ese taller como sede, con su semáforo de mantenimiento; o **Sin máquinas con sede en este taller.**

**La vuelta del material se registra aquí.** Una orden sobre material se pulsa en **En el taller ahora**, con escritura sobre Maquinaria, y abre **El material vuelve del taller**: el **Trabajo realizado**, la cantidad que vuelve —viene puesta la que entró—, el **Destino**, que **Puede no ser el mismo del que salió.**, y el **Costo del trabajo (USD)** si lo hizo un taller de fuera. Lo que no vuelve queda como merma del taller.

Al pie, **Ver su inventario**, que lleva a Existencias con ese taller ya elegido, y **Qué ha reparado**, con lo último que pasó por el taller y su costo.

Si no hay ninguno: **Un taller se crea como almacén de tipo Taller. Desde entonces recibe material, lleva sus existencias y se le pueden atribuir reparaciones.**, con el botón **Ir a almacenes**.

### 7.6 Movimientos

**Operación › Inventario › Inventario**, pestaña **Movimientos**

Es la última pestaña de la pantalla de inventario, y es el libro: **Libro de movimientos del inventario. Los registros no se editan ni se eliminan: toda corrección se asienta como un movimiento nuevo.**

Cada línea muestra el número del movimiento —**MOV-2026-0001**, que se reinicia cada año—, el tipo, la fecha y hora, quién lo registró, para quién salió si salió para alguien, y la nota. Si la nota es larga se corta, y **ver más** abre el detalle entero. La cantidad va **en verde con un más** si entró material y **en rojo con un menos** si salió.

**Los filtros son cinco**: **Almacén**, **Material**, **Clase** —**Solo entradas**, **Solo salidas** o **Solo traslados**—, **Registrado por** y un rango de fechas. **El rango se aplica sobre la fecha del movimiento** —el día en que pasó— **y no sobre el momento en que alguien lo escribió**, que es lo que manda en el orden de la lista. Los ajustes, los reversos, las correcciones de costo y los cambios de dueño solo salen sin elegir clase.

**La pantalla cuenta los 1000 movimientos más recientes.** Si hay más, lo dice: **Se están contando los 1000 movimientos más recientes, y hay más. Acote el material, la clase o las fechas para que el total sea de todo.**

Encima de la lista, un resumen de lo filtrado con **Agrupar** **Por material**, **Por usuario** o **Por mes**. Pulsar un material o un usuario del resumen filtra el libro por él.

En la cabecera, **Imprimir el libro** saca en PDF exactamente lo que se está viendo, con los filtros puestos.

En las líneas que restan, el botón **Nota** saca su papel: la nota de traslado si es la salida de un traslado, y la nota de salida en las demás.

#### Deshacer un movimiento

**El botón se llama Deshacer.** Lo ve el rol Almacén, aquí y en el kardex de la trazabilidad (7.9).

1. Busque la línea equivocada.
2. Pulse **Deshacer**: **Se escribe el movimiento contrario a MOV-2026-0007. El original se queda en el libro.**
3. Escriba el **Motivo**.
4. Confirme con **Deshacer**.

El nuevo lleva la nota «Reverso de MOV-2026-0007.» seguida de la explicación. Después se registra el movimiento correcto.

Tres reglas que conviene saber de antemano:

- **Un movimiento deshecho no se vuelve a deshacer**, ni se deshace dos veces. Si se equivocó al deshacer, registre el movimiento que corresponda.
- **Un traslado con número propio no se deshace desde aquí**: lo pedido o en camino se cancela, y lo recibido se devuelve con un traslado de vuelta (26.3). Un traslado sin número propio sí se deshace, y entonces se escriben dos líneas, una en cada almacén; la segunda dice «Reverso de MOV-2026-0008, la otra mitad del traslado MOV-2026-0007.». Tampoco se deshace una corrección de costo, que se vuelve a corregir, ni el pago de una compra con material.
- **No se puede deshacer si el material ya no está.** Si deshacer una entrada obligaría a sacar material que ya se consumió, el sistema lo impide y lo dice con nombre y cantidad. En ese caso el camino es un conteo físico.

### 7.7 Trasladar

Los traslados entre almacenes se hacen desde **Salidas y traslados › ↔ Traslados**, y están contados en 26.3. Desde Existencias se llega a la misma ventana con el botón **Trasladar** (7.4). Un traslado directo de un solo artículo también se hace con **⇄** o con **↕ › Transferencia a otro almacén**, en la pantalla de inventario (7.3), y desde el teléfono con **🔁 Traslado** (7.14).

Un traslado no siempre es inmediato: se puede pedir, enviar y confirmar que llegó, cada paso por quien responde por su almacén. Y no se deshace desde Movimientos: lo pedido o en camino se cancela, y lo recibido se devuelve con un traslado de vuelta.

### 7.8 Catálogo de artículos

**Operación › Inventario › Inventario**, pestaña **Catálogo**

Es la tercera pestaña de la pantalla de inventario: **Catálogo de artículos que se solicitan, se compran y se cuentan.** Un artículo mal definido se convierte más adelante en existencias que no cuadran, así que vale la pena crearlo con calma.

Se filtra por **Buscar**, que mira también el código anterior de un artículo renumerado, y por **Categoría**, que empieza en **Todas**. Dos botones separan **Activos** y **Desactivados**; se abre en los activos. Las columnas son **Código**, **Artículo**, **Categoría**, **Unidad**, **Al entregarlo** y **Mínimo**.

**Pulsar la fila abre la trazabilidad del artículo**, que es donde está su historia (7.9). Al final de cada renglón van **Desactivar**, el lápiz para corregir y la papelera para borrar.

En la cabecera, **Cargar por planilla** (7.10), **Categorías** con control total sobre Inventario, y **Nuevo artículo**.

#### Crear un artículo

Pulse **Nuevo artículo** y llene la ficha. **Obligatorios: nombre, categoría y unidad.**

| Campo | Detalle |
| --- | --- |
| **Código** | **Vacío, se asigna con el prefijo de su categoría.** Una vez puesto, no se cambia |
| **Nombre** | Si ya hay uno que se llama igual o parecido, lo dice; con uno igual hay que marcar **Es otra cosa distinta — créelo aparte** para seguir |
| **Categoría** | Sale de la lista de categorías. Al elegirla propone si lleva existencias, si va al taller y el modo de entrega, y todo se puede cambiar |
| **Unidad** | Con qué se mide. No conviene cambiarla después (7.12) |
| **Densidad, en toneladas por metro cúbico** | Solo si la unidad es M3 o TON, y ahí es obligatoria: **sin ella no se puede expresar** en la otra medida |
| **Existencia mínima** | **Cero significa que no se controla.** |
| **Presentación** y **Unidades por presentación** | Cómo llega —un tambor, un saco— y cuánto trae |
| **Marca** y **N° de parte o serial** | Opcionales |
| **Modo de entrega** | Qué pasa al entregarlo a una persona. Las tres opciones están abajo |
| **Descripción** | |
| **Lleva existencias** | **Marcada, el sistema cuenta cuánto hay en cada almacén. Sin marcar, se compra y se vende igual, pero no recibe entradas, no se traslada y no se descuenta al despachar.** Un servicio no lleva existencias |
| **Se puede mandar al taller** | **Marcada, va al taller y vuelve arreglado. Sin marcar, se gasta y no se repara.** Decide si el artículo ofrece **Al taller** en Existencias (7.4) |

**De quién es el material no se dice en el artículo.** Se dice al darle entrada, eligiendo el almacén: el dueño vive en el almacén (7.11).

Al corregir un artículo aparece además **Otras formas de contarlo**, para los que llegan en varios envases. **Lo de aquí se guarda al momento: «Cancelar» no lo deshace.**

#### Las categorías

Con **control total** sobre Inventario aparece el botón **Categorías**: **Clasifican los artículos y deciden con qué letras empiezan sus códigos. Las del sistema no se eliminan.** Se escribe el nombre de la nueva y su **Prefijo** —**Con él empiezan sus códigos.**— y se pulsa **Crear**. Las que trae el sistema llevan la marca **Del sistema**; las demás se pueden eliminar mientras ningún artículo las use.

#### Qué pasa al entregarlo

Es el campo que evita entregar gasolina «hasta que la devuelva». Entregar un destornillador y entregar gasolina no son la misma operación.

| Opción | Qué significa |
| --- | --- |
| **Retornable** | **Queda a nombre de quien lo recibe y se le pide de vuelta. Aparece en Asignaciones.** |
| **Consumible** | **Se gasta al usarlo. Sale por su propio camino —combustible, dotación, movimiento de almacén— y no como préstamo.** |
| **No entregable** | **Lo que se vende o se contrata. Nadie se lo lleva.** |

**La categoría propone el modo que acierta más veces** —una herramienta o un equipo de protección vuelven, un producto o un servicio no se le entregan a nadie— y se puede cambiar. Al corregir un artículo, cambiar la categoría no pisa el modo que ya tenía.

En la lista, esta columna se llama **Al entregarlo**.

#### Corregir, desactivar y borrar un artículo

- **Se corrige** con el lápiz. Se abre **Corregir REP-BOMBA** y se puede cambiar todo menos el código: **El código no se cambia.** Si la categoría ya no casa con el prefijo del código, el botón **Ponerle el código que le toca** lo renumera, mientras no figure en ningún papel.
- **Se desactiva** con **Desactivar**, y se pide un **Motivo** de al menos diez letras: **Deja de verse en el catálogo y en los formularios. Su historia no cambia, y se puede volver a activar desde «Desactivados».**
- **Se borra** con la papelera, y **solo mientras nada lo haya tocado**: **Se elimina del todo y no se puede deshacer. Con movimientos, órdenes o documentos no se puede eliminar: se desactiva.**

**Revise el nombre y la unidad antes de guardar.** Un artículo desactivado deja de aparecer en las listas, pero sus movimientos siguen en el libro.

### 7.9 La trazabilidad de un artículo

**No está en el menú.** Se abre con **📋** en la fila del artículo, en la pantalla de inventario (7.3), y también pulsando un botón de **⚠ Stock crítico**, un aviso de stock de la campana (3.3) o un producto del detalle de un almacén (7.11). La dirección de la ficha de antes, la que llevan los enlaces y los papeles viejos, abre esta misma ventana.

Es donde un artículo cuenta su historia: cuánto hay, dónde, de quién y **todo lo que le ha pasado**, en orden y sin tener que filtrar el libro a ojo. La ventana se titula **Trazabilidad · REP-0012**, y debajo van el nombre y el código, la categoría y la unidad.

#### Las cifras de arriba

| Rótulo | Qué muestra |
| --- | --- |
| **Stock en ALMACÉN GENERAL** | Solo si se abrió mirando un almacén: lo que hay en él |
| **Stock total** | Lo que hay en todos los almacenes, con su unidad |
| **Mínimo** | El número, o un guion si no tiene |
| **Costo prom.** | El costo promedio por unidad |
| **Entradas (todos)** / **Salidas (todos)** | Lo que entró y salió en el kardex que se está viendo. Al filtrar el kardex por un almacén, cambian a ese almacén |

#### Dónde está el stock

Un renglón por almacén con su cantidad y, debajo, **Costo prom.**, cuánto hay **sin valorar** y cuánto está **en manos de alguien**, cuando lo hay. El almacén desde donde se abrió va resaltado, con la marca **vista actual**. Si hay material de más de un dueño, debajo se reparte **por dueño**. Si no hay nada: **Sin stock en ningún almacén.**

#### Detalle del producto

Los datos del catálogo que tienen algo escrito: categoría, unidad, marca, número de parte, presentación, equivalencias y lo demás.

#### Kardex

Es el libro del artículo, agrupado por día y del más reciente al más antiguo. Arriba, el filtro **Almacén**, que empieza en **Todos (85)** y lleva cuántos movimientos tiene cada almacén.

Cada renglón lleva:

- A la izquierda, la cantidad: **en verde con un más** si entró, **en rojo con un menos** si salió.
- El tipo de movimiento, el almacén y, si el material es de otro dueño, **de GOBERNACIÓN**. En un traslado, **Origen:** y **Destino:**. Si salió para alguien, **Para:**, y la nota.
- **Costo unit.**, la referencia —el número del movimiento, de la nota de salida o de la orden— y la hora con quién lo registró.
- A la derecha, **saldo en ALMACÉN GENERAL**: lo que quedó en ese almacén después del movimiento.

**Deshacer** sale en los renglones que se pueden deshacer, para el rol Almacén. Escribe el movimiento contrario y deja el original en el libro: **Se escribe el movimiento contrario a MOV-2026-0007. El original se queda en el libro.** Pide un **Motivo**. Un renglón ya deshecho lleva la marca **Deshecho**. Las reglas son las de 7.6.

Si el artículo no se ha movido nunca: **✨ Sin movimientos registrados todavía.**

#### Préstamos y taller

Plegado al final: **Entregas a personas, devoluciones y viajes al taller. Del más reciente al más antiguo.** Es lo que el kardex no cuenta porque no mueve existencia —entregar un casco no lo saca del inventario—: quién tiene qué, lo que se dio por perdido o dañado y cómo se cerró, y cada viaje al taller con lo que se le hizo.

#### El papel

**↓ Trazabilidad PDF** saca todo lo de la ventana —las cifras, dónde está el stock y el kardex— en un PDF con la cabecera de la empresa. **Cerrar** vuelve a la lista.

**La trazabilidad de un artículo deshabilitado se sigue abriendo.** Su historia no desaparece porque se le apague la etiqueta.

### 7.10 Cargar artículos por planilla

**No está en el menú ni en ninguna pestaña.** Se llega por el botón **Cargar por planilla** del **Catálogo de artículos**, por el enlace **Corregir fila por fila en la carga completa** de **↑ Importar Excel** (7.3) y por el atajo **Cargar el catálogo** de **Qué hacer en el inventario y primera vez**. La **↓ Plantilla** de la pantalla de inventario es la misma de aquí.

**Para cargar muchos artículos de una vez, o corregir los que ya están.** Es la pantalla que hace falta el día que se monta el catálogo, y la que sirve después para cambiarle el mínimo o el precio a cincuenta artículos de un golpe.

La idea que ordena toda la pantalla es esta: **primero se ve lo que va a pasar, y solo después se escribe.** Y es todo o nada: **con una sola fila mal, no entra ninguna.**

Son tres pasos, los tres a la vista en la misma página. A la derecha hay un panel de ayuda, **Qué va en cada columna**, con el detalle de cada una y un aviso **Obligatoria** en las que lo son.

#### 1 · Descargue la plantilla

**Columnas, dos filas de ejemplo y una hoja de instrucciones.**

Pulse **Descargar plantilla**. Baja un archivo llamado `plantilla-articulos.xlsx`: **Excel con dos hojas: datos e instrucciones. Guárdela sin cambiar el formato.** Las columnas que se eligen de una lista —categoría, unidad, moneda, almacén, dueño— traen su desplegable con lo que hay en el sistema al descargarla.

Trae dieciocho columnas, en este orden:

| Columna | ¿Hace falta? | Qué va |
| --- | --- | --- |
| `codigo` | No | **Solo para corregir un artículo que ya está: escriba su código. Para uno nuevo, déjelo vacío y la base le pone uno. Un código que no existe no entra.** |
| `nombre` | **Sí** | **Cómo se llama.** |
| `descripcion` | No | **Detalle. Si se deja vacía en un artículo que ya existe, se respeta la que tenía.** |
| `categoria` | **Sí** | **Elija una de la lista. Son las mismas que ofrece el sistema al crear un artículo, con el mismo nombre.** |
| `unidad` | **Sí** | **Con qué se mide. Elija una de la lista: sale de las unidades que la empresa tiene cargadas.** |
| `inventariable` | No | **SI o NO. En uno nuevo, vacío es SI; en uno que ya existe, vacío respeta lo que tenía. Un SERVICIO tiene que ser NO.** |
| `modo_entrega` | No | **Qué pasa al entregarlo: RETORNABLE vuelve, CONSUMIBLE se gasta, NO es que no se entrega a nadie. En uno nuevo, vacío es CONSUMIBLE; en uno que ya existe, vacío respeta lo que tenía.** |
| `reparable` | No | **SI o NO: si esto se puede mandar al taller y vuelve arreglado. Vacío se deduce de la categoría — un repuesto o una herramienta sí, lo demás no. En un artículo que ya existe, vacío respeta lo que tenía.** |
| `stock_minimo` | No | **A partir de cuánto avisa. En uno nuevo, vacío es cero —que es no avisar—; en uno que ya existe, vacío respeta lo que tenía.** |
| `densidad_ton_m3` | No | **Toneladas por metro cúbico. Obligatoria en lo nuevo que se mide en M3 o en TON: sin ella no se puede expresar en la otra medida. En uno que ya la tiene, vacía la respeta; otra distinta no entra, porque cambiarla pide motivo y se hace en el catálogo.** |
| `precio` | No | **Precio de venta. Poner precio exige permiso de escritura en Ventas.** |
| `precio_minimo` | No | **Lo más bajo que se puede vender. Vacío es cero: sin suelo.** |
| `moneda` | No | **La moneda del precio y del costo. Si la fila trae precio o costo, hace falta: vacía, esa fila no entra y el sistema la marca para corregirla.** |
| `almacen` | No | **Dónde está lo que hay. Se escribe el código o el nombre, como se lee en la pantalla de almacenes. Va con cantidad y costo: las tres o ninguna.** |
| `propietario` | No | **De quién es lo que entra. Vacío significa «del dueño del almacén», que es lo normal. Se llena cuando el material es de otro: cosas de la gobernación guardadas en un almacén propio.** |
| `cantidad` | No | **Cuánto hay de esto en ese almacén. Entra como carga inicial, con su movimiento y su fecha.** |
| `costo` | No | **Cuánto vale la unidad de lo que entra. NO es el precio de venta: de este número salen el valor del inventario y lo que costará cada salida futura. Si nadie sabe cuánto costó, déjelo vacío y escriba SI en la siguiente.** |
| `sin_valorar` | No | **SI cuando llegó sin saber cuánto costó: una donación, algo sin factura. Va con cantidad y con el costo VACÍO. Entra pendiente de valorar, y no se cuenta como si valiera cero. Vacío es NO.** |

**`almacen`, `cantidad` y `costo` convierten la planilla en una forma de arrancar un almacén entero**: cargan el catálogo y su existencia inicial de una vez, cada una con su movimiento y su fecha.

**No confunda `costo` con `precio`.** El precio es a cuánto se vende; el costo es cuánto vale lo que entra.

Las dos filas de ejemplo se borran y se escribe encima. **Los títulos de las columnas se pueden escribir como se quiera**: «Stock mínimo», «stock_minimo» y «STOCK MINIMO» valen lo mismo. Y las columnas de más que traiga la planilla se ignoran.

#### 2 · Súbala llena

**Antes de cargar se muestra qué pasará con cada fila.**

Pulse **Elegir archivo**. Acepta **CSV** y **Excel (.xlsx)**. **No hay botón de revisar**: en cuanto se elige el archivo la revisión arranca sola y aparece el paso 3.

Si el archivo no se puede leer, el aviso sale en rojo debajo del botón. Los más frecuentes:

| Lo que ve | Qué hacer |
| --- | --- |
| «La planilla trae la fila de columnas pero ninguna fila con datos debajo.» | Llénela antes de subirla |
| «A la planilla le faltan columnas que hacen falta: nombre.» | Está subiendo otro archivo. Baje la plantilla y trabaje sobre ella |
| «El formato .xls (Excel 97) no se puede leer. Ábralo y guárdelo como .xlsx.» | Guárdelo otra vez con **Guardar como** |
| «Este navegador no abre archivos .xlsx. Guarde la planilla como CSV y vuelva a subirla.» | Guárdela como CSV |
| «No se pudo leer el archivo. Compruebe que sea la plantilla en CSV o en Excel.» | Cualquier otro problema del archivo |

#### 3 · Esto es lo que va a pasar

Aquí está lo importante de la pantalla. **Nada se ha escrito todavía.**

Arriba, las etiquetas de resumen: **12 se crean**, **3 se actualizan**, **2 con problemas** —solo si las hay—, **17 filas en total** y, si la planilla trae existencias, cuántas filas las traen.

Debajo, la lista fila por fila. **Las filas con problema se ponen arriba del todo.** Cada renglón lleva **Fila 7**, una etiqueta de estado, el código —o **(se le pondrá uno)** si es nuevo—, el nombre y, si algo va mal, el motivo en rojo.

| Etiqueta | Qué significa |
| --- | --- |
| **Nuevo** | Ese artículo no existe todavía en el catálogo |
| **Actualización** | Ese código ya está, y la fila lo corrige |
| **Error** | Esa fila tiene un problema |

**Una fila con error se puede arreglar aquí mismo** con su botón **Corregir**: **Vale solo para esta carga y se vuelve a revisar al instante. No se guarda nada hasta que pulse «Cargar».** Y una fila nueva que se parece a un artículo que ya está lleva **Es el mismo (REP-BOMBA)**, para cargarla sobre ese en vez de crear otro.

Los motivos de rechazo se leen tal cual. Los más frecuentes:

- **Falta el nombre.** · **Falta la categoría.** · **Falta la unidad.**
- **No hay ningún artículo con el código «REP-BOMBA». Si es un artículo nuevo, deja el código vacío: el sistema le pone uno con las letras de su categoría.**
- **«BOMBA DE AGUA» ya viene en la fila 4 de esta planilla. Si es el mismo artículo, deja una sola fila; si es otro, cámbiale el nombre para que se distinga.**
- **«REPUEST» no es una categoría del sistema.**, seguido de las que hay.
- **La unidad «UNI» no existe.**, seguido de las que hay.
- **«X» no dice qué pasa al entregarlo: NO, RETORNABLE o CONSUMIBLE.**
- **Hay un número que no se entiende. Se escriben sin separador de miles y con punto decimal.**
- **Hay cantidad pero falta el costo. Si llegó donado o sin factura y nadie sabe cuánto costó, escribe SI en «sin_valorar» y deja el costo vacío.**
- **Trae precio pero no dice en qué moneda. Elige la moneda: el sistema ya no supone dólares.**
- **La moneda «GBP» no está activa en el sistema.**

Antes del botón pueden aparecer casillas que hay que marcar, según el caso: que se revisaron los costos marcados, que se revisaron los artículos nuevos que se parecen a uno del catálogo, o que se entiende que la planilla solo carga el catálogo, sin existencia.

Al pie, el botón. Si todo está bien dice **Cargar 15 artículos** y escribe. **Si hay una sola fila mal, el botón se apaga y dice No se puede cargar todavía**, y el subtítulo lo explica: **Con una sola fila mal no entra ninguna. Corríjala aquí con «Corregir», o en el archivo y súbalo otra vez.**

Cuando la carga entra, aparece **Cargado.** con el detalle —**12 nuevos y 3 actualizados.**—.

#### Cuatro cosas que conviene saber de antemano

- **Lo que ve en la revisión es exactamente lo que va a pasar.** No lo calcula el navegador por su cuenta: es la misma comprobación que hará el sistema al guardar, hecha sin escribir. Si dice que se actualiza, se actualiza.
- **El código manda, y subir dos veces no duplica.** Si el código ya existe, la fila lo corrige; si viene vacío, crea uno nuevo. La misma planilla sirve para dar de alta y para corregir.
- **Lo que se deja en blanco sobre un artículo que ya existe se respeta.** Una descripción vacía no borra la que tenía. No hace falta volver a escribirlo todo para cambiar un mínimo.
- **Si alguna fila trae precio, hace falta además permiso de escritura sobre Ventas.** Cargar el catálogo es cosa de inventario; ponerle precio a lo que se vende, no. Sin ese permiso la respuesta es «Su usuario no tiene permiso para esta acción.»

### 7.11 Almacenes y patios

**Operación › Inventario › Almacenes y talleres**

En el menú se llama **Almacenes y talleres**; dentro, las pestañas son **Almacenes y patios**, **Talleres** (7.5) y **Dueños del material**.

La pantalla se titula **▣ Almacenes y patios** y dice: **Almacenes, patios y talleres, con su valor. Las existencias se controlan por almacén: tocá uno para ver sus productos y su consumo.** Hace falta al menos un almacén para poder recibir material.

Arriba, **📄 Reporte general (PDF)**, que saca todo el inventario repartido por almacenes, y **Agregar almacén**, para quien tiene escritura sobre Inventario o la casilla de guardar almacenes.

#### ▦ Kanban y ☰ Lista

Los dos botones cambian la forma de verlos, y la pantalla recuerda la última que se eligió.

**▦ Kanban** pone una tarjeta por almacén: el nombre, el código y la ubicación —o **Sin ubicación**—, las marcas de tipo, dueño, **Recibe compras** e **Inactivo**, y, si guarda material, **VALOR TOTAL** con **12 productos · 340 und.** debajo; si no guarda, **No guarda material.** Al pie, **Responsable:** con el nombre, o **Sin asignar**. La tarjeta de un taller lleva una franja de otro color y **Talleres ›**.

**☰ Lista** pone lo mismo en una tabla: **Código**, **Almacén**, **Tipo**, **Ubicación**, **Responsable**, **Productos**, **Unidades**, **Valor total** y **Estado**. Los tanques de combustible solo salen aquí, fuera de los valores: se llevan en su módulo (capítulo 20).

Sin permiso para ver el valor, **VALOR TOTAL** dice un guion, no cero.

Cada almacén lleva sus botones:

| Botón | Qué hace | Quién lo ve |
| --- | --- | --- |
| **📄** | **📄 Reporte · ALMACÉN GENERAL**: lo que hay, con **↓ Excel** y **↓ PDF** | Todos |
| **📊** | **📊 Consumo · ALMACÉN GENERAL** (abajo) | Todos |
| **✎** | La ficha del almacén, para corregirlo | Escritura sobre Inventario, o la casilla de guardar almacenes |
| **✕** / **✓** | Desactivar o volver a activar | Igual que **✎** |

**Tocar un almacén abre su detalle. Tocar un taller lleva a Talleres** (7.5), donde viven sus órdenes.

#### Desactivar un almacén

Un almacén **no se borra**: se desactiva. La ventana **Desactivar almacén** pregunta **¿Seguro que querés desactivar el almacén…? Deja de ofrecerse para recibir y mover material. Su historia no se borra y se puede volver a activar con ✓.** Antes revisa qué lo impide y lo dice: en rojo, **No se puede:** —por ejemplo, si todavía tiene material—, y en amarillo, **Ojo:**, lo que conviene saber sin impedirlo.

#### El detalle de un almacén

Arriba, **← Volver a almacenes**, el nombre con su dueño, y el valor con cuántos productos tiene. Los botones:

- **+ Nuevo producto**, que lleva al catálogo (7.8), con escritura sobre Inventario.
- **↕ Mover material**, que abre la pestaña **Existencias** con ese almacén elegido, para contar, trasladar, sacar o corregir el costo de lo que hay ahí (7.4).
- **📊 Consumo**, **↓ Excel** y **↓ PDF**.

Debajo, **Buscar** —**Nombre o código del producto**— y **Categoría**, y otra vez **▦ Kanban** y **☰ Lista**:

- En **☰ Lista**, la tabla lleva **SKU**, **Producto**, **Categoría**, **Entradas** y **Salidas** —lo que ha entrado y salido de ese almacén desde siempre—, el stock en el almacén con **⚠** si está por debajo del mínimo, **Precio UND** y el valor.
- En **▦ Kanban**, una tarjeta por producto con **Stock**, **Precio UND**, **Valor total**, **Total usados** y **Consumo diario**.

Tocar un producto abre su trazabilidad (7.9).

#### 📊 Consumo de un almacén

Lo que se gastó de ese almacén en un período, por producto. Se elige **Desde** y **Hasta** y se puede **Buscar** un producto. Arriba, **Productos consumidos**, **Cantidad total** y **Valor total ($)**; debajo, una barra por producto. Tocar un producto enseña sus **Movimientos** —**Fecha**, **Movimiento**, **Tipo**, **Cantidad** y **Valor ($)**—. Se baja con **↓ Excel** o **↓ PDF**. Si no hubo nada: **Sin consumo en el período seleccionado.**

#### La ficha del almacén

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Código** | Al editar | **Vacío, se asigna solo: tres letras del tipo y el siguiente número.** |
| **Nombre** | Sí | |
| **Tipo** | Sí | Almacén, Patio de material, Taller, Combustible o Patio de máquinas y vehículos |
| **Dueño** | Sí | **Lo que entre aquí será de este dueño.** Solo se cambia con el almacén vacío |
| **Responsable** | No | **Una misma persona puede llevar varios almacenes: se la elige en cada uno.** Es quien aprueba las salidas y los traslados de ese almacén |
| **Ubicación** | No | |
| **Capacidad del tanque** | Según el tipo | Solo si el tipo es **Combustible**. En litros. Con ella el saldo se lee **720 de 5.000** |
| **Trabajos simultáneos** | Según el tipo | Solo si el tipo es **Taller**. **Sin este dato no se indica si el taller tiene sitio.** |
| **Es el almacén propuesto al recibir una compra** | — | |
| **Activo** | — | Viene marcada |

Sobre la casilla del almacén propuesto: el sistema **no impide marcarla en varios almacenes a la vez**, y si eso pasa, cuál se propone al recibir una compra deja de ser previsible. Márquela en uno solo.

#### Dueños del material

**Registro de dueños del material, propio y de terceros. Cada almacén y cada máquina se asocia a uno.** La cantera puede tener a mano material que no es suyo —cosas de la gobernación guardadas en un almacén propio—, y **el dueño vive en el almacén**: lo que entra a un almacén es de su dueño, y viaja con cada movimiento.

Cada tarjeta lleva el código, el nombre, si es **Propio** o **De terceros**, y cuántos almacenes y máquinas tiene. **Nuevo dueño** lo ve quien tiene escritura sobre Inventario, y pide un **Código** —**Sin espacios ni tildes. Es lo que queda escrito en cada almacén y no se puede cambiar después.**— y un **Nombre**. Un dueño se apaga con **Activo**, pero **no se puede apagar si todavía le cuelga algún almacén o alguna máquina**; la propia empresa no se apaga nunca.

Pasar material de un dueño a otro sin moverlo es **Cambiar de dueño**, en Existencias (7.4).

### 7.12 Lo que conviene entender

#### Por qué nada se borra

Un movimiento registrado no se modifica y no se elimina. Nunca, para nadie.

La razón es la que hace útil al inventario: una existencia que no cuadra se corrige con un movimiento nuevo que la explica, no borrando el que estaba mal. Es la única forma de que dentro de seis meses alguien pueda responder por qué el 14 de marzo había cuarenta toneladas menos.

Corregir tiene dos caminos, en este orden:

1. **Deshacer** el movimiento equivocado y registrar el correcto. Sirve mientras el material siga estando.
2. **Contar** y explicar la diferencia, cuando el material ya se consumió y deshacerlo ya no es posible.

#### De dónde entra y por dónde sale el material

| Entra por | Sale por |
| --- | --- |
| Recepción de una compra *(desde Compras)* | Salida a consumo *(la entrega de una salida, 26.2)* |
| Parte de turno *(desde Explotación)* | Despacho de una venta *(con su nota de entrega)* |
| Entrada de un traslado | Salida de un traslado |
| Ajuste por conteo, cuando sobra | Ajuste por conteo, cuando falta |
| Reverso de una salida | Reverso de una entrada, incluida la anulación de un parte de turno |

Lo que nunca ocurre es que una cantidad cambie sin que quede una línea en el libro con su número, su fecha, su hora, su responsable y su motivo.

#### Nunca se queda en negativo

El sistema no deja que una existencia baje de cero: la operación que la dejaría en negativo se frena, y el mensaje dice cuánto queda y cuánto se intentaba mover.

Una existencia negativa no es un dato, es un error que alguien va a tener que deshacer más adelante, cuando ya nadie recuerde de dónde salió.

**Qué hacer cuando salta.** Si en el patio sí está el material pero el sistema dice que no, lo que falta es una entrada. Regístrela, o haga el conteo físico, y después repita la operación.

#### Existir no es estar disponible

Diez cascos en el libro pueden ser diez cascos en diez cabezas.

**Lo que está en manos de una persona sigue contando como existencia** —es de la empresa y vale— **pero no se puede volver a entregar.** Por eso el sistema lleva dos números y los distingue: la **existencia**, que es lo que hay, y lo **disponible**, que es lo que queda sin entregar.

Se ve en tres sitios: en **Existencias**, en la **trazabilidad del artículo** (7.9) y en la pantalla de Asignaciones. Y **solo cuando difieren**: si nadie tiene nada prestado, la línea no se dibuja.

**El sistema no deja entregar más de lo disponible**, y lo dice con nombre y cantidad: «Solo quedan 2 de "LLAVE STILSON" sin asignar.» Con lo que se gasta —guantes, mascarillas— el aviso es el de la existencia: «De "GUANTES DE CUERO" solo hay 4 en existencia y se intentan entregar 6.»

**Entregar no descuenta del almacén** cuando el artículo es retornable: el bien sigue siendo de la empresa y sigue valorado en el inventario. Lo que baja es cuántos quedan por entregar. Cuando la persona lo devuelve, o se da por perdido, el disponible vuelve a subir solo.

Cuál de los dos comportamientos tiene cada artículo lo dice su **Modo de entrega**, en el catálogo (7.8).

#### Los caminos que el libro conoce

Además de los que van en la tabla de arriba, el libro registra otros movimientos que conviene reconocer al leerlo:

| Camino | Cuándo |
| --- | --- |
| **Entrada sin compra** | El botón **Registrar entrada** de 7.4: el saldo inicial, algo comprado por fuera |
| **Devolución** | Material que vuelve al almacén |
| **Merma** | Se perdió en el manejo, o no volvió del taller |
| **Salida como pago de una compra** | Material que se dio para pagar una orden de compra |
| **Salida ·** y su causa | Una baja. No se registran nuevas; las que hay siguen en el libro |
| **Corrección de costo** | Un **Corregir el costo**: sale todo al costo malo y entra al bueno |
| **Dejó de ser suyo** / **Pasó a ser suyo** | Un cambio de dueño: el material no se mueve, pasa de un dueño a otro |

A eso se suma la salida que escribe **Asignaciones** cuando se reporta perdido o dañado un bien que estaba en manos de alguien (18.5).

#### Toneladas y metros cúbicos

Cada artículo tiene **una sola unidad**, la que se le puso al crearlo. La tonelada es lo único que mide un instrumento auditable, la romana, y el volumen de una pila siempre es una estimación.

**Pero el sistema sí sabe convertir, si se le dice cómo.** Cada artículo tiene un campo de **densidad** —cuántas toneladas pesa un metro cúbico de ese material—, obligatorio en lo que se mide en metros cúbicos o en toneladas. Con ella, Existencias enseña la misma cantidad en la otra medida, en gris y precedida de **≈**, para que se lea como lo que es: una equivalencia, no una medición. Cambiar una densidad que ya estaba pide un motivo, porque cambia la conversión de todo lo que se imprima desde entonces.

**Y ojo con lo que se decide al crear el artículo**, porque la unidad no conviene cambiarla después. Si se cambia en un artículo con movimientos, la ficha avisa: **Atención: ya tiene movimientos anotados en …**, y lo anotado sigue diciendo el número que se escribió.

### 7.13 Los papeles del inventario

Del módulo salen estos documentos, y **todos llevan la misma cabecera que el resto de los papeles del sistema** (13.2):

| Papel | De dónde sale |
| --- | --- |
| **Trazabilidad** | Desde la trazabilidad de un artículo, con **↓ Trazabilidad PDF** (7.9) |
| **Resumen de inventario** | Desde **📊 Resumen**, en la pantalla de inventario, con **↓ PDF (vista previa)** (7.3) |
| **Inventario exportado** | Desde **↓ Exportar**, en PDF o en Excel, con los filtros elegidos (7.3) |
| **Reporte de un almacén** y **consumo de un almacén** | Desde **📄** y **📊** de cada almacén, en Excel o PDF; y el **📄 Reporte general (PDF)**, de todos (7.11) |
| **Acta de existencias** | Desde la cabecera de **Existencias**, con el botón **Acta de conteo físico**, para el rol Almacén. Sale con lo que se está viendo —los filtros puestos— y una columna **Contado** vacía para escribir a mano |
| **Planilla de entrada para llenar a mano** (12/11/2026) | Desde la cabecera de la pantalla de inventario, con **Planilla de entrada (PDF)**. Es una hoja **horizontal en blanco** con los mismos campos y en el mismo orden que **Registrar entrada**: **N°** y **Fecha**; **Almacén de destino** con una casilla por cada almacén donde se recibe material (el subalmacén dice de cuál cuelga); **Referencia** y **Procedencia**; y **12 renglones** con Código (si se sabe), Artículo, Unidad, Cantidad, Costo unitario, Moneda (**Bs** o **$**), **Donación / no se sabe el costo**, **Otro almacén** (solo si no es el de arriba) y **Nuevo** (no está en el catálogo). Debajo trae las **unidades válidas**, un recuadro para los **artículos nuevos** (nombre, categoría y unidad) con la lista de **categorías**, y las firmas de **Entregado por** y **Recibido por**. El recuadro **Pasado al sistema** se llena al cargarla: quién, cuándo y el **N° MOV-** que dio el sistema, para que el papel archivado y el asiento queden enlazados. Las listas se leen del sistema al imprimir; un almacén o una unidad nuevos salen solos. Con **Incluir la lista de artículos del catálogo** sale una hoja más con código, nombre, categoría y unidad de cada artículo. Se puede imprimir con o sin logo. No escribe nada en el sistema |
| **Nota de salida** | Desde **Movimientos**, con el botón **Nota** de una salida. La de una salida pedida sale sola al entregarla (26.5) |
| **Nota de traslado** | Desde **Movimientos**, con el botón **Nota** de la salida de un traslado (26.5) |
| **Libro de movimientos** | Desde la cabecera de **Movimientos**, con el botón **Imprimir el libro**: saca en PDF lo que se está viendo, con los filtros puestos |
| **Constancia de entrega** | Desde **Asignaciones**. Es el papel que firma quien recibe (18.2) |

**El acta se imprime antes de contar, no después.** Es su razón de ser: se sale al patio con lo que el sistema cree que hay y se anota al lado lo que se cuenta. El acta no registra nada: el ajuste se hace después con **Contar**.

### 7.14 El almacén en el teléfono

Es la pantalla del almacenista, la misma de MGG: una sola página, con botones grandes, pensada para usarla de pie en el almacén con el celular en una mano. Se abre con **📱 Vista teléfono**, en la pantalla de inventario (7.3), o con **Vista de teléfono**, en Salidas. Quien tiene la casilla **Entrar directo al almacén del teléfono** (abajo) aterriza en ella al abrir el sistema.

Arriba dice **📦 Inventario y Almacenes** y el nombre de quien la usa. Quien no trabaja solo desde el teléfono tiene a la derecha **🖥 Módulo completo**, que vuelve a la pantalla de inventario. Debajo, para quien revisa o recibe solicitudes de pedido, la fila **Ir a: 📋 Solicitudes de Pedido**, con cuántas hay **por revisar** y **por recibir** (9.6).

#### Primero, el almacén

**Todo lo de la pantalla es del almacén elegido arriba**, en **Almacén**: los botones, la lista de productos y cada operación. Empieza en el almacén general y el teléfono recuerda el último que se eligió. **El almacén no se cambia a mitad de un paso**: el selector se apaga y dice **Para cambiar de almacén, vuelve al inicio.** Lo que se está cargando es de ese almacén.

Los tanques de combustible y lo que va de camino no salen en el selector.

#### Los botones

| Botón | Qué hace | Quién lo ve |
| --- | --- | --- |
| **＋ Producto nuevo** | **Algo que todavía no está en** el almacén: lo da de alta en el catálogo y le da entrada, en un solo paso | Escritura sobre Inventario |
| **⬇ Entrada** | **Llegó más de un producto que ya está** | Escritura sobre Inventario |
| **⬆ Salida** | **Sale material del almacén** | Lectura sobre Salidas y traslados, o quien presta herramientas |
| **🔁 Traslado** | **Directo a otro almacén** | El rol Almacén, o escritura sobre Inventario |
| **🔄 Por retornar (3)** | **Dar retorno a lo que salió**, o **Sin pendientes por retornar** | Quien presta herramientas |
| **📲 Reporte de stock (WhatsApp)** | Lo que hay en el almacén, filtrado por fechas | Todos |
| **📥 Recepciones** | **Las OC por recibir**: entran al almacén general. Solo con el almacén general elegido | Quien recibe en el almacén (9.13) |
| **🧾 Histórico de salidas** | **PDF y WhatsApp de cada salida** | Todos |
| **🔁 Histórico de traslados** | **PDF y WhatsApp de cada traslado** | Todos |

Prestar herramientas lo hace el rol Almacén, Recursos humanos o administración, o quien tiene escritura sobre Asignaciones. Quien no tiene ninguno de esos permisos ve el aviso **Tu rol solo puede ver. Para mover inventario hace falta escritura en Inventario.**

Debajo de los botones, tres enlaces: **Varios productos a la vez** (la entrada de muchos renglones de siempre, con referencia y procedencia), **Entregar lo ya aprobado** (las salidas pedidas desde el escritorio y ya aprobadas, que se entregan desde ahí) e **Historial de movimientos**.

#### La lista de productos

Al pie, **Productos de ALMACÉN GENERAL (85)** con su stock, con el buscador **🔍 Buscar producto…**. Sin buscar se ven quince; al buscar, también lo del catálogo que todavía no tiene existencia en ese almacén. **Tocar un producto abre su Entrada.**

#### ＋ Producto nuevo

Un solo formulario: **Nombre**, **Categoría**, **Unidad**, **¿Cuánto hay?** y **Costo c/u (USD)**. Si se escribe una cantidad, el costo es obligatorio; si nadie sabe cuánto costó, se marca **Donación, o no se sabe cuánto costó** y entra sin valorar. Si el nombre se parece a uno del catálogo, lo dice antes de crear otro. Se guarda con **✓ Guardar producto**: el producto queda en el catálogo, con su código, y lo que hay entra a ese almacén.

#### ⬇ Entrada

Se elige el producto —o se toca en la lista— y se escribe **¿Cuánto llegó? (UND)**, **Costo c/u (USD) \*** y una **Nota**: **De dónde vino, quién lo trajo…**. Debajo de la cantidad dice cómo queda: **Queda en 40 UND.** Plegado, **Contar en bultos, otra moneda o donación**, para lo que llega en presentaciones, se pagó en otra moneda o no tiene costo. Como en el escritorio, si el costo se sale mucho del de siempre lo dice antes de guardar, y si es la primera vez que entra a ese almacén también: **Es la primera vez que entra a este almacén**. Se guarda con **✓ Guardar entrada**.

#### ⬆ Salida

Se eligen uno o varios materiales de la lista —solo los que tienen existencia libre ahí— con su cantidad, y **＋ Agregar otro material** para sumar más. Si se pide más de lo que hay: **No alcanza: hay 4 UND.** Después:

1. **Motivo**: **Para qué sale, a quién, a qué equipo…**, y para quién sale, como en toda salida (26.2).
2. **¿Retorna?**: **🔄 SÍ** —**Vuelve al almacén**— o **❌ NO** —**Se consume / se queda**—. Con **SÍ** es un préstamo, y pide **¿A quién se le presta?**.
3. Hasta cuatro fotos: **📷 Fotos (2/4)**.
4. **✓ Guardar salida**.

**Si usted puede aprobar salidas de ese almacén y entregarlas, sale en el acto**, con su nota de salida y su descuento. Si no, la pantalla lo avisa antes de guardar —**⏳ Queda «Por aprobar»: la aprueba quien responde por** el almacén **o un autorizado. No descuenta nada hasta que se entregue.**— y la salida queda en **Salidas y traslados** esperando (26.2). Un préstamo sale siempre en el acto y queda en **🔄 Por retornar** y en Asignaciones.

#### 🔁 Traslado

Directo, como en MGG: sale y llega en el mismo momento. Se eligen los materiales, **¿A qué almacén va?** y el **Motivo** —**Para qué se lleva, quién lo lleva…**—, y **🔁 Revisar traslado** enseña el resumen: **¿Confirmas el traslado?** Se confirma con **✓ Sí, trasladar a** el almacén de destino. En el escritorio siguen los traslados en tres pasos (26.3).

#### 🔄 Por retornar

**Por retornar · ALMACÉN GENERAL (3)**: los préstamos de ese almacén, con **🔍 Buscar salida pendiente…**. Cada uno dice a quién se le prestó y, si ya volvió una parte, **Ya retornó 2 de 5**. Se toca uno y se escribe **¿Cuánto retorna? (UND)** —puede ser menos de lo prestado: lo demás sigue pendiente— y una **Nota**: **En qué estado volvió, quién lo trajo…**. Se guarda con **✓ Dar retorno al inventario**.

#### 📲 Reporte de stock

**Reporte de stock · ALMACÉN GENERAL**: lo que había al cierre y lo que entró (📥) y salió (📤) en el período, por categoría, listo para WhatsApp: **📦 STOCK · ALMACÉN GENERAL**. El período se elige con **Hoy**, **Este mes** o **Mes pasado**, o con **Desde** y **Hasta**. No tiene PDF.

#### 🧾 Histórico de salidas y 🔁 histórico de traslados

Abren con los últimos sesenta días, con los mismos atajos de fechas y un buscador: **🔍 Material, N° SS / NS o motivo…** en las salidas y **🔍 Material, N°, motivo o almacén…** en los traslados. Se pintan de cuarenta en cuarenta. Cada fila tiene **💬 WhatsApp** y, cuando hay papel, **📄 Ver PDF**: la orden de la salida o la nota del traslado. En las salidas salen también las pedidas desde el escritorio y los préstamos; un préstamo no tiene papel, solo WhatsApp.

#### Al terminar

Cada operación termina en la misma pantalla: **✅** con lo que se hizo y el mensaje para WhatsApp ya armado —**🆕 PRODUCTO NUEVO EN INVENTARIO**, **📥 ENTRADA A INVENTARIO**, **📤 SALIDA DE ALMACÉN**, **🔁 TRASLADO ENTRE ALMACENES**—, con **📲 Enviar por WhatsApp**, **📋 Copiar**, **📄 Ver PDF del comprobante** cuando hay papel, y **← Volver al inicio**.

Si la señal está mala y el guardado tarda, el aviso dice **Está tardando por la señal.** y que lo que se envió **ya se está guardando**: no hay que cargarlo otra vez.

#### Entrar directo y el rol de teléfono

**Entrar directo al abrir el sistema.** En Configuración › Usuarios, entre los permisos extendidos de Inventario, está la casilla **Entrar directo al almacén del teléfono**: quien la tiene abre el sistema y aparece ya en esta pantalla, en vez de en el panel. No da permiso de nada por sí sola: cada botón sigue pidiendo el suyo.

**Para quien solo trabaja desde el teléfono.** El rol **Almacén** reparte, además de Inventario y Salidas, otros módulos de escritorio —Alimentación, Combustible, Compras, Configuración, Maquinaria— que nada tienen que ver con esta pantalla. Para alguien que solo la usa a ella, el rol a la medida **Almacén (teléfono)** reparte exactamente lo que pide —Inventario, Salidas, Asignaciones y el Panel, todo lo demás en Ninguno— sin tocar el rol Almacén, que comparten otras personas. Se asigna como cualquier otro rol, desde Configuración › Usuarios.

### 7.15 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| **Atención: ya tiene movimientos anotados en …**, al cambiar la unidad de un artículo | Lo anotado sigue diciendo el número que se escribió, y la existencia sumará las dos unidades | Si la unidad de verdad cambió, cuente el almacén después para dejar el saldo bueno |
| **Es el mismo costo que ya tiene**, al corregir un costo | La cifra nueva es igual a la que ya tenía | Si lo que estaba mal era la moneda, elija la de la factura |
| «Esta acción la realiza: Almacén. Su usuario no tiene ese rol, ni escritura en Inventario.» | Su usuario consulta pero no registra | Pida el rol a la administración, o que lo registre quien lo tenga |
| «Su usuario no tiene permiso para esta acción.» | Falta el permiso sobre el módulo | Pida el permiso a la administración |
| «Un conteo sin explicación no se puede leer después. Escriba qué se contó y por qué.» | El motivo quedó vacío o muy corto | Escriba qué explica la diferencia |
| «Un reverso no se reversa. Registre el movimiento que corresponda.» | Intenta deshacer una corrección | Registre el movimiento que falta |
| «El movimiento MOV-2026-0007 ya fue reversado.» | Ese movimiento ya se corrigió | Revise el libro: la corrección ya está |
| «El movimiento MOV-2026-0012 es de un traslado con número propio: no se reversa suelto.» | Es una de las dos mitades de un traslado | Si no se recibió, cancele el traslado; si ya se recibió, pida un traslado de vuelta (26.3) |
| «No se puede reversar MOV-2026-0007: habría que sacar 40 de "GASOIL" en TANQUE PRINCIPAL y solo quedan 12,5. Ese material ya se usó.» | El material que habría que devolver ya no está | Corrija con un conteo físico |
| «El origen y el destino son el mismo almacén.» | Eligió dos veces el mismo sitio | Cambie el destino |
| «Ya existe un artículo con el código REP-BOMBA.» | El código está ocupado | Busque el artículo. Si existe, úselo; si está desactivado, actívelo. O deje el código vacío y se pone solo |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Reintente cuando vuelva la señal |

---

## 8. Despachos

Despachos guarda los dos papeles que acompañan al camión en el portón: el pesaje de la romana y la guía de movilización. Los dos existen aunque no haya venta. Aquí se producen; la nota de entrega, en Facturación, los gasta.

Hay una idea que conviene entender antes de tocar nada:

**La báscula pesa todo lo que cruza el portón, no solo lo que se vende.** Una gandola de gasoil que llega también se pesa, y ese pesaje no termina nunca en una nota de entrega. Por eso el ticket tiene tipo —**Salida** o **Entrada**— y por eso vive en su propio módulo.

De ahí se desprende lo demás: un ticket es la prueba de un viaje, la guía es el permiso de ese viaje, y la nota de entrega es la que los gasta.

### 8.1 Quién entra y quién puede hacer qué

Para ver el módulo hace falta permiso de lectura sobre Despachos. Sin él, quien escribe la dirección a mano ve una tarjeta con un candado: **Despachos no está a su alcance**.

Dentro hay dos alcances:

| Qué se hace | Qué hace falta |
| --- | --- |
| Pesar un camión y cargar una guía | Escritura sobre Despachos |
| Anular un pesaje o una guía | Control total sobre Despachos |

Si ve las pantallas pero no ve los botones **Pesar** ni **Cargar guía**, su usuario consulta y no registra.

**Las placas, los nombres de chofer, el transportista, el destino y las notas se guardan en mayúsculas y sin tildes.** Así, una placa buscada como «a12bc34» encuentra la que se tecleó como «A12BC34».

### 8.2 El tablero

**Operación › Despachos › Tablero**

Es por donde se entra al módulo, y no se registra nada aquí. Su descripción lo resume: **Control de romana: pesaje del camión y emisión de la guía de salida.** Arriba a la derecha, **Pesar en romana**.

Dos tarjetas dan las cifras del día: **Tickets sin usar** —**Pesajes que no están en ninguna nota de entrega**— y **Guías vigentes** —**Emitidas y todavía sin usar**—.

Debajo, **El trámite**, con los dos pasos numerados:

| Paso | Qué es |
| --- | --- |
| **I · Se pesa en la romana** | **El ticket con el peso del camión, lleno y vacío. Es el soporte de lo que salió.** |
| **II · Se emite la guía** | **La guía de movilización, que es con lo que el camión puede circular.** |

Y una advertencia que ahorra viajes: **Aquí no se registra la venta: se registra el peso y el permiso.** Quien busca despachar material a un cliente y dejarlo listo para facturar busca la nota de entrega, que está en Facturación; el botón **Ir a las notas de entrega** lleva allí.

### 8.3 Del pesaje a la salida del camión

Esta es la sección que hay que leer aunque no se lea ninguna otra. El circuito va siempre en el mismo orden.

1. **Se pesa el camión.** **Operación › Despachos › Tickets de romana › Pesar**. Se guarda el bruto, la tara y la placa. El ticket recibe su número —**TCK-2026-0001**— y nace **Sin usar**.
2. **Se carga la guía de movilización, si la hay.** **Operación › Despachos › Guías de movilización › Cargar guía**. El sistema no emite la guía: la emite el ministerio y aquí se copia el papel, con su número, su vigencia, su destino, el material y la cantidad que ampara. Nace **Vigente**.
3. **Sale el camión con su nota de entrega.** En **Administración › Facturación › Notas de entrega** (10.6) se eligen los dos papeles: el **Ticket de romana** y la **Guía de movilización**. La ayuda del ticket lo dice: **Al elegirlo, los pesos y la placa se traen de la báscula.** **La guía es opcional**: si la hay, se engancha a la nota; si no, la nota sale igual.
4. **Los dos papeles quedan gastados.** En cuanto la nota se guarda, el ticket pasa a **Usado** y la guía a **Usada**, con el número de la nota a la vista. Ninguno de los dos vuelve a aparecer para elegir.
5. **Si la nota se anula, los dos vuelven a quedar libres.** El ticket regresa a **Sin usar** y la guía a **Vigente**, listos para la nota que corrige a la anterior.

Dos avisos sobre este circuito, para que nadie los descubra a mitad de camino.

**Un ticket de entrada nunca llega a una nota de entrega.** El pesaje de una gandola que llega se queda aquí, como registro del portón. Al despachar solo se ofrecen los tickets de salida.

**Los dos papeles son opcionales para la nota de entrega.** Se puede despachar sin haber pesado el camión y sin guía.

### 8.4 Tickets de romana

**Operación › Despachos › Tickets de romana**

**Tickets de romana de cada pesaje, de entrada o de salida.**

#### Qué se ve

Arriba, si hay pesajes disponibles, una etiqueta verde: **3 sin usar**. Al lado, el botón **Pesar**.

Debajo, el filtro **Ver**, que empieza en **Todos** y admite **Sin usar**, **Usados** y **Anulados**. No hay buscador: el filtro por estado es lo único que hay para acotar la lista.

Si no hay ninguna pesada, aparece **Sin pesajes registrados**, con el texto **Cada ticket registra el peso bruto y la tara; el neto se calcula automáticamente. La nota de entrega toma los pesos del ticket.**

La lista tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Ticket** | **TCK-2026-0001** y, debajo, la fecha y la hora |
| **Vehículo** | La placa y, debajo, el chofer |
| **Material** | Lo que se pesó, o **—** si no se especificó |
| **Para** | El cliente o el proveedor y, cuando ya se usó, el número de la nota de entrega |
| **Bruto** | El peso del camión cargado, en kilos |
| **Tara** | El peso del camión vacío, en kilos |
| **Neto** | La resta de los dos |
| **Estado** | **Sin usar**, **Usado** o **Anulado** |

Los tickets anulados se ven más pálidos, pero siguen en la lista.

#### Pesar un vehículo

1. Pulse **Pesar**. Se abre **Pesar un vehículo**: **El neto se calcula solo. El bruto tiene que superar a la tara.**
2. Elija el **Tipo**: salida o entrada. Empieza en salida.
3. Elija el **Vehículo**. Sale del catálogo de **Maquinaria › Equipos** y trae la placa y lo que carga; al elegirlo, el transportista se rellena solo. Si el camión no está en el catálogo —el que viene una vez y no vuelve— se elige **Otro — escribo la placa** y aparece el campo **Placa**.
4. Escriba el **Peso bruto (kg)** y la **Tara (kg)**. Debajo, el recuadro **Neto** hace la resta mientras se teclea.
5. Complete lo que sepa: **Transportista**, **Chofer**, **Cédula del chofer**, **Material**, y el **Cliente** si es una salida o el **Proveedor** si es una entrada.
6. Revise la **Fecha**, que viene puesta en hoy, y escriba la **Hora** si la lleva.
7. Pulse **Guardar el pesaje**.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Tipo** | Sí | Empieza en salida |
| **Placa** | Sí | El botón queda apagado mientras esté vacía |
| **Transportista** | No | |
| **Chofer** | No | |
| **Cédula del chofer** | No | |
| **Material** | No | Empieza en **Sin especificar** |
| **Cliente** | No | Solo en las salidas. Empieza en **Sin cliente todavía** |
| **Proveedor** | No | Solo en las entradas. Empieza en **Sin proveedor** |
| **Peso bruto (kg)** | Sí | Tiene que ser mayor que la tara |
| **Tara (kg)** | Sí | Si iguala o supera al bruto, aparece en rojo **La tara no puede igualar al bruto** |
| **Fecha** | Sí | Viene puesta en hoy. No admite una fecha futura |
| **Hora** | No | |
| **Romana** | No | Cuál báscula pesó, si hay más de una |
| **Operador** | No | **Quién pesó** |
| **Nota** | No | |

**El cliente se puede dejar en blanco.** Se pesa cuando el camión llega al portón, y a esa hora a veces todavía no se sabe a nombre de quién sale la nota. Un ticket sin cliente se puede usar en el despacho de cualquiera; uno con cliente, solo en el de ese cliente.

**Un pesaje no se puede modificar.** Ni los pesos, ni la placa, ni la fecha. Si está mal, se anula y se registra otro: un peso que se puede retocar después deja de ser una prueba el día que alguien discuta la cantidad.

#### Anular un pesaje

El botón **Anular** aparece en la fila **solo mientras el ticket está Sin usar**, y solo para quien tenga el control total sobre Despachos.

1. Pulse **Anular**. Se abre **Anular el ticket TCK-2026-0004**: **Se queda con su número, marcado como anulado.**
2. Escriba el **Motivo**, de al menos cuatro letras.
3. Pulse **Anular**, o **No anular** para dejarlo como estaba.

**Un ticket que ya está en una nota de entrega no se anula desde aquí.** El sistema lo rechaza con «El ticket TCK-2026-0004 está en la nota de entrega. Anule primero la nota.» El ticket es lo que justifica el peso de esa nota: anularlo por debajo dejaría una nota con un peso que ningún pesaje respalda.

### 8.5 Guías de movilización

**Operación › Despachos › Guías de movilización**

**Guías de movilización: el permiso con el que circula el mineral.**

**El sistema no emite la guía.** La emite el ministerio, y lo que se hace aquí es copiar el papel para saber cuáles hay, cuáles siguen vigentes y cuál amparó cada despacho. La ventana lo advierte: **Se copia del papel que emitió el ministerio, con su número.**

#### Qué se ve

Arriba, dos etiquetas cuando corresponde: **2 por vencer**, en ámbar, para las que vencen dentro de tres días o menos, y **5 vigentes**, en verde. Al lado, el botón **Cargar guía**.

Debajo, el filtro **Ver**, que empieza en **Todas** y admite **Vigentes**, **Usadas** y **Anuladas**.

Si no hay ninguna, aparece **Sin guías registradas**.

| Columna | Qué muestra |
| --- | --- |
| **Guía** | El número del ministerio y, debajo, el número interno —**GMV-2026-0001**— y la fecha de emisión |
| **Destino** | A dónde va el viaje y, debajo, el cliente si se le puso uno |
| **Material** | El producto amparado y, debajo, el frente del que sale |
| **Ampara** | La cantidad que cubre el papel, con su medida: **m³** o **TON** |
| **Vigencia** | Hasta cuándo vale y, cuando ya se usó, el número de la nota de entrega |
| **Estado** | **Vigente**, **Vence en 2 d**, **Vencida**, **Usada** o **Anulada** |

**Vencida no es un estado que alguien marque: se calcula cada vez que se abre la pantalla**, comparando la vigencia con el día de hoy.

#### Cargar una guía

1. Pulse **Cargar guía**. Se abre **Cargar guía de movilización**.
2. Escriba el **Número de guía**, que es el del papel del ministerio.
3. Revise **Emitida el**, que viene en hoy, y escriba **Vence el**.
4. Escriba el **Destino**.
5. Elija el **Material**, escriba la **Cantidad amparada** y elija la **Medida**: **Metros cúbicos** o **Toneladas**. La ayuda dice el criterio: **La que diga el papel.**
6. Complete lo que traiga el papel: **Cliente**, **Frente de origen** u **Origen**, **Transportista**, **Vehículo** —o **Placa** si es otro—, **Chofer**, **Cédula del chofer** y la **Observación**.
7. Pulse **Guardar la guía**.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Número de guía** | Sí | El del ministerio. No se puede repetir |
| **Emitida el** | Sí | Viene puesta en hoy |
| **Vence el** | Sí | No puede ser anterior a la emisión |
| **Destino** | Sí | La ciudad o el sitio al que va el viaje |
| **Cliente** | No | Empieza en **Sin cliente concreto** |
| **Material** | Sí | Empieza en **Seleccione el material**. Solo trae productos de cantera |
| **Cantidad amparada** | Sí | Mayor que cero |
| **Medida** | Sí | **Metros cúbicos** o **Toneladas**. Empieza en metros cúbicos |
| **Frente de origen** | No | Empieza en **Sin frente concreto** |
| **Origen** | No | **La mina, si no sale de un frente** |
| **Transportista** | No | |
| **Vehículo** y **Placa** | No | Del catálogo de Maquinaria, o **Otro — escribo la placa** |
| **Chofer** | No | |
| **Cédula del chofer** | No | |
| **Observación** | No | |

**El cliente se puede dejar en blanco**, igual que en el ticket. Una guía sin cliente ampara el despacho de cualquiera; una guía con cliente, solo el de ese cliente.

**Una guía cargada no se puede editar.** Si el número o la vigencia quedaron mal, se anula y se carga otra vez: lo que está guardado tiene que decir lo mismo que el papel que lleva el chofer.

#### Anular una guía

El botón **Anular** aparece en la fila **solo mientras la guía está Vigente**, y solo para quien tenga el control total sobre Despachos. Se abre **Anular la guía GM-2026-0099**: **Deja de estar disponible para amparar despachos.** Escriba el **Motivo** —mínimo cuatro letras— y pulse **Anular**.

Una guía que ya amparó un despacho no se anula desde aquí: el sistema responde «La guía GM-2026-0099 amparó un despacho. Anule primero la nota de entrega.» La nota quedaría diciendo que viajó amparada por un papel que el sistema da por anulado.

### 8.6 Vehículos

Los camiones viven en **Operación › Maquinaria › Equipos**, en el mismo catálogo que las máquinas (capítulo 19). Es de ahí de donde salen los desplegables **Vehículo** del ticket y de la guía: al elegir uno se traen su placa, lo que carga y su transportista.

Si el catálogo está vacío, el desplegable lo dice: **Sin vehículos registrados. Se registran en Maquinaria › Equipos.** El camión que no está en el catálogo se pesa igual con **Otro — escribo la placa**.

### 8.7 Lo que conviene entender

#### La romana pesa todo, no solo lo que se vende

Un ticket puede ser de salida o de entrada. La de salida es el material que se va; la de entrada, la gandola de gasoil que llega o la recepción de una compra.

Solo los tickets de salida llegan a la nota de entrega. Los de entrada se quedan aquí como registro del portón, y si se intenta usar uno en un despacho el sistema lo rechaza con «El ticket TCK-2026-0004 es de una entrada a la cantera, no de una salida.»

Esto tiene una consecuencia práctica: **un ticket de entrada no mete material en el inventario.** Pesar la gandola no es recibirla. La entrada al inventario se registra en Compras o en Inventario. La romana deja constancia de lo que cruzó el portón; el inventario, de lo que se guardó.

#### Un ticket se usa una sola vez

Un pesaje pertenece a un viaje. En cuanto una nota de entrega lo toma, el ticket pasa a **Usado** y desaparece de la lista de los que se pueden elegir. Si se intenta usarlo otra vez, el sistema responde «El ticket TCK-2026-0004 está usado.»

**Si el mismo ticket pudiera colgarse de dos notas de entrega, el mismo camión estaría justificando dos despachos.** Las dos notas dirían que salieron veintiocho toneladas y habría una sola pesada para respaldarlas.

**Al anular la nota, el ticket vuelve a quedar Sin usar.** No es una excepción a la regla anterior, es la misma regla: el camión se pesó igual. Ese pesaje ocurrió, es válido, y lo que se cayó fue la nota. Lo mismo pasa con la guía, que vuelve a **Vigente**.

#### La guía, cuando la hay, ampara un viaje

**La nota de entrega no exige guía**: si se elige una, queda enganchada a ese despacho y deja de estar disponible; si no, el despacho sale igual. Una guía ampara un solo viaje, igual que un ticket es un solo pesaje.

#### Lo que el sistema no comprueba

Conviene decirlo con claridad, porque es fácil suponer lo contrario:

- **No compara el peso neto del ticket con las cantidades de la nota.** Se pueden despachar cien toneladas con un ticket de veintiocho. El peso queda como prueba, no como control.
- **No compara la cantidad de la guía con lo que se despacha**, ni el material de la guía con el de los renglones. Una guía que ampara treinta toneladas de granzón no impide despachar cincuenta.
- **No comprueba que el material del ticket sea el de la nota.**

Lo que sí comprueba es el cliente: **si el ticket o la guía se emitieron a nombre de un cliente, solo sirven para el despacho de ese cliente.** Si no coinciden, sale «El ticket TCK-2026-0004 se pesó para otro cliente.» o «La guía GM-2026-0099 se emitió para otro cliente.»

Y comprueba la vigencia: una guía cuya vigencia terminó antes de la fecha del despacho se rechaza con «La guía GM-2026-0099 venció el 02/08/2026.»

#### Los números de los documentos

Cada pesaje lleva su correlativo, **TCK-2026-0001**, y cada guía lleva dos números: el del ministerio, que es el que se busca y el que va en el papel, y el interno, **GMV-2026-0001**, que sirve para nombrarla dentro del sistema. **Los dos correlativos se reinician cada enero.**

**Nada se borra.** Un pesaje equivocado se anula y se queda con su número, y una guía anulada sigue en la lista. Un correlativo con huecos es lo primero que se pregunta en una revisión, y en la garita un número que falta es un camión del que nadie sabe dar cuenta.

### 8.8 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Su usuario no tiene permiso para esta acción.» | Falta el permiso, y el mensaje no dice cuál | Si fue al anular un pesaje o una guía, hace falta el control total sobre Despachos. Pídalo a la administración, o que lo haga quien lo tenga |
| «Un pesaje sin placa no se puede atribuir a nadie.» | La placa quedó vacía | Escriba la placa del camión |
| «El peso bruto (12.000) tiene que ser mayor que la tara (12.000).» | El bruto no supera a la tara | Revise los dos números: el bruto es el camión cargado |
| «No se registra un pesaje con fecha futura.» | La fecha es de mañana o después | Corrija la fecha |
| «Escriba por qué se anula el pesaje.» | El motivo quedó vacío o con menos de cuatro letras | Escriba qué pasó con ese pesaje |
| «El ticket TCK-2026-0004 ya estaba anulado.» | Alguien se adelantó | Recargue la lista: la anulación ya está hecha |
| «El ticket TCK-2026-0004 está en la nota de entrega. Anule primero la nota.» | Ese pesaje ya se usó en un despacho | Anule la nota desde **Facturación › Notas de entrega**. El ticket vuelve solo a **Sin usar** |
| «La guía necesita su número, que es el que lleva el papel del ministerio.» | El número quedó vacío | Cópielo del papel |
| «La guía necesita el destino: una guía ampara un viaje a un sitio.» | El destino quedó vacío | Escriba a dónde va el camión |
| «La guía no puede vencer antes de emitirse.» | **Vence el** quedó antes de **Emitida el** | Revise las dos fechas del papel |
| «La guía tiene que amparar una cantidad mayor que cero.» | La cantidad quedó vacía o en cero | Escriba la cantidad que dice el papel |
| «Ya existe un registro con ese dato, y no puede haber dos.», al guardar la guía | Ese número de guía ya está cargado | Búsquela en la lista con el filtro **Ver** en **Todas**. Si ya está, no hace falta cargarla otra vez |
| «Escriba por qué se anula la guía.» | El motivo quedó vacío o muy corto | Escriba al menos cuatro letras que expliquen qué pasó |
| «La guía GM-2026-0099 ya estaba anulada.» | Alguien se adelantó | Recargue la lista |
| «La guía GM-2026-0099 amparó un despacho. Anule primero la nota de entrega.» | Esa guía ya se usó | Anule la nota desde **Facturación › Notas de entrega**. La guía vuelve sola a **Vigente** |
| «El ticket TCK-2026-0004 es de una entrada a la cantera, no de una salida.» | Se eligió un pesaje de algo que llegó | Elija un ticket de salida, o registre el pesaje del camión que se va |
| «El ticket TCK-2026-0004 está usado.» | Otra nota lo tomó primero | Cierre, vuelva a abrir la nota y elija uno de los que sigan **Sin usar** |
| «El ticket TCK-2026-0004 se pesó para otro cliente.» | El pesaje se registró a nombre de otro | Elija el ticket correcto, o pese de nuevo el camión |
| «La guía GM-2026-0099 está usada.» | Otra nota la tomó primero | Elija otra guía vigente |
| «La guía GM-2026-0099 venció el 02/08/2026.» | La vigencia terminó antes de la fecha del despacho | Consiga una guía vigente. Una vencida no ampara el viaje |
| «La guía GM-2026-0099 se emitió para otro cliente.» | La guía tiene otro cliente puesto | Elija la guía de ese cliente, o una que no tenga cliente |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Reintente cuando vuelva la señal |

---

## 9. Compras

Compras es el camino por el que la empresa consigue lo que no produce: un repuesto, víveres, un flete, un servicio. **Desde el 7 de noviembre de 2026 el módulo es una copia del de Pedidos / Compras de MGG**: una sola pantalla, **Pedidos / Compras**, con pestañas y columnas, donde cada solicitud es una tarjeta que avanza desde que alguien la pide hasta que el material entra al almacén general y Compras la finaliza.

Hay una idea que conviene entender antes de tocar nada:

**Una orden no avanza porque alguien la arrastre. Avanza porque alguien hace la acción que toca.** Las tarjetas no se mueven a mano de una columna a otra: la columna en la que está una orden es la consecuencia de lo último que se hizo con ella, dentro de su ficha.

La segunda idea es la que explica el orden de los pasos: **casi siempre se paga antes de recibir**. Hay dos excepciones: la compra **contra entrega**, que se recibe primero y se paga lo que llegó, y la compra **a crédito**, que se recibe cuando llega y se paga con abonos.

Tres decisiones de la empresa que marcan todo el capítulo:

- **No hay Tesorería en el camino.** El método de pago, las retenciones y el pago se registran dentro de Compras. Marcar una orden pagada no mueve ninguna cuenta bancaria.
- **Todo se recibe en el almacén general (ALM-GEN).** Si hace falta en otro sitio, se traslada desde allí por Salidas (26.3).
- **Los montos van en dólares.** El pago puede hacerse en bolívares o en USDT; el sistema anota el monto y la tasa, y lo convierte.

**El flujo de compras anterior se retiró.** Sus pedidos (números **SOL-**) y sus órdenes no se borraron: se consultan, solo para leer, en **Histórico › Compras anteriores** (9.15). Las direcciones viejas —el tablero, **Nuevo pedido**, la pantalla de teléfono de compras— llevan solas a **Pedidos / Compras** o al Histórico. **La Compra Directa (9.5) y la Conciliación de Pagos (10) siguen como estaban.**

### 9.1 Quién entra y quién puede hacer qué

Hay dos puertas distintas, y conviene no confundirlas.

**Pedir lo puede cualquiera.** La entrada **Solicitud de pedido**, arriba en el menú, debajo de **Panel**, abre **Pedidos / Compras** para todos. Quien no lleva Compras ve solo **Solicitudes de Pedido**: sus propias solicitudes, en qué fase van (revisión del almacén, pendiente, aprobada, recibida, finalizada) y el botón **+ Nueva solicitud**. No ve pestañas, ni filtros de órdenes, ni montos. Si abre por un enlace una orden que ya pasó a Compras, el sistema le dice «Esa orden ya está en Compras: no la puedes abrir.»

**El resto del camino es de quien lleva Compras**, y cada paso pide lo suyo:

| Qué se hace | Qué hace falta |
| --- | --- |
| Crear una solicitud de pedido, un servicio o una Solicitud de Mercado | Cualquier usuario la solicitud; el servicio y el Mercado, ver Compras (lectura) |
| Revisar la solicitud en el almacén general | Inventario en escritura, o el rol de almacén |
| Aprobar la Orden de Pedido (OP), cotizar, elegir la oferta, editar la OC, indicar el método de pago, finalizar | **Compras en control total**, o ser administración |
| **Aprobar la OC** (una por una o por lote) y **registrar el pago** | **Compras en control total**, administración, o estar en **Usuarios autorizados para aprobar** con **Aprobar órdenes de compra** (13.1) |
| Recibir la mercancía | Inventario en escritura, o el rol de almacén |
| Ver el Histórico, el reporte por renglón y el cierre diario | Ver Compras (lectura) |

Si abre una orden y no ve ningún botón, el paso en el que está le toca a otro. **Que un botón no se dibuje es solo cortesía**: el permiso se comprueba de verdad en la base al ejecutar la acción, y quien llegue por otro camino recibe el mensaje del permiso que le falta.

### 9.2 El circuito de una compra

Esta es la sección que hay que leer si solo se va a leer una. Todo lo demás del capítulo son detalles de estas casillas.

| # | Columna | Quién la mueve | Qué hace falta para pasar a la siguiente |
| --- | --- | --- | --- |
| 1 | **En revisión de almacén** | Almacén | Revisar qué tiene el almacén general. Lo que hay sale por una **solicitud de salida**; a Compras pasa solo lo que falta (9.6) |
| 2 | **Pendiente** | Compras | **Aprobar Orden de Pedido** |
| 3 | **Aprobada** (en la pestaña OC: **Pendiente (cargar ofertas)**) | Compras | Cargar las ofertas, comparar y **Aceptar esta oferta**. Ahí nace la **OC** (9.8) |
| 4 | **Ordenes pendiente por aprobar** | Quien aprueba | **✔ Aprobar OC** (9.9) |
| 5 | **Confirmada (indicar método de pago)** | Compras | **💳 Indicar método de pago / Enviar para Pagar**: factura o nota de entrega, método, retenciones (9.10) |
| 6 | **Confirmada pagar** | Quien aprueba | **💵 Marcar pagada**, con el comprobante (9.10) |
| 7 | **Pendiente por recepción** | Almacén | **📦 Confirmar recepción** en el almacén general; puede ser parcial (9.13) |
| 8 | **Recibida** | Compras | **✓ Finalizar orden**, con la evaluación del proveedor (9.13) |
| 9 | **Finalizada** | — | Cerrada. Pasa al Histórico |

Al aprobar la OC, **la condición de pago decide la columna siguiente**:

- **De contado** o **anticipado** → **Confirmada (indicar método de pago)**, y sigue el camino de arriba.
- **A crédito** → **Crédito / cuentas abiertas**. Se paga con **abonos** y se puede mandar a recepción antes de saldarla (9.10).
- **Contra entrega** → directo a **Pendiente por recepción**. Primero se recibe, y después se indica el método y se paga **lo que llegó**.

#### Las salidas que no son un fallo

- **Cancelada.** Una solicitud que ya no hace falta, antes de tener OC. Pide un motivo.
- **Anulada.** Una OC que no sigue: pide un motivo y no mueve inventario ni dinero.
- **Proveedor desistió.** El proveedor no cumple: la orden sale de su camino con el motivo, y se puede volver a elegir otra oferta.
- **Atendida por almacén.** El almacén general tenía todo lo pedido: no pasa a Compras.

#### Los retrocesos

- **↩ Re-elegir oferta** / **✎ Modificar OC**: la OC vuelve a **Pendiente (cargar ofertas)** para elegir otra oferta.
- **✎ Editar OC (todo)**: cambia precios, cantidades y condiciones de una OC; si la cambia de manera que hay que volver a aprobarla, regresa a **Ordenes pendiente por aprobar**.
- **💳 Editar método de pago / datos**: corrige el método o las retenciones antes de pagar.
- **Si la salida del almacén se rechaza o se cancela** en Salidas, lo que no salió vuelve solo a Compras y se avisa.

### 9.3 La pantalla Pedidos / Compras

**Administración › Compras › Pedidos / Compras**, o **Solicitud de pedido** arriba en el menú.

#### Las pestañas

En este orden, como en MGG:

| Pestaña | Qué muestra |
| --- | --- |
| **✉ Solicitud de Pedido** | Las solicitudes de productos, de la revisión del almacén a la aprobación |
| **🧾 Órdenes de Compra** | Las OC de productos, de cargar ofertas a finalizada |
| **🛒 Compra Directa** | El acceso a la Compra Directa de La Cantera (9.5) |
| **🛠 Servicios** | Las solicitudes de servicio (SV-…) con sus columnas (9.14) |

La pantalla recuerda la última pestaña y la vista que usó cada quien.

#### La barra de arriba

A la derecha, para quien lleva Compras:

- **⌕ Histórico** — lo cerrado y las compras anteriores (9.15).
- **📊 Reporte por renglón** y **📆 Cierre diario** (9.15).
- **📒 Categorías** — las unidades solicitantes, las categorías y los tipos de servicio (solo Compras en control total).
- **🛒 Solicitud de Mercado** (en **Solicitud de Pedido**), **+ Nuevo servicio** (en **Servicios**) y **+ Nueva orden**.

Debajo, el buscador —**Buscar por código, proveedor, solicitante, ítem, estado, monto, fecha…**: busca en todo lo de la orden, sin acentos, y con varias palabras exige todas—, el selector de estado (en el Kanban deja solo esa columna), **Realizada por: todos los usuarios** y el interruptor **▦ Kanban** / **☰ Lista**.

#### Las columnas de la pestaña Órdenes de Compra

**Pendiente (cargar ofertas)** · **Ordenes pendiente por aprobar** · **Crédito / cuentas abiertas** · **Confirmada (indicar método de pago)** · **Confirmada pagar** · **Pendiente por recepción** · **Pagada** · **Recibida** · **Finalizada** · **Anulada** · **Proveedor desistió**.

**Cada columna enseña diez tarjetas como mucho**, salvo **Pendiente (cargar ofertas)**. Lo que sobra se lee al pie: **+ 12 más · ver en el Histórico →**, que abre el Histórico con ese estado ya marcado.

#### Qué lleva cada tarjeta

El código (la OC si ya existe, y debajo la OP), **🚨 URGENTE** si lo es y **💬 n** si hay mensajes sin leer en el chat de la orden. Después el proveedor —o **Solicita: …** si todavía no hay—, cuántos ítems, **↻ n** si cambió de proveedor, **🧾 Contiene retención**, **📦 Revisada por almacén**, quién solicita y quién la cargó, la modalidad de pago (**Pago en $** o **Pago en Bs (BCV)**), y según el paso: el método y el **monto a pagar**, el **Abonado · Saldo** de un crédito, **✓ Pagada** con su referencia, **📦 Recibida** o **Recepción parcial · 2/5 completos**, y **lista para finalizar**. Al pie, el total y hace cuánto se creó. Un total que no cuadra con sus partes sale con **⚠** en naranja.

**Pulsar una tarjeta abre la ficha de la orden**, que es donde se hace todo: los datos, los ítems, las ofertas, el pago, la recepción, el **Historial** (cada paso con quién y cuándo) y el **chat** interno de la orden.

La pantalla se actualiza sola cuando otra persona mueve algo.

### 9.4 La solicitud de pedido

Se crea con **+ Nueva solicitud** (quien no lleva Compras) o **+ Nueva orden** (Compras). Es donde alguien pide lo que necesita **con el nombre general de cada cosa**: «Botas», «Filtro de aire». El nombre con que entra al inventario lo pone Compras al cotizar.

| Campo | Detalle |
| --- | --- |
| **Unidad solicitante** | De la lista de **📒 Categorías**; se puede agregar una nueva |
| **Quién lo solicita** | Empieza en su propio nombre. Pedir a nombre de otro es de Compras, Operaciones, Almacén, Recursos humanos o de quien tenga Compras en escritura |
| **Los renglones** | Qué se necesita, cantidad y unidad; marca y modelo si importan |
| **Notas** | Para qué es, talla, medida, lo que ayude a comprar bien |
| **Urgente** | La tarjeta sale con borde rojo y **🚨 URGENTE** |
| **Imágenes** | Hasta cuatro fotos de referencia |

**No se elige a qué almacén va**: todo entra al almacén general. Al enviarla nace el código **SP-2026-0001** y la solicitud entra a **En revisión de almacén**, con aviso al almacén. Se abre su **💬 WhatsApp de la SP**.

**Una solicitud se puede editar** mientras está en **Pendiente**, **Aprobada** o en revisión (quien la creó o Compras), y **cancelar** con un motivo mientras no tenga OC.

### 9.5 La compra directa

La pestaña **🛒 Compra Directa** de **Pedidos / Compras**.

**La Compra Directa de La Cantera sigue como estaba**: no es la de MGG ni pasa por Pedidos / Compras. Para **lo que ya se compró**, con su factura en la mano. No pasa por cotizaciones ni por el gerente. La pantalla tiene dos pestañas: **Registrar** e **Historial**.

Un pedido pregunta; esto declara. Cuando alguien vuelve del pueblo con dos cajas de guantes y su factura, no hay nada que cotizar ni a quién proponérselo: la compra ya ocurrió y lo único que falta es que el sistema se entere, valorice el inventario y guarde el papel para el IVA.

#### Quién puede hacerla

**Quien tenga la casilla propia de la compra directa** en la matriz de permisos (13.1). No la abre ningún nivel de permiso por sí solo: comprar sin que nadie lo apruebe es una autoridad aparte.

**No tiene tope de monto.** Quien la tenga la hace por cualquier cantidad, y queda en la auditoría quién la hizo y por cuánto. El control es a quién se le da la casilla.

#### Qué se rellena

Son tres bloques: **De quién y cuándo**, **Qué trae la factura** y **El material y el papel**.

| Campo | Qué va |
| --- | --- |
| **Proveedor** | A quién se le compró |
| **N° de la factura** | El número del papel del proveedor |
| **Concepto** | **Es lo que se lee en el tablero.** Mínimo tres letras |
| **Fecha de la compra** | No puede ser futura |
| **Moneda** | **La de la factura.** |
| **Forma de pago** | **De contado**, **Contra entrega**, o a crédito a 15, 30 o 60 días |
| Los renglones | Cada uno es un **Artículo del catálogo**, un **Artículo nuevo** o un **Servicio**: qué es, cantidad, precio y marca. Con un artículo del catálogo, la unidad es la suya |
| **Descuento**, **Flete**, **IVA %** | Como en una cotización |
| **Almacén** | Empieza en **No entra al inventario**: **Vacío para un servicio o algo que no se almacena.** |
| **Entra al almacén ahora** | Marcada cuando hay almacén |
| **La factura del proveedor** | El PDF o la foto del papel |
| **Observación** | Lo que no cabe en los demás campos |

Un **Artículo nuevo** se agrega primero al catálogo, desde el mismo renglón, con **Agregar al catálogo y seguir**.

Los totales se calculan mientras se escribe, y debajo dice con qué tasa se van a congelar: **Se congela con la tasa BCV del … : Bs … por dólar.** Sin tasa del día, la pantalla avisa y ofrece **Registrar la tasa de hoy**.

Cierra con **Aceptar la compra**. Después la pantalla abre el **Historial de directas**, con la compra recién registrada arriba.

#### Por qué hace falta la factura para que entre el material

Si se marca **Entra al almacén ahora** sin haber adjuntado la factura, la casilla lo dice: «Hace falta la factura: sin el papel del proveedor el material no entra.»

**Es la misma regla de todo el sistema**, la que impide recibir material sin el papel que lo respalda (9.13). Una compra directa es justo el caso en que la persona tiene la factura delante, así que cumplirla no cuesta nada, y saltársela abriría una puerta trasera a lo único que garantiza que lo que entra al almacén tiene respaldo.

Por eso la pantalla hace las cosas en este orden: **crea la compra, cuelga la factura, y entonces recibe.** Si una de esas tres cosas falla, lo dice: la compra puede quedar guardada sin su factura, o con su factura y sin el material dentro.

#### Qué crea

Una compra directa **no es un camino aparte**: recorre la misma escalera de siempre en una sola operación. Crea la solicitud —ya aprobada—, la cotización con los precios de la factura y la orden. De ahí en adelante todo lo que ya existe funciona igual: el libro de compras, el crédito fiscal, el costo promedio del almacén.

**Se corrige desde su ficha**, con **Editar la orden**: se abre pulsando su número en el historial. Una compra directa no vuelve a la gerencia por subir de precio.

#### El historial de directas

**Administración › Compras › Historial de directas**, o la pestaña **Historial**. Las compras directas, con un filtro de **Estatus** y un rango de fechas, cuántas son y cuánto suman en dólares. Las columnas son **Orden**, **Proveedor**, **Estatus**, **Total** y **Material**, y la que falta por llegar ofrece **Recibir**.

### 9.6 La revisión del almacén general

**Operación › Inventario › Solicitudes de pedido**

Toda solicitud de productos entra primero a **En revisión de almacén**, y le llega un aviso a quien recibe en el almacén. **A Compras llega solo lo que el almacén general no tiene.** La Solicitud de Mercado y los servicios no pasan por aquí: nacen en **Pendiente**.

La pantalla tiene tres pestañas: **🕒 Por revisar**, **✅ Revisadas** (las de los últimos 30 días) y **📥 Recepciones por recibir** (9.13).

1. En **🕒 Por revisar**, elija la solicitud. Arriba sale con quién la pidió, para qué y si es urgente; **📄 Ver PDF** abre la solicitud en papel.
2. Por cada renglón, diga cuánto tiene el almacén general: el número se mueve con **−** y **+**, y al lado se ve la existencia. Si el renglón es de nombre general, elija el **artículo de ALM-GEN** que entrega. No deja pasar de lo pedido ni de lo que hay.
3. Lo que va marcando **se guarda solo**: si se interrumpe, se sigue después donde quedó.
4. Pulse **✅ Confirmar revisión de Almacén General**. Antes de cerrar enseña el resumen: lo que entrega el almacén y lo que va a Compras.

Al confirmar:

| Si el almacén… | La solicitud… |
| --- | --- |
| Tiene **todo** | Queda **Atendida por almacén**. No se compra nada |
| Tiene **una parte** | Pasa a **Pendiente** con lo que falta; lo entregado queda anotado en cada renglón |
| No tiene **nada** | Pasa a **Pendiente** tal cual |

**Lo que entrega el almacén sale por una solicitud de salida** de ALM-GEN, la de **Salidas** (26.2), con su autorización de siempre: el material sale físicamente cuando se aprueba y se entrega allí. Su número queda en la ficha de la solicitud. **Si esa salida se rechaza o se cancela**, lo que no salió vuelve solo a Compras y se avisa.

Al terminar se abre el **💬 Mensaje de almacén**: ✅ *ALMACÉN HA REVISADO LA ORDEN SP-…*, con 📦 lo que entrega el almacén, 📤 la solicitud de salida por la que sale, y 🛒 lo que va a solicitar a Compras.

**En el teléfono** la misma revisión está en **Solicitudes de pedido** (9.18).

### 9.7 Proveedores

**Administración › Compras › Proveedores**

**Registro de proveedores. El RIF y la condición de pago se usan al emitir la orden de compra.** **Sin proveedores no se pueden registrar cotizaciones**, así que es lo primero que hay que llenar al arrancar el módulo. La pantalla tiene dos pestañas: **Proveedores** y **Facturas recibidas** (9.11).

Arriba, **Buscar** —**Nombre, RIF o contacto**—, y los botones **Cargar por planilla** y **Nuevo proveedor**. La tabla tiene siete columnas: **Proveedor**, **RIF**, **Contacto**, **Condición**, **Invertido**, **Este mes** y **Estado**, y muestra activos e inactivos. **Pulsar la fila abre la ficha del proveedor**; el botón **Editar**, al final de la fila, lo ve quien tiene escritura sobre Compras.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **RIF** | Sí | Con la forma J-12345678-9. Se puede escribir sin guiones y el sistema los pone |
| **Razón social** | Sí | Mínimo tres letras |
| **Nombre comercial** | No | |
| **Persona de contacto** | No | |
| **Teléfono** | No | |
| **Correo** | No | |
| **Condición de pago** | No | **De contado**, **Contra entrega**, o crédito a 15, 30 o 60 días. Empieza en **De contado** |
| **Moneda preferida** | No | Una de las monedas con tasa registrada. Empieza en dólares |
| **Método de pago preferido** | No | **Se propone al pagarle. No obliga.** |
| **Dirección** | No | |
| **Notas** | No | |
| **Contribuyente especial — se le retiene IVA al pagar** | No | Viene desmarcada. Marcarla muestra un distintivo **Especial** en la lista |
| **Activo — aparece al cargar cotizaciones** | — | Viene marcada |

**La casilla de contribuyente especial manda.** Al registrar la factura de un proveedor marcado así, **el formulario propone la retención de IVA** con el porcentaje de los datos de la empresa (13.2), y descuenta lo retenido del total a pagar.

**Se propone y se deja tocar, a propósito.** El porcentaje sube al 100 % cuando la factura no cumple los requisitos del reglamento, y eso lo ve quien tiene el papel delante, no el sistema. Si el proveedor no está marcado como contribuyente especial, o la factura no lleva IVA, no se propone nada.

**La retención de ISLR no se calcula**: el campo está y admite el monto, pero hay que echar la cuenta aparte.

No hay que confundir esto con el IVA que retiene un cliente cuando la empresa le vende: eso lo calcula el sistema en Facturación.

**Un proveedor no se borra.** La única forma de retirarlo es desmarcar **Activo**, y entonces deja de aparecer al cargar cotizaciones. Sus cotizaciones y sus órdenes anteriores tienen que seguir explicándose.

#### La ficha del proveedor

Arriba, cuatro cifras: **Total invertido**, **Invertido este mes**, **Artículos más comprados** y **Última compra**. Debajo, **Qué se le compra** —**De lo que más dinero se lleva a lo que menos.**— y **Papeles que ha entregado**. Sin compras todavía, la ficha lo dice: **Sin compras a este proveedor**.

Si se le pagó con material que valía más que la orden, aparecen además los **Saldos a favor de la empresa**: **Lo que este proveedor le debe a la empresa por intercambios en los que el material valió más.** Un saldo pendiente de cobro tiene el botón **Cobrar**, para el rol Compras, y el dinero entra a la cuenta que se elija.

### 9.8 Aprobar la OP, cotizar y elegir la oferta

#### Aprobar la Orden de Pedido

En **Pendiente**, Compras abre la solicitud, revisa los renglones y pulsa **Aprobar Orden de Pedido**. Antes puede ajustar **✎ Cantidades** o quitar un renglón que ya no hace falta. Si no procede, **Cancelar** con su motivo. Aprobada, la orden pasa a la pestaña **🧾 Órdenes de Compra**, columna **Pendiente (cargar ofertas)**. Con **↓ PDF para cotizar** sale la solicitud de cotización para mandarla a los proveedores.

#### Cargar las ofertas

En la ficha, el bloque de ofertas lleva **+ Agregar oferta** (hasta seis por orden). Por oferta:

| Campo | Detalle |
| --- | --- |
| **Proveedor** | De la lista, o uno nuevo allí mismo con su razón social y RIF |
| Los precios por renglón | Precio BCV y, si lo ofrece, precio en divisa efectivo. Marca y modelo; una variante de marca es otra fila del mismo renglón |
| **Ficha del inventario** | En los renglones de nombre general, **con qué nombre entra al inventario**: un artículo existente o uno nuevo |
| **Descuento obtenido**, IVA (incluido o aparte), IGTF y **Ajuste** con su motivo | Para que el total cuadre con el papel del proveedor |
| **Fecha de entrega prometida**, condición de pago, **Notas** | La condición (**Pago de Contado**, **Pago Contra Entrega**, **Pago Anticipado** o **Pago a Crédito**) decide el camino después de aprobar |
| Datos técnicos y logística | Procedencia, calidad, quién paga flete, transporte, embalaje y seguros |
| Adjuntos | La cotización del proveedor en PDF o foto |

#### La comparativa y el puntaje

Las ofertas se ordenan de la más barata a la más cara y cada una lleva su **Score**, el de MGG: **precio 40 %**, **puntualidad 25 %**, **calidad 25 %** y **cumplimiento 10 %**. Puntualidad, calidad y cumplimiento salen de las evaluaciones que se hicieron al finalizar las compras anteriores a ese proveedor (9.13): un proveedor nuevo arranca sin historia. La mejor lleva **★ Aceptar oferta recomendada**.

#### Elegir la oferta: nace la OC

**Aceptar esta oferta** abre **Elegir oferta · proveedor**: se marca qué renglones se le compran y la **modalidad de pago** —**Pago en $ (Divisa)** o **Pago en Bs al cambio (tasa BCV)**—, y se escribe **por qué se elige esa oferta** (mejor precio en efectivo, entrega inmediata, único con stock…), con imágenes si hace falta. Al aceptar nace la **OC-2026-0001** y la orden pasa a **Ordenes pendiente por aprobar**, con aviso a quien aprueba.

**Una orden puede repartirse entre varios proveedores.** Si a cada proveedor le conviene comprarle unas cosas, **🧩 Asignar por producto (multi-proveedor)** reparte los renglones: cada proveedor queda con su propia **sub-OC** y la orden madre queda **Repartida entre proveedores**. Lo que todavía no tiene proveedor se sigue cotizando con **🧩 Asignar / cargar ofertas de lo que falta**.

Antes de aprobarla, Compras puede **✎ Editar OC (todo)** —precios, cantidades, condición— o **↩ Re-elegir oferta**, que la devuelve a **Pendiente (cargar ofertas)**. Con **↓ OC PDF** sale la orden de compra en papel, y con **💬 WhatsApp para aprobar** el aviso a quien aprueba.

### 9.9 Aprobar la OC: una por una o por lote

**Aprueba Compras en control total o administración**, y también quien esté en **Usuarios autorizados para aprobar** con **Aprobar órdenes de compra** (13.1). Quien carga la oferta no necesita poder aprobarla.

Se aprueba en la ficha de la OC, con **✔ Aprobar OC**.

Al aprobar, cada OC va adonde dice su condición de pago (9.2): **Confirmada (indicar método de pago)**, **Crédito / cuentas abiertas** o, si es contra entrega, **Pendiente por recepción**. La firma de quien aprobó sale en el PDF de la OC si la tiene cargada (13.1).

### 9.10 Indicar el método de pago y pagar

#### Indicar el método de pago

En **Confirmada (indicar método de pago)**, Compras pulsa **💳 Indicar método de pago / Enviar para Pagar**:

1. **El teléfono de administración del proveedor**, una sola vez: queda en su ficha y las próximas OC lo traen.
2. **El documento con que entrega el proveedor: Factura o Nota de entrega.** Con nota de entrega se confirma que se verificó lo recibido.
3. **Las retenciones, solo con factura**: **IVA**, **ISLR**, **IGTF** e **ISAE**, cada una **en porcentaje o en monto**; las que no se retienen se dejan en blanco. El porcentaje se calcula sobre su base y la pantalla la dice al lado: IVA sobre el IVA de la OC, ISLR e ISAE sobre la base imponible, IGTF sobre el total. **Las retenciones se descuentan del monto a pagar.**
4. **El método** —**Divisas en efectivo**, **Efectivo (Bs)**, **Transferencia**, **Pago móvil**, **Binance / USDT**, **Zelle** u **Otro**— con los datos del beneficiario. Las cuentas del proveedor quedan guardadas y se eligen la próxima vez. Con **+ Agregar método (multipago)** el pago se reparte en varios métodos o monedas, diciendo cuánto va por cada uno.
5. Si el proveedor mandó una **imagen o QR de pago** (el de Binance, por ejemplo), se sube aquí.
6. El **descuento en el pago**, si lo hubo.

El resumen enseña el cálculo: total − descuento − cada retención = **monto a pagar**. Al enviar, la OC pasa a **Confirmada pagar** y se abre el **💬 WhatsApp para pagar**. **🧾 Documento y retenciones** y **💳 Editar método de pago / datos** corrigen lo indicado mientras no se haya pagado.

#### Confirmar el pago

En **Confirmada pagar**, quien aprueba pulsa **💵 Marcar pagada** y registra el pago: la **fecha**, la **moneda** (dólares, bolívares o USDT), el **monto** y, si no es en dólares, la **tasa**; la **referencia** —no hace falta en efectivo— y el **comprobante de pago** (PDF o imagen, hasta 10 MB), con una nota. El sistema guarda el monto en dólares. La OC pasa a **Pendiente por recepción**, o a **Pagada** si ya se había recibido (contra entrega) o si es un servicio. Se abre el **💬 Aviso de pago**, y en la ficha queda **📥 Comprobante de pago** para verlo después.

#### A crédito: los abonos

Una OC a crédito queda en **Crédito / cuentas abiertas** con su **saldo**: el monto a pagar menos lo abonado. Cada pago parcial es un **💵 Registrar abono** (fecha, moneda, monto, tasa, referencia y comprobante), y **📋 Ver crédito / historial** enseña todos los abonos con su comprobante y el saldo que quedó. La tarjeta dice **Abonado $ … · Saldo $ …**.

**No hace falta saldar el crédito para recibir**: **📦 Enviar a Pendiente por recepción** la manda al almacén con el saldo abierto. Cuando el saldo llega a cero, la orden queda pagada sola y la tarjeta dice **✓ Pagado · a recepción** o **✓ Pagado · finalizar**.

#### Contra entrega

La OC contra entrega llega a **Pendiente por recepción** sin método de pago. Se recibe lo que llegó (9.13) y **se paga solo lo recibido**: la tarjeta dice **💳 indicar método (pagar lo recibido)** y la ficha ofrece **💳 Indicar método de pago (pagar lo recibido)**. De ahí sigue el camino normal: **Confirmada pagar** → **💵 Marcar pagada** → **Pagada** → finalizar.

### 9.11 Facturas de proveedor

**Administración › Compras › Proveedores › Facturas recibidas**

Es la segunda pestaña de Proveedores. **Las OC de Pedidos / Compras no se registran aquí**: su factura o nota de entrega se carga en la propia orden, al indicar el método de pago (9.10), al recibir (9.13) o con **📎 Cargar factura / nota de entrega**. Esta pantalla reúne las facturas registradas contra órdenes del flujo anterior y de la Compra Directa.

El título de la pantalla es **Facturas recibidas de proveedores**: **Facturas de proveedores contra órdenes de compra aprobadas. Sustentan el crédito fiscal del IVA.**

**Una factura va siempre contra una orden.** Nace en la ficha de la compra, con el botón **Registrar factura** de la tarjeta de la orden, que sale cuando el proveedor declaró que entrega con factura y lo ve el rol Compras. El formulario se abre con el proveedor, la orden y la moneda ya puestos. Es lo que impide que se cargue una factura suelta que no case con ninguna orden.

Cuando no hay ninguna, la pantalla lo dice: **Sin facturas registradas** —**Las facturas se registran desde su orden de compra. Sin registrarla, el IVA pagado no se puede descontar del IVA cobrado.**—, con el botón **Ir a las compras**.

#### Para qué sirve registrar la factura

Cuando la empresa vende, le cobra IVA al cliente y ese dinero no se queda en casa: hay que entregarlo. Cuando la empresa compra, le paga IVA al proveedor. La ley permite descontar el IVA que se pagó del IVA que se cobró y entregar solo la diferencia, y ese descuento solo se puede hacer con la factura del proveedor registrada.

**Una compra sin su factura cargada termina pagando el IVA dos veces: una al proveedor y otra al fisco, porque no hubo con qué descontarlo.** Por eso **la factura del proveedor se carga aunque la compra ya esté recibida y pagada**.

#### Quién puede hacer qué

| Acción | Qué hace falta |
| --- | --- |
| Registrar la factura | El rol **Compras**, desde la ficha de la compra |
| Registrar sus pagos y cargar el documento del proveedor | Escritura sobre Compras |
| Anular una factura o un pago, y quitar el documento | Control total sobre Compras |

Quien no llega al nivel que hace falta no ve el botón, y si llega por otro camino recibe «Su usuario no tiene acceso a …» con el módulo.

#### Qué se ve

Arriba, el título y su frase, y a la derecha una etiqueta roja con las que ya se pasaron de fecha: **2 vencidas**.

Debajo, la lista, con estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Factura** | El número que trae impreso y, debajo, **control** con el número de control cuando se cargó |
| **Proveedor** | El nombre y, debajo, el RIF |
| **Fecha** | La de emisión. Debajo, en rojo, **vencida hace 12 d**; o **vence 04/09/2026** si la factura es a crédito y todavía no se pasó |
| **Total** | El total de la factura, en la moneda en que está |
| **Saldo** | Lo que falta por pagar, **siempre en dólares**. En las que ya no están por pagar se ve un guion |
| **Estado** | **Por pagar**, **Pagada** o **Anulada** |

**El saldo se lleva en dólares aunque la factura esté en bolívares**: a un mismo proveedor se le paga unas veces en una moneda y otras en la otra, y solo hay una forma de saber cuánto falta: llevar la cuenta en una sola.

Pulsando en cualquier parte de una fila se abre la ficha de esa factura.

La lista **no tiene buscador ni filtros**, y muestra **las cuatrocientas facturas más recientes** por fecha de emisión. Lo que registre otra persona aparece sin recargar la pantalla.

#### Registrar una factura

El diálogo se llama **Registrar factura de proveedor** y avisa de la regla principal: **Se copian las cifras del papel. Si la suma no coincide con el total impreso, no se puede guardar.**

1. En la ficha de la compra, pulse **Registrar factura**. El proveedor y la **Orden de compra** ya vienen puestos.
2. Copie el **Número de factura** y, si lo trae, el **Número de control**.
3. Revise la **Fecha de emisión**, que empieza en hoy, y la **Moneda** y la **Condición de pago**.
4. Escriba el **Exento** y la **Base imponible**. Al escribir la base, el sistema propone el **IVA**.
5. Compare el **IVA** propuesto con el del papel y corríjalo si no coincide.
6. Si el proveedor es contribuyente especial, revise la **Retención de IVA** que se propone (9.7), y escriba la **Retención de ISLR** si la hay.
7. Escriba el **Total impreso** y compruebe que el recuadro **Total** dé lo mismo.
8. Si tiene el papel a mano, adjúntelo: **Imagen o PDF de la factura recibida**. **Se puede cargar después desde la ficha de la factura.**
9. Pulse **Registrar**. Mientras guarda dice **Registrando…**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Proveedor** | Sí | El de la orden |
| **Orden de compra** | Sí | Viene puesta y no se cambia |
| **Número de factura** | Sí | El que trae impreso el papel. Es del proveedor |
| **Número de control** | No | El otro número impreso, con la forma 00-12345678 |
| **Fecha de emisión** | Sí | Empieza en hoy. **No admite fechas futuras** |
| **Moneda** | — | Empieza en la de la orden |
| **Condición de pago** | — | **De contado**, **Contra entrega**, **Crédito 15 días**, **Crédito 30 días** o **Crédito 60 días**. De aquí sale la fecha de vencimiento que después se ve en la lista |
| **Exento** | No | **Lo que no lleva IVA** |
| **Base imponible** | No | Lo que sí lleva IVA |
| **Alícuota (%)** | — | Viene con la de los datos de la empresa. Se cambia si el papel trae otra |
| **IVA** | No | **Se propone solo; manda lo que diga el papel**. Si se pisa y no cuadra con la alícuota, debajo se lee **Por la alícuota daría 160.00** |
| **Retención de IVA** y **Retención de ISLR** | No | Lo que se retiene; el recuadro **Neto a pagar al proveedor** dice lo que queda |
| **Total impreso** | No | **Para comprobar la suma.** |
| **Observación** | No | |

El recuadro **Total** de la derecha se va sumando mientras se escribe: es el exento, más la base imponible, más el IVA.

**No se teclean los renglones de la factura.** Una factura de proveedor puede traer cuarenta líneas y nadie las copia: lo que hace falta para descontar el IVA son esas cifras, y el detalle de qué llegó ya está en la recepción de la compra.

**Si el total impreso no cuadra con lo tecleado**, bajo ese campo aparece **Lo tecleado suma 1160.00** y el botón se apaga. Cuando la suma no da, o está mal el papel o está mal el tecleo, y las dos cosas hay que verlas ahora y no en la declaración.

#### La ficha de una factura

Se abre pulsando su fila. Arriba, el número de la factura y, debajo, el proveedor y la fecha.

Luego una fila de etiquetas: el estado, la condición de pago, **Vencida hace 12 días** cuando aplica y **Orden OC-2026-0007**. Si la factura está anulada, debajo se lee en rojo **Anulada:** con el motivo que se escribió.

Después, el desglose: **Exento**, **Base imponible**, el **IVA** con su alícuota y el **Total**, y las retenciones y el neto al proveedor cuando las hay. Si la factura está por pagar, al pie se lee **Pagado** una cifra **· falta** la otra, las dos en dólares.

Debajo van **El documento del proveedor** y, cuando ya hay alguno, **Pagos**. Cada pago muestra su número y cómo se pagó, y en letra pequeña la fecha y hora, la cuenta de donde salió, la referencia si la hay y el **IGTF** si lo causó. Los pagos anulados se quedan a la vista, más apagados y con la palabra **anulado** al lado.

**La ficha advierte del otro camino de pago**: esta compra también tiene su instrucción de pago en la orden, y el sistema no cruza los dos (9.2).

Al pie del diálogo: **Cerrar**, **Anular** y **Registrar pago**, según lo que su permiso alcance.

#### Guardar el papel de la factura

La tarjeta se llama **El documento del proveedor** y su subtítulo dice lo que admite: **PDF o foto del papel, hasta 10 MB.** Una vez cargado, cambia a **Guardado. Solo lo ven compras, tesorería y gerencia.**

1. Abra la factura pulsando su fila.
2. En **El documento del proveedor**, pulse **Cargar el documento**. Mientras sube dice **Subiendo…**
3. Al terminar, el nombre del archivo queda escrito al lado.

Para verlo, **Ver el documento** —mientras abre, **Abriendo…**—. Se muestra en el visor, con el título **Documento del proveedor** y el aviso **Tal como lo entregó. La dirección caduca en cinco minutos.** Abajo, **Cerrar** y **Descargar**.

Para quitarlo, el botón rojo **Quitar**, con control total sobre Compras. No hay reemplazo directo: se quita y se carga otro.

Tres cosas que conviene saber:

- **Quién lo ve y quién lo toca no es lo mismo.** Lo suben quienes tienen escritura sobre Compras; lo quitan quienes tienen control total.
- **Una factura anulada conserva su archivo**, a propósito. Anular es decir que ese documento no cuenta, no que no existió.
- **Se admiten PDF, JPG, PNG, WEBP o HEIC, hasta 10 MB.** El selector deja elegir más cosas, así que el rechazo llega al final: «El archivo pesa más de lo que se admite. Redúzcalo y vuelva a subirlo.» o «Ese tipo de archivo no se admite aquí.»

Si su permiso es de consulta y todavía no hay archivo, la tarjeta dice solo **Todavía no se ha cargado.**

#### Registrar un pago

Desde la ficha, con el botón **Registrar pago**. El diálogo se llama **Pagar la factura N° …** y dice de quién es y cuánto falta.

1. Elija la **Cuenta**. Solo aparecen las cuentas abiertas.
2. Escriba el **Monto**. La etiqueta dice en qué moneda se está escribiendo.
3. Elija el **Método de pago**, de los que sirven para la moneda de la cuenta.
4. Escriba la **Referencia**: el **Número de la transferencia**.
5. Revise la casilla del IGTF.
6. Pulse **Registrar el pago**.

**El pago se registra en la moneda de la cuenta**, y por eso el saldo de la factura se lleva en dólares: se elige la cuenta y esa cuenta manda.

Sobre el IGTF: la casilla dice **Pagar el IGTF del 3%** y explica debajo: **Grava los pagos en divisas. No abona la factura: va en su propio asiento.** Va aparte porque no es del proveedor sino del fisco. **Viene marcada sola cuando la cuenta no es en bolívares**, y se puede desmarcar.

**Una factura admite varios pagos.** Cuando ya no queda saldo, pasa sola a **Pagada**.

#### Anular un pago

En la tarjeta **Pagos**, cada pago vivo lleva su propio botón **Anular**, con control total sobre Compras.

**Este botón no pide confirmación ni motivo: se ejecuta en cuanto se pulsa.** Conviene saberlo antes de acercarse al ratón.

El pago no se borra: se queda en la lista, apagado y marcado como **anulado**, y el dinero vuelve a la cuenta con un movimiento contrario. Si el pago causó IGTF, ese también se devuelve, con su propio movimiento. Y si la factura ya estaba en **Pagada**, vuelve a **Por pagar**.

#### Anular una factura

Desde la ficha, con el botón **Anular**, con control total sobre Compras. El diálogo se llama **Anular la factura** con su número y avisa de lo que se pierde: **Sale del libro de compras y su crédito fiscal deja de contar.**

Escriba el **Motivo** —**Queda en el registro de auditoría con su nombre y la hora.**— y pulse **Anular**, o **No anular**. El botón está apagado hasta que el motivo tenga cuatro letras.

**Una factura anulada no vuelve.** Si estaba mal, se anula y se registra otra.

#### Lo que el sistema no deja hacer aquí

- **No deja registrar dos veces la misma factura del mismo proveedor**, porque registrarla dos veces descuenta dos veces el mismo crédito fiscal.
- **No deja guardar si la suma no cuadra con el total impreso.**
- **No deja registrar una factura con fecha futura**, porque una factura que todavía no se emitió no sustenta nada.
- **No deja registrar una factura que suma cero.**
- **No deja editar una factura registrada.** El camino es anularla, con su motivo, y registrar la correcta.
- **No deja anular una factura que tenga pagos vivos.** Primero se anulan los pagos.
- **No deja pagar más de lo que falta**, ni pagar una factura anulada o ya pagada.
- **No deja registrar nada si no hay tasa del BCV** para la fecha de la factura. Se resuelve en **Sistema › Tasas de cambio**.

**Lo que no hace es cotejar las cifras.** La factura queda atada a su orden, pero nadie compara lo que se pidió, lo que llegó y lo que se facturó: si el proveedor factura más de lo que entregó, el sistema no lo nota. Esa comparación la hace la persona, con los dos documentos delante.

**Aquí no se imprime nada.** Lo que se archiva es el papel del proveedor.

### 9.12 El libro de compras y el gasto por unidad

**El libro de compras está en Administración › Tesorería › Libro Mayor**, pestaña **Compras** (12.12). Es la mitad de la declaración del IVA: el crédito fiscal, que es el impuesto que se pagó a los proveedores y que se descuenta del que se le cobró a los clientes. Pide lectura sobre Tesorería, y sus datos, además, lectura sobre Compras.

**Las facturas anuladas no aparecen en el libro de compras.** El número de control de una factura de compra es del proveedor, así que un salto en su serie no es algo que la empresa tenga que explicar; una factura anulada de este lado es una fila que se cargó mal y no se declara.

#### Gasto por unidad

**Administración › Compras › Gasto por unidad.** **Gasto de compras por unidad de destino. Cada pedido indica su destino y aquí se totaliza.** Una fila por unidad, con **Pedidos**, **Comprado**, **Este mes**, **Consumido** y **Peso**.

### 9.13 Recibir en el almacén y finalizar

#### La recepción, en el almacén general

**Operación › Inventario › Solicitudes de pedido › 📥 Recepciones por recibir.** Ahí están las OC que esperan mercancía: las pagadas, las a crédito enviadas a recepción y las contra entrega. **La recibe quien tiene Inventario en escritura o el rol de almacén**, nunca Compras por su cuenta, y **todo entra al almacén general (ALM-GEN)**.

**📦 Confirmar recepción** abre **Recibir OC-…**. Por renglón:

- **Cuánto llegó.** Empieza en lo que falta; se corrige a lo que llegó de verdad. No deja recibir más de lo pedido.
- **La marca con que llegó**, si es otra: entonces pide una nota corta explicando el cambio (⚠ Llegó otra marca: anotá por qué).
- Si el renglón era de nombre general y Compras no le dio ficha, **la ficha del inventario** con que entra: una existente o una nueva con su nombre, categoría y unidad de uso.
- Lo que **no entra al inventario** (un servicio, algo de consumo inmediato) se marca así.

Abajo, **la factura o nota de entrega escaneada**, las **fotos** de lo que llegó y la **Nota de recepción**, que es **obligatoria si llegó menos de lo pedido**.

**La recepción puede ser parcial.** Lo que llegó entra al inventario en ese momento, con su costo; la OC sigue en **Pendiente por recepción** con **📦 Recibir lo que falta**, y la tarjeta dice **Recepción parcial · 2/5 completos**. Cada recepción lleva su número (R1, R2…) y queda en **📥 Ver recepción**. Cuando llega todo, la OC pasa a **Recibida** y Compras recibe el aviso. Al guardar se abre el **💬 WhatsApp de la recepción**.

**Si el pedido era para otro sitio**, se traslada desde ALM-GEN por **Salidas y traslados › ↔ Traslados** (26.3).

#### Finalizar con la evaluación del proveedor

En **Recibida** (o **Pagada**, si se pagó después de recibir), Compras pulsa **✓ Finalizar orden**. Antes de cerrar, **se evalúa al proveedor**:

| Campo | Qué va |
| --- | --- |
| **Calidad a evaluar** | De 1 a 5 |
| **Puntualidad** | Si cumplió la fecha prometida, llegó antes o llegó tarde, con la **Fecha prometida (de la oferta)** y la **Fecha de recibido** |
| **Tipo de comprobante** y la factura | Si todavía no se cargó |
| **Comentario adicional** | Lo que valga la pena recordar del proveedor |

**Esa evaluación es la que alimenta el Score** de las próximas comparativas (9.8). La orden queda **Finalizada** y sale del tablero hacia el Histórico (9.15). Se abre el **💬 Aviso de finalizado**. Después, si hace falta, **📎 Cargar factura / nota de entrega** sube el papel que faltó.

**Solo se finaliza lo recibido y pagado**: una OC a crédito, cuando el saldo llegó a cero (9.10); una contra entrega, cuando se pagó lo recibido.

### 9.14 Servicios y Solicitud de Mercado

#### 🛠 Servicios

La pestaña **🛠 Servicios** es el mismo camino que una OC, con nombres de servicio: **Solicitado** · **Aprobado (cotizar)** · **Pendiente por aprobación** · **Crédito / cuenta abierta** · **Confirmado (método de pago)** · **Confirmado pagar** · **Pendiente por realizar** · **Pagado** · **Servicio realizado** · **Finalizado** · **Cancelado**.

**+ Nuevo servicio** pide la unidad solicitante, quién lo solicita y una línea por servicio: la **categoría** (recarga de gas o de agua, mantenimiento de maquinaria, de vehículos, de motos, de electrodomésticos…), el **equipo** de Maquinaria cuando aplica, el **tipo de servicio**, la cantidad —en una recarga, las bombonas o botellones y los kilos o litros— y el precio estimado. **▸ Detalle** agrega las piezas y trabajos de la línea. El código es **SV-2026-0001**.

Diferencias con una OC: **un servicio no pasa por el almacén** ni entra al inventario, y **conserva su código SV** (no recibe OC, salvo que se reparta entre proveedores). En lugar de recibirlo, Compras deja constancia de que se prestó con **🔧 Servicio realizado**: por línea, cuánto se prestó, y una nota si fue menos. Pagado, pasa a **Pagado**; realizado, a **Servicio realizado**; y se finaliza con la evaluación del proveedor.

#### 🛒 Solicitud de Mercado

Los víveres y artículos de limpieza para la cocina. En **✉ Solicitud de Pedido**, **🛒 Solicitud de Mercado** abre la lista de los productos de las categorías de cocina, marcados, con las cantidades de la última Solicitud de Mercado como sugerencia; se quita lo que no haga falta y se ajustan cantidades. Va **URGENTE**, con la finalidad **PEDIDO PARA RESTABLECER EL MERCADO**, la unidad **COCINA** precargada y una nota. **No pasa por la revisión del almacén**: nace en **Pendiente**, y de ahí sigue el camino de cualquier OP.

**La cocina la pide desde Alimentación** con **Pedir el mercado** (25.5), sin necesitar el permiso de Compras: sale la misma Solicitud de Mercado, a nombre de quien la pidió.

### 9.15 Reportes e histórico

Los tres botones de la barra de **Pedidos / Compras**, para quien lleva Compras.

#### 📊 Reporte por renglón

**Reporte de compras por renglón**: todo lo que está pendiente de pago, **una fila por compra**, con su **código**, su **tipo** (OC o Servicio), su **motivo** y su **monto a pagar** (total − descuento − retenciones), agrupado en cuatro renglones de color:

| Renglón | Qué entra |
| --- | --- |
| ⏳ **PENDIENTE POR APROBAR** | OC y servicios en **Ordenes pendiente por aprobar** |
| 💳 **CUENTAS A CRÉDITO** | Créditos con saldo, con **ABONADO** y **SALDO** |
| 🏦 **POR INDICAR MÉTODO DE PAGO** | OC y servicios en **Confirmada (indicar método de pago)**, y servicios directos con la factura cargada |
| 💰 **POR PAGAR** | OC y servicios en **Confirmada pagar**, y servicios directos confirmados |

Cada renglón cierra con su total (en crédito, el saldo pendiente) y al final va el **TOTAL GENERAL**. Se actualiza en vivo. Al pie: **📄 PDF (vista previa)**, **📊 Excel**, **💬 WhatsApp** y **🖨 Imprimir**, que manda el reporte directo a la impresora. Sin nada pendiente dice «✅ No hay compras pendientes en este momento.»

#### 📆 Cierre diario

El resumen de un período: **Día**, **Semana** (de lunes a domingo), **Mes** o **Rango de fechas**, con el botón **Hoy**. Las fechas se leen en hora de Venezuela. Cuatro cifras:

| Tarjeta | Qué cuenta |
| --- | --- |
| 📋 **Total de pedidos** | Solicitudes creadas en el período |
| ⏳ **Total órdenes pendientes por aprobar** | OC que entraron a aprobación en el período y siguen ahí |
| 💰 **Total órdenes por pagar** | OC confirmadas en el período que siguen sin pagarse |
| ✅ **Total órdenes pagadas** | OC pagadas en el período |

Debajo, **💵 Detalle de órdenes pendientes por pagar** (orden, proveedor y monto, con su total); **🧾 Pagos del período**, cada pago registrado en Compras —OC pagada, abono de un crédito— con su método, el total, **las retenciones** y **el monto pagado**, y los totales de lo pagado y de lo retenido; y **👥 Rendimiento por analista**, las cotizaciones que cargó y las órdenes que finalizó cada uno. Salidas: **📊 Excel**, **💬 WhatsApp** y **📄 Ver PDF (vista previa)**; cada una anota la hora exacta en que se imprime.

#### ⌕ Histórico

**Histórico de Pedidos / Compras** (dirección `/app/pedidos/historico`). Tiene dos pestañas.

**🧾 Pedidos / Compras** reúne **lo cerrado**: las órdenes **Finalizadas**, **Anuladas**, **Canceladas** y las que el **Proveedor desistió**, más los **servicios directos finalizados**.

- El buscador grande encuentra por **cualquier dato**: OP, OC, usuario, proveedor, SKU, estado, monto, fecha, método de pago, nota. Sin acentos, y con varias palabras exige todas.
- **Realizada por** deja solo lo que hizo un usuario: quien creó la OC, o quien cargó la solicitud si no llegó a OC.
- Los **chips de estado** filtran (se pueden marcar varios); **⌚ Filtrar por fecha** abre el panel con el **Tipo de fecha** (**Creación**, **Aprobación**, **OC emitida** o **Finalización**) y **Desde** / **Hasta**; **↓ Más reciente primero** cambia el orden; **✕ Limpiar filtros** lo deshace todo. A la derecha, cuántos resultados hay.
- La tabla: **OP**, **OC**, **Solicitante**, **Proveedor**, **Total**, **Estado**, **Fecha solicitud** y **OC emitida**.

**Pulsar una fila abre el detalle**, de solo lectura: estado y total, solicitante, proveedor, condición y método de pago, las fechas de cada paso, los ítems con su total, el motivo y las notas. Sus botones: **📂 Abrir la orden** (la ficha completa, con el PDF de la OC y el historial), **🧾 Comprobante de pago**, **📎 Ver factura / soporte**, **📎 QR de pago**, **📎 Abono 1 · $ …** por cada abono con comprobante, y **🖨 Imprimir PDF** con el detalle del pedido.

**📊 Materiales con más demanda** ordena lo que más se pide, por **Cantidad** o por **Monto ($)**, en todo el histórico o en un día, mes o rango: las doce primeras en barras y la tabla completa, con **↓ Exportar PDF**.

El **+ n más · ver en el Histórico →** de una columna de **Órdenes de Compra** llega aquí con ese estado marcado, aunque sea uno en curso.

**🗄 Compras anteriores** es lo que se cargó en el **flujo de compras anterior** (números **SOL-** y sus órdenes **OC-**), **solo para consultar**: nada de ahí se mueve. Tiene su buscador (número, orden, proveedor, quién pidió, qué se pidió), el total en dólares y, por compra, en qué etapa quedó. Las compras directas se suman con **Incluir compras directas**. Cada número abre su ficha de siempre, en modo consulta.

### 9.16 Los mensajes de WhatsApp

Cada paso tiene su mensaje, con sus emojis, al estilo de MGG. **Ninguno sale solo**: el botón abre la vista previa y desde ahí **📋 Copiar mensaje** o **💬 Enviar por WhatsApp**. En el teléfono, **Enviar por WhatsApp** abre la hoja de compartir para elegir el chat o el grupo.

| Mensaje | Dónde está |
| --- | --- |
| **💬 WhatsApp de la SP** (o **del servicio**) | En la ficha, al crear la solicitud |
| **💬 Mensaje de almacén** | Al confirmar la revisión del almacén (9.6) |
| **💬 WhatsApp para aprobar** | En la ficha de la OC por aprobar |
| **💬 WhatsApp para pagar** | Al indicar el método de pago, con los datos del beneficiario y el monto a pagar |
| **💬 Aviso de pago** | Al marcar pagada, y uno por cada abono |
| **💬 WhatsApp de la recepción** | Al confirmar una recepción, con lo que llegó de cada renglón |
| **💬 Aviso de finalizado** | Al finalizar, con la evaluación |
| **📊 Reporte por renglón** y **📆 Cierre diario** | Botón **💬 WhatsApp** de cada reporte (9.15) |

### 9.17 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Esa orden ya está en Compras: no la puedes abrir.» | Quien no lleva Compras abrió un enlace de una orden que ya pasó a Compras | Su solicitud sigue su camino; pregunte a Compras |
| «Esa orden no existe o fue eliminada.» | El enlace es viejo o el número está mal | Búsquela en la pantalla o en el Histórico |
| «Añade al menos un producto» / «Marcá al menos un artículo a comprar» | La solicitud quedó sin renglones a comprar | Agregue o marque al menos uno |
| «La cantidad de "…" debe ser mayor que 0.» | Un renglón quedó sin cantidad | Escriba cuánto se necesita |
| «"…" ya está en la solicitud: cambiá su cantidad en la lista.» | El mismo artículo está dos veces | Junte las cantidades en un solo renglón |
| «La solicitud va con nombres generales: el analista de Compras pone el nombre de inventario al cotizar.» | Quien pide intentó elegir un artículo del inventario | Escríbalo con su nombre general |
| «Solo se paga una OC en «Confirmada pagar» (está en «…»).» | Falta indicar el método de pago, o ya se pagó | Indique el método (9.10) o revise la ficha |
| «Las retenciones no pueden superar el monto a pagar.» | Las retenciones suman más que lo que se paga | Revise los porcentajes y los montos |
| «La OC no tiene IVA: la retención de IVA va en monto o se deja en blanco.» | Se pidió un porcentaje de IVA sobre una OC sin IVA | Póngala en monto o déjela en blanco |
| «Confirmá la Nota de entrega (verificaste lo recibido) antes de enviar a pagar.» | Se eligió nota de entrega sin confirmar | Marque la confirmación |
| «…: llegó … en vez de …. Escribí una nota corta explicando el cambio de marca.» | En la recepción llegó otra marca | Escriba la nota |
| «La lista del mercado está vacía: marque al menos un víver.» | **Pedir el mercado** sin nada marcado | Marque al menos un víver |
| Un mensaje que dice qué permiso falta | El paso le toca a otro | Pida el permiso a la administración (13.1), o que lo haga quien lo tiene |

### 9.18 En el teléfono

- **Quien pide** usa **Solicitud de pedido** desde el teléfono igual que en la computadora: la pantalla se acomoda.
- **El almacén** tiene su pantalla de teléfono, **Solicitudes de pedido** (dirección `/app/solicitudes-pedido/telefono`, casilla de teléfono de solicitudes en 13.1): las solicitudes por revisar con botones grandes, la revisión por renglón y su WhatsApp, y las **recepciones por recibir** con su WhatsApp.
- **Compras**: la casilla **Pantalla de teléfono de compras** lleva ahora a **Pedidos / Compras**. La pantalla de teléfono del flujo anterior se retiró con él.

### 9.19 Guía rápida por rol

| Quién | Dónde lo ve | Qué hace |
| --- | --- | --- |
| **Quien pide** | **Solicitud de pedido** | **+ Nueva solicitud**: qué necesita con su nombre general, cuánto y para qué. Sigue en qué fase va |
| **Almacenista** | **Inventario › Solicitudes de pedido** | **🕒 Por revisar**: dice qué tiene ALM-GEN y confirma; entrega por la solicitud de salida. **📥 Recepciones por recibir**: **📦 Confirmar recepción** con el papel del proveedor |
| **Compras** | **Pedidos / Compras** | **Aprobar Orden de Pedido**, cargar ofertas, **Aceptar esta oferta**; **💳 Indicar método de pago** con documento y retenciones; abonos de los créditos; **✓ Finalizar orden** con la evaluación; servicios; reportes |
| **Quien aprueba** | **🧾 Órdenes de Compra** | **✔ Aprobar OC**; **💵 Marcar pagada** con el comprobante |
| **La cocina** | **Alimentación › Pedir el mercado** | Arma la lista y la manda como Solicitud de Mercado |

---

## 10. Ventas

Ventas es el camino del material hacia afuera: a quién se le vende, a cuánto, y qué se le ofrece antes de mandar el camión. El menú **Ventas** tiene cinco pantallas: **Tablero**, **Clientes**, **Lista de precios**, **Cotizaciones** y **Conciliación de Pagos**.

**Desde el 10/11/2026 la venta se sigue en un tablero, como las compras.** **Ventas › Tablero** pone cada venta en su columna —cotización, despacho por aprobar, despachada, facturada, cobrada— y desde su tarjeta se hace el paso que sigue y se manda su WhatsApp (10.2).

El despacho se hace en **Facturación › Notas de entrega**, y la factura y el cobro en **Facturación › Facturas**. La nota de entrega se cuenta aquí (10.6) porque es el paso de la venta que saca el material del patio; la factura, el cobro y las notas de crédito, en el capítulo 21.

Hay una idea que conviene entender antes de tocar nada, porque es la que ordena todo el módulo:

**El material sale del patio con la nota de entrega, no con la factura.** El despacho se pide, otra persona lo aprueba, y en ese momento nace la nota y el material se descuenta. La factura viene después, si viene, y es otro papel: el fiscal. Puede juntar varias notas de entrega y no mueve inventario, porque el material ya salió. La única que sí lo mueve es la **factura sin nota** cuando se emite con el material saliendo con ella (capítulo 21).

**Facturar es opcional.** Una nota de entrega vale por sí sola: el despacho queda hecho y el material, descontado, se facture o no. Si se factura, la nota queda enlazada a su factura.

### 10.1 Quién entra y quién puede hacer qué

Ventas toca dos módulos y dos casillas, y conviene no confundirlos.

| Qué | Lo decide |
| --- | --- |
| Ver las cuatro pantallas de Ventas | El módulo **Ventas** en la matriz de permisos (13.1) |
| Registrar y editar clientes, cotizar, cerrar una cotización | **Ventas** en escritura |
| Poner o quitar un precio de la lista, y dar crédito a un cliente | **Ventas** en control total |
| Vender por debajo del mínimo, o dar un renglón sin cargo | La casilla de **vender bajo el mínimo** (13.1) |
| Ver **Facturación › Notas de entrega** | El módulo **Facturación** |
| Pedir un despacho, completar una nota, ponerle sus camiones, enlazarla a una factura | **Facturación** en escritura |
| Aprobar o no aprobar un despacho | Los **administradores** y quien esté en **Usuarios autorizados** con **Aprobar despachos** |
| Cancelar un despacho que espera aprobación | Quien lo pidió |
| Anular una nota de entrega, o soltarla de una factura | **Facturación** en control total |
| Corregir una nota entera con **Editar** | El rol **Administrador** |

Dos reglas que no dependen de ningún permiso: **quien pide un despacho no lo aprueba** (salvo un administrador), y **solo quien lo pidió lo cancela**. Las dos las impone el sistema.

**Una sola aprobación por venta: la del despacho.** La factura ya no pasa por «Por autorizar»: quien tiene **Facturación** en escritura la emite.

**Cuando le falta permiso, el mensaje dice qué falta.** Si es un nivel sobre el módulo, verá «Su usuario no tiene acceso a ….»; si es una casilla, «Su usuario no tiene permiso para ….». Si llega sin detalle, «Su usuario no tiene permiso para esta acción.» En los tres casos se pide a la administración, o lo hace quien lo tenga.

Una cosa más, que vale para todas las pantallas del módulo: **lo que se escribe pasa solo a mayúsculas y sin tildes** mientras se teclea. El **Correo** es la excepción y se guarda en minúscula.

### 10.2 El circuito de una venta

Esta es la sección que hay que leer aunque no se lea ninguna otra.

#### El tablero

**Ventas › Tablero** tiene seis columnas, como el de Compras. Cada tarjeta es una venta, con sus papeles encadenados (cotización → despacho → nota de entrega → factura):

| Columna | Qué hay | Lo que sigue |
| --- | --- | --- |
| **Cotizaciones** | Las enviadas que todavía no se despachan | **🚚 Despachar esta cotización** |
| **Despacho por aprobar** | Los despachos pedidos | **✔ Aprobar despacho** («¿Se despacha?») |
| **Despachada · por cobrar** | Las notas de entrega sin factura que no se han pagado | **🧾 Facturar esta nota**, o el pago en la **Conciliación de Pagos** |
| **Facturada · por cobrar** | Las facturas con saldo | **💵 Registrar cobro** |
| **Cobrada** | Las pagadas (por cobro o por conciliación) | **💬 Venta finalizada** |
| **Anuladas · no aprobadas** | Lo cerrado, con su motivo | — |

Las columnas de cobradas y anuladas enseñan los últimos 7, 30 o 90 días. En el teléfono se elige la columna arriba y salen sus tarjetas en una sola fila.

#### Los pasos

1. **Se registra el cliente** y **se le pone precio a lo que se vende** (10.3 y 10.4).
2. **Se cotiza, si hace falta.** **+ Nueva cotización**. La cotización no es obligatoria: se puede despachar sin ella.
3. **Se pide el despacho.** **🚚 Pedir despacho**, o **🚚 Despachar esta cotización** desde la cotización. Desde el 12/11/2026 este segundo botón **no pide nada más**: deja el despacho pedido al instante con los datos de la cotización, y Facturación lo completa en **Notas de entrega › Despachos por completar** (ver 10.6). Para enviarlo a aprobación hacen falta el patio y los datos del transporte: **el nombre del chofer, su cédula y la placa**. El pesaje de la romana y la guía se eligen como siempre. El pedido queda **Por aprobar** y **no rebaja nada todavía**.
4. **Lo aprueba quien está autorizado.** **✔ Aprobar despacho** pregunta **«¿Se despacha?»**:
   - **SÍ**: nace la nota de entrega y el material sale del patio.
   - **NO, por ahora**: con su motivo (⏳ cliente con deuda pendiente, 💳 sin cupo de crédito, ⛰ no hay material, 📝 otro). Sigue por aprobar con el motivo a la vista y se le avisa a quien lo pidió.
   - **🚫 No procede**: con su justificación; el despacho queda no aprobado.
5. **Se cobra.** Una nota sin factura se da por pagada con la **Conciliación de Pagos**: al enlazar el pago bancario que la cubre, la tarjeta pasa a **Cobrada**. Si se factura (**🧾 Facturar esta nota**), la factura se emite al momento —ya no se envía a autorizar— y el cobro se registra en ella (21.2).

#### Los mensajes de WhatsApp

Cada paso tiene su mensaje listo para copiar o abrir en WhatsApp, desde la tarjeta: **cotización**, **despacho por aprobar**, **despacho aprobado** (con la nota de entrega), **despacho no aprobado** (con el motivo), **factura**, **cobro o abono**, **recordatorio de cobro**, **venta finalizada** y **anulación**. Al aprobar, al no aprobar, al emitir la factura y al registrar un cobro el mensaje se abre solo.

**Las vueltas atrás.** Todas dejan rastro y piden motivo:

- **No aprobar** un despacho lo cierra sin descontar nada. El motivo lo lee quien lo pidió.
- **Cancelar** un despacho que espera aprobación lo retira. Lo hace quien lo pidió.
- **Anular una nota Despachada** devuelve el material al patio con un reverso, y la nota queda **Anulada**, a la vista.
- **Una nota Facturada no se anula desde la nota**: primero se anula la factura, y sus notas vuelven a quedar despachadas, sin factura (21.2).

### 10.3 Clientes

**Ventas › Clientes**

A quién se le vende. La pantalla lo resume: **Registro de clientes. La dirección se imprime en la factura y el límite de crédito se aplica al facturar.**

#### Qué se ve

Arriba, el botón **Nuevo cliente** y el campo **Buscar**, que encuentra por **Nombre, RIF o contacto**. Si no aparece nada, la pantalla sugiere buscar por parte del nombre o por el RIF sin guiones. La lupa de arriba, buscando un cliente por su nombre, aterriza aquí con la búsqueda puesta.

Si todavía no hay ninguno, aparece **Sin clientes registrados**, con el texto **Sin clientes no se puede despachar ni facturar.** y el botón **Registrar el primero**.

| Columna | Qué muestra |
| --- | --- |
| **Cliente** | Razón social y, debajo, el nombre comercial si lo tiene |
| **Identificación** | El RIF o la cédula |
| **Condición** | La condición de pago y, si retiene IVA, el chip **Agente de retención** |
| **Deuda** | Lo que debe en **facturas**, en dólares. Debajo, **de $ X** si tiene límite, en rojo cuando la deuda lo pasó |
| **Por cobrar** | Lo que debe en **notas de entrega** marcadas por cobrar y todavía sin cobrar: en dólares, y debajo en bolívares y cuántas notas. **—** si no debe nada |
| **Última venta** | La fecha, o **—** |
| **Estado** | **Activo** o **Inactivo** |

Las condiciones de pago son cuatro: **De contado**, **Crédito a 15 días**, **Crédito a 30 días** y **Crédito a 60 días**.

#### Los clientes que deben por notas de entrega *(07/11/2026)*

Las notas de entrega que se marcan **pendientes por cobrar** no son facturas, así que no suben la columna **Deuda** ni gastan el límite de crédito. Lo que se debe en ellas se ve en la columna **Por cobrar**.

- Encienda **Solo los que deben por notas de entrega** (debajo del buscador) para ver solo a esos clientes.
- **Toque el monto** de la columna **Por cobrar** para ver las notas que debe ese cliente: número, fecha, cuándo vence o hace cuántos días venció, y su monto en $ y Bs. El número de cada nota la abre en **Facturación › Notas de entrega**, que es donde se marca cobrada. Desde Clientes no se cobra nada.
- El botón **Reporte por cobrar** genera un PDF con los clientes que presentan saldo pendiente, ordenados de mayor a menor saldo. Desde el 09/11/2026 (actualizado el 10/11/2026 sin franja de alcance) se emite en formato ejecutivo institucional: membrete con logo y tarjeta de control con fecha de corte, usuario emisor y total de clientes y notas incluidas; el **total por cobrar** en dólares con su equivalente en bolívares y cuántas **notas por cobrar** hay; dos tarjetas (**Clientes con saldo pendiente** y **Mayor saldo por cobrar**); y la tabla **Saldo por cliente**, con el porcentaje del saldo total y su estado, **Por cobrar**. Antes de generarlo se selecciona la modalidad del reporte: **Resumen + detalle** (incluye el desglose de cada nota por cliente con fecha de emisión, estatus y monto original) o **Solo resumen** (formato consolidado por cliente), y **Con logo**. Desde el 11/11/2026 no hay vencido, antigüedad ni mora: cada nota está por cobrar hasta que se cobra.

- **Estado de cuenta de un solo cliente** *(11/11/2026)*. En la ventana del reporte, el campo **Cliente** deja elegir uno solo (por ejemplo, FUNDACION VENEZUELA RENACE); vacío, salen todos. Con un cliente elegido el PDF es su **estado de cuenta por cobrar**: el cliente en la tarjeta de control y en su propia ficha, el total que debe en $ y en Bs, y —con **Resumen + detalle**— cada una de sus notas. El archivo lleva su nombre: `cuenta-por-cobrar-<cliente>-<fecha>.pdf`. Atajo: al tocar el monto de **Por cobrar** de un cliente se abre la lista de sus notas, con el botón **PDF de este cliente**.

Los bolívares y los dólares de cada nota son los del día en que se hizo la nota, con su tasa, igual que en el reporte Bs/$ de Notas de entrega. Las notas por cobrar no vencen (11/11/2026).

#### Registrar y editar

Pulse **Nuevo cliente**. Se abre la ventana **Nuevo cliente**, con el aviso **La identificación y la dirección salen impresas en la factura.** Llene la ficha y pulse **Guardar**.

Para editar, **pulse en cualquier parte de la fila**. Se abre la misma ventana, titulada **Editar cliente**.

**Un cliente no se borra.** Se desmarca **Activo** y deja de aparecer al cotizar y al despachar, pero sus facturas y sus notas siguen donde están, que es lo que permite explicar una venta de hace un año.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Identificación** | Sí | El RIF con su dígito si es una empresa (**J-12.345.678-9**), o la cédula si es una persona sin RIF (**V-12.345.678**). Solo admite las teclas que sirven para eso, y la letra pasa sola a mayúscula. Lo dice la ayuda: **Cédula si es una persona sin RIF; RIF con su dígito si es una empresa.** |
| **Razón social** | Sí | Mínimo tres letras |
| **Nombre comercial** | No | |
| **Persona de contacto** | No | |
| **Teléfono** | No | Con la forma **0412-5551234** |
| **Correo** | No | Se guarda en minúscula |
| **Domicilio fiscal** | No | La ayuda avisa: **Va impreso en la factura. Una factura sin la dirección del comprador está mal emitida.** |
| **Condición de pago** | Sí | Empieza en **De contado** |
| **Moneda preferida** | Sí | Con la que arrancan sus documentos |
| **Límite de crédito, en dólares** | No | Solo aparece si la condición no es **De contado** |
| **Contribuyente especial — retiene IVA al pagar** | No | Viene desmarcada |
| **Retención de IVA** | No | Solo aparece si la casilla anterior está marcada. Empieza en **75** |
| **Exento de IVA — sus documentos salen con alícuota cero** | No | Viene desmarcada |
| **Activo — aparece al cotizar y despachar** | — | Viene marcada |
| **Notas** | No | |

Dos ayudas de esta ficha conviene leerlas enteras, porque explican decisiones que después no se pueden discutir con el sistema. La del límite: **Por encima de este monto no se le factura a crédito. En cero, no se le vende a crédito.** No es un aviso: es un tope. Y la del recuadro: **Solo lo fija quien tenga control total sobre Ventas.** Dar crédito compromete dinero de la empresa.

La de la retención: **Normalmente 75%. Se descuenta de lo que hay que cobrarle, no del total de la factura.**

#### Qué no le deja el sistema

**Poner un límite de crédito, o cualquier condición que no sea De contado, exige el control total sobre Ventas.** Fiar es comprometer dinero de la empresa, y esa no es una decisión de la persona que carga el cliente.

**Dos clientes no pueden compartir identificación.** Si la repite verá «Ya hay un cliente registrado con el RIF J-12345678-9.» La identificación es lo que distingue al comprador en la factura; repetida, la deuda de uno se mezcla con la del otro.

**El botón Guardar no se apaga aunque falten la identificación o la razón social.** El rechazo llega después de pulsar, dentro de la misma ventana. Revíselos antes de guardar y se ahorra el viaje.

### 10.4 Lista de precios

**Ventas › Lista de precios**

A cuánto se vende cada cosa, en cada unidad, y por debajo de cuánto no se vende.

#### Qué se ve

El título **Lista de precios** y, a la derecha, si hay productos activos sin precio, un aviso: **3 productos sin precio**.

**Aquí no se crean artículos.** Solo se les pone precio a los que ya están en el catálogo y son vendibles. Si el catálogo no tiene nada que vender, la pantalla dice **Sin productos de venta en el catálogo** y explica: **Los precios se asignan a artículos de categoría Producto o Servicio, que se crean en Inventario › Catálogo de artículos.**

**Hay una fila por cada producto y unidad.** Lo que tiene densidad en el catálogo se vende en metros cúbicos y en toneladas, cada unidad con su precio y su mínimo; si una de las dos no tiene precio, bajo la unidad sale, por ejemplo, **por TON: sin precio**.

| Columna | Qué muestra |
| --- | --- |
| **Producto** | Nombre y, debajo, el código, con **· servicio** si lo es y **· dado de baja** si el artículo no está activo |
| **Unidad** | En la que se vende ese precio |
| **Precio** | El importe, o el aviso **Sin precio** |
| **Mínimo** | El importe, o **—** si es cero |
| **Actualizado** | Fecha del último cambio, o **—** |

#### Poner un precio

1. Pulse en cualquier parte de la fila. Se abre una ventana titulada con el nombre del producto y el subtítulo **Precio por** su unidad.
2. Elija la **Unidad**. La que todavía no tiene precio dice **· sin precio todavía**.
3. Elija la **Moneda**.
4. Escriba el **Precio de lista por** esa unidad.
5. Escriba el **Precio mínimo por** esa unidad, si va a haber suelo. En cero, no hay tope por abajo.
6. Pulse **Guardar precio**.

Al pie de la ventana está la regla: **Un descuento no baja de ahí. Solo lo salta quien tenga la casilla de vender bajo el mínimo. En cero, no hay tope por abajo.** El mínimo no es una sugerencia.

Si el precio es por la otra unidad, la ventana explica cómo sale el material: **El patio lo lleva en M3. Al vender por TON, lo que sale se calcula con la densidad del catálogo, 1,6 t/m³, salvo que el camión se pese en la romana.** Y si el artículo no tiene densidad: **Sin densidad en el catálogo solo se vende en metros cúbicos.**

Para quitar un precio, el botón **Quitar el precio por** esa unidad, en la misma ventana.

#### El PDF de precios para el cliente (11/11/2026)

El botón **PDF de precios**, arriba a la derecha, emite la **Lista Oficial de Precios** en formato ejecutivo A4 horizontal para entregar al cliente: incluye el membrete institucional de **MINERÍA INTERNACIONAL TS, C.A.** (logotipo, razón social, actividad «Producción de agregados», RIF y ubicación), una tarjeta de control con la fecha de vigencia (desde el primer día del mes), cantidad de rubros y fecha de emisión, tres tarjetas ejecutivas superiores (*Datos institucionales del proveedor*, *Resumen de oferta comercial* y *Modalidad de facturación y pago*) y el catálogo numerado con **Ítem**, **Material / Producto**, **Unidad de medida** y **Precio unitario ($)**. No expone códigos internos ni precios mínimos, y **los productos sin precio no aparecen en el documento**.

Antes de generarlo, la ventana permite configurar:

| Opción | Qué hace |
| --- | --- |
| **Incluir datos bancarios y condiciones comerciales** | Muestra a la derecha el panel de **Datos bancarios para el pago** (titular, RIF, banco y número de cuenta resaltado de cada cuenta activa de Tesorería) junto con el recuadro de **Condiciones comerciales y de despacho**. Si se desactiva, el catálogo ocupa el ancho completo de la hoja |
| **Mostrar columna de equivalente en Bolívares (Tasa BCV)** | Añade a la tabla la columna **Equivalente Bs. (BCV)** calculada con la tasa oficial BCV vigente del día |
| **Incluir logo institucional** | Emite el encabezado con o sin el logotipo de la empresa |

Lo puede generar quien tenga permiso de lectura en Ventas o Facturación, aunque no tenga acceso a Tesorería: de las cuentas bancarias únicamente se consulta la información pública necesaria para recibir pagos. Si no existe ninguna cuenta bancaria activa, el sistema lo advierte en lugar de emitir el recuadro vacío.

#### Qué no le deja el sistema

**Poner o quitar precios exige el control total sobre Ventas**, porque es decidir a cuánto vende la empresa.

**El botón Guardar precio está apagado si el precio está vacío o en cero.** Un producto con precio cero se despacharía regalado sin que nadie lo note; para regalar está el renglón **Sin cargo** (10.5).

**El mínimo no puede ser mayor que el precio**, y el sistema lo dice con las dos cifras: «El precio mínimo (…) no puede ser mayor que el precio (…).» Un suelo por encima del techo dejaría el producto imposible de vender sin saltar el mínimo.

Solo se le pone precio a productos y servicios. A un insumo el sistema responde «Solo se le pone precio de venta a lo que se vende. «FILTRO DE AIRE» es INSUMO.»

### 10.5 Cotizaciones

**Ventas › Cotizaciones**

Lo que se le ofrece al cliente antes de despachar. La pantalla lo dice: **Ofertas al cliente previas al despacho. No comprometen existencias.**

#### Qué se ve

El botón **Nueva cotización**. Si no hay ninguna, **Sin cotizaciones**, con el texto **La cotización informa el precio al cliente antes del despacho. Es opcional.** y el botón **Cotizar**.

| Columna | Qué muestra |
| --- | --- |
| **Número** | **COTV-2026-0001** |
| **Cliente** | Razón social |
| **Fecha** | La de emisión y, debajo, **vale hasta 19 ago 2026**; en naranja, **venció el 19 ago 2026**, si ya pasó |
| **Total** | Con el símbolo de su moneda |
| **Estado** | **Enviada**, **Aceptada** en verde, **Rechazada** en rojo, **Anulada** en gris |

Se muestran **las 200 más recientes**, las nuevas primero, sin filtros ni buscador.

#### Despachar una cotización (12/11/2026)

En una cotización **Enviada**, el botón **🚚 Despachar esta cotización** deja el despacho **pedido al instante**, sin pedir patio, placa ni chofer: arriba sale **Quedó pedido el despacho de la cotización …** con el botón **Ir a completarlo**. Lo ve quien tiene Facturación en escritura.

- En la lista, la cotización muestra debajo de su estado **Despacho por completar** y, cuando Facturación ya lo completó, **Despacho por aprobar**.
- A quien factura le llega el aviso **Despacho por completar · COTV-…** en la campana.
- Una cotización **vencida** se despacha igual, pero se avisa para revisar que los precios sigan vigentes.
- El despacho lleva los renglones, los precios, el **descuento** y el **flete** de la cotización.
- No se puede pedir dos veces: si ya está pedido o esperando aprobación, el sistema lo dice.
- Al aprobarse el despacho nace la nota de entrega y la cotización queda **Aceptada** sola.

#### Los renglones: el bloque donde se decide el precio

Este bloque es el mismo en **Nueva cotización** y en **Pedir despacho** (10.6), así que se explica una sola vez.

Cada renglón es un recuadro con estos campos:

| Campo | Detalle |
| --- | --- |
| **Renglón 1** | El producto. Empieza en **Seleccione el producto**, y cada opción es el código y el nombre |
| **Patio** | Solo en el despacho. Empieza en el de la nota; se cambia cuando ese renglón sale de otro patio |
| **Unidad** | **M3** o **TON** si el artículo tiene densidad; si no, la suya. La que no tiene precio de lista dice **· sin precio de lista** |
| **Cantidad** | En la unidad elegida |
| **Precio** | A qué precio sale, como condición: ver abajo |
| **Total del renglón** | Se calcula solo |
| **Exento de IVA** | Solo en la cotización. Deja ese renglón fuera de la base imponible |

Abajo, **Agregar renglón**. El botón **Quitar** está apagado cuando solo queda un renglón, porque un documento sin renglones no dice nada.

**El precio no se teclea: se elige a qué precio sale.** Son cuatro condiciones:

| Condición | Cuándo se ofrece | Qué pide |
| --- | --- | --- |
| **De lista** | Si esa unidad tiene precio de lista. La opción dice la cifra: **De lista · $ 12,00 por TON** | Nada más |
| **Con descuento sobre la lista** | Si esa unidad tiene precio de lista | El **Descuento** y **En** qué va: **Porcentaje de la lista** o un monto menos por unidad. Debajo dice en cuánto queda: **Queda en $ 10,80 por TON, de $ 12,00.** |
| **Sin cargo** | Siempre. A quien no tiene la casilla de vender bajo el mínimo, el campo le avisa en rojo: **Sin cargo lo autoriza quien pueda vender bajo el mínimo, y no tiene esa casilla.** | El **Motivo**, que **queda escrito en el renglón y en el papel** |
| **Precio acordado (no hay lista)** | Si esa unidad no tiene precio de lista | El **Precio acordado por** esa unidad |

Al elegir el producto con precio de lista, la condición arranca en **De lista**. La regla de cada condición está en la ayuda del campo: el precio de lista sale **de Ventas › Lista de precios, en la moneda del documento**, y el sin cargo **lo autoriza quien pueda vender bajo el mínimo**.

**El mínimo se avisa en la pantalla y lo decide el sistema.** Si un descuento deja el precio por debajo del mínimo, sale en amarillo: **Por debajo del mínimo de $ 8,00: lo autoriza quien pueda vender bajo el mínimo.** El botón de guardar sigue encendido; al guardar, el sistema rechaza el renglón si quien guarda no tiene la casilla. Si el documento va en otra moneda que el mínimo, el aviso usa la tasa del día, y **sin tasa del día el aviso no aparece**: un aviso calculado con una tasa inventada engaña más que el silencio.

**Un renglón a medio llenar dice qué le falta**, y mientras falte, el botón de guardar está apagado: **Falta la cantidad.**, **Falta decir a qué precio sale.**, **Falta de cuánto es el descuento.**, **Falta decir por qué sale sin cargo.**, **Falta el precio acordado.** Un renglón sin producto, en cambio, no se envía y no da error.

En el papel y en el detalle, cada renglón que no salió de lista lleva debajo una línea gris que lo explica: **20 % de descuento sobre $ 12,00**, **Sin cargo (de lista, $ 12,00): muestra para el cliente**, **Precio acordado: esa unidad no tenía precio de lista**.

#### Crear una cotización

1. Pulse **Nueva cotización**. La ventana avisa: **Cada renglón dice a qué precio sale: de lista, con descuento, sin cargo o acordado. La tasa queda congelada en el documento.**
2. Elija el **Cliente**. Solo aparecen los activos. Al elegirlo, la **Moneda** cambia sola a la suya.
3. Cargue los renglones.
4. Ajuste **Válida por (días)**, que empieza en **15**.
5. Escriba el **Flete**, si lo hay. La ayuda dice: **Se le suma a la base imponible.**
6. Escriba la **Observación**, si hace falta.
7. Decida los impuestos. **La casilla Esta operación lleva IVA viene desmarcada**; al marcarla aparece la **Alícuota (%)**, que arranca en la de la ficha de la empresa y se puede cambiar para este documento. La casilla **Esta operación lleva IGTF** también viene desmarcada; marcada, arranca en el 3 % de ley y se calcula sobre el total con IVA.
8. Revise el bloque de totales, que se recalcula mientras escribe: **Subtotal**, **Flete** si lo hay, **IVA** con su alícuota si lleva, **IGTF** si lleva y, tras una raya, **Total**.
9. Pulse **Guardar cotización**.

**No hay descuento sobre el total del documento.** El descuento va en cada renglón, dicho sobre la lista, para que se sepa de qué precio salió cada cosa.

Si el cliente está marcado como exento, la casilla del IVA no aparece y la ventana lo dice: **ACME C.A. está registrado como exento: el documento sale sin IVA.**

#### Ver, cerrar e imprimir

Pulse en la fila. Se abre el detalle con el número por título, el chip del estado —y el de **Vencida**, si pasó su validez—, la tabla de renglones con **Descripción**, **Cantidad**, **Precio** y **Total** —los exentos llevan el chip **Exento**— y el bloque de totales. Si el cliente retiene IVA, los totales terminan en **Retención de IVA** y **A cobrar**.

| Botón | Cuándo aparece | Qué hace |
| --- | --- | --- |
| **Cerrar** | Siempre | Cierra la ventana |
| **Imprimir** | Siempre | Genera el PDF y lo abre en el visor **Cotización** |
| **La aceptó** | Solo si está **Enviada** | La pasa a **Aceptada** |
| **La rechazó** | Solo si está **Enviada** | La pasa a **Rechazada** |

**Vencida no es un estado: es un cálculo.** Sale de la fecha más los días de validez. Un estado que solo cambia con el paso del tiempo obliga a que alguien lo cambie, y el día que nadie lo cambie el papel queda mintiendo. **Una cotización vencida se puede aceptar o rechazar igual**; nada lo impide.

#### Qué sale de aquí

El PDF sale con la misma cabecera que los demás papeles del sistema (13.2): la razón social, la actividad, el RIF, el domicilio fiscal y, si están cargados, el teléfono y el correo; a la derecha, **N° COTIZACIÓN**, **FECHA** y **VÁLIDA HASTA**. Debajo, centrado entre dos rayas, el rótulo **COTIZACIÓN**. Después, el recuadro del cliente con **CLIENTE**, **RIF** —o **CÉDULA** si el cliente se registró con cédula—, **DIRECCIÓN** y **TELÉFONO**, y la tabla **DESCRIPCIÓN · CANTIDAD · UNIDAD · PRECIO · TOTAL**, con una columna **CONVERSIÓN** cuando algún renglón se puede expresar en la otra unidad. La tabla se parte en hojas numeradas **Página 2 de 3**.

Bajo los totales sale siempre el equivalente en la otra moneda —**Equivale a Bs 45.320,00**— y, en el pie, la tasa usada: **Tasa del día: 235,45 Bs/$**. Firman **Por la empresa** y **Aceptado por el cliente**, ambas con **Nombre, cédula y fecha**.

El pie dice, literal: **Los precios están expresados con la tasa del día indicada arriba y se ajustan al momento de facturar. Esta cotización no compromete existencias.**

### 10.6 Notas de entrega

**Facturación › Notas de entrega**

El papel con el que sale el camión. La pantalla lo resume: **Notas de entrega: el documento con el que sale el camión. El despacho se solicita con chofer, cédula y placa; al aprobarse se emite la nota y el material se descuenta del patio.**

#### Qué se ve

Arriba *(organizado en menús desplegables desde el 29/12/2026)*, dos menús y el botón principal: **Reportes** agrupa **Reporte WhatsApp**, **Reporte Bs/$** (que genera en PDF ejecutivo las notas filtradas en pantalla: membrete institucional y tarjeta de control sin sección de alcance desde el 10/11/2026, tres tarjetas de resumen, planilla con estado y cobranza, relación de despachos por convenio/respaldo no facturables, resumen de cuentas por cobrar por cliente y **Desglose por material y fletes** en ambas monedas —si hay fletes, los suma en su propia fila para que el total del desglose coincida con el total de la planilla, *29/12/2026*—), **Fletes**, **Cuentas pagadas** *(10/11/2026)* e **Imprimir notas**; **Gestión** agrupa **Choferes / Vehículos** y **Cierre convenio** *(29/12/2026)*; y **Pedir despacho** solo lo visualiza quien posee permiso de escritura en Facturación. Antes de generar **Reporte Bs/$** se abre una ventana con tres interruptores: **Sacar las notas por cobrar**, para que esas notas no se incluyan y los totales y el material se sumen sin ellas (las ya cobradas sí se incluyen), **Ocultar la información de cobro**, para emitir todas las notas con sus montos pero sin la tarjeta de cuentas por cobrar, sin las etiquetas «Por cobrar» o «Cobrada» y sin la relación de cobro por cliente (en su lugar se muestra el volumen despachado), y **Mostrar acumulado total en fletes**. Se pueden usar juntos y quedan reflejados en el nombre del archivo; si al excluir las notas por cobrar no queda ninguna nota, el reporte no se genera y se informa el motivo. **Cuentas pagadas** emite el informe ejecutivo en PDF de las notas de entrega que tuvieron condición de cuenta por cobrar y cuya cancelación ya fue confirmada, permitiendo elegir entre **Resumen + detalle** o **Solo resumen**, filtrar por cliente, acotar un período de fecha efectiva de pago y activar o desactivar el logo institucional; **Imprimir notas** genera en un solo PDF cada nota filtrada en su formato completo.

Debajo, si hay despachos pedidos, la sección **Despachos por aprobar**, con una tarjeta por pedido (se explica más abajo). Y después la lista de notas.

| Columna | Qué muestra |
| --- | --- |
| **Nota** | **NE-2026-0001** y, debajo, el número de la factura si ya está facturada |
| **Cliente** | Razón social, o **Cliente por concretar**. Si la nota respalda una salida, debajo: **Respalda la salida NS-2026-0012**, y **· solo respaldo** si no se va a facturar (10.10) |
| **Vehículo** | La placa, o **—**, y debajo el chofer |
| **Fecha** | La del despacho |
| **Total** | Con el símbolo de su moneda |
| **Total Bs** y **Total $** | El mismo total en las dos monedas |
| **Estado** | Ver abajo |

| Estado | Qué quiere decir |
| --- | --- |
| **Pendiente por completar** | Nació de una nota de salida y le falta el cliente o algún precio (10.10) |
| **Despachada** | El material salió. No le falta nada: facturarla es opcional |
| **Facturada** | Está enlazada a una factura |
| **Anulada** | Se anuló y se queda a la vista, con su motivo |

Las 200 más recientes. Si no hay ninguna, **Sin notas de entrega**.

#### Buscar una nota

**El campo Buscar una nota busca en todas, no solo en las que se ven.** La ayuda lo dice: **Busca en todas las notas, no solo en las que se ven.** Se compara contra todo lo que se suele tener a mano: el **número** de la nota, el **cliente**, su **RIF**, la **placa**, el **chofer**, el **ticket** de romana, el **NS** que respalda y la **factura** en la que terminó. Un solo campo, porque quien busca no siempre sabe cuál de esos datos es el que tiene escrito.

Al lado, el **Estado** —**Cualquiera** o uno de los cuatro— y la **Moneda** —**Cualquiera**, o una de las que tienen tasa registrada—, para ver solo los despachos en dólares o solo los que se emitieron en bolívares; es la moneda en la que se emitió la nota, no su equivalente, que siempre sale en las dos columnas. Debajo, el **rango de fechas**. Los tres se combinan entre sí y con el buscador.

Si no aparece nada, sale **Sin resultados** y la pantalla recuerda que el número va completo, **NE-2026-0042**, con el año y los cuatro dígitos.

**La nota de salida se busca en su propia pantalla**, **Salidas › Historial**, con el mismo campo **Buscar una nota**, donde vale el **NS-2026-0012** o el número del movimiento. Y las dos, la de entrega y la de salida, se encuentran también desde **la lupa de arriba**, escribiendo el número desde cualquier pantalla.

#### Despachos por completar (12/11/2026)

Arriba de **Despachos por aprobar** sale **Despachos por completar**: las cotizaciones a las que Ventas les tocó **Despachar**. Cada una dice el cliente, los renglones, el total, quién lo pidió y cuándo, y si la cotización está vencida.

- **Completar datos** abre **Completar el despacho de COTV-…**, la misma ventana de **Pedir despacho** con el cliente, la moneda, los renglones, los precios, el descuento y el flete ya puestos. Solo falta el **Patio**, el vehículo, el chofer y, si hay, la romana. **Enviar a aprobación** lo manda a quien aprueba y sale de esta lista.
- **No se despacha** cancela el pedido con un **Motivo**. No se borra nada y la cotización sigue enviada: se puede volver a pedir o cerrarla en Ventas.
- Si el despacho se rechaza al aprobarlo, la cotización vuelve a salir aquí.

#### Pedir un despacho

1. Pulse **Pedir despacho**. La ventana avisa: **No rebaja nada todavía. Al aprobarlo quien tiene el permiso, nace la nota de entrega y el material sale del patio.**
2. Elija el **Cliente**. La **Moneda** se ajusta sola a la suya.
3. Elija el **Patio**. La ayuda dice: **Si un renglón sale de otro patio, se elige en el renglón.**
4. Cargue los renglones, como en la cotización (10.5). **Con el patio elegido, bajo el producto sale cuánto hay**: **Hay 1.250 TON en PATIO PRINCIPAL.** Si pide más, la **Cantidad** se pone en rojo con **No hay tanto en el patio**.
5. Baje al recuadro del camión. El recuadro lo explica: **Datos del camión y de la romana. Si se vende en metros cúbicos, el peso no cambia lo que se factura. Si se vende un solo material en toneladas, las toneladas son las del ticket.** En ese caso la cantidad de ese renglón no se teclea: la ayuda dice **Las toneladas del ticket de romana.**
6. Elija el **Ticket de romana** de la lista, si el camión se pesó. **Al elegirlo, los pesos y la placa se traen de la báscula**, y también el chofer.
7. Elija la **Guía de movilización**, si el despacho lleva una.
8. Complete los **Datos del despacho**: el chofer y el vehículo.
9. Escriba el **Flete** y la **Observación**, si los hay, y adjunte las fotos de la carga si las hay.
10. Pulse **Enviar a aprobación**.

El botón está apagado mientras falte el cliente, el patio, un renglón completo, un dato del transporte o —con el pago combinado marcado— alguno de sus dos montos, y debajo se lee qué falta: **Para enviarlo falta el nombre del chofer, su cédula, la placa del vehículo.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Cliente** | Sí | Solo los activos. Empieza en **Seleccione el cliente** |
| **Moneda** | Sí | Se pone sola la del cliente |
| **Patio** | Sí | Empieza en **Seleccione el patio o almacén** |
| **Ticket de romana** *(la lista)* | No | Empieza en **Sin pesaje registrado**. Trae los pesajes sin usar, cada uno con su placa y su neto. Si no hay ninguno: **No hay pesajes sin usar.** |
| **Guía de movilización** | No | Empieza en **Sin guía**. Trae las guías vigentes, cada una con su material y su cantidad. La ayuda dice: **Si este despacho lleva guía de movilización, elíjala.** |
| **Chofer / responsable** | Sí | Se busca en el catálogo. Si no está, se escriben debajo el **Nombre del chofer** y la **Cédula** |
| **Vehículo** | Sí | Se busca en el catálogo. Si no está, se escriben debajo **Vehículo (marca/modelo)** y la **Placa** |
| **Ticket de romana** *(la casilla de texto)* | No | Se llena sola con el número del ticket elegido |
| **Peso bruto (kg)** | No | Se llena solo al elegir el ticket |
| **Tara (kg)** | No | Se llena sola al elegir el ticket. Con el bruto mayor, debajo aparece **Neto: 28.500 kg** |
| **Flete** | No | |
| **Observación** | No | |
| **Adjuntar fotos o PDF** | No | Las fotos de la carga, del vehículo que se lo lleva. No salen en el papel impreso |

**El chofer y el vehículo, del catálogo o nuevos.** Cuando no están en la lista, al lado de los datos escritos hay un botón **+ Añadir** que los guarda en el catálogo en el acto. Si no se pulsa, el despacho se envía igual y el chofer o el vehículo se añaden solos. Un chofer necesita al menos tres letras de nombre y cinco dígitos de cédula; una placa, al menos cuatro caracteres.

**Elegir un ticket pisa lo que hubiera.** El chofer, la cédula, el vehículo y los pesos se toman del pesaje: si estaban en el catálogo se eligen, y si no, quedan escritos para añadirlos. Si después hay que cambiar algo, se cambia a mano.

**Hay dos campos con el mismo nombre y no es un error.** Arriba está la lista **Ticket de romana**, donde se elige el pesaje; abajo, la casilla de texto **Ticket de romana**, que se llena sola con el número al elegirlo. La casilla se escribe a mano cuando el pesaje no está registrado en el sistema.

**Dos avisos al pie de la ventana**, que no impiden enviar: si la carga pasa la capacidad del vehículo, **Se están cargando 18 m³ en un vehículo de 15 m³. Se puede seguir.**; y si el vehículo pasó su tope de mantenimiento, en rojo, **A12BC3D pasó su tope de mantenimiento. No debería estar trabajando.**

**En el despacho no hay IVA ni descuento sobre el total.** Los totales son **Subtotal**, **Flete** y **Total**: el IVA lo decide la factura, si se factura, y el descuento va en cada renglón.

**Pago combinado: parte en $ y parte en Bs.** Debajo del total, solo con la nota en dólares, está la casilla **Pago combinado: parte en $ y parte en Bs**. Al marcarla aparecen **Monto en $** y **Monto en Bs**, y debajo se lee si cuadra con el total de la nota —**Cuadra con el total de la nota ($50,00)**— o cuánto falta o sobra —**Faltan $12,50 por cubrir del total.**, **Sobran $3,00 respecto al total.**—. No es un cobro: no rebaja nada y no mueve ninguna cuenta, solo queda anotado para quien aprueba el despacho y para quien factura después; el cobro de verdad se registra en Facturación, al facturar. Al cambiar la nota a otra moneda, la casilla se apaga sola y los dos montos se borran.

#### Aprobar, no aprobar o cancelar

Cada despacho pedido tiene su tarjeta en **Despachos por aprobar**: **Despacho SD-2026-0001** con el chip **Por aprobar**, el cliente y el patio de donde sale, el vehículo con el chofer y su cédula, los renglones con su precio y su importe, y el **Total del despacho**. Si se pidió con pago combinado, debajo del total se lee **Pago combinado: $30,00 + Bs 500,00**. Si el ticket o la nota ya tienen número, salen juntos para cotejar los papeles. Debajo, quién lo pidió y cuándo, y las fotos de la carga.

| Botón | Quién lo ve | Qué hace |
| --- | --- | --- |
| **Aprobar** | Quien tiene la casilla **Aprobar los despachos** | Corre el despacho: nace la nota en **Despachada** y el material sale del patio |
| **No aprobar** | El mismo | Lo cierra sin mover nada. Pide **Motivo**, que **lo lee quien lo pidió** |
| **Cancelar** | Quien lo pidió | Lo retira. Pide **Motivo**, que **queda escrito y no se puede editar después** |

**Quien pidió el despacho no lo aprueba**, aunque tenga la casilla: el sistema responde «El despacho SD-2026-0001 lo pidió usted: lo aprueba otro usuario con permiso.» Es el reparto de siempre: quien carga no se autoriza a sí mismo.

**Al aprobar, se comprueba todo de verdad.** Que haya material en el patio, que el cliente siga activo, que el patio no esté cerrado, que el ticket y la guía sigan libres, y que haya tasa. Si algo falla, no se aprueba nada y el mensaje dice qué (10.11).

A quien no tiene la casilla, la sección le explica: **Los aprueba quien tenga el permiso «Aprobar los despachos» (la gerencia general, o a quien se le preste).** Los no aprobados y los cancelados se esconden, y el botón **Ver los no aprobados** los trae de vuelta.

**Al aprobar sale un aviso: «Despacho aprobado — el reporte para compartir ya está listo.»** No obliga a nada —se puede cerrar con la ✕ y seguir aprobando otros—, pero su botón **Ver reporte** abre el mensaje de ese despacho, ya armado para pegar en WhatsApp: cliente, vehículo, material, el total en Bs y en $, quién lo pidió y quién lo aprobó, y cuántas fotos tiene. **Copiar el mensaje** lo deja en el portapapeles; **Compartir con fotos** usa la función de compartir del teléfono para mandar el texto y las fotos de ese despacho juntos — en computadora de escritorio puede no estar disponible, y ahí queda **Copiar el mensaje**. El botón **Reporte**, en el detalle de la nota, abre lo mismo en cualquier momento después, por si hay que reenviarlo. Si la nota no nace de un despacho pedido sino de una salida —Pedir, Aprobar y Entregar (26.2)—, el mismo botón abre en cambio el reporte de esa salida, con su propio solicitante, aprobador y fotos.

#### Ver una nota

Pulse en la fila. El título es el número, y el subtítulo dice el cliente, la fecha y de qué patio salió, y si respalda una nota de salida. Dentro están los chips del estado, la placa, **Neto 28.500 kg** si hay pesos y **En la factura FAC-2026-0012** si ya se facturó. Si está anulada, en rojo: **Anulada:** y el motivo. Debajo, los camiones, de qué despacho salió —quién lo pidió y quién lo aprobó—, sus fotos, los renglones y los totales.

| Botón | Cuándo aparece | Qué hace |
| --- | --- | --- |
| **Cerrar** | Siempre | Cierra la ventana |
| **Imprimir** | Siempre | Abre el PDF en el visor **Nota de entrega** |
| **Editar** | Al rol Administrador | Corrige la nota entera (ver abajo) |
| **Completar** | Si está **Pendiente por completar**, a quien escribe en Facturación | Le pone el cliente y los precios que le faltan (10.10) |
| **Camiones** | Si no está anulada, a quien escribe en Facturación | Pone o cambia los camiones que se llevaron el material (10.10) |
| **Anular** | Si está **Despachada** o **Pendiente por completar**, a quien tiene control total sobre Facturación | Ver abajo |
| **Enlazar a una factura** | Si está **Despachada** y se puede facturar, a quien escribe en Facturación | La enlaza a una factura emitida sin nota |
| **Soltar de la factura** | Si está **Facturada** en una factura sin nota, a quien tiene control total sobre Facturación | La desenlaza: vuelve a quedar despachada |

**Enlazar a una factura** sirve para la factura que se emitió sin nota y sin sacar el material: el material sale después con la nota, y la nota se engancha a ella. La ventana lo explica: **La nota pasa a facturada con el número de esa factura. La factura no cambia: sus montos siguen siendo los suyos.** En la lista **Factura** solo aparecen las de ese cliente que cumplen eso. Una factura que ya sacó el material no admite notas: se contaría dos veces.

**Editar** abre **Editar NE-2026-0007**, con el aviso **Solo un administrador ve este botón. Cada cambio queda en la bitácora con el motivo.** Se corrigen el cliente, la moneda, el patio, la fecha, el vehículo, el chofer, los pesos, el flete, el descuento, la observación y los renglones, y hace falta el **Motivo**. Una nota que respalda una salida no deja editar sus renglones: son los que esa salida descontó del patio.

**Una nota que respalda una salida** *(11/11/2026)* también se edita, salvo sus renglones: el material y la cantidad son los que esa salida descontó del patio y no cambian. Lo que sí se cambia es el **precio** de cada renglón, en el recuadro que reemplaza a la tabla de renglones; el total en Bs y en $ se recalcula solo y **el inventario no se toca**. Se guarda con **Guardar los cambios**, con el mismo motivo, y queda en la auditoría. No se puede en una nota anulada ni en una ya facturada.

Dentro de **Editar** hay además, aparte del resto del formulario, un recuadro **Cuenta por cobrar**: enseña si la nota ya está pendiente por cobrar o cobrada, y según el caso un botón para **Marcar pendiente por cobrar** (sin fecha de pago desde el 11/11/2026) o **Marcar como cobrada**. Es el mismo recordatorio del apartado 10.10, puesto también aquí por comodidad: no toca el papel ni pide motivo, así que no hace falta pulsar **Guardar los cambios** para que quede.

#### Anular

1. Pulse **Anular**. Se abre **Anular la nota NE-2026-0007**, con el aviso **El material vuelve al patio con un reverso. La nota se queda a la vista, anulada.** Es así para la nota que salió de un despacho; la que respalda una nota de salida no devuelve nada (10.10).
2. Escriba el **Motivo**. La ayuda avisa: **Queda escrito en el registro de auditoría con su nombre.**
3. Pulse **Anular la nota**. **No anular** cierra sin hacer nada.

**El botón está apagado hasta que el motivo tenga al menos cuatro letras.** Anular un despacho devuelve al patio material que nadie contó: es una corrección, no una operación del día.

**Una nota ya facturada no se anula desde aquí**: primero se anula la factura, porque el número fiscal ya se emitió y tiene que quedar explicado. La excepción es la factura sin nota, de la que la nota se suelta con **Soltar de la factura**.

#### Qué sale de aquí

El PDF sale con la cabecera de la casa, como los demás, **pero el rótulo NOTA DE ENTREGA va en naranja**. Es a propósito: la nota es un papel de patio, y en un fajo de hojas mezcladas el color es lo que la separa de una factura sin tener que leer ninguna. A la derecha van **N° NOTA** y **FECHA**. El recuadro del cliente lleva **CLIENTE**, **RIF** o **CÉDULA**, **DIRECCIÓN** y **TELÉFONO**, o **CLIENTE POR CONCRETAR** si todavía no lo tiene; debajo, una fila con **VEHÍCULO**, **CHOFER**, **CÉDULA** y **TICKET · PESO NETO**, un renglón por camión.

**La nota lleva solo el TOTAL.** Sin subtotal, sin impuestos, sin tasa al pie y sin leyenda: es el papel del material, y lo fiscal va en la factura. Firman **Entregado por** y **Recibido conforme**, distintas de las de la cotización y la factura. Si la nota está anulada sale el sello **ANULADA**, y si está pendiente, **PENDIENTE**.

### 10.7 Facturación

La factura se hace en **Facturación › Facturas**: sobre las notas de entrega despachadas, con **Facturar notas**, o sin nota, con **Factura sin nota**. Desde el 10/11/2026 la factura se emite al momento, sin autorización: la única aprobación de la venta es la del despacho. Está en el capítulo 21 (21.2).

### 10.8 Notas de crédito

Están en **Facturación › Notas de crédito**, en el capítulo 21 (21.3).

### 10.9 El libro de ventas

Está en **Tesorería › Libro Mayor**, en la pestaña **Ventas** (12.12).

### 10.10 Lo que conviene entender

#### La nota de entrega que deja una nota de salida

No toda nota de entrega nace de un despacho. Hay material que sale del almacén con una **nota de salida** hacia alguien de fuera —una ferretería, un contratista, un particular— y que conviene dejar respaldado también del lado de facturación. Para eso, en el visor donde se imprime la nota de salida aparece la casilla **Generar nota de entrega**.

**No todas las salidas la llevan**, y por eso es una casilla y no algo automático: se marca solo cuando hace falta.

Al marcarla se abre **Nota de entrega de NS-2026-0012**, que avisa: **Respalda lo mismo que ya salió: no vuelve a descontar material. Al cliente se le entrega solo la nota de salida; esta queda para el archivo.** Tiene cuatro cosas, y ninguna es obligatoria:

| Campo | Detalle |
| --- | --- |
| **Cliente** | Empieza en **Sin cliente todavía**. La ayuda recuerda a quién dice la salida que se entregó: **La salida dice que se entregó a «FERRETERIA EL TORNILLO».** Si ese nombre coincide con un cliente del sistema, ya viene puesto; si no, se elige otro, se crea en **Ventas › Clientes**, o se deja sin cliente |
| **Precios** | Uno por renglón, en la moneda de la nota. Vienen vacíos, porque la nota de salida no tiene precios. Se teclean ahí mismo o se dejan para después |
| **Camiones** | Con qué se llevó el material: chofer, vehículo y, si los hay, ticket de romana y peso neto. **Uno o varios**, con **Otro camión** |
| **Se podrá facturar** | Viene marcada. **Desmarcada, queda solo de respaldo: nunca aparece en Facturación para cobrarla.** |

El botón es **Generar la nota**.

**Si le falta el cliente o algún precio, la nota nace pendiente.** La ventana lo avisa antes de guardar —**Va a quedar pendiente por completar**, y dice qué le falta—. La nota se ve en **Facturación › Notas de entrega** como **Pendiente por completar**, se puede imprimir —sale con el sello **PENDIENTE**— y no se puede facturar hasta que alguien que escribe en Facturación la abra y pulse **Completar**.

<p class="regla"><strong>El material no se descuenta dos veces.</strong> La salida ya lo rebajó del almacén; esta nota de entrega solo documenta ese mismo movimiento. Por eso <strong>anularla no devuelve nada al almacén</strong>: si hay que devolver el material, lo que se deshace es la salida.</p>

**Al cliente se le entrega solo la nota de salida.** La de entrega es para el archivo, y las dos se imprimen cuando haga falta: la de salida desde **Salidas** o **Movimientos**, y desde el mismo visor de la salida, que dice **Dejó la nota de entrega NE-2026-0016** con un botón **Verla** —y el chip **Pendiente** si lo está—. También está en **Facturación › Notas de entrega**, donde dice de qué salida viene.

**Una salida deja una sola nota de entrega.** Si se anula, se puede generar otra.

**Quién puede marcar la casilla.** Nadie por su rol ni por su nivel: es la casilla **Generar la nota de entrega de una salida**, del módulo Salidas, y solo se tiene si el administrador la presta desde **Configuración › Usuarios › Permisos extendidos** (13.1). Quien no la tiene imprime su nota de salida como siempre y no ve la casilla.

**No vale** para las salidas hacia un área de la empresa —ahí no hay cliente a quien entregarle nada— ni para las que pagaron una compra con material, que son una compra y no una entrega.

#### Los camiones de una nota de entrega

**Una nota de entrega puede llevar varios camiones.** Se ponen en tres sitios, y en los tres es la misma lista:

| Dónde | Cuándo |
| --- | --- |
| En el cuadro **Generar nota de entrega**, desde la nota de salida | Al nacer |
| En **Completar**, en Facturación › Notas de entrega | Al ponerle lo que le falta |
| Con el botón **Camiones** del detalle de la nota, o del visor de la nota de salida que la dejó | En cualquier momento, mientras no esté anulada |

La ventana **Camiones de NE-2026-0016** lo explica: **Con qué se llevó el material. Salen en el papel de la nota de entrega, uno debajo del otro.** De cada camión se dice el **chofer** y el **vehículo** —del catálogo, y si no están se añaden ahí mismo— y, si los hay, el **ticket de romana** y el **peso neto**. Un camión necesita al menos chofer o vehículo: un ticket solo no es un camión.

<p class="regla"><strong>Lo que se imprime es la foto del momento.</strong> Placa, chofer y cédula se copian a la nota al guardar, además de apuntar al catálogo. Si mañana se corrige el nombre de un chofer en el catálogo, la nota que ya se imprimió sigue diciendo lo que decía.</p>

**Quién puede ponerlos.** Quien escribe en Facturación, sobre cualquier nota. Y quien generó la nota desde la salida, sobre esa nota: es la misma persona, poniéndole lo que la salida no tenía.

#### La nota de entrega y la factura no son el mismo papel

Es la confusión más común, y sale cara: quien la tiene, o le entrega al cliente una nota creyendo que ya facturó, o factura dos veces lo mismo.

| | Nota de entrega | Factura |
| --- | --- | --- |
| Qué es | El papel con el que sale el camión | El documento fiscal |
| Numeración | **NE-2026-0001** | **FAC-2026-0012** más el número de control **00-00000034** |
| ¿Mueve el patio? | Sí, al aprobarse el despacho | No, salvo la factura sin nota que saca el material |
| ¿Es obligatoria? | Es la venta: sin ella no sale material | No: facturar una nota es opcional |
| Cuántas | Una por despacho, con uno o varios camiones | Una puede juntar varias notas del mismo cliente y la misma moneda, o ir sin nota |
| Datos propios | Vehículo, chofer, cédula, ticket de romana, peso, guía de movilización | Número de control, condición de pago, vencimiento, IVA, IGTF, retención |
| Totales en el papel | Solo el total | Base, impuestos y total |
| Color del rótulo | Naranja | El de la casa |
| Firmas | **Entregado por** / **Recibido conforme** | **Por la empresa** / **Aceptado por el cliente** |
| Estado al nacer | **Despachada** | **Por cobrar**, cuando se autoriza |

**Anular no es lo mismo que corregir.** Anular sirve mientras la factura no ha salido de la empresa: se rompe el papel y se hace otro. En cuanto está en manos del cliente, él tiene un documento fiscal con un número de control que existe —y el SENIAT también—, y entonces lo que corresponde es la **nota de crédito** (21.3).

#### Pendiente por cobrar, aparte de Facturación

Al pedir un despacho hay una casilla, **Pendiente por cobrar**, para cuando el material se vendió a crédito. No es una nota de crédito: es la cuenta que queda abierta hasta que se cobra, y no se enlaza a ninguna factura ni pasa por Facturación.

> **Desde el 11/11/2026 las cuentas por cobrar no vencen.** No llevan fecha de pago, no salen «vencidas» ni cuentan días de mora o antigüedad en ninguna pantalla, papel, reporte ni mensaje: cada nota (y cada factura) está **Por cobrar** hasta que se cobra. Lo mismo vale para las facturas a crédito: su condición (por ejemplo, crédito a 15 días) sigue diciéndose, pero ya no se calcula ni se imprime un «vence el». El aviso diario de cobro vencido quedó en pausa.

- **Marcarla no pide fecha de pago.** El sistema guarda por dentro el día en que quedó por cobrar, solo como registro; no se muestra ni vence.
- **Se busca por su propia categoría.** En los filtros de Notas de entrega, **Cobro** ofrece dos opciones además de **Cualquiera**: **Pendiente por cobrar** y, desde el 10/11/2026, **Cobradas** (las notas que tuvieron condición de cobro pendiente y ya fueron canceladas). En la lista y en el detalle de la nota aparece un rótulo junto al estado principal: **Por cobrar** mientras siga abierta, o **Cobrada** en verde con la fecha efectiva de pago una vez confirmada su cancelación.
- **Informe ejecutivo de Cuentas pagadas *(10/11/2026)*.** El botón **Cuentas pagadas** del encabezado genera un PDF institucional A4 (sin franja de alcance) con todas las notas vigentes que tuvieron cuenta por cobrar y ya fueron pagadas —tanto las marcadas manualmente como las cubiertas por conciliación bancaria—. Incluye el recuadro principal con el **Total recaudado en notas de entrega** ($ y Bs) y cuántas **notas pagadas**, tres tarjetas ejecutivas (**Clientes con cuentas liquidadas**, **Promedio pagado por nota** y **Moneda de emisión original** USD/VES), la tabla consolidada **Recaudación por cliente** ordenada de mayor a menor monto pagado y, en la modalidad **Resumen + detalle**, el desglose individual por cliente con fecha de emisión y fecha efectiva de pago (sin plazo ni mora desde el 11/11/2026). Permite elegir entre **Resumen + detalle** y **Solo resumen**, filtrar por **Cliente**, acotar un **Período de fecha efectiva de pago** y elegir **Con logo**.
- **Cierre contable por compensación de convenio *(29/12/2026)*.** Cuando un conjunto de notas de despacho emitidas como respaldo de salida / convenio (no facturables) queda saldado mediante compensación triangular con una empresa del mismo grupo, filtre las notas en pantalla y entre a **Gestión › Cierre convenio**. La ventana carga automáticamente **todas** las notas de convenio de cada destinatario (sin el tope de 200 filas de la tabla), incluye **Ajustar notas** para fijar una **fecha de corte** o desmarcar notas puntuales que no entren en el convenio (por ejemplo, las que pasan a **prepago** del destinatario hacia la empresa: quedan documentadas aparte en la declaración y en una sección separada del acta PDF sin cerrarse ni mezclarse, recordando la selección por destinatario en el navegador), precarga la **empresa del grupo** desde el registro en base de datos (con respaldo en el navegador), recuerda el borrador de cada destinatario y redacta la declaración contable en vivo. Permite indicar las partes (destinatario, empresa del grupo, RIF y domicilio fiscal), el código y fecha del presupuesto de referencia, la obra o servicio, el monto del soporte (sin IVA; *actualizado el 31/12/2026*: el cierre de convenio no incluye ni imprime IVA, con equivalencia referencial por unidad y soporte adjunto opcional: **1 archivo PDF** de hasta 20 MB o **hasta 6 imágenes** desde **Galería** o **Cámara**, integradas como anexo en el acta PDF), la declaración contable y qué secciones mostrar en el papel (**logo**, **materiales**, **obra / presupuesto**, **firmas** y **anexo de notas**). Cualquier persona con acceso puede usar **Solo generar PDF**; un **administrador (ADMIN)** puede además pulsar **Cerrar notas y generar PDF** para dejar un sello trazable en la observación de cada nota (sin borrar texto previo, sin inventar precios ni mover inventario) y verlas marcadas en verde como **Cerrada · Compensada** tanto en la pantalla como en el **Reporte Bs/$**.
- **Marcar como cobrada** apaga el recordatorio, desde el detalle de la nota. No reversa nada del patio ni de ningún libro de dinero —no hay nada que reversar—: esto no mueve inventario ni toca tesorería, solo lleva la cuenta de quién todavía debe.
- **Una nota ya despachada también se puede dejar pendiente por cobrar después.** Si no se marcó al pedirla, desde el detalle de la nota sale **Marcar pendiente por cobrar**, sin fecha. No se puede usar en una nota anulada ni en una que ya tenga la cuenta abierta sin resolver.

#### Cómo se descuenta el inventario al aprobar

Cuando alguien pulsa **Aprobar**, el sistema hace todo esto de una vez:

1. Comprueba el pesaje, si se eligió uno: que sea de salida, que no esté usado ni anulado y que no se haya pesado para otro cliente.
2. Comprueba la guía, si se eligió una: que no esté usada ni anulada, que no haya vencido y que no se haya emitido para otro cliente.
3. Comprueba que el cliente siga activo y que el patio no esté cerrado.
4. Crea la nota con su número y **congela la tasa del día** en el documento.
5. Carga los renglones y comprueba su precio contra el mínimo.
6. Mira la existencia real de cada patio, renglón por renglón. **Los servicios se saltan**: un flete se cobra, pero no sale de ningún almacén.
7. Escribe la salida en el libro de inventario, valorada al costo promedio, y **guarda en cada renglón el movimiento exacto que escribió**.
8. Marca el ticket y la guía como gastados en este viaje.

Guardar el movimiento exacto es lo que hace que anular funcione bien: al anular, el sistema devuelve exactamente lo que sacó ese camión, no una salida parecida. Buscar «una salida parecida» devolvería la del camión de al lado el día que dos despachos coincidan en artículo y cantidad.

**O sale el material del patio y queda la nota, o no pasa ninguna de las dos cosas.** Nunca se queda a medias: no existe la nota sin material descontado, ni el material descontado sin nota.

**Qué pasa si no hay material.** El despacho no se aprueba y el sistema dice con nombre y cifras qué falta: «En "PATIO PRINCIPAL" hay … de "GRANZÓN" y se están despachando ….» No deja el patio en negativo, porque una existencia negativa no es un dato: es un error que alguien va a tener que deshacer más adelante, cuando ya nadie recuerde de dónde salió. Si el material sí está en el patio pero el sistema dice que no, lo que falta es la entrada: se carga la producción o se hace el conteo desde **Inventario › Inventario › Existencias**, y después se vuelve a aprobar.

**Al anular**, el sistema escribe en el libro el movimiento contrario, con el motivo. El inventario nunca se edita: se le escribe el contrario, y los dos movimientos quedan visibles. **Y el pesaje y la guía vuelven a quedar libres**, listos para la nota que corrija a la anterior: el camión se pesó igual y la guía se emitió igual. Lo que se cayó fue la nota, no el pesaje.

#### El mínimo, y quién vende por debajo

Cada producto lleva, por unidad, un **precio de lista** y un **precio mínimo**, que es el suelo (10.4).

- **Con el mínimo en cero no hay tope por abajo.**
- **Con un mínimo puesto, un descuento no puede bajar de ahí.** El sistema lo rechaza: «De "GRANZÓN" no se vende por debajo de … por TON. Con el descuento queda en ….»
- **Quien tiene la casilla de vender bajo el mínimo sí puede**, y es la misma casilla que deja dar un renglón **Sin cargo**. El sistema no le pide explicación aparte: si un descuento excepcional tiene que quedar justificado, se escribe en la **Observación** del documento.

La comparación se hace **pasando los dos importes a dólares con la tasa del día del documento**, para que un mínimo fijado en dólares siga siendo comparable con un precio en bolívares.

Y una consecuencia del reparto de permisos: **poner precios exige el control total sobre Ventas**, así que quien despacha no puede mover el suelo para poder bajarlo.

#### El límite de crédito, y cuándo se aplica

El límite se fija en la ficha del cliente, en dólares, y **solo aparece si su condición de pago no es De contado**.

**El límite no se comprueba al cotizar ni al pedir el despacho. Se comprueba al emitir la factura**, y solo si esa factura va a crédito. Conviene tenerlo presente: se puede despachar material a un cliente que después no va a poder facturarse a crédito, y a esas alturas el camión ya salió. Si un cliente anda al tope, revise su columna **Deuda** antes de despachar.

Al emitir hay dos rechazos distintos:

- **Sin límite fijado, no hay crédito.** El sistema dice «A "ACME C.A." no se le tiene autorizado crédito. Fije su límite o factúrele de contado.» Un límite en cero no significa crédito ilimitado: significa que no se le vende a crédito.
- **Con la factura por encima del límite**, el sistema dice cuánto quedaría debiendo y cuál es su tope: «Con esta factura "ACME C.A." quedaría debiendo … $ y su límite es … $.» Solo lo puede pasar quien tenga el control total sobre Facturación, porque pasarse del límite es ampliar el crédito.

La deuda del cliente y su límite **se llevan siempre en dólares**, igual que el saldo de las facturas, porque una factura en dólares se abona con transferencias en bolívares más de lo que se cree, y restar bolívares de dólares no se puede.

#### Dos personas trabajando a la vez

Un día de mucho movimiento hay varias personas en el sistema, y dos pueden tocar lo mismo en el mismo instante. **El sistema cierra la puerta antes de mirar**: en cuanto alguien empieza una de estas operaciones, aparta ese documento —ese despacho, esa nota, esa casilla de patio y artículo— y **el resto espera su turno**. Cuando le llega el turno al segundo, lo que ve ya no es el estado viejo: es el que dejó el primero. La espera dura un instante; no se nota.

**Quien pierde la carrera** no ve un error raro ni una pantalla en blanco. Ve un mensaje que le dice qué pasó mientras tanto:

| Lo que pasó al mismo tiempo | Lo que ve el segundo |
| --- | --- |
| Otra persona aprobó, no aprobó o canceló ese despacho | «El despacho SD-2026-0001 ya no está esperando aprobación.» |
| Otro camión se llevó ese material | «En "PATIO PRINCIPAL" hay … de "GRANZÓN" y se están despachando ….» |
| Otra nota tomó ese mismo pesaje | «El ticket … está ….» |
| Otra nota tomó esa misma guía | «La guía … está ….» |
| Otra persona ya anuló esa nota | «La nota NE-2026-0007 ya estaba anulada.» |

Lo mismo vale para facturar y cobrar (capítulo 21). En todos los casos la regla es la misma: **lo que se ve rechazado no se hizo a medias, no se hizo.** Vuelva a mirar la lista, que se actualiza sola, y decida con lo que hay.

**Las pantallas de Ventas y de Facturación se refrescan solas.** Lo que registra otra persona aparece sin recargar nada: clientes, precios, cotizaciones, despachos, notas, facturas, cobros y existencias.

#### Los números de los documentos

Cada documento lleva su correlativo con el año: **COTV-2026-0001** las cotizaciones, **SD-2026-0001** los despachos pedidos, **NE-2026-0001** las notas de entrega, **FAC-2026-0012** las facturas y **COB-2026-0001** los cobros. **Se reinician cada enero.**

La factura lleva además un **número de control**, **00-00000034**, que es una serie aparte y **no se reinicia con el año**: sigue corriendo.

**Ningún documento se borra.** Uno equivocado se anula y **se queda con su número**, marcado como anulado y con el sello en el PDF. Un correlativo con huecos es lo primero que se pregunta en una revisión, y «se borró por error» no es una respuesta.

#### El IVA y la moneda

**El IVA se decide en cada documento**, con la casilla **Esta operación lleva IVA** y su **Alícuota (%)**, que arranca en la de la ficha de la empresa (13.2) y se puede cambiar para ese documento. En la cotización la casilla viene desmarcada; en la factura, lo que diga la ficha de la empresa (21.2). **La nota de entrega no lleva IVA**: lo decide la factura, si se factura.

Lo que más mueve el IVA:

- **Cliente exento**: la casilla **Exento de IVA** de su ficha hace que todos sus documentos salgan sin IVA.
- **Renglón exento**: la casilla **Exento de IVA** de cada renglón, en la cotización, lo deja fuera de la base imponible.
- **El flete suma a la base imponible.**
- **El IGTF** es otra casilla, **Esta operación lleva IGTF**, que arranca en el 3 % de ley y se calcula sobre el total con IVA. Una factura tiene que llevar IVA, IGTF o los dos.

Sobre la retención: cuando el cliente es agente de retención, el documento calcula la retención sobre el IVA y la muestra como dos líneas más: **Retención de IVA** y lo que queda por cobrar. **El sistema no emite un comprobante de retención aparte**: la retención sale como una línea dentro de la factura.

Sobre la moneda: cada documento **congela su tasa** al crearse. Sin la tasa del día, se valora con la última registrada; **sin ninguna tasa registrada no se emite nada**, ni cotización, ni nota, ni factura. El cobro se registra **en la moneda de la cuenta donde cayó el dinero**, no en la de la factura, y el sistema lo pasa a dólares para descontarlo del saldo. Por eso el saldo, la deuda y el límite de crédito van siempre en dólares.

### 10.11 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Su usuario no tiene acceso a ….» | Su permiso sobre Ventas o Facturación no llega al nivel que pide esa acción | Poner precios y dar crédito piden control total sobre Ventas; anular una nota, control total sobre Facturación (10.1). Pídalo a la administración, o que lo haga quien lo tenga |
| «Su usuario no tiene permiso para ….» | Falta la casilla de esa acción: aprobar despachos, vender bajo el mínimo… | Se da en la matriz de permisos (13.1) |
| «La razón social del cliente es obligatoria.» | Quedó vacía o con menos de tres letras | Escriba la razón social completa |
| «El documento "J-123" no es ni un RIF (J-12345678-9) ni una cédula (V-12345678). …» | La identificación está incompleta o mal escrita | Corríjala: una empresa con su RIF y el dígito del final; una persona sin RIF, con su cédula |
| «Ya hay un cliente registrado con el RIF J-12345678-9.» | Ese cliente ya está cargado | Búsquelo en la lista. Si está inactivo, ábralo y márquelo **Activo** |
| «El cliente "ACME C.A." está inactivo.» | Al cliente se le dio de baja | Actívelo desde su ficha, o elija otro cliente |
| «El precio tiene que ser mayor que cero.» | El precio quedó vacío o en cero | Escriba el precio de lista |
| «El precio mínimo (…) no puede ser mayor que el precio (…).» | El suelo quedó por encima del precio | Baje el mínimo o suba el precio |
| «Solo se le pone precio de venta a lo que se vende. «FILTRO DE AIRE» es INSUMO.» | Ese artículo no es producto ni servicio | Revise su categoría en el catálogo de artículos |
| «Solo lo que se lleva en metros cúbicos o en toneladas se vende también en la otra unidad.» | Se quiso poner precio en una unidad que ese artículo no admite | Póngale precio en su propia unidad |
| ««GRANZÓN» no tiene densidad: sin ella no se sabe cuánto sale del patio por cada TON.» | Para vender en la otra unidad hace falta la densidad | Póngasela en **Inventario › Catálogo de artículos** |
| «Un documento sin renglones no dice nada. Agregue al menos uno.» | No viajó ningún renglón | Revise que cada renglón tenga producto, cantidad y precio |
| «El artículo "GRANZÓN" está dado de baja y no se puede vender.» | El producto se desactivó en el catálogo | Actívelo en el catálogo, o venda otro |
| «La cantidad de "GRANZÓN" tiene que ser mayor que cero.» | Un renglón quedó en cero | Escriba la cantidad |
| «De "GRANZÓN" no se vende por debajo de … por TON. Con el descuento queda en ….» | El descuento deja el precio bajo el mínimo | Baje el descuento, o que lo guarde quien tenga la casilla de vender bajo el mínimo |
| «Dar «GRANZÓN» sin cargo lo autoriza quien pueda vender por debajo del mínimo.» | Se eligió **Sin cargo** sin tener la casilla | Elija otra condición, o que lo guarde quien la tenga |
| «Un renglón sin cargo dice por qué: «GRANZÓN» sale sin cobrarse.» | Falta el motivo del sin cargo | Escriba por qué sale sin cobrarse |
| «Escriba a cuánto se acordó «GRANZÓN». Si no se cobra, es sin cargo.» | El precio acordado quedó vacío | Escriba el precio, o elija **Sin cargo** |
| ««GRANZÓN» tiene precio de lista por TON: sale de lista o con descuento.» | Se eligió precio acordado en una unidad que sí tiene lista | Elija **De lista** o **Con descuento sobre la lista** |
| «No se cotiza con fecha futura.» | La fecha es de mañana o después | Corrija la fecha |
| «No hay tasa BCV registrada para el 04/08/2026 ni para ninguna fecha anterior. Regístrela en Sistema › Tasas de cambio.» | Falta la tasa | Regístrela en **Sistema › Tasas de cambio** y repita la operación |
| «La cotización COTV-2026-0007 ya está ….» | Otra persona ya la cerró | Vuelva a abrirla y mire el estado que tiene |
| «Falta el nombre del chofer.» / «Falta la cédula del chofer.» / «Falta la placa del vehículo.» | Al pedir el despacho faltó un dato del transporte | Complete los **Datos del despacho** |
| «Ese patio no existe o está cerrado.» | El patio elegido no está activo | Elija otro patio, o pida que lo activen |
| «El chofer … está deshabilitado en el catálogo.» / «El vehículo … está deshabilitado en el catálogo.» | Ese chofer o vehículo se desactivó | Elija otro, o actívelo en **Choferes / Vehículos** |
| «El despacho SD-2026-0001 lo pidió usted: lo aprueba otro usuario con permiso.» | Quien pide no aprueba | Que lo apruebe otra persona con la casilla |
| «El despacho SD-2026-0001 ya no está esperando aprobación.» | Otra persona lo aprobó, no lo aprobó o lo canceló | Mire la tarjeta: ya está resuelto |
| «Solo quien lo pidió puede cancelarlo.» | El despacho es de otra persona | Pídale a esa persona que lo cancele, o que quien tenga la casilla no lo apruebe |
| «Escriba por qué no se aprueba.» / «Escriba por qué se cancela.» | Falta el motivo | Escríbalo: lo lee quien lo pidió |
| «El almacén "PATIO SUR" está cerrado.» | Al aprobar, ese patio ya no estaba activo | Pida que lo activen, o que se pida otra vez desde otro patio |
| «En "PATIO PRINCIPAL" hay … de "GRANZÓN" y se están despachando ….» | Al aprobar, no había tanto material | Si en el patio sí está, falta registrar su entrada: cargue la producción o haga el conteo en **Inventario › Inventario › Existencias** |
| «El ticket TCK-2026-0004 es de una entrada a la cantera, no de una salida.» | El pesaje elegido es de algo que llegó, no de algo que sale | Elija un pesaje de salida |
| «El ticket TCK-2026-0004 está ….» | Ese pesaje ya no está disponible: usado o anulado | Pida otra vez el despacho con un pesaje que siga sin usar |
| «El ticket TCK-2026-0004 se pesó para otro cliente.» | El pesaje se registró a nombre de otro cliente | Elija el pesaje correcto |
| «La guía GM-2026-0099 está ….» | Esa guía ya no ampara nada: usada o anulada | Elija otra guía, o despache sin ella |
| «La guía GM-2026-0099 venció el 02/08/2026.» | La vigencia terminó antes de la fecha del despacho | Elija una guía vigente, o despache sin ella |
| «La guía GM-2026-0099 se emitió para otro cliente.» | La guía tiene otro cliente puesto | Elija la guía de ese cliente, o una que no tenga cliente |
| «Escriba por qué se anula. Un despacho anulado sin motivo no se puede auditar.» | El motivo quedó vacío o muy corto | Escriba al menos cuatro letras que expliquen qué pasó |
| «La nota NE-2026-0007 ya estaba anulada.» | Alguien se le adelantó | La anulación ya está hecha |
| «La nota NE-2026-0007 ya está en la factura. Anule primero la factura.» | Esa nota ya se facturó | Anule la factura. La nota vuelve sola a **Despachada** |
| «Escriba por qué se edita la nota: queda en la bitácora.» | Falta el motivo de la edición | Escríbalo |
| «La nota NE-2026-0007 está anulada: no se edita, se rehace.» | Se quiso editar una nota anulada | Pida otro despacho |
| «La factura FAC-2026-0012 ya sacó el material del patio al emitirse: enlazarle esta nota lo contaría dos veces.» | Esa factura no admite notas | Deje la nota sin enlazar, o elija otra factura |
| «La nota NE-2026-0007 y la factura FAC-2026-0012 son de clientes distintos.» | La nota y la factura no son del mismo cliente | Elija una factura de ese cliente |
| «La factura FAC-2026-0012 se emitió a partir de la nota NE-2026-0007: para soltarla hay que anular la factura.» | Solo se suelta una nota de una factura sin nota | Anule la factura (21.2) |
| «Los camiones de la nota los pone quien escribe en Facturación, o quien generó la nota desde la salida.» | No tiene permiso para poner camiones en esa nota | Que los ponga quien escribe en Facturación |
| «La nota de salida NS-2026-0012 ya dejó su nota de entrega: NE-2026-0016.» | Esa salida ya tiene su nota | Use la que ya existe. Si está mal, anúlela y genere otra |

### 10.12 Conciliación de Pagos

*Nuevo el 06/11/2026.*

En **Ventas › Conciliación de Pagos** están los pagos que llegaron al banco y, debajo de cada uno, las notas de entrega que ese pago cubre. Sirve para cotejar la planilla del banco contra las notas: un pago puede cubrir varias notas, y una nota puede quedar repartida en más de un pago.

**Ver** la lista es de cualquiera que entre a Ventas. **Registrar, importar, editar, anular, asociar y quitar notas** necesita el permiso extendido *Registrar pagos del banco y asociarlos a notas*, que se da por rol: desde el 11/11/2026 lo tiene el rol **Analista de ventas**, y el administrador siempre. **Cambiar el monto aplicado a una nota ya asociada** es otra casilla aparte, *Cambiar el monto aplicado a una nota enlazada*, que solo tiene el administrador: a quien no la tiene, el monto se le muestra sin poder tocarlo, y la base tampoco le deja cambiarlo volviendo a asociar la nota con otro monto.

Esta pantalla **no cobra notas ni toca Tesorería**: no cambia saldos de cuentas ni el monto de ninguna nota. Solo relaciona un pago con sus notas.

#### Lo que muestra cada pago

Fecha, referencia, descripción, el monto del banco (y su equivalente en dólares) y un **estado**:

| Estado | Qué quiere decir |
|---|---|
| **Cuadra** | Las notas asociadas suman exactamente el monto del banco |
| **Diferencia mínima** | No suman exacto, pero la diferencia es de redondeo de la tasa (hasta el 0,01 % del pago) |
| **No cuadra** | Las notas suman bastante más o menos que el pago |
| **Sin notas** | Todavía nadie le asoció notas |
| **Anulado** | El pago se anuló; no cuenta |

Se filtra por fechas, estado, moneda, monto y se busca por referencia, descripción, número de nota o cliente. Toque un pago para desplegar sus notas.

#### Registrar o importar pagos

- **Registrar pago**: fecha, moneda, monto, tasa (si la deja vacía se usa la del BCV de ese día), referencia y descripción.
- **Importar del banco**: copie las filas de la planilla del banco en Excel o Google Sheets y péguelas, o suba el archivo guardado como CSV. Antes de importar se ve una vista previa: las filas de nómina, préstamos, intereses y saldo inicial llegan desmarcadas; márquelas si de verdad son ventas. Una fila igual a un pago que ya existe (misma fecha, monto y referencia) no se duplica. Si una fila está mal, no entra ninguna y se dice cuál. Un archivo .xlsx no se sube directo: ábralo y copie las filas, o guárdelo como CSV.
- **Posible repetido** *(06/11/2026)*: si una fila tiene la misma fecha, moneda y monto que un pago ya registrado —por ejemplo, uno que se cargó a mano con su captura—, llega **desmarcada** con el aviso «Posible repetido» y la referencia del que ya existe. La captura y el estado del banco casi nunca escriben la referencia igual, así que el sistema no decide: márquela solo si de verdad es otro pago.

#### Observación del pago

*Nuevo el 06/11/2026.*

Al desplegar un pago, **Agregar observación** deja escribir una nota interna —por ejemplo «el cliente pagó dos viajes en una sola transferencia»—. No reemplaza la descripción, que es el texto del banco. Se edita con **Editar observación**; si se borra todo el texto y se guarda, la observación se quita. Debajo dice quién la escribió y cuándo, y cada cambio queda en la bitácora. En la lista sale en una línea debajo de la descripción (*Obs.: …*) y el buscador también la encuentra. La escribe quien tiene el permiso de registrar pagos; la ve cualquiera que entre a Ventas.

#### Comprobantes de pago

*Nuevo el 06/11/2026.*

Cada pago puede llevar hasta **seis comprobantes**: la captura del pago móvil o de la transferencia, o el PDF que mandó el cliente.

- **Al registrar un pago**, el formulario trae **Adjuntar fotos o PDF**. En el teléfono deja tomar la foto con la cámara o elegirla de la galería. Mire la captura y escriba a mano la fecha, el monto, la moneda y la referencia: el sistema no lee la imagen.
- **En un pago que ya existe** (por ejemplo, uno importado del banco), despliéguelo: arriba de sus notas está **Comprobantes**, con el mismo botón para adjuntar.
- En la lista, el pago que tiene comprobante lleva un **clip** junto a la referencia (con el número, si son varios). Al desplegarlo se ven las miniaturas; tocar una la abre entera.
- **Quitar** un comprobante pide el motivo y no lo borra: queda tachado debajo, con quién lo subió, quién lo quitó y por qué.

Ver los comprobantes es de cualquiera que entre a Ventas; adjuntarlos y quitarlos, del mismo permiso que registra pagos. Los comprobantes **no salen en el reporte PDF**.

#### Asociar las notas

Al desplegar un pago, **Asociar notas** muestra primero las notas de una semana antes o después con el monto más parecido; para otra, búsquela por número o cliente. Marque las que correspondan: arriba se ve cuánto suman contra el monto del banco. Cuando hay varias notas del mismo cliente con el mismo monto el mismo día, el sistema no decide por usted: las muestra todas y usted elige.

#### Diferencias mínimas

Cada nota asociada lleva un **monto aplicado** que nace igual al total de la nota. Si el banco depositó unos bolívares de más o de menos por la tasa, quien tenga la casilla *Cambiar el monto aplicado a una nota enlazada* cambia ese monto y pulsa **Guardar**: el pago pasa a **Cuadra**. La nota de entrega no cambia.

**Quitar** una nota de un pago no la borra: deja de contar en ese pago y queda en la bitácora. **Anular pago** pide el motivo; tampoco se borra.

Los montos se escriben y se ven con sus puntos y su coma (687.248,00), para que no se confundan con un código. Puede escribirlos con o sin puntos: al salir del campo se ordenan solos.

#### Una nota no se cobra dos veces

*Nuevo el 06/11/2026.*

Si una nota ya está cubierta por otros pagos, al asociarla a un pago más el sistema lo rechaza con el mensaje «La nota … ya está cubierta por otros pagos. Si este pago es el suyo, quítela primero del otro.». Cuando una nota está repartida en varios pagos, la lista de **Asociar notas** dice **le falta** y el monto que queda por cubrir, no el total de la nota; las que ya están cubiertas del todo no aparecen como sugerencia.

Las notas que quedaron asociadas a varios pagos antes de este cambio salen en un aviso rojo arriba de la lista (**notas cubiertas de más**), y en el detalle del pago llevan la marca *Cubierta de más*. Toque el número de la nota en el aviso para ver sus pagos, y quite la nota del pago que no le corresponde.

*(07/11/2026)* Para cerrar el mes, los pagos que no cuadraban con el banco se forzaron a cuadrar: el monto aplicado de sus notas se ajustó hasta sumar exactamente lo que llegó al banco. Las notas de entrega no cambiaron; su total original sigue en **Facturación › Notas de entrega**. Las notas con un monto forzado no salen en el aviso de notas cubiertas de más.

#### Reporte PDF y cierre de mes

*Nuevo el 06/11/2026.*

**Reporte PDF**, arriba a la derecha, arma el papel de dos maneras:

- **Cierre de mes** (la que sale primero): se elige **Desde el mes** y **Hasta el mes**, entre los meses que tienen pagos (cada uno dice cuántos). Para un solo mes, el mismo en los dos. Toma esos meses enteros, sin importar los filtros de la pantalla.
- **Lo que está en pantalla**: los pagos tal como los dejaron los filtros.

Lo primero que se ve en el cierre, debajo del título, es el **total recibido en el banco** en el período, por moneda, con su equivalente en dólares y cuántos pagos fueron. Si el cierre abarca varios meses, debajo va un cuadro **Por mes** con lo que cerró cada uno. Después vienen el resumen, la lista de pagos, las **notas de entrega del período sin pago asociado**, las notas cubiertas de más si las hay, y las rayas para firmar *Elaborado por* y *Revisado por*.

Se puede elegir:
- si va **la lista de pagos** (apagada, el papel lleva solo el resumen);
- si van las notas de cada pago y si van los pagos que ya cuadran;
- si van las notas sin pago y los pagos anulados (solo en el cierre);
- si va el logo.

Lo que se apaga no aparece en el papel. Los totales van por moneda; lo único que se junta es el equivalente en dólares, calculado con la tasa de cada pago.

*Desde el 06/11/2026* un papel que no informa no se genera. La ventana dice antes de generar cuántos pagos saldrán. El resumen cuenta siempre todo el período, aunque la lista lleve solo lo pendiente. Si con las opciones elegidas la lista quedaría vacía (por ejemplo, «solo pendientes» en un mes donde todo cuadra), en su lugar sale una línea que lo dice. Si en el período no hay pagos ni notas sin pago, el botón no genera el papel y explica por qué.

---

## 11. Nómina

La nómina es el registro de quién trabaja en la empresa, cuánto gana cada quien y cuánto se le pagó en cada período. De aquí salen los recibos de pago, la ficha del trabajador, su carnet y las constancias que pide un banco. Y de aquí sale también la cuenta de las prestaciones sociales de cada trabajador: cuánto lleva acumulado, cuánto se le ha adelantado y cuánto habría que pagarle si se fuera mañana.

Hay una idea que conviene entender antes de tocar nada, porque explica casi todo lo demás:

**Una nómina no se teclea: se arma sola con dos cosas.** La primera es la ficha del trabajador, que dice desde cuándo trabaja, cuánto gana y cómo se le paga. La segunda son las novedades del período: lo único que cambia de una quincena a otra —horas extra, faltas, un bono, la cuota de un préstamo—. El resto lo pone el sistema. La pantalla de novedades lo dice así: **Novedades del período: horas extra, faltas, bonos y descuentos. El resto lo calcula el sistema a partir del contrato.**

La segunda idea es la que evita que este módulo cueste dinero: **un período se abre, se calcula, se aprueba y se paga, en ese orden, y quien lo calcula no lo aprueba.** Hasta el momento de pagar, todo se puede rehacer. Después de pagar, nada. Esa frontera está explicada en 11.2 y en 11.12, y es lo primero que hay que aprenderse de este capítulo.

> **Qué calcula la nómina lo deciden los interruptores de los conceptos de ley**, en Parámetros de nómina (11.9). Lo pactado se calcula siempre: el sueldo de la ficha, los bonos y descuentos que se cargan a mano y las faltas injustificadas. Encima, cada concepto de ley se calcula solo si está encendido: el beneficio de alimentación aparte; el seguro social, el paro forzoso y el FAOV, cada uno con su retención y el aporte del patrono; los recargos de horas extra, nocturnas, feriados y descansos; el bono vacacional, y las prestaciones sociales, que apagadas quedan deshabilitadas. Con todos encendidos, la nómina calcula todo lo que cuenta este capítulo. Apagar uno no borra nada: al encenderlo vuelve su cálculo.

El menú **Nómina** abre con un **Tablero**: el estado del período en curso, cuánta gente hay activa y, en orden, lo que toca hacer —anotar las novedades, calcular la nómina, sacar los recibos—. Cada atajo lleva a su pantalla.

### 11.1 Quién entra y quién puede hacer qué

Hay dos puertas distintas, y en este módulo conviene no confundirlas.

La primera es **ver el módulo**. Depende del permiso sobre Nómina en la matriz de permisos (13.1). Sin él, el grupo Nómina no aparece en el menú; y si se llega por un enlace, sale una tarjeta con un candado: **Nómina no está a su alcance**, con **Su rol no tiene acceso a este módulo. Solicítelo a la administración.** y el enlace **Volver al panel**.

**Nómina es el módulo menos repartido del sistema, y es a propósito**: ver Nómina, aunque sea en lectura, es ver el sueldo de todo el mundo. Quién lo tiene se mira en la matriz.

La segunda puerta es **poder ejecutar cada paso**. Aquí no hay un nivel que registre y otro que consulte, como en inventario: cada paso lo hace un rol concreto.

#### Quién ejecuta cada acción

| Acción | Quién la hace |
| --- | --- |
| Crear y editar fichas de personal, y desincorporar | Recursos humanos |
| Cargar la foto, la firma y los papeles de la ficha | Recursos humanos |
| Crear y editar los cargos del tabulador, y **Sincronizar** | Recursos humanos |
| Cargar novedades del período | Recursos humanos |
| **Abrir período**, **Calcular** y **Anular** | Recursos humanos |
| Cargar o corregir una vigencia de un parámetro | Recursos humanos |
| Mover los interruptores de los conceptos de ley | Gerencia general |
| **Aprobar la nómina** | **Gerencia general, y nadie más** |
| **Devolver a calculada** una nómina aprobada | Gerencia general |
| **Poner la tasa y recalcular** | Recursos humanos o gerencia general |
| **Pagar** | **Recursos humanos o gerencia general** |
| Ver e imprimir recibos | Cualquiera que vea el módulo |
| Emitir y anular carnets | Quien tenga escritura sobre Nómina |
| Editar el organigrama | Quien tenga escritura sobre Nómina |
| **Cerrar trimestre** e **Intereses del mes**, en prestaciones sociales | Recursos humanos |
| **Cargar el corte**, **Anticipo**, **Liquidar** y **Pagar y dar de baja** | Quien tenga control total sobre Nómina |

El rol de administrador pasa por encima de todo lo anterior. Y donde dice «Recursos humanos», el sistema acepta también a quien tenga escritura sobre Nómina, aunque no tenga ese rol; la pantalla, en cambio, enseña los botones solo al rol, así que esa persona no los ve.

Las dos filas en negrita son el corazón del módulo. **Quien calcula la nómina no la aprueba**: recursos humanos calcula y la gerencia general aprueba, y ninguno de los dos puede hacer el paso del otro. Es lo que impide que una sola persona abra un período, se lo apruebe y saque el dinero.

Si se intenta un paso que no le toca, el sistema responde con el rol que sí puede hacerlo: «Esta acción la realiza: Gerente general. Su usuario no tiene ese rol.» No es una falla: es la respuesta correcta.

### 11.2 El ciclo de una nómina

Esta sección es el módulo entero. Si solo lee una parte del capítulo, que sea esta.

Los tres primeros pasos están en **Nómina › Nómina del período**, que tiene tres pestañas numeradas en el orden en que se hacen: **1 · Novedades**, **2 · Procesar** y **3 · Recibos**.

1. **Abrir período** — recursos humanos, en **2 · Procesar**. Se elige el tipo (**Semanal — 7 días**, **Quincenal — 15 días**, **Mensual — 30 días** o **Especial — días del calendario**), las fechas **Desde** y **Hasta** y, si se quiere, una **Descripción**. El período nace en borrador. *Se deshace:* sí, anulándolo.
2. **Cargar novedades** — recursos humanos, en **1 · Novedades**. Faltas, horas extra, bonos y descuentos. *Se deshace:* sí, se corrigen y se vuelven a guardar mientras el período esté en borrador o calculado.
3. **Calcular** — recursos humanos, desde la tarjeta del período. Genera los recibos y el período pasa a calculado. *Se deshace:* sí. Recalcular borra los recibos anteriores y los rehace enteros; no acumula ni deja nada a medias.
4. **Ver recibos** — cualquiera que vea el módulo, en **3 · Recibos**. Es el paso de revisión. No cambia nada.
5. **Aprobar la nómina** — **solo gerencia general**. El período pasa a aprobado y a recursos humanos le llega el aviso. *Se deshace:* sí. La gerencia puede **Devolver a calculada**, con un motivo, o recursos humanos puede anular el período.
6. **Pagar** — **recursos humanos o gerencia general**. Se elige de qué cuenta sale el dinero y se pulsa **Confirmar el pago**: queda una línea en el libro de tesorería. *Se deshace:* **no. Nunca. Por nadie.**

Los estados que se ven en la etiqueta de cada período, y la frase que el sistema pone debajo para decir qué toca ahora:

| Etiqueta | Qué toca hacer, según la propia pantalla |
| --- | --- |
| **Borrador · cargar novedades** | **Cargue las novedades del período —horas extra, faltas, bonos— y calcule.** |
| **Calculada · por aprobar** | **Revise los recibos. Al aprobar, la nómina queda lista para que tesorería pague.** |
| **Aprobada · por pagar** | **Se paga desde una cuenta y el saldo baja. Si la cuenta no tiene saldo registrado, sale igual y tesorería recibe el aviso.** |
| **Pagada** | **Cerrada. Los recibos quedan como comprobante.** |
| **Anulada** | El motivo que se escribió al anularla |

Aunque dos de esas frases nombran a tesorería, el pago lo registra recursos humanos o la gerencia general.

**Anular** es la marcha atrás del módulo, y solo funciona antes de pagar: se puede anular un período en borrador, calculado o aprobado, siempre escribiendo por qué, con al menos diez letras. El período no desaparece: queda a la vista con su motivo, porque una nómina que se deshace sin explicación es una nómina que nadie puede defender después.

Una nómina **pagada** no se anula, no se recalcula y su salida de dinero no se reversa. La única corrección posible es la que el propio sistema indica: **corregir la diferencia en el período siguiente**, como bono o como descuento.

### 11.3 Personal

**Nómina › Personal**

El registro de quién trabaja en la empresa: desde cuándo y cuánto gana. De la fecha de ingreso salen la antigüedad, el bono vacacional y las prestaciones, y la ficha de cada quien lleva su foto, su carnet y su constancia de trabajo.

Tiene tres pestañas: **Personal**, **Tabulador de cargos** (11.5) y **Carnets** (al final de este apartado).

#### Qué se ve

Arriba hay cinco botones. Para todos: **Informe**, el listado del personal en PDF, y **Planilla de ingreso**, la hoja en blanco para la entrevista. Solo para recursos humanos: **Pago bancario**, **Cargar por planilla** y **Nuevo trabajador**.

Debajo, el campo **Buscar** —por **Nombre, cédula, cargo o ficha**— y seis desplegables para filtrar: **Género**, **Estado civil**, **Carga familiar**, **Dependientes**, **Salud** y **Contratación** (nómina ordinaria o eventual). Con algún filtro puesto aparece **Limpiar filtros**, y debajo se lee por qué se está filtrando y cuántos se ven de cuántos. La casilla **Incluir a los desincorporados** viene **desmarcada**: la lista trae solo a quien está activo.

Si todavía no hay nadie cargado: **Sin personal registrado**, con **Sin trabajadores no se puede calcular una nómina.** y, para recursos humanos, **Cargar el primero**.

| Columna | Qué muestra |
| --- | --- |
| **Trabajador** | Apellidos y nombres, como enlace a su ficha. Si la persona ya no está, va la etiqueta **Desincorporado** y debajo, en pequeño, el motivo. Luego la cédula y el número de ficha y, si tiene almacenes o máquinas a su cargo, cuántos |
| **Cargo** | El cargo y, debajo, el departamento |
| **Ingreso** | La fecha de ingreso y, debajo, la antigüedad, o **hasta** la fecha de egreso. Si la fecha de ingreso no está confirmada, en su lugar sale **Por confirmar** |
| **Salario** | El monto con su símbolo y, debajo, la base y la frecuencia |

En cada fila hay un botón **Ficha** para todos, y para recursos humanos además el lápiz para editar y **Desincorporar** (solo si la persona está activa). Quien no tiene ese rol ve en su lugar la etiqueta **Activo**.

#### Cargar un trabajador

**Nuevo trabajador** abre un formulario en tres pasos. Bajo el título se advierte: **El número de ficha lo asigna el sistema al guardar: cuatro dígitos, correlativo.** Se avanza con **Seguir** y se vuelve con **Atrás**; el último paso cierra con **Crear ficha** —o **Guardar cambios**, al editar—.

Paso 1, **Datos personales** — **Lo que va en el carnet y a quién avisar si pasa algo.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Cédula** | Sí | Empieza en **V-**, con el ejemplo **V-12.345.678** |
| **RIF** | No | **Con su dígito verificador: V-12.345.678-9.** |
| **Nombres** y **Apellidos** | Sí | Sin ellos no se puede **Seguir**: **Faltan los nombres y los apellidos.** |
| **Fecha de nacimiento** | No | |
| **Género** y **Estado civil** | No | Empiezan en **Sin indicar** |
| **Nacionalidad** | No | Empieza en **VENEZOLANA** |
| **Grupo sanguíneo** | No | **Va en el carnet. En una emergencia es lo primero que se busca.** |
| **Teléfono** | No | Con el ejemplo **0412-5551234** |
| **Contacto de emergencia** y **Teléfono de emergencia** | No | |
| **Dirección** | No | |

Paso 2, **Datos laborales** — **De la fecha de ingreso salen la antigüedad, el bono vacacional y la liquidación.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Cargo del tabulador** | No | Empieza en **Fuera del tabulador**. Al elegir un nivel, la ficha toma su sueldo al guardar. Sin nivel, el sueldo se escribe a mano y no sube cuando suba el tabulador |
| **Cargo** | Sí | Con nivel del tabulador se bloquea: **Lo pone el tabulador.** Si el cargo no coincide con el del nivel, la pantalla lo dice y ofrece **Ponerlo como el tabulador** |
| **Departamento o frente** | No | |
| **Fecha de ingreso** | Sí | **De aquí salen la antigüedad y las prestaciones.** Sin ella y sin cargo no se puede **Seguir**: **Faltan el cargo y la fecha de ingreso.** |
| **Jornada** | — | **Diurna — 8 h**, **Nocturna — 7 h** o **Mixta — 7,5 h**. **Decide el valor de la hora y el tope de horas extra.** |
| **Días de utilidades al año** | No | Vacío, la nómina usa el mínimo cargado en **Parámetros de nómina** |
| **Formación y experiencia** | No | **Grado de instrucción**, **Última empresa donde trabajó**, **Cargo desempeñado**, **Tiempo en el cargo** y **Motivo de retiro** |

Paso 3, **Remuneración** — **Lo último. Al guardar, la ficha queda creada.**

| Campo | Detalle |
| --- | --- |
| **Salario estipulado** | **Por mes**, **Por día** o **Por hora** |
| **Monto** | **Es lo que recibe, todo incluido: de aquí salen el beneficio de alimentación y las retenciones de ley. Los bonos y las penalizaciones se cargan aparte, en cada período.** Con nivel del tabulador, la ayuda añade que cambiarlo deja la ficha desfasada hasta que alguien sincronice o corrija el nivel |
| **Moneda** | |
| **Frecuencia de pago** | **Semanal**, **Quincenal** o **Mensual** |
| **Forma de pago** | De los métodos de pago del sistema |
| **Banco**, **Número de cuenta** y **Tipo de cuenta** | Con transferencia. El banco es una lista cerrada, con el código delante: **0102 · BANCO DE VENEZUELA** |
| **Banco** y **Teléfono del pago móvil** | Con pago móvil |
| **Nota** | |

Cuando una ficha viene de la carga del libro de nómina y su fecha de ingreso nadie la ha revisado, el campo lo dice: **Esta fecha vino de la carga del libro de nómina y nadie la ha revisado. Corríjala: de aquí salen la antigüedad, el bono vacacional y la liquidación.** Mientras eso siga así, en la lista sale **Por confirmar** y no se le puede emitir una constancia de trabajo.

**Cargar por planilla** da de alta a toda la gente de una vez, o corrige las fichas que ya están. Es el mismo mecanismo que el del catálogo de artículos (7.10), con su plantilla de Excel y su vista previa antes de escribir nada; la columna que identifica a cada persona es la cédula.

#### Quién tiene cuenta en el sistema

En la columna del trabajador, junto al nombre, **a quien tiene cuenta le sale un iconito gris de persona**. Al pasar el ratón dice **Entra al sistema como** seguido de su usuario.

**A quien no tiene cuenta no le sale nada**, y es a propósito: de la plantilla, solo unos pocos entran al sistema. Marcar a la mayoría con un «no tiene» llenaría la lista de ruido. Es el espejo de lo que hace la lista de usuarios en Configuración (13.1).

#### Desincorporar a un trabajador

1. Pulse **Desincorporar** en su fila.
2. Escriba el **Último día trabajado**.
3. Escriba el **Motivo**. La ayuda dice: **De él dependen las prestaciones que le tocan. Si la ficha se cargó por error o está duplicada, escríbalo tal cual: es la forma de sacarla de la lista sin borrar nada.**
4. Pulse **Desincorporar**. El botón se enciende con la fecha y al menos cuatro letras de motivo.

La ventana lo resume: **Deja de entrar en las nóminas siguientes y queda marcado en la lista. Su historial se conserva entero: no se borra nada.** Y algo que la ventana no dice: **desincorporar no le cierra la entrada al sistema.** Si la persona tenía usuario, se inactiva aparte, en **Configuración › Usuarios y roles** (13.1); la tarjeta **Cuenta del sistema** de su ficha dice cuál era (11.4).

**Desincorporar aquí no le calcula la liquidación, y además cierra la puerta para calcularla.** La liquidación se hace en **Nómina › Prestaciones y parámetros › Prestaciones sociales** (11.10), y esa pantalla solo deja liquidar a quien está activo. Si se desincorpora primero, la persona queda con su saldo de prestaciones a la vista y sin forma de cerrarle la cuenta. El sistema no avisa de esto.

Por eso, **cuando alguien se va, el orden es liquidarlo primero en Prestaciones sociales**: el botón que paga la liquidación desincorpora a la persona por su cuenta, con la fecha y el motivo. **Desincorporar** aquí queda para cuando no hay nada que liquidar.

#### Reincorporar a un trabajador

En la ficha de quien está desincorporado, junto a **Editar datos**, aparece **Reincorporar**.

1. Pulse **Reincorporar**.
2. Escriba el **Motivo** —«vuelve a trabajar», «egreso cargado por error»—. La ayuda dice: **Queda en la auditoría.**
3. Pulse **Reincorporar**. El botón se enciende con al menos cuatro letras de motivo.

La ventana lo resume: **Vuelve a entrar en las nóminas siguientes. La antigüedad sigue contando desde su ingreso de siempre.** Deshace exactamente lo que escribió **Desincorporar** —el estado, el último día trabajado y el motivo del egreso vuelven a quedar en blanco— y nada más: no inventa un ingreso nuevo, no toca ningún recibo ya emitido —cada uno ya dice si esa persona estaba de baja el mes en que se calculó, y eso no cambia— y, si tenía usuario, tampoco se lo reactiva: eso sigue haciéndose aparte, en **Configuración › Usuarios y roles** (13.1).

#### Las fichas no se borran

**No existe forma de borrar una ficha de personal.** «Nunca cobró por el sistema» no significa «nunca trabajó aquí»: puede que su nómina no se haya procesado todavía, que se le pagara por fuera, o que la ficha se cargara ayer.

**Una ficha cargada por error también se desincorpora.** Se escribe el motivo tal cual —«cargada por error», «duplicada de la ficha 0012»— y desaparece de la lista de activos, que es todo lo que se quería. La diferencia con un borrado es que dentro de un año se puede leer qué pasó. Si algo intenta borrar una ficha, el sistema responde: «Las fichas de personal ya no se borran: se desincorporan. Use "Desincorporar" con la fecha y el motivo —"cargada por error" también es un motivo—, y … deja de salir entre los activos sin que se pierda lo que decía su ficha.»

#### El informe de personal

**Informe** saca un PDF con quién trabaja aquí: ficha, nombre, cédula, cargo, departamento y desde cuándo. Sin montos ni datos personales.

Que no lleve sueldos no es un olvido. Un listado de quién trabaja aquí se enseña, se pega en una pared, se le manda a un inspector; los sueldos no. Por eso hay dos papeles: este y el del cierre de nómina (11.8), que sí los lleva.

**Directorio con fotos**, solo para el administrador, saca el mismo tipo de lista pero con la foto de cada quien al lado de lo básico —ficha, cédula, cargo, departamento y desde cuándo—. Las fotos se bajan del almacén una por una mientras se arma el PDF, y el botón lo dice: **Cargando fotos… 8/22**. A quien no tiene foto cargada le sale el recuadro vacío con **Sin foto**: no se inventa una cara. Los dos papeles toman la misma gente que esté filtrada en pantalla en ese momento.

**El papel sigue a la pantalla.** Lleva lo que la lista enseña: si **Buscar** dice «mantenimiento», sale el informe de mantenimiento; y los desincorporados salen, en su propio apartado con su fecha de salida y su motivo, solo si **Incluir a los desincorporados** está marcada. Arriba, en **Alcance**, el papel dice qué filtro se aplicó, cuántos hay en nómina y cuántos desincorporados.

Se abre en el visor antes de guardarse, como todos los papeles del sistema. **Para una sola persona**, el botón está en su ficha (11.4).

#### La planilla de ingreso y el pago bancario

**Planilla de ingreso** saca la hoja que se llena a mano durante la entrevista: **Sale en blanco, para llenarla a mano durante la entrevista.** Antes pregunta si lleva un recuadro para la **huella del pulgar** al lado de las firmas —**Sin huella** o **Con huella**—, y junto a ella sale la hoja de documentos que se le piden al aspirante. Esa lista se cambia ahí mismo, en **Documentos requeridos**, con la casilla de editar los parámetros de nómina.

**Pago bancario**, para recursos humanos, saca un PDF con los datos bancarios y el monto de cada trabajador del período que esté calculado o aprobado: es lo que se lleva al banco.

#### La pestaña Carnets

**Nómina › Personal › Carnets**

Responde a una sola pregunta: **quién tiene carnet emitido y quién no**. Emitir el carnet de veintidós trabajadores desde la ficha de cada uno son veintidós visitas a veintidós pantallas; aquí se hace de una vez.

| Tarjeta | Qué trae |
| --- | --- |
| **N sin carnet** | Los que faltan, con su ficha y su cargo, y **· sin foto cargada** si no la tienen. Arriba, el botón **Emitir los N**. Si no falta nadie: **Sin carnets pendientes** |
| **N no se pudieron emitir** | Solo si alguno falló, con el mensaje de cada uno. Se reintentan pulsando otra vez, o desde su ficha |
| **N con carnet** | Los que ya lo tienen, con su código y la fecha en que se emitió |

**Emitir los N va de uno en uno, aunque el botón sea uno solo, y se ve avanzar.** Cada carnet lleva la foto de esa persona, recortada con su propio encuadre, y eso ocurre en el navegador. **No cierre la pestaña a media faena**; si se corta, los que ya salieron quedan emitidos y los demás siguen en la lista. A quien no tiene foto se le emite igual, sin ella.

**Aquí solo se emiten los que faltan.** El pie lo dice: **Aquí solo se emiten los que faltan. Reemitir a alguien que ya tiene anula su carnet actual, y eso se hace en su ficha, diciendo por qué.** Un botón de «reemitir a todos» convertiría en un clic el anular veintidós plásticos que están en veintidós bolsillos.

**Quién puede emitir:** quien tenga escritura sobre Nómina. La pantalla enseña el botón a recursos humanos, a la administración y a la gerencia general; si la gerencia no tiene escritura sobre Nómina, cada carnet le falla.

**La pestaña solo cuenta al personal activo.** A quien se desincorporó no se le emite carnet y no aparece en ninguna de las listas.

### 11.4 La ficha del trabajador

**No está en el menú.** Se llega pulsando el nombre de la persona en la lista de **Personal**, o desde la tabla de fichas desfasadas del tabulador.

Es la pantalla donde se ve de un vistazo todo lo de una persona y **desde donde salen sus documentos**.

#### Qué se ve

Arriba, el nombre completo y, debajo, el número de ficha, el cargo y el departamento. A la derecha, la etiqueta **Activo** o **Desincorporado** —la misma que en la lista—, **Eventual** si lo es y, solo para recursos humanos, el botón **Editar datos**, que abre el formulario de Personal con esa persona cargada.

A la izquierda, **la foto**. El recuadro tiene la proporción del carnet y, si no hay foto, dice **Sin foto**. Recursos humanos la carga así:

1. Pulse **Cargar foto** —o **Cambiar foto**, si ya hay una—.
2. Mueva la barra de acercamiento y arrastre la foto. La ayuda lo explica: **Arrastre para centrar la cara sobre la línea.** Hay una guía punteada que marca dónde debe quedar.
3. Pulse **Guardar el encuadre**.

Para quitarla, **Quitar**. La foto tiene que ser JPG, PNG o WEBP; si pesa demasiado, el sistema responde **El archivo supera el tamaño admitido. Redúzcalo.**

A la derecha están los datos, agrupados y **de solo lectura**. Son los mismos que salen impresos en la ficha, escritos una sola vez a propósito, para que la pantalla y el papel no puedan decir cosas distintas.

| Bloque | Qué trae |
| --- | --- |
| **Identificación** | **Cédula**, **RIF**, **Fecha de nacimiento**, **Edad**, **Grupo sanguíneo**, **Género**, **Nacionalidad**, **Estado civil** |
| **Contacto** | **Teléfono**, **Contacto de emergencia**, **Dirección** |
| **Datos laborales** | **Cargo**, **Departamento**, **Fecha de ingreso**, **Antigüedad**, **Jornada**, **Utilidades** |
| **Remuneración** | **Salario**, **Frecuencia**, **Forma de pago**, **Cuenta** |
| **Egreso** | Solo si se desincorporó: **Último día trabajado** y **Motivo** |
| **Formación y experiencia** | Solo si consta algo: grado de instrucción, última empresa, cargo, tiempo y motivo de retiro |
| **Observaciones** | Solo si la ficha tiene una nota |

Lo que no tiene dato sale con un guion. Para cambiar cualquiera de estos datos hay que ir a **Editar datos**: aquí no se escribe.

Debajo de los datos van, en este orden, la firma, el carnet, los documentos, la cuenta del sistema, los papeles y el resto de tarjetas de la persona. Casi todas las escribe recursos humanos; los demás las leen.

#### Su firma

**Su firma** la guarda recursos humanos, no el trabajador: el obrero no entra al sistema, así que se carga con él delante. **Sale impresa en sus recibos de pago y en lo que se le entregue firmado.**

Se traza en pantalla, se escribe o se carga una foto de la que firmó en papel. Recursos humanos tiene además un interruptor, **En uso** o **Sin usar**: apagada, la firma sigue guardada pero los papeles salen con la raya en blanco. Es lo que permite tenerla apagada mientras se aclara algo, sin borrarla.

**Sirve para el recibo de pago.** Cuando el trabajador tiene firma guardada y en uso, **el recibo sale con ella estampada** sobre la raya de la izquierda (11.8).

#### El carnet

**El carnet es un documento que se emite, no una imagen que se baja.** El motivo es el QR: cada carnet lleva impreso en el reverso un código propio, distinto para cada persona, y ese código es el que abre la página que dice si el carnet sigue valiendo. Un código que no se ha emitido no verifica nada, y un reverso repetido haría que todos los carnets apuntaran a la misma persona al escanearlos.

**Solo hay un carnet vigente por persona.** Emitir uno nuevo anula el anterior, y por eso hace falta decir por qué.

**Quién puede emitir desde aquí:** recursos humanos y la administración. El resto ve la tarjeta y puede imprimir, pero no emitir. El sistema, por su parte, deja emitir a quien tenga escritura sobre Nómina.

##### Cuando todavía no tiene carnet

La tarjeta lo dice —**Sin emitir**— y explica lo que va a pasar: **Todavía no tiene carnet. Al emitirlo sale su PDF listo para la imprenta: dos páginas de 54 × 86 mm a 300 dpi, con el QR de verificación en el reverso.**

Se pulsa **Emitir el carnet**, se confirma, y el PDF se abre solo.

**Sin foto también se emite**, y conviene saberlo porque el botón no avisa: el carnet sale sin cara y **la página del QR no puede comparar a nadie**, que es para lo único que la foto está ahí. Cargue la foto antes.

**A quien ya no trabaja aquí no se le emite carnet.** La tarjeta lo dice: **Esta persona ya no trabaja en la empresa, así que no se le emite carnet. Si tenía uno, escanea como no válido.**

##### Cuando ya lo tiene

| Qué | Para qué sirve |
| --- | --- |
| **Código impreso bajo el QR** | El mismo que sale escrito en el plástico, en grupos de seis. Sirve para teclearlo a mano cuando el QR está rayado y no lee |
| **Adónde lleva el QR** | La dirección completa. **Copiar la dirección** la deja en el portapapeles |
| **Emitido el** | Fecha y hora |
| **Imprimir el carnet** | Vuelve a sacar el mismo PDF. **Esto no emite nada ni anula nada** |

**Imprimir es lo que se viene a hacer aquí casi siempre.** No hay ningún límite ni ningún registro por imprimir de nuevo; el código sigue siendo el mismo y el carnet que ya está en el bolsillo sigue valiendo.

##### Volver a emitir, y anular

Debajo hay dos botones, y solo los ve quien puede emitir:

- **Se perdió: anular y emitir otro** — emite uno nuevo con otro código. **El anterior queda anulado**, y si alguien lo encuentra y lo escanea, la página dirá que no vale. Hay que imprimir el nuevo: el código va dentro del QR y el plástico viejo no lo tiene.
- **Anular sin reemitir** — deja a la persona sin carnet vigente. Para cuando se desincorpora.

Las dos piden un **Motivo**. El de anular es obligatorio; el de reemitir, opcional. **Lo que se escriba ahí no sale publicado**: queda escrito para el día que alguien aparezca con ese carnet, y la página del QR no lo enseña.

Si hay carnets anulados, la tarjeta lista los últimos con su código, su fecha y su motivo. Sirve para cuando alguien aparece con un carnet que escanea como no válido y hay que responder de dónde salió.

Al pie de la tarjeta: **¿Hace falta una cara suelta para retocarla? el frente · el reverso, en PNG.** Son un apaño de taller, y nada más. **El carnet que se manda a la imprenta es el PDF**, que ya trae las dos páginas al tamaño y a la resolución que pide.

##### La página que abre el QR

Conviene saber qué enseña, porque quien la abre no es alguien de la empresa: es **un vigilante en un portón o un fiscal en la carretera**, con un teléfono en la mano y sin cuenta en el sistema. Está hecha para leerse en un teléfono, a pleno sol, en menos de tres segundos.

Lo primero y más grande es un sello con una sola palabra:

| Sello | Qué significa |
| --- | --- |
| **Vigente** | El carnet vale. La persona trabaja aquí |
| **Rechazado** | No vale. Debajo dice por qué: **Ya no trabaja aquí**, **Carnet anulado** o **Código desconocido** |
| **Sin señal** | No se pudo comprobar. Hay que volver a intentarlo |

**La foto va dentro del sello**, del mismo color, para que no se pueda leer «Vigente» y mirar una cara que no corresponde sin darse cuenta de que son dos cosas distintas. Si el carnet se emitió sin foto, lo dice: **Este carnet se emitió sin foto. Pida la cédula.**

Debajo, los datos: el nombre, el número de ficha, el cargo, la cédula, el departamento, **Trabaja aquí desde** y la edad; y el bloque **En caso de emergencia**, con el grupo sanguíneo, **Llamar a**, **Su propio teléfono** y la dirección. Al final, el código, que **debe coincidir con el impreso debajo del QR.** **Los teléfonos son enlaces**: se pulsan y el teléfono llama. Si alguien se accidenta en la carretera, quien encuentre el carnet no tiene que copiar un número a mano.

**A quien ya no trabaja aquí, la página no le publica más que lo justo**: ni departamento, ni antigüedad, ni edad, ni el bloque de emergencia. Lo dice: **No se publican más datos de quien ya no trabaja aquí.**

**Lo que nunca enseña:** el sueldo, la cuenta bancaria, las incidencias, y el motivo por el que se anuló un carnet anterior.

Si el QR está rayado y no lee, la dirección **/v** sin código abre la misma página con un campo para teclearlo. Acepta el código con espacios o sin ellos, y corrige las confusiones de siempre —una **O** por un **cero**, una **I** o una **L** por un **uno**—.

#### Los documentos

En la tarjeta de los documentos hay tres botones: **Ficha completa (PDF)**, **Constancia de trabajo** e **Informe de personal**.

**Los tres se abren primero en el visor**, con **Cerrar** y **Descargar** abajo, y nada se guarda hasta que se pulse **Descargar**. La ficha trae todos los datos en A4. La constancia es la carta que se entrega a un banco o a quien la pida, y el visor avisa: **La firma va a mano.** El informe es el resumen sin datos personales ni montos: la misma hoja que sale de la lista de personal (11.3), con una fila.

##### Emitir una constancia de trabajo

1. Pulse **Constancia de trabajo**.
2. Lea el párrafo que anticipa lo que dirá la carta: desde cuándo trabaja aquí y con qué cargo.
3. Decida si deja marcada la casilla **Incluir el sueldo**. Viene marcada, y debajo el sistema explica el criterio: **El banco lo exige; un arrendador no tiene por qué verlo.**
4. Pulse **Emitir**, revísela en el visor y pulse **Descargar**.

**No se puede emitir una constancia si la fecha de ingreso está sin confirmar.** El botón **Emitir** queda apagado y en su lugar aparece: **Falta confirmar la fecha de ingreso. La constancia declara desde cuándo trabaja aquí y sale firmada por la empresa: no se puede emitir con una fecha que nadie ha revisado.** Un aviso que se puede saltar con un clic se salta, y una constancia con una fecha inventada la firma la empresa. La fecha se corrige con **Editar datos**.

Si nadie ha cargado quién firma por recursos humanos, la ventana lo dice y la carta sale con el cargo y el renglón en blanco para firmar a mano. Eso se arregla en **Parámetros de nómina** (11.9).

##### Dos constancias, no una

**A quien ya no trabaja aquí, el botón pregunta primero qué papel se quiere.** Aparece el desplegable **Tipo** con dos opciones:

- **Constancia de trabajo** — **Acredita que trabajó aquí. Para un empleo nuevo, un banco.**
- **Constancia de cese de actividades laborales** — **Acredita que la relación laboral terminó. Para trámites.**

No son el mismo papel con otro título: se piden para cosas distintas, y de una misma persona se pueden querer las dos. A quien sigue activo no se le pregunta: no se le puede certificar un cese. La de cese añade una frase —«La relación laboral culminó en la fecha antes señalada»— y cierra diciendo para qué sirve: «para los fines legales que estime convenientes».

##### El motivo de la salida no se imprime salvo que se pida

Si la ficha tiene motivo de salida, aparece la casilla **Decir el motivo de la salida**, **y viene apagada**.

Está apagada a propósito. Este papel se lo lleva la persona, y «despido justificado» escrito en algo que va a enseñar en su próxima entrevista le hace un daño que la empresa no necesita hacerle. **La fecha de salida ya acredita el cese**, que es lo que se pide.

La casilla dice lo que va a pasar antes de que pase. Marcada: **Dirá «por despido justificado». Piénselo: el papel se lo lleva la persona.** Sin marcar: **La carta dirá cuándo terminó, no por qué.** Queda disponible para cuando de verdad haga falta —un trámite que lo exija—, y entonces es una decisión de quien firma, tomada a sabiendas.

Las constancias salen con la misma cabecera que la orden de compra, el recibo y la factura: la razón social, el RIF y **el domicilio fiscal completo**, tal como estén cargados en **Configuración › Datos de la empresa** (13.2). Lo que falte ahí, falta en el papel.

#### Cuenta del sistema

La tarjeta **Cuenta del sistema** dice **con qué usuario entra esta persona y qué puede hacer dentro**: el **Usuario**, cuándo se creó la cuenta y sus roles. Si la cuenta está desactivada, lo avisa.

**A quien no tiene cuenta no le sale la tarjeta.** Solo la ve, con **Atar una cuenta**, quien tiene la casilla de vincular cuentas, que es también quien la cambia o la desata. Atar no da ni quita permisos: **deja dicho que el trabajador de esta ficha y ese usuario del sistema son la misma persona**, y una cuenta es de una sola persona.

Es lo que hay que mirar **cuando alguien se va**: saber qué cuenta era suya es lo que evita que se quede abierta.

#### Los papeles que se adjuntan

La ficha guarda los papeles de la persona —la cédula, el RIF, el currículum y los que hagan falta— en la tarjeta **Papeles**, que se los agrega con **Agregar papel**. De cada uno se dice el **Tipo de documento**, un **Nombre**, el **Archivo** —PDF o foto, hasta 50 MB—, y si hace falta, **Emitido el**, **Vence el** y una **Nota**. Cada papel se abre con **Ver**.

**Falta la cédula** y **Falta el RIF** se avisan arriba de la lista. Son los dos que se piden para todo; que falte el currículum no detiene ningún trámite, así que no se convierte en un aviso que se aprende a ignorar.

**Lo que caduca se ve venir.** Cualquier papel con fecha de vencimiento lo dice cuando le quedan sesenta días o menos, y también si ya venció.

<p class="regla"><strong>Los archivos no tienen dirección pública.</strong> Se guardan en el mismo depósito privado que las fotos del personal, y el enlace para mirarlos <strong>caduca a los diez minutos</strong>. La cédula de un trabajador no puede quedar colgada de una dirección que se reenvía por WhatsApp.</p>

**Quitar un papel borra el archivo y no se recupera.** La fila se puede volver a subir; el escaneo, no. Por eso se pregunta antes.

**Quién puede.** Verlos, quien pueda ver el personal. Agregarlos y quitarlos, recursos humanos.

#### El RIF

**Es un campo aparte de la cédula, y opcional.** Se escribe en el formulario del trabajador, con su dígito verificador: **V-12.345.678-9**.

**El sistema no lo deduce de la cédula**, aunque en la mayoría de los casos sea la misma cifra con un dígito detrás. Ese dígito se calcula con una fórmula, quien tiene firma personal lleva **J** en vez de **V**, y un RIF que el sistema se invente termina impreso en una constancia que lee un banco. Se pide; no se adivina.

#### Las demás tarjetas

| Tarjeta | Qué guarda |
| --- | --- |
| **Condición de contratación** | El interruptor **Eventual**. **Quien es eventual no entra en las nóminas que corren solas. Se le paga abriendo un período especial.** |
| **Carga familiar** | **Quién es de su familia y a quién mantiene. Solo quien esté marcado cuenta como dependiente.** De cada familiar, nombres, parentesco, fecha de nacimiento —de ahí sale la edad—, cédula y si **depende económicamente del trabajador** |
| **Salud** | **Alergias, patologías y discapacidades declaradas. Solo lo ve quien pueda ver el personal.** Cada condición con su clase, desde cuándo y su descripción |
| **Préstamos** | **Lo que se le prestó y lo que le queda por pagar. Se cobra por nómina, o lo paga él.** Ver abajo |
| **A su cargo** | **Los sitios y las máquinas que tiene a su cargo. Al irse, esto es lo que hay que entregar.** |
| **Dotación** | **Lo que necesita por su rol: casco, botas, uniforme, equipo.** |
| **Asignación** | **Lo que se le dio para una faena concreta y hay que recuperar.** |
| **Incidencias** | **Lo que le pasó: enfermedad, lesión en labores, ausencia, conflicto.** |

##### Los préstamos

**Prestar** abre la ventana del préstamo: el **Monto**, la **Moneda**, las **Cuotas** y el **Motivo**. **Las cuotas que se pacten son una intención, no un calendario: lo que manda es el saldo.** La tarjeta dice cuánto debe, o **No debe nada**, y cada préstamo está **Vigente**, **Saldado** o **Anulado**.

Se cobra de dos maneras, y las dos bajan el mismo saldo: **Cobrar por nómina** —**Se carga al período de nómina abierto y baja el saldo, en el mismo acto.**— o **Registró un pago**, cuando él trae el dinero por fuera. El **Recibo** del préstamo **se imprime y se firma: quien recibe el dinero reconoce la deuda y autoriza el descuento.** **Solo se anula lo que no se ha empezado a cobrar.**

##### Dotación y asignación

**La diferencia entre dotación y asignación no es si vuelve, es para qué se le dio.** Una laptop es dotación y vuelve; unas mascarillas son dotación y se gastan; un kit de llaves para montar una banda es asignación. Si el bien vuelve o no lo dice cada artículo en el catálogo, en su **Modo de entrega** (7.8), y eso es un eje aparte.

Las dos tarjetas tienen las mismas columnas —**Artículo**, **Cantidad**, **Fecha** y **Estado**— y el mismo botón **Entregar**, que ven almacén y recursos humanos. Lleva a la pantalla de entrega de Asignaciones (18.3) con la persona ya puesta. Desde la ficha no se entrega nada.

| Estado | Qué significa |
| --- | --- |
| **Entregado** | Se gastó al usarlo. No hay nada que devolver |
| **Asignada** | Lo tiene, y se le va a pedir de vuelta |
| **Devuelta** | Ya volvió |
| **Perdida** | No apareció |
| **Dañada** | Volvió rota o dejó de servir |
| **Repuesta** | Trajo otra en su lugar |

Cuando no hay nada, cada tarjeta lo dice: **Sin dotación entregada.** y **No tiene nada asignado.**

##### Anotar una incidencia

Esta sí se registra desde la ficha, con **Anotar una**, que ve recursos humanos. La ventana dice: **Lo que pasó, cuándo y por qué. Queda en su ficha y en la de quien haya participado.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Fecha** | Sí | Viene la de hoy. No admite días futuros |
| **Tipo** | Sí | Empieza en **Ausencia justificada** |
| **Lugar** | No | Se pasa solo a mayúsculas |
| **Momento** | Sí | Empieza en **Todo el día** |
| **Días de reposo** | Según el caso | Solo aparece en **Enfermedad**, **Lesión en labores**, **Accidente común** y las dos ausencias. **Obligatorio si duró varios días.** |
| **Quién más estuvo** | No | Casillas con el resto del personal activo. **Sin nadie marcado queda como individual.** |
| **Motivo** | Sí | Mínimo cinco letras. Lo que se escriba aquí es lo que se va a leer dentro de un año |

Los ocho tipos son **Conflicto**, **Enfermedad**, **Lesión en labores**, **Accidente común**, **Ausencia justificada**, **Ausencia injustificada**, **Llegada tarde** y **Otra**. Los cinco momentos: **En la mañana**, **En la tarde**, **En la noche**, **Todo el día** y **Varios días**.

**Ojo con «Varios días».** Si se elige con un tipo que no pide días de reposo —**Conflicto**, **Llegada tarde** u **Otra**—, la ventana deja pulsar **Anotar** y el sistema lo rechaza con el aviso genérico **La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.** Un hecho de varios días se anota con un tipo que admita días de reposo.

**Una incidencia con más de un implicado se anota una sola vez y sale en todas las fichas.** Al marcar a alguien en **Quién más estuvo**, la incidencia aparece también en su ficha, con **Anotada en la ficha de** y el nombre de la persona sobre la que se registró. Es lo que evita que un altercado entre dos se cuente como dos hechos distintos.

En la lista, cada incidencia se lee en una línea: la fecha, el tipo, el lugar, el momento, los días de reposo entre paréntesis si los hay, y quiénes estuvieron o **Individual**. Debajo, **Motivo:** con lo que se escribió. Si no hay ninguna, **Sin registros.**

**Ojo con la palabra «incidencia», que el sistema usa para dos cosas.** Aquí es *algo que le pasó a una persona*. En **Asignaciones › Incidencias** es *un bien perdido o dañado que sigue sin resolverse*. No se mezclan.

### 11.5 Tabulador de cargos

**Nómina › Personal › Tabulador de cargos**

La escala de sueldos de la empresa: cuánto gana cada cargo al mes. La pantalla lo resume: **Salario mensual de cada cargo. El quincenal se deriva de esa cifra y no se registra aparte.** Así las dos cifras no pueden desfasarse.

#### Qué se ve

Arriba, solo para recursos humanos, dos botones: **Sincronizar** y **Nuevo cargo**.

**Sincronizar está siempre visible**, tenga o no algo que hacer: un botón que solo aparece cuando hace falta no se puede encontrar cuando hace falta. Si hay fichas desfasadas, lleva pegada una etiqueta con cuántas son.

Debajo, también solo para recursos humanos, una de estas dos franjas:

- **Si hay fichas desfasadas**, la franja las lista una por una con las columnas **Trabajador**, **Cargo**, **Sueldo actual** y **Sueldo del tabulador**, y explica qué va a pasar: **Esto es lo que hará el botón Sincronizar de arriba: bajarles el sueldo y el nombre del cargo tal como están en la escala. Los recibos ya emitidos no cambian; una nómina en borrador sí tomará el sueldo nuevo cuando se vuelva a calcular.**
- **Si no hay ninguna**: **Todas las fichas coinciden con el tabulador. Al cambiar un sueldo, aquí se indica a quién afecta y de cuánto a cuánto.**

La escala tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Cargo** | El nombre y, debajo, cuántas personas activas hay en ese nivel, e **inactivo** si no está vigente |
| **Mensual** | Lo único que se guarda |
| **Quincenal** | Su mitad, calculada cada vez |

El pie lo vuelve a decir, porque es el punto de todo: **Solo se guarda el mensual. El quincenal es su mitad y se calcula cada vez.** Si la escala está vacía: **El tabulador está vacío**, con **Cargar el primer cargo**.

**El tabulador no lleva el beneficio de alimentación.** Es el mismo para toda la empresa, se carga una sola vez en **Parámetros de nómina** —con su fecha de vigencia y el decreto del que sale— y es de ahí de donde la nómina lo paga. Escrito también aquí, el día que cambiara el anuncio el tabulador seguiría enseñando el monto viejo.

#### Crear o editar un cargo

1. Pulse **Nuevo cargo**, o el lápiz de la fila que quiere cambiar.
2. Llene la ficha del nivel.
3. Pulse **Guardar**.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Cargo** | Sí, mínimo tres letras | **Es el nombre con el que las fichas se enganchan a este nivel.** |
| **Sueldo mensual** | Sí | |
| **Moneda** | — | Empieza en dólares |
| **Quincena** | — | **Está bloqueada.** Se calcula sola mientras se escribe el mensual: **La mitad del mensual. Se calcula sola.** |
| **Orden en la lista** | No | **Menor sale primero. El tabulador se lee como una escala, no en alfabético.** |
| **Vigente** | — | Viene marcada |
| **Nota** | No | |

Debajo, una banda gris recuerda dónde está lo que no se escribe aquí: **Aquí solo va el sueldo. El beneficio de alimentación es el mismo para todos y se carga una sola vez en Parámetros de nómina.**, con enlace a esa pantalla.

El nombre del cargo **se guarda en mayúsculas y sin tildes**, y no se puede repetir: «Vigilante» y «VIGILANTE» acabarían siendo dos niveles distintos y nadie sabría cuál es el bueno. Si se repite, la pantalla dice **Ya existe un registro con ese dato, y no puede haber dos.**

#### Bajar los sueldos a las fichas

1. Cambie el sueldo del cargo y guarde.
2. Vuelva a la franja de desfase y **lea la lista**: dice a quién le toca, cuánto tiene y a cuánto pasa. Verde si sube, rojo si baja.
3. Pulse **Sincronizar**.
4. Lea el resumen. Si cambió algo, sale cuántas fichas se actualizaron, con **Estas personas cobran distinto a partir de la próxima nómina que se calcule.** y el detalle de cada una. Si no, **No había nada que sincronizar** y **Las fichas ya coincidían con el tabulador.**
5. Pulse **Entendido**.

**Sincronizar solo toca a las personas activas de los niveles vigentes**, y les deja la base de su salario en «por mes».

#### Quitar un cargo

**Un cargo con fichas enganchadas no se puede quitar**, y eso incluye a las personas desincorporadas que estuvieron en él. La ventana avisa si hay gente activa: **Hay 2 personas en este nivel. No se puede quitar con personas dentro. Muévalas antes, o desmarque «Vigente» para que deje de ofrecerse sin perder a quien está dentro.** Pero el botón **Quitar** no se apaga, y la pantalla cuenta solo a los activos: un nivel donde solo quedan desincorporados dice que no hay nadie, y al quitarlo responde **Eso está en uso en otra parte del sistema: no se puede borrar ni cambiar mientras algo dependa de ello.**

La salida buena es **desmarcar Vigente**. El nivel deja de ofrecerse al crear fichas nuevas, y quien está dentro sigue enganchado. **Pero deja de subir**: un nivel que no está vigente no sale en la franja de desfase y **Sincronizar** no lo toca. Si a esas personas hay que subirles el sueldo, se pasan a un nivel vigente.

### 11.6 Novedades del período

**Nómina › Nómina del período › 1 · Novedades**

Es la única pantalla donde se teclea algo cada quincena: **Novedades del período: horas extra, faltas, bonos y descuentos. El resto lo calcula el sistema a partir del contrato.** También se llega desde **Cargar novedades**, en la tarjeta de un período, y entonces llega con el período ya elegido.

#### Qué se ve

Arriba, el selector **Período**, que empieza en **Seleccione el período** y no lista los anulados. Al lado, la etiqueta de estado. Sin período elegido: **Seleccione un período** y **Las novedades se cargan sobre el período que se va a pagar.**

Si el período ya no admite cambios, lo dice: **Este período está en «aprobada · por pagar» y ya no admite cambios. Lo que se ve es lo que se usó para calcular.** —con su estado—. No es una falla: los recibos ya están emitidos con esos números, y cambiarlos ahora dejaría el papel diciendo una cosa y el sistema otra.

La pantalla trae a **la gente del período**, por fechas: quien entró o salió a mitad de período también está, porque se le paga lo que trabajó.

#### Las faltas, día por día

La tarjeta **Días de la quincena** es un calendario: **Señale los días que no trabajó. Un clic: no vino y se le descuenta. Dos: justificada, no descuenta. Tres: se limpia.**

1. Elija a la persona en la lista de la izquierda. Al lado de cada nombre, si las tiene, sus faltas sin justificar y justificadas.
2. Pulse cada día que faltó: una vez para **No vino · se le descuenta**, dos para **Justificada · no se descuenta**, tres para dejarlo limpio.
3. Si hace falta, escriba **Por qué faltó** en el día marcado. Queda dicho quién lo marcó.

Arriba se ven tres cifras: **Facturados**, **Laborados** y **A pagar**, que tienen en cuenta a quien entró o salió a mitad de período. Los días en que la persona no trabajaba aquí no se pueden marcar.

#### Las horas y los recargos

La tabla **Horas y recargos** —**Horas extra, nocturnas y días trabajados de descanso o feriado. Se guarda por trabajador; lo que no se toca queda en cero.**— tiene estas columnas:

| Columna | Qué se carga |
| --- | --- |
| **Trabajador** | Apellidos, nombres y cargo; debajo, los bonos y descuentos ya cargados y el enlace **Bono o descuento** |
| **HE diurnas** | Horas extra diurnas |
| **HE nocturnas** | Horas extra nocturnas |
| **H. nocturnas** | Horas trabajadas en horario nocturno |
| **Feriados trab.** | Días feriados trabajados |
| **Descansos trab.** | Días de descanso trabajados |

Se escribe en la fila de quien tuvo algo y se pulsa **Guardar** al final de esa fila. **Se guarda fila por fila**: lo que no se toca queda en cero, así que no hace falta pasar por todo el mundo. Las casillas admiten decimales y no admiten números negativos.

**Con los recargos apagados en los conceptos de ley** (11.9), la tabla se titula **Bonos y descuentos** y no trae las columnas de horas: **Esta quincena no calcula recargos: las horas extra, nocturnas, feriados y descansos no se cargan, y lo que haya que pagar de más va como bono. Las faltas se marcan en el calendario.**

#### Las vacaciones del período

Con el bono vacacional encendido en los conceptos de ley, aparece la tarjeta **Vacaciones del período**: **Quién estuvo fuera. Los días ya los paga el salario; la casilla decide si además lleva el bono.** Se elige al **Trabajador**, se escriben los **Días** y se pulsa **Anotar**. La casilla **Pagar el bono vacacional** de cada fila añade el bono; después **hay que recalcular** para que el recibo lo recoja.

#### Cargar un bono o un descuento

1. Pulse **Bono o descuento** bajo el nombre de la persona. La ventana explica qué va aquí: **Lo que no sale del contrato ni de las horas: una prima, un bono en divisas, la cuota de un préstamo.**
2. Elija el **Concepto**. La lista la lleva la empresa y se edita en **Bonos y descuentos** (11.11). Cada opción dice si suma o resta.
3. Escriba el **Monto**. Sin monto, **Agregar** queda apagado.
4. Elija la **Moneda**.
5. **Método de pago**. Empieza en **Como el resto de la nómina**, que es lo normal. Si ese bono se paga por otra vía —en efectivo cuando la nómina va por transferencia, por ejemplo—, se elige aquí.
6. **Fecha del pago**. Vacía: **Vacío: se paga con la nómina.** Con fecha: **Diferido: se paga ese día, no con la nómina.**
7. Escriba la **Nota**: **Aparece en el recibo**.
8. Pulse **Agregar**.

**Un bono diferido no sale marcado en el recibo.** Al poner fecha, el recuadro lo avisa: **El bono sale en el recibo como cualquier otra asignación, sin marca de pendiente. El día queda aquí: es lo que se consulta para saber qué falta por sacar de caja.** Un papel impreso que dice «pendiente» lo sigue diciendo el año que viene, cuando ya se pagó.

La fecha diferida **no puede caer antes de que cierre el período**: «La fecha de pago del bono (…) es anterior al cierre del período (…).» Un bono que se paga antes que el sueldo no es diferido, es un error de tecleo.

**Los bonos se cargan mientras la nómina está en borrador o calculada, y no después.** El cálculo solo rehace períodos en borrador o calculados, así que un bono cargado más tarde no lo recogería ningún recibo. **Ojo: con la nómina aprobada, la pantalla sigue ofreciendo Bono o descuento y la papelera**, y hasta avisa de que lo que cambie ahí cambia lo que se paga. **No es así**: el sistema rechaza el bono —«El período está en "APROBADA" y ya no admite cambios.»— y la papelera no hace nada. Para tocar una nómina aprobada hay que devolverla primero a calculada (11.7).

**Cuidado con el concepto de anticipo de prestaciones, si la lista lo tiene.** Un anticipo de prestaciones se registra en **Prestaciones sociales** (11.10), y allí es donde baja el saldo de la persona y sale el dinero de la cuenta. Si además se carga aquí como descuento, se le descuenta dos veces. El sistema no avisa de esa duplicación, así que conviene decidir por cuál de las dos vías se hace y no mezclarlas.

Para quitar un bono, la papelera que tiene al lado. **Se borra al instante, sin pedir confirmación.**

Un monto en dólares se pasa a bolívares con la tasa del período, no con la del día en que se teclea.

### 11.7 Procesar nómina

**Nómina › Nómina del período › 2 · Procesar**

Es la pantalla donde vive el ciclo completo: **Períodos de nómina: apertura, cálculo, aprobación y pago, en ese orden. Cada paso registra quién lo ejecutó.**

Se ve una tarjeta por período, con su número —**NOM-2026-0001**, que se reinicia cada año—, sus fechas, su etiqueta de estado, la frase de qué toca hacer ahora y, cuando ya hay recibos, cuatro cifras: **Recibos**, **Asignaciones**, **Deducciones** y **Neto a pagar**. Si todavía no hay ninguno: **Sin períodos registrados**, **La nómina comienza con la apertura del período a pagar.** y **Abrir el primero**.

Los botones de cada tarjeta cambian según el estado y según el rol:

| Botón | Cuándo aparece | Quién lo ve |
| --- | --- | --- |
| **Cargar novedades** | Borrador o calculada | Recursos humanos |
| **Calcular** | Borrador o calculada | Recursos humanos |
| **Ver recibos** | Cuando ya hay recibos | Cualquiera |
| **Aprobar la nómina** | Calculada | Gerencia general |
| **Pagar** | Aprobada | Recursos humanos o gerencia general |
| **Devolver a calculada** | Aprobada | Gerencia general |
| **Anular** | Borrador, calculada o aprobada | Recursos humanos |

En un período anulado no sale ningún botón.

#### Abrir un período

1. Pulse **Abrir período**. Se abre **Abrir un período**.
2. Elija el **Tipo**: **Semanal — 7 días**, **Quincenal — 15 días**, **Mensual — 30 días** o **Especial — días del calendario**.
3. Escriba **Desde** y **Hasta**.
4. Escriba la **Descripción**, si quiere. Es el nombre con el que se lo va a reconocer después.
5. Pulse **Abrir**.

Lo que hay que saber antes de pulsar:

**El período trae los conceptos de ley que rijan el día que cierra.** No se eligen en esta ventana: los deciden los interruptores de **Parámetros de nómina** (11.9). Con las fechas puestas, la ventana lo dice —**Además de lo pactado, este período calculará: …**, o **Este período calculará solo lo pactado: el sueldo de la ficha, los bonos y descuentos, y las faltas.**— y añade: **Son los conceptos de ley que rigen el día que cierra; se cambian en Parámetros de nómina y se guardan al calcularlo.**

**Los días que se pagan no son los del calendario.** La ayuda del tipo lo explica: **Los días que se pagan no son los del calendario: el mes son 30, tenga 28 o 31.** Si las fechas abarcan otro número de días, la ventana avisa de que pagará igual: las fechas sirven para prorratear a quien entra o sale a mitad de período, y para que dos nóminas no se pisen.

**Dos períodos no pueden solaparse si son del mismo tipo, y un Especial no puede solaparse con ninguno**, porque dos nóminas sobre los mismos días pagarían dos veces.

**Cada período paga a quien cobra con su frecuencia.** Un período quincenal hace recibos a quien cobra quincenal; uno especial, a todos. Quien está marcado **Eventual** no entra en las nóminas ordinarias: se le paga abriendo un especial.

#### Calcular

Pulse **Calcular**. El sistema genera los recibos y el período pasa a calculado.

**Recalcular no acumula: borra los recibos del período y los vuelve a hacer enteros.** Se puede recalcular cuantas veces haga falta mientras el período esté en borrador o calculado: quien corrige una hora extra mal cargada no tiene que adivinar qué quedó a medias.

Si a alguien las faltas sin justificar le dejan cero días pagados o menos, **esa persona no genera recibo**, y la pantalla de recibos lo avisa.

Si falta algún parámetro, el sistema no calcula a medias: se detiene y dice cuál falta.

**Si los conceptos de ley cambiaron después de calcular**, la tarjeta lo dice —qué se encendió o se apagó— y pide **Vuelva a calcularla antes de aprobarla.** No se deja aprobar hasta recalcularla.

#### La tasa del período

La ventana de abrir dice **La tasa del BCV se congela al abrirlo.**: el período toma la tasa del día en que cierra, o la última publicada si ese día no ha llegado. Todo lo que se calcula usa esa tasa: los montos en dólares de las novedades y el equivalente en dólares de los recibos.

**Pero el pago se hace con la tasa del día en que sale el dinero.** Si la tasa del período ya no es la de hoy, la tarjeta avisa con las dos cifras y cuánto le descontaría o le sumaría a cada trabajador pagarla así, y ofrece **Poner la tasa y recalcular**: **Los recibos se rehacen con la tasa del día que elija. Si la nómina estaba aprobada, sigue aprobada.** Se elige la **Tasa del día** —**El día en que salió el dinero.**— y se pulsa **Recalcular**. Sin tasa registrada para ese día no se puede: hay que cargarla antes en **Sistema › Tasas de cambio** (5).

**El sistema no deja pagar con una tasa vieja.** Si se intenta, responde con las dos tasas y cuánto se le descuenta a cada trabajador, y pide actualizar la tasa del período, volver a calcular y a aprobar.

#### Aprobar la nómina

Lo hace **gerencia general** —y la administración, que pasa por encima de todo—. **Es de las pocas acciones que no tienen otra puerta**: aprobar una nómina no se delega por nivel de permiso. Solo se aprueba una nómina calculada, y solo si tiene recibos.

Al aprobar, a recursos humanos le llega el aviso **Nómina NOM-2026-0001 aprobada**, con cuántos recibos son, por cuánto, y que está lista para pagar.

**Devolver a calculada** es la marcha atrás de la aprobación, y también es de la gerencia: **Vuelve a admitir cambios y habrá que aprobarla otra vez. Los recibos y sus montos no se tocan.** Pide un **Motivo** de al menos diez letras, que **queda en la notificación y en la auditoría**, y quién la aprobó y cuándo dejan de constar. Para actualizar solo la tasa no hace falta devolverla: el refresco la deja aprobada.

#### Pagar

Lo hacen **recursos humanos y la gerencia general**.

1. Pulse **Pagar**. Se abre **Pagar la nómina** con su número, cuántos trabajadores y el neto.
2. Elija la **Cuenta** de la que sale el dinero. La lista muestra el saldo de cada una.
3. Escriba la **Referencia**, si la tiene.
4. Escriba la **Fecha del pago**. La ayuda dice **Vacío es hoy.** No se acepta una fecha futura ni una anterior al cierre del período: adelantar dinero es un anticipo, y lleva su propio registro.
5. Pulse **Confirmar el pago**.

La ayuda de la cuenta explica qué pasa si se paga desde una cuenta en divisas: **Los recibos están en bolívares. Desde una cuenta en divisas sale el equivalente a la tasa del período, la misma con la que se calculó.**

Al confirmar, queda una línea de egreso en el libro de tesorería con el concepto **Nómina NOM-2026-0001 — 12 trabajadores**, y les llega un aviso a la gerencia general, a recursos humanos y a compras.

**La nómina no espera al saldo.** Si la cuenta elegida no tiene fondos registrados —porque falta el saldo de apertura o un ingreso—, el pago sale igual: la cuenta queda en negativo y llega un segundo aviso que nombra la cuenta que quedó en negativo y la nómina que la dejó así, con las dos cifras y el camino para arreglarlo desde Bancos y cajas. El dinero a la gente —nómina, liquidación y anticipo de prestaciones— no se detiene por un saldo sin registrar.

**Antes de pulsar Confirmar el pago, lea 11.12.** Este botón es el punto de no retorno del módulo.

#### Anular

1. Pulse **Anular**. Se abre la ventana con el número del período: **El período queda a la vista con su motivo. Una nómina pagada no se puede anular.**
2. Escriba el **Motivo**: **La nómina es un documento con consecuencias legales.** El botón se enciende con diez letras.
3. Pulse **Anular**.

### 11.8 Recibos de pago

**Nómina › Nómina del período › 3 · Recibos**

Aquí no se registra nada: **esta pantalla solo se lee y se imprime.** La pantalla explica por qué el recibo importa tanto: **Recibos de pago de nómina. Son la prueba legal del pago: sin recibo, en un juicio se presume cierto lo que alegue el trabajador.**

#### Qué se ve

Arriba, el selector **Período**, que empieza en **Seleccione el período** y **solo lista los períodos que ya tienen recibos**. Sin período elegido: **Seleccione un período** y **Los recibos aparecen cuando la nómina está calculada.**

Si nadie ha cargado quién firma por la empresa, aparece un aviso: **Falta decir quién firma por la empresa. Los recibos saldrían con ese renglón en blanco.**, con **Ponerlo ahora**, que lleva a donde se arregla.

Sobre la lista, cuántos recibos hay —**cada uno con su copia, para firmar a mano**—, el interruptor **Equivalencia en dólares** y dos botones: **Informe del período** e **Imprimir todos**. El informe va primero porque es lo que se mira al cuadrar; los recibos se imprimen cuando ya se cuadró. Si alguien del período no tiene recibo porque no le quedaron días que pagar, la pantalla lo nombra y recuerda que se revisa en Novedades.

| Columna | Qué muestra |
| --- | --- |
| **Trabajador** | Apellidos y nombres; debajo, la cédula y el cargo |
| **Días** | Los días pagados |
| **Asignaciones** | El total en bolívares |
| **Deducciones** | El total en bolívares |
| **Neto** | En bolívares y, debajo, el equivalente en dólares |

**Pulse en cualquier parte de la fila** para abrir el detalle. El icono de la impresora, en cambio, saca el papel directamente.

#### El detalle de un recibo

Arriba, los salarios diarios: **Salario básico diario**, **Salario normal diario** y **Salario integral diario**. Debajo, cuatro bloques, cada línea con su equivalente en dólares:

| Bloque | Qué trae |
| --- | --- |
| **Lo que se gana** | Lo que suma |
| **Lo que se descuenta** | Lo que resta |
| **Aportes del patrono** | **No se le descuentan al trabajador: son costo de la empresa.** |
| **Se aparta para prestaciones** | **Se acumula a su favor. No sale de su pago.** |

Al final, el **Neto a cobrar**, con su equivalente en dólares, y cómo se le paga.

Los dos últimos bloques son los que más confusión generan cuando alguien lee su recibo por primera vez. **Ni los aportes del patrono ni lo que se aparta para prestaciones salen de su pago**, y por eso en el papel van con el título completo —**APORTES DEL PATRONO — NO SE LE DESCUENTAN** y **SE APARTA A SU FAVOR — NO SALE DE SU PAGO**— y sin subtotal, para que nadie los sume al descuento.

**Se aparta para prestaciones** dice lo que se apartó **en ese período**. Lo que la persona lleva acumulado en total, con sus intereses y sus adelantos, está en **Prestaciones sociales** (11.10).

**El detalle enseña solo lo que la quincena calculó.** Los bloques sin líneas no aparecen: sin seguro social, paro forzoso ni FAOV no hay **Aportes del patrono**, y sin prestaciones no hay **Se aparta para prestaciones**. El **Salario normal diario** sale si se calculó el seguro social, el paro forzoso, el FAOV o las prestaciones; el **Salario integral diario**, si se calculó el FAOV o las prestaciones. Si no se calculó ninguno de ellos ni el beneficio de alimentación aparte, queda una sola cifra: **Salario diario**. El papel sigue la misma regla.

#### A quien se va se le paga, y el recibo lo dice

Quien se va a mitad de quincena **cobra los días que trabajó**. El sistema los prorratea solo: si el período va del 16 al 31 y la persona salió el 26, le pagan los días que estuvo, no la quincena entera ni cero.

**Su recibo lo dice.** Bajo el nombre, el papel lleva el distintivo **Desincorporado el 26/08/2026**, y los días son los prorrateados. La fecha del recibo **se congela el día que se calcula**: un recibo es un documento y dice lo que era cierto cuando se emitió.

#### El informe del período

**Informe del período** saca el papel que se archiva y se enseña: quién cobró, cuántos días, asignaciones, deducciones y neto, con el total al pie. Es el mismo papel que el informe de personal (11.3), con las cifras —y por eso mismo no se enseña fuera de administración—.

**Este papel no lleva cargo ni departamento, y es a propósito.** Los importes en bolívares necesitan sitio. Se conservó la cédula, porque quien lo revise lo va a cotejar contra los recibos.

Los que salieron dentro del período van en **su propio apartado**, con su fecha de salida y su motivo, y con su propio total.

**Para una sola persona**, el botón **Informe** está dentro del detalle del recibo. Sirve sobre todo para quien se fue. En **Alcance** dice, por ejemplo, **Solo 1 de 21 recibos del período**, para que nadie lo lea como si en esa quincena hubiera cobrado una sola persona.

#### Imprimir

**Imprimir recibo** en el detalle, el icono de impresora en la fila, o **Imprimir todos** para el período completo. El recibo se abre primero en el visor, y solo se descarga con **Descargar**.

**Cada recibo sale siempre por duplicado**: **Original — para la empresa** y **Copia — para el trabajador**, normalmente uno en cada hoja. Si caben en la misma, van separados por la línea **corte aquí**.

Cada copia trae el número del recibo, el nombre, la cédula, la ficha, el cargo, las fechas y los días —facturados, laborados y a pagar—; los salarios diarios que correspondan; los bloques que tengan líneas; la franja **NETO A COBRAR**; la declaración **Recibí conforme la cantidad indicada y estoy de acuerdo con los conceptos detallados.**; el renglón **Fecha de recibido:**; y dos firmas, la del trabajador y la de la empresa —estampadas, si están guardadas y en uso—. Al pie, la tasa BCV con la que se calculó.

Bajo el neto, con **Equivalencia en dólares** encendido, sale el equivalente en dólares con la palabra **referencia** delante. Es intencional: **no es lo que se paga, es lo que valía ese día.** Apagado, el recibo y el informe salen sin las cifras en dólares.

### 11.9 Parámetros de nómina

**Nómina › Prestaciones y parámetros › Parámetros de nómina**

Es la pantalla donde viven los porcentajes, los topes y los días con los que se calcula todo lo demás: **Parámetros legales de nómina, cada uno con su fecha de vigencia. Cambian por decreto.**

**Este manual no publica ningún valor.** Los que rigen hoy son los que estén cargados en esta pantalla.

#### Los interruptores de los conceptos de ley

Arriba está la tarjeta **Conceptos de ley**, con un interruptor por concepto. **La nómina siempre calcula lo pactado: el sueldo de la ficha, los bonos y descuentos, y las faltas. Encima calcula los conceptos encendidos, con los parámetros de abajo.**

| Interruptor | Qué calcula encendido |
| --- | --- |
| **Cestaticket aparte** | **El beneficio de alimentación va en su propia línea del recibo.** |
| **Seguro social (IVSS)** | **Retención al trabajador y aporte del patrono.** |
| **Paro forzoso (RPE)** | **Retención al trabajador y aporte del patrono.** |
| **Vivienda (FAOV)** | **Retención al trabajador y aporte del patrono, sobre el salario integral.** |
| **Recargos** | **Horas extra, bono nocturno, feriados y descansos trabajados, que se cargan en las novedades.** |
| **Prestaciones sociales** | **Lo que se aparta en cada recibo, y la pantalla de prestaciones.** Apagadas, esa pantalla queda deshabilitada |
| **Bono vacacional** | **Permite añadir el bono al recibo de quien sale de vacaciones. Los días no se pagan aparte: las faltas justificadas no bajan el salario, así que ya los cobra.** |

**El sueldo de la ficha sigue siendo lo que la persona recibe**: el cestaticket y las retenciones que estén encendidos salen de él, no se suman encima. Los recargos sí se suman, porque pagan horas de más.

**Solo los mueve la gerencia general**, y la administración; a los demás la tarjeta les dice **Estos interruptores los mueve gerencia general.** Moverlos no guarda nada: debajo aparece qué cambia —**Desde ese día se enciende…**, **…y se apaga…**— y el campo **Desde**, que propone el día siguiente al cierre de la última quincena calculada. **Guardar** lo deja escrito; **Descartar** los devuelve a como estaban. Si se enciende algo, la tarjeta recuerda: **Revise antes los parámetros de abajo: el salario mínimo o el cestaticket pueden haber cambiado.**

Lo que conviene saber:

- **Cada quincena se calcula con lo que rija el día en que cierra, y guarda con qué se calculó.** Mover un interruptor no cambia las quincenas ya calculadas.
- **No se puede poner una fecha dentro de una quincena ya aprobada o pagada**, ni por delante de un cambio ya programado. Si hay uno programado, la tarjeta lo dice.
- **Si una quincena calculada y sin aprobar queda del otro lado del cambio**, Procesar nómina lo avisa y no deja aprobarla hasta recalcularla (11.7).
- Los conceptos de ley **no aparecen en la lista de parámetros**, y desde ella no se pueden corregir, cerrar ni eliminar.

Debajo de la tarjeta, un aviso fijo: **El cestaticket y la base de la contribución de pensiones se anuncian sin publicarse en gaceta y cambian con frecuencia. Conviene revisarlos cada mes: una nómina calculada con el monto viejo se paga corta.**

#### La lista de parámetros

La lista trae **Parámetro**, **Valor**, **Rige desde** y **Fuente**, y **solo la vigencia más reciente de cada uno**. Si hay anteriores guardadas, el pie lo dice: **No se borran: son las que permiten recalcular una nómina vieja con las cifras que regían entonces.**

Cada valor se muestra según su unidad: con el símbolo de porcentaje, con **Bs** o **$** delante, o con **días**, **h** o **× salario mínimo** detrás.

#### Cargar o corregir un valor

Lo hace recursos humanos. **Nueva vigencia** abre la ventana en blanco; tocar una fila la abre con sus valores: **Toque cualquier parámetro para corregir su valor o abrirle una vigencia nueva.**

1. Elija el **Parámetro**. La lista **solo ofrece los que ya existen**: desde aquí no se inventan parámetros nuevos.
2. Escriba el **Valor nuevo**.
3. Revise la **Unidad** y la **Descripción**, que vienen rellenas con las del valor anterior.
4. Escriba **Rige desde**: **La fecha del decreto, no la de hoy: los períodos anteriores conservan el valor viejo.**
5. Escriba la **Fuente**: la gaceta o el decreto.
6. Pulse **Guardar**.

**La fecha decide qué se hace.** Con una fecha nueva, **no sustituye el valor anterior: lo cierra el día antes y empieza uno nuevo.** Con la misma fecha, corrige el que hay: **Misma fecha de vigencia: se corrige lo que hay, no se abre una vigencia nueva. Cambie la fecha si lo que quiere es que rija desde otro día.**

Al corregir hay dos botones más:

- **Dejó de regir hoy** cierra esa vigencia con la fecha de hoy.
- **Eliminar** la quita, para la vigencia que nunca debió existir. Solo se puede si ninguna nómina se calculó mientras esa cifra regía; si alguna lo hizo, el sistema lo dice con el número de la nómina.

#### Quién firma los recibos y las constancias

El nombre, el cargo y la cédula de quien firma por recursos humanos también se cargan aquí, como parámetros de texto. El día que cambie la persona, eso lo corrige recursos humanos desde su pantalla.

**El sistema trata el texto «Por definir» como si estuviera vacío.** Si el nombre del firmante dice eso, los recibos salen con el renglón de la firma en blanco, no firmados por alguien llamado «Por definir».

### 11.10 Prestaciones sociales

**Nómina › Prestaciones y parámetros › Prestaciones sociales**

Es la primera pestaña de **Prestaciones y parámetros**; las otras dos son **Parámetros de nómina** (11.9) y **Bonos y descuentos** (11.11). La cabecera la presenta así: **Prestaciones sociales acumuladas de cada trabajador por el tiempo de servicio.**

Es la cuenta de lo que la empresa le debe a cada trabajador por el tiempo que lleva trabajando aquí. Se lleva aparte de la nómina de la quincena porque no es dinero que se pague ahora: se acumula a favor del trabajador y solo sale de la empresa en dos momentos, cuando se le adelanta una parte y cuando se le liquida.

> **Con las prestaciones apagadas en los conceptos de ley (11.9), esta pantalla está deshabilitada.** En lugar de la lista dice **Las prestaciones sociales están deshabilitadas**, y debajo: **Están desactivadas en los conceptos de ley: no se liquidan, no se cierran trimestres, no se calculan intereses ni se otorgan anticipos. Lo registrado se conserva. Se habilitan activando Prestaciones sociales en Parámetros de nómina.**

**La fecha que cuenta es la de la operación**, no la de hoy: el último día del trimestre, del mes, el último día trabajado o el día del anticipo. Así que la pantalla puede estar encendida y, aun así, cerrar un trimestre o un mes en que las prestaciones estaban apagadas no se deja, y el sistema lo explica: «Las prestaciones sociales están deshabilitadas: el 30/06/2026 están apagadas en los conceptos de ley. Se vuelven a habilitar encendiendo Prestaciones sociales en los conceptos de ley, en Nómina › Parámetros de nómina.»

#### Lo que conviene entender antes de abrirla

Esta es la parte que hay que saber explicar cuando alguien se acerca a preguntar cuánto tiene acumulado.

**Lo que se le va acumulando se llama garantía.** Cada trimestre —cada tres meses del calendario— la empresa le abona a cada trabajador una cantidad de días de su salario integral. No se le pagan en la quincena: se le apuntan a su favor. Ese abono es el **depósito trimestral**, y se hace en esta pantalla con **Cerrar trimestre**.

**No es la misma cifra que la del recibo.** El recibo de cada quincena trae el renglón **Se aparta para prestaciones** (11.8): es lo que corresponde a ese período, calculado en cada recibo. El depósito del trimestre se calcula aparte, desde el último recibo del trimestre, y es el que suma a la cuenta de esta pantalla. Las dos cifras no tienen por qué coincidir.

**El día que cumple años de trabajo se le suman días adicionales**, que van creciendo año tras año hasta un tope. Se le abonan en el trimestre donde cae su aniversario.

**Cuántos días son, y de dónde sale cada número.** La pantalla enseña varios: la ventana de cerrar el trimestre habla de **quince días** y de **más de tres meses**; el anticipo, del **75%** de lo acumulado; la liquidación, de **30 días por año**. Solo uno de ellos se corrige desde una pantalla: los días del trimestre, que están en **Parámetros de nómina**, en el renglón **Días de garantía de prestaciones por trimestre**. Y aun ese tiene una trampa: **la ventana dice «quince» porque lo lleva escrito, no porque lo lea del parámetro.** Si el parámetro cambia, el cálculo usa el valor nuevo y la ventana sigue diciendo quince. Los demás —los días adicionales del aniversario y su tope, el tiempo mínimo de servicio, la parte que se puede adelantar y los días por año de la liquidación— van escritos por dentro del sistema: si la ley los cambia, hay que pedir que los cambien. En todos los casos, el valor bueno lo fija quien lleva la nómina junto con su asesor laboral o contable, con la gaceta delante.

**Los intereses son lo que produce ese dinero mientras está apartado.** Mes a mes, lo acumulado gana intereses a favor del trabajador. La ventana lo resume: **Corren sobre la garantía acumulada, a la tasa que publica el BCV.** Dos precisiones que ahorran discusiones: los intereses corren sobre la garantía menos lo que ya se le adelantó, medida al cierre de ese mes, y no sobre los intereses que ya se abonaron; y la tasa se escribe a mano cada mes, porque el sistema no la puede adivinar.

**Un anticipo es un adelanto de lo que ya tiene acumulado.** Es dinero que se le entrega hoy a cuenta de lo que se le debe. No es un préstamo y no se descuenta de la quincena: baja directamente el saldo de su cuenta de prestaciones. No se le puede adelantar todo, y de lo que se puede se resta lo que ya se le adelantó antes. Tampoco se adelanta para cualquier cosa; la ayuda del campo lo recuerda: **La ley permite adelantar para vivienda, salud, educación y pensión alimentaria.**

Los préstamos son otra cosa y viven en la ficha del trabajador, en su tarjeta **Préstamos** (11.4).

**La liquidación es la cuenta final**, la que se hace cuando la persona se va, y suma todo lo anterior más lo que le quede pendiente del último año trabajado.

#### Quién puede hacer qué aquí

| Acción | Qué permiso pide |
| --- | --- |
| Ver la lista y la cuenta de cada quien | El permiso sobre Nómina, el mismo del resto del módulo |
| **Cerrar trimestre** e **Intereses del mes** | Escritura sobre Nómina |
| **Cargar el corte**, **Anticipo**, **Liquidar** y **Pagar y dar de baja** | Control total sobre Nómina |

Los cuatro de la última fila piden el nivel más alto porque los cuatro mueven dinero o mueven la base con la que se calcula: el corte decide cuánto traía acumulado alguien de antes, y los otros tres sacan dinero de la cuenta de la empresa. Quien no tiene el nivel no ve el botón.

#### Qué se ve

Arriba a la derecha, dos botones: **Cerrar trimestre** e **Intereses del mes**.

Debajo, tres cifras:

| Tarjeta | Qué muestra |
| --- | --- |
| **Se les debe hoy** | La suma de lo que se le debe a todo el personal activo |
| **Anticipos** | La suma de lo que se les ha adelantado y está restando de sus saldos |
| **Sin corte cargado** | Cuántos trabajadores no tienen todavía su punto de partida. En rojo si hay alguno, en verde si no queda ninguno |

**Las dos primeras cifras salen partidas por moneda** cuando en la empresa hay sueldos en bolívares y sueldos en dólares: se muestran una al lado de la otra y no se suman. Sumarlas daría un número que no es ni bolívares ni dólares, y a qué tasa se convierten no lo puede decidir una pantalla.

**Las tres cifras cuentan solo a quien está activo.** La lista de abajo trae también a quien ya salió, más tenue.

Si falta algún punto de partida, aparece una franja de aviso: **Hay 3 trabajador(es) sin corte cargado. Mientras no lo tengan, su cuenta arranca en cero, sin lo que traían de antes. El corte se carga aquí: se pulsa la fila de cada uno y luego «Cargar el corte».** La ficha del trabajador no muestra nada de prestaciones.

Si no hay nadie cargado en Personal, la pantalla dice **Sin trabajadores** y **Las prestaciones se calculan sobre el personal cargado en Nómina.**

| Columna | Qué muestra |
| --- | --- |
| **Trabajador** | Apellidos y nombres y, debajo, el número de ficha y el cargo, más **egresado** si ya salió y **liquidado** si tiene una liquidación calculada o pagada |
| **Ingreso** | Su fecha de ingreso |
| **Garantía** | Lo acumulado: lo que traía del corte más lo abonado trimestre a trimestre |
| **Intereses** | Los intereses abonados a su favor |
| **Anticipos** | Lo que ya se le adelantó, en ámbar y con un menos delante. Una raya si nunca se le adelantó nada |
| **Saldo** | La garantía más los intereses, menos los anticipos. Es la cifra que se responde cuando preguntan |
| **Corte** | La fecha de su punto de partida, o la etiqueta **Sin corte** |

**Liquidado** sale en cuanto la liquidación se calcula, antes de pagarla. Y el **Saldo** de quien ya cobró su liquidación no baja: la lista lo sigue enseñando entero. Las tarjetas de arriba no lo suman, porque solo cuentan a los activos.

**Pulse en cualquier parte de la fila** para abrir la cuenta de esa persona.

#### La cuenta de una persona

Se abre pulsando su fila. Arriba, el nombre; debajo, la ficha, el cargo y desde cuándo trabaja.

Lo primero es el resumen de su cuenta: **Garantía acumulada**, **Intereses**, **Anticipos** y, separada por una línea, **Saldo**. Al pie, la pantalla dice hasta cuánto se le puede adelantar hoy: **Se le puede adelantar hasta 1.200,00 $ — el 75% de lo acumulado, menos lo ya adelantado.**

Más abajo, y solo si los tiene, aparecen dos listas:

- **Depósitos trimestrales**, uno por trimestre cerrado, con el año, el trimestre, los días que se le abonaron —y los adicionales, si le tocaron—, el salario integral diario con el que se calculó y el monto. Los marcados **estimado** son los que se calcularon desde la ficha por no haber recibos.
- **Anticipos**, cada uno con su número —**ANT-2026-0001**, que se reinicia cada año—, el motivo, la fecha, de qué cuenta salió y el monto.

Los depósitos y los anticipos anulados siguen apareciendo, marcados **anulado**: una cuenta de la que se borran renglones deja de poder explicarse. La liquidación anulada, en cambio, deja de verse.

Los botones de la cuenta son **Cargar el corte** —o **Corregir el corte**—, **Anticipo** y **Liquidar**. **Anticipo** y **Liquidar** salen solo mientras la persona está activa y sin liquidar; el corte sale siempre.

#### Cargar el corte

El corte es el punto de partida: lo que esa persona ya tenía acumulado el día en que el sistema empezó a llevarle la cuenta. Sin él, su cuenta arranca en cero y la lista lo dice.

La ventana se titula **Corte de** y el nombre del trabajador, y avisa: **El sistema no tiene los salarios de años anteriores: el corte se carga a mano, y se ve que es a mano.** Calcular hacia atrás daría un número con cara de exacto y falso.

1. Pulse la fila de la persona.
2. Pulse **Cargar el corte** —o **Corregir el corte**, si ya tiene uno—.
3. Llene los campos.
4. Pulse **Guardar el corte**.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Acumulado hasta** | Sí | La fecha del corte. Sin ella no se enciende **Guardar el corte** |
| **Días acumulados** | No | Cuántos días llevaba acumulados a esa fecha |
| **Garantía en Bs** | No | El monto acumulado, en la moneda de su sueldo |
| **Intereses acumulados** | No | Los intereses que ya había ganado |
| **Anticipos** | No | Lo que se le había adelantado antes de esa fecha |
| **De dónde sale esta cifra** | No | **Queda guardado con su nombre y la hora.** |

Ese último campo es el que hace defendible al corte, con dos límites que conviene saber. **La nota no se enseña en ninguna parte de la pantalla**: queda guardada, pero para leerla hay que pedírsela a quien administra el sistema. Y **al pulsar Corregir el corte el campo arranca vacío**: si no se vuelve a escribir, la nota anterior se pierde. Al corregir un corte, escriba otra vez de dónde sale la cifra.

Lo que el sistema no deja al guardar un corte, y por qué:

- **Una fecha futura**, porque nadie tiene acumulado todavía lo de un día que no ha llegado.
- **Una fecha anterior al ingreso** de esa persona, porque no se acumula nada antes de empezar a trabajar.
- **Más anticipos que lo acumulado** —garantía más intereses—, porque no se puede haber adelantado dinero que nunca se acumuló. Las cifras de ese aviso salen sin separador de miles: «Los anticipos (1500.5) no pueden superar lo acumulado (1200).»

Y una cuarta, la que más incomoda: **si ya hay trimestres cerrados anteriores a esa fecha, el corte no se guarda.** El sistema responde «Ya hay trimestres calculados antes de esa fecha de corte. Anúlelos primero: si no, ese tiempo quedaría contado dos veces.» **Esta pantalla no tiene ningún botón para anular un trimestre cerrado**: con ese mensaje no hay salida desde la pantalla, y hay que pedírselo a quien administra el sistema.

Por eso el orden importa: **primero se carga el corte de todo el mundo, y después se cierran trimestres.** Al revés se llega a un callejón.

#### Cerrar el trimestre

Es la operación que abona a cada quien lo que le tocó de ese trimestre. Se hace una vez, cuando el trimestre ya terminó.

1. Pulse **Cerrar trimestre**, arriba a la derecha.
2. Escriba el **Año**.
3. Elija el **Trimestre**: **1 — enero a marzo**, **2 — abril a junio**, **3 — julio a septiembre** o **4 — octubre a diciembre**.
4. Pulse **Cerrar el trimestre**.

La ventana propone el trimestre anterior al que corre, **del año en curso**. Entre enero y marzo eso no sirve: propone el trimestre 1 de este año, que todavía no ha terminado, y el sistema lo rechaza. En esos meses, cambie el año al anterior y elija el 4.

Al terminar, encima de las cifras sale una franja con el resultado —**Trimestre cerrado para 12 trabajador(es).**, o **No había nada que abonar: ese trimestre ya estaba cerrado o nadie cumplía los tres meses.**— y se cierra con **Entendido**.

Cuatro cosas que conviene saber antes de pulsar:

**De dónde sale el salario con el que se calcula.** La ventana lo explica: **El salario sale del último recibo del trimestre, con las horas extras y los recargos que de verdad se pagaron. Si no hay recibos, se calcula desde la ficha y el depósito queda marcado como estimado. Volver a correrlo no duplica nada.** Un depósito **estimado** no está mal calculado: está calculado sobre el sueldo de la ficha y no sobre lo que de verdad se pagó, y se marca para que se sepa.

**No se puede cerrar un trimestre que no ha terminado.** El sistema responde con la fecha en que se podrá: «El trimestre 4 de 2026 todavía no ha terminado: cierra el 31/12/2026.» Cerrar un trimestre a mitad de camino abonaría menos de lo que corresponde, y nadie se acordaría después de volver.

**A quien no lleva todavía el tiempo mínimo de servicio no se le abona nada** ese trimestre. La ventana habla de **tres meses**; la cuenta es de noventa días desde la fecha de ingreso.

**Volver a cerrar el mismo trimestre no duplica nada.** A quien ya tiene su depósito se le salta. Por eso se puede correr sin miedo después de cargar el corte de alguien que faltaba.

#### Abonar los intereses del mes

Se hace una vez al mes, cuando el mes ya cerró y el Banco Central publicó su tasa.

1. Pulse **Intereses del mes**, arriba a la derecha.
2. Escriba el **Año** y el **Mes**.
3. Escriba la **Tasa anual (%)** que publicó el Banco Central para ese mes.
4. Pulse **Abonar intereses**.

Sale la franja **Intereses abonados a 12 trabajador(es).**, también con cero.

La ventana propone el mes anterior, **del año en curso**: en enero propone enero, que no ha terminado. En enero, cambie el año y elija el 12.

**Sin tasa no se abona nada, y es a propósito.** La ventana lo dice: **La tasa se guarda con el mes al que pertenece: sin ella no se calculan los intereses.** Unos intereses con una tasa inventada también son inventados. Por eso **Abonar intereses** no se enciende con la tasa vacía o en cero.

**La tasa queda guardada con el mes al que pertenece**, no con el día en que se tecleó. Es lo que permite que abonar marzo en agosto dé el mismo resultado que habría dado en marzo. Dos detalles de la ventana: **el campo de la tasa arranca vacío cada vez**, aunque ese mes ya tenga una cargada, y **la tasa se guarda antes de calcular**. Si el cálculo se niega —por ejemplo, porque el mes no ha terminado: «El mes 10/2026 todavía no ha terminado.»—, la tasa que se escribió ya quedó guardada para ese mes.

**Volver a correr un mes ya abonado no suma dos veces**: rehace el abono de ese mes con la tasa que se escriba. Si se tecleó mal la tasa, esa es la forma de corregirlo.

#### Registrar un anticipo

1. Abra la cuenta de la persona y pulse **Anticipo**. La ventana dice arriba hasta cuánto se le puede adelantar.
2. Escriba el **Monto en Bs**. Si pasa del tope, el campo se marca con **Pasa del 75% permitido**, pero el botón sigue encendido: el que se niega después es el sistema.
3. Elija el **Motivo**: **Vivienda**, **Salud**, **Educación**, **Pensión alimentaria** u **Otro**.
4. Elija la **Cuenta** de la que sale el dinero, o déjela en **Sin mover tesorería**.
5. Escriba la **Referencia**, si la tiene, y el **Detalle**.
6. Pulse **Registrar el anticipo**.

**Si elige una cuenta, el dinero sale de verdad**: el saldo de esa cuenta baja y queda una línea de egreso en el libro de tesorería a nombre de esa persona. Sale **aunque la cuenta no tenga saldo registrado**: queda en negativo y tesorería recibe el aviso, como con la nómina (11.7). Con **Sin mover tesorería**, el anticipo queda apuntado en su cuenta de prestaciones y no baja ningún saldo. Son dos cosas distintas con el mismo botón; conviene tenerlo claro antes de pulsar.

**El anticipo sale con la fecha de hoy.** La ventana no tiene campo de fecha.

Si el monto pasa del tope, el sistema responde: «A … se le pueden adelantar hasta 1.200,00 y se están pidiendo 1.500,00. La ley permite adelantar hasta el 75% de lo acumulado.» Un anticipo por encima del tope no es un anticipo: es dinero entregado contra algo que todavía no existe.

**No se puede anular un anticipo desde esta pantalla.** Si se registró mal, hay que pedírselo a quien administra el sistema.

#### Liquidar a un trabajador

Liquidar es la cuenta final de alguien que se va. Son dos pasos separados a propósito: primero se calcula y se revisa, y después se paga.

**Paso uno: calcular.**

1. Abra la cuenta de la persona y pulse **Liquidar**.
2. Escriba el **Último día trabajado**. Viene propuesto hoy.
3. Elija el **Motivo**: **Renuncia**, **Despido injustificado**, **Despido justificado**, **Contrato vencido**, **Jubilación** o **Fallecimiento**. La ayuda advierte de lo que cambia según se elija: **El despido injustificado paga, además, otro tanto igual.**
4. Escriba **Otras asignaciones** y **Otras deducciones**, si las hay, y la **Observación**.
5. Pulse **Calcular la liquidación**.

La ventana se presenta con **Se calculan las dos cuentas que manda comparar la ley y se paga la mayor.**, y deja claro qué hace y qué no: **Calcular no paga ni da de baja a nadie: deja el cálculo a la vista para revisarlo. El pago se confirma después, desde la ficha.** Esa «ficha» es la cuenta de la persona en esta misma pantalla, no su ficha de Personal. Entre calcular y pagar hay una pausa, y esa pausa es la única oportunidad de revisar el cálculo.

El cálculo aparece dentro de la cuenta de esa persona, en una tarjeta con su número —**Liquidación LIQ-2026-0001**, que se reinicia cada año—, el motivo, la fecha y su etiqueta, **calculada** o **pagada**:

| Renglón | Qué es |
| --- | --- |
| **Garantía acumulada** | Lo que se le fue abonando trimestre a trimestre, más lo que traía del corte |
| **30 días por año** | La otra forma de calcular lo mismo: días por año de servicio, al último salario integral |
| **Base (la mayor)** | De las dos anteriores, la que dé más. Esa es la que se paga |
| **Intereses** | Los intereses acumulados a su favor |
| **Vacaciones fraccionadas** | La parte que le corresponde del último año trabajado |
| **Bono vacacional** | Lo mismo, del bono |
| **Utilidades fraccionadas** | Lo mismo, de las utilidades |
| **Indemnización** | Solo trae cifra si sale por despido injustificado |
| **Anticipos** | Todos sus anticipos, más lo que venía como anticipado en su corte, con un menos delante |
| **Total a pagar** | El resultado |

Se enseñan las dos cuentas, y no solo el resultado, porque quien firma una liquidación tiene que poder explicar de dónde salió el número. **Con una excepción: Otras asignaciones y Otras deducciones entran en el Total a pagar, pero no tienen renglón en la tarjeta.** Si se escribió alguna, los renglones a la vista no suman el total, y la diferencia es exactamente eso.

**Paso dos: pagar.**

1. En esa misma tarjeta, elija la **Cuenta** de la que sale el dinero (**Seleccione la cuenta**).
2. Pulse **Pagar y dar de baja**.

El nombre del botón dice lo que hace: sale el dinero de la cuenta —aunque no tenga saldo registrado, con el mismo aviso a tesorería—, queda la línea en el libro de tesorería con la fecha de hoy, y **la persona queda desincorporada en su ficha** con el último día trabajado de la liquidación. No hay que ir a **Personal** a desincorporarla después: un trabajador liquidado que siguiera activo volvería a salir en la próxima nómina.

Dos detalles del motivo de salida. Si la ficha ya tenía uno escrito, se queda el que tenía. Si no, se escribe el de la liquidación tal como lo guarda el sistema —**DESPIDO_INJUSTIFICADO**, **CONTRATO_VENCIDO**—, y así sale en la lista de Personal, en la ficha en PDF y en los informes que lo llevan; la ficha en pantalla y la constancia lo traducen.

Y uno de la entrada: **pagar la liquidación no le cierra la entrada al sistema.** Si la persona tenía usuario, se inactiva aparte, en **Configuración › Usuarios y roles** (13.1).

Al revés hay una trampa, y es la más cara de este capítulo: **si primero se desincorpora desde Personal, ya no se la puede liquidar aquí.** **Anticipo** y **Liquidar** solo salen para quien está activo, así que la persona queda en la lista con su saldo a la vista y sin forma de cerrarle la cuenta desde la pantalla. El sistema no avisa en ninguno de los dos sitios.

De ahí sale la regla de la casa: **cuando alguien se va, primero se le liquida aquí y se le paga.** La desincorporación la pone el propio botón **Pagar y dar de baja**. **Desincorporar** en Personal (11.3) queda para cuando no hay nada que liquidar.

Lo que el sistema no deja, y por qué:

- **Liquidar dos veces.** Si ya hay un cálculo, el sistema responde «A … ya se le calculó la liquidación. Anúlela primero si hay que rehacerla.» Y **esta pantalla no tiene botón para anular una liquidación.** Antes de pulsar **Calcular la liquidación**, revise la fecha y el motivo.
- **Fechar la salida antes del ingreso, o hacia adelante**, porque ninguna de las dos cosas puede haber pasado.
- **Pagar una liquidación que no arroja monto**, ni pagar dos veces la misma.

#### Lo que esta pantalla no hace

Límites reales, dichos sin rodeos porque se descubren el primer día:

- **No imprime nada.** No sale un comprobante de liquidación, ni un recibo de anticipo, ni un estado de cuenta para entregarle al trabajador. Lo que se le enseñe hay que copiarlo de la pantalla.
- **No anula nada**: ni un trimestre cerrado, ni un anticipo, ni una liquidación. Los tres se pueden anular en el sistema, pero no hay botón que lo haga, así que pasa por quien lo administra.
- **El pago de un anticipo o de una liquidación sí se puede deshacer, pero desde el libro de tesorería** (12), con su reverso. Ojo con lo que eso deja: el dinero vuelve a la cuenta, y aquí el anticipo sigue registrado y la liquidación sigue **pagada**, con la persona desincorporada.
- **No cierra el trimestre sola, ni abona los intereses sola.** Las dos cosas hay que acordarse de hacerlas: el trimestre cuando termina, los intereses cuando el Banco Central publica la tasa del mes. Nadie avisa.
- **La ficha del trabajador no muestra nada de esto.** Para saber cuánto tiene acumulado alguien hay que venir a esta pantalla.

### 11.11 Bonos y descuentos

**Nómina › Prestaciones y parámetros › Bonos y descuentos**

Es la tercera pestaña de **Prestaciones y parámetros**.

Aquí está **la lista** de bonos y descuentos, no los montos. Aquí se decide qué bonos y qué descuentos existen; cuánto se le carga a cada quien, y en qué período, se hace en **Novedades del período** (11.6). Por eso vive con lo que no cambia cada quincena, junto a las prestaciones y los parámetros.

La cabecera lo dice: **Conceptos de carga manual por período. Los que calcula el sistema se muestran abajo en solo lectura.** El botón **Nuevo concepto** sale a recursos humanos.

#### Qué se ve

Dos listas.

Arriba, **Los que se cargan a mano**: **Es lo que aparece al agregar un bono o un descuento a alguien en el período.** Son los de la empresa, y se pueden crear, corregir, apagar y encender. Si no hay ninguno: **Sin conceptos registrados**, con **Por ejemplo: bono de transporte, bono por rendimiento o cuota de préstamo.**

Cada concepto lleva su nombre, su código —y su base legal, si la tiene— y unas etiquetas:

- **Suma** o **Resta**, según sea bono o descuento.
- **Integral**, si entra en el salario integral; al pasar el ratón dice **Entra en el salario integral: arrastra prestaciones.** Si no entra en el integral pero sí en el normal, la etiqueta es **Normal**. Un concepto que entra en los dos enseña solo **Integral**.
- **Inactivo**, si está apagado.

Y dos botones: **Editar** y **Apagar** —o **Encender**, si está apagado—.

Abajo, **Los que calcula el sistema**: **No se editan ni se apagan: sin ellos el recibo saldría sin una línea que la ley exige. Se enseñan para saber de dónde sale cada renglón.** Son el sueldo, el beneficio de alimentación, los recargos, las retenciones y aportes de ley y lo que se aparta para prestaciones. No tienen botones.

#### Crear o corregir uno

1. Pulse **Nuevo concepto**, o **Editar** sobre uno existente. La ventana se titula **Nuevo concepto**, o **Corregir** y el código del que se edita, y se presenta así: **Lo que se pueda cargar a mano en un período: un bono, un descuento, la cuota de un préstamo.**
2. **Nombre.** **Es lo que va impreso en el recibo del trabajador.** Se escribe como se quiere leer.
3. **Código.** **Se propone solo** a partir del nombre, en mayúsculas y sin tildes, cambiando espacios y signos —también el guion— por una raya baja. Se puede reescribir, pero si después se toca el nombre, la propuesta vuelve a pisarlo. **Al corregir ya no se cambia**: **No se cambia: los montos ya cargados lo llevan.**
4. **Tipo**: **Bono — suma al recibo** o **Descuento — resta del recibo**. Desde aquí solo se crean esas dos clases; los aportes y las provisiones los calcula el sistema.
5. Las dos casillas. La ventana explica lo que se decide: **Un bono puede quedarse en lo que se paga, o entrar además en la base con la que se calculan prestaciones y vacaciones. Eso último cuesta más.**
   - **Entra en el salario normal** — **Cuenta para vacaciones y para el día de descanso.**
   - **Entra en el salario integral** — **Cuenta además para las prestaciones sociales.**
6. **Orden en el recibo** — **Más bajo, más arriba.** Viene en 500.
7. **Base legal** — **Si viene de la ley, de dónde.**
8. Pulse **Guardar**. Se enciende cuando el nombre y el código tienen al menos tres letras.

Las casillas no son cosméticas: **lo que entra en el integral arrastra prestaciones**, y eso se paga.

#### Apagar en vez de borrar

Un concepto **no se borra**: se apaga. Uno usado en un período viejo no se puede borrar sin dejar recibos huérfanos, y esos recibos son documentos que ya se entregaron. Apagado deja de ofrecerse al cargar novedades y sigue explicando lo que ya está impreso.

**Guardar un concepto apagado lo vuelve a encender.** Si se corrige uno inactivo para dejarlo bien escrito, queda activo otra vez; si no debe ofrecerse, hay que pulsar **Apagar** de nuevo.

#### Los del sistema no se tocan

En pantalla no tienen botones, así que no se puede intentar. Si algo intenta corregir uno, el sistema se niega: «El concepto "SAL-BAS" lo calcula el sistema y no se edita aquí.» Y si intenta apagarlo: «El concepto "SAL-BAS" lo calcula el sistema: apagarlo dejaría el recibo sin una línea que la ley exige.»

Cambiarle el nombre sería inofensivo, pero esa misma puerta permitiría cambiarle el tipo o apagarlo, y entonces el cálculo seguiría corriendo y el recibo saldría sin una línea obligatoria. Si hace falta uno parecido, se crea uno propio con otro código.

### 11.12 Lo que conviene entender

#### Dos nóminas a la vez: la frecuencia y el tipo

Son dos datos distintos y conviene tenerlos separados:

- **La frecuencia de pago está en la ficha de cada trabajador**: **Semanal**, **Quincenal** o **Mensual**. Es un dato de esa persona.
- **El tipo está en el período**: **Semanal — 7 días**, **Quincenal — 15 días**, **Mensual — 30 días** o **Especial — días del calendario**. Es un dato de esa nómina.

**El período no se elige: se abre.** Recursos humanos pulsa **Abrir período** (11.7), elige el tipo y las fechas, y a partir de ahí ese período aparece en el desplegable **Período** de Novedades y de Recibos. Dos períodos del mismo tipo no pueden pisarse, pero uno semanal y uno quincenal sí pueden convivir sobre las mismas fechas. Eso es lo que permite llevar las dos nóminas a la vez.

**Al calcular, cada período hace recibos solo a quien cobra con su frecuencia.** Un período semanal recoge a los de frecuencia semanal; uno quincenal, a los de quincenal. El **Especial** alcanza a todos, y es el que se usa para pagar a quien está marcado **Eventual** en su ficha (11.4), que no entra en las nóminas ordinarias. Si nadie cobra con la frecuencia del período, el sistema lo dice: «Ningún trabajador activo cobra de forma semanal. Los que hay cobran: quincenal. Abra el período que corresponda, o corrija la frecuencia en la ficha del trabajador.»

**Novedades no filtra por frecuencia.** La lista de **Novedades del período** trae a todos los que estuvieron en la empresa entre esas fechas, cobren como cobren. Cargarle una novedad en un período semanal a alguien que cobra quincenal no sirve de nada: ese período no le hará recibo.

#### El pago no se puede deshacer

Este es el punto más importante del capítulo.

Hasta que se pulsa **Confirmar el pago**, todo tiene vuelta atrás:

- Una nómina en borrador o calculada **se recalcula** cuantas veces haga falta. Recalcular rehace los recibos enteros.
- **Las novedades se corrigen**: una hora extra mal cargada, una falta que no era, un bono que sobra.
- Una nómina **aprobada** ya no se recalcula ni admite novedades, pero la gerencia general la puede **Devolver a calculada** (11.7), y entonces vuelve a admitir todo.
- **El período entero se anula**, incluso aprobado, escribiendo por qué.

Después de **Confirmar el pago**, no hay ninguna de las cuatro:

- **La nómina no se anula.** El sistema responde «Esta nómina ya se pagó y no se puede anular. Corrija la diferencia en el período siguiente.»
- **La nómina no se recalcula.** **Calcular** ya no aparece en su tarjeta.
- **La salida de dinero no se reversa.** En el libro de tesorería, un movimiento equivocado normalmente se corrige con un reverso, que es otra línea en sentido contrario. El pago de una nómina no admite ni eso: el libro no ofrece deshacer esa línea, y si algo lo intenta, el sistema responde «Este movimiento es el pago de una nómina. Reversarlo dejaría los recibos diciendo que se cobró y el banco que no salió nada.»

La razón es esa misma frase. Si se devolviera el dinero a la cuenta, el período seguiría diciendo **pagada** y los recibos seguirían diciendo que la gente cobró. El sistema quedaría contando dos historias distintas, y esa contradicción no se descubre hasta el cierre, cuando ya nadie recuerda qué pasó.

**La única corrección posible es en el período siguiente.** Está escrita en el propio mensaje: se carga la diferencia en **Novedades del período** como un bono, si se pagó de menos, o como un descuento, si se pagó de más. Así quedan las dos cosas a la vista: lo que se pagó mal y la corrección.

**Qué revisar antes de llegar ahí.** El paso de revisión existe y está entre calcular y aprobar:

1. **Recalcule** después del último cambio en novedades. Un cambio guardado no entra en los recibos hasta que se vuelve a calcular.
2. Abra **Ver recibos** y mire las cuatro cifras del período: **Recibos**, **Asignaciones**, **Deducciones** y **Neto a pagar**. Si el número de recibos no es el que espera, sobra o falta gente.
3. **Entre a los recibos, uno por uno.** Revise los días pagados y los renglones de **Lo que se gana** y **Lo que se descuenta**.
4. Compruebe que el tabulador no tenga fichas desfasadas sin sincronizar (11.5): si las hay, el sueldo del recibo no es el de la escala.
5. Compruebe en **Parámetros de nómina** que los valores que cambian con frecuencia estén al día. Una nómina calculada con un monto viejo se paga corta.
6. Solo entonces, **Aprobar la nómina**. Y solo entonces, **Confirmar el pago**.

**Aprobar y pagar no tienen por qué ser dos personas.** Aprobar es de la gerencia general; pagar, de recursos humanos o de la gerencia general. La misma gerencia puede hacer las dos cosas seguidas. La pausa entre aprobar y pagar no la pone el sistema: la pone quien decide no pagar sin mirar.

#### Por qué los porcentajes y los topes se cargan en pantalla

Las cifras con las que se calcula la nómina —los porcentajes de las retenciones, los topes y los días de referencia— no están escritas por dentro del sistema. Viven en **Parámetros de nómina** (11.9), cada una con su fecha de vigencia y su fuente.

La razón: en Venezuela estas cifras cambian por decreto, y a veces con efecto hacia atrás. Un número escrito por dentro obligaría a que un técnico tocara el sistema cada vez que sale una gaceta. Cargado en pantalla, lo actualiza recursos humanos el mismo día, sin esperar a nadie.

**Con las prestaciones sociales esto se cumple solo a medias.** Los días de garantía de cada trimestre sí están en **Parámetros de nómina**. Las demás cifras de esa cuenta —los días adicionales del aniversario y su tope, el tiempo mínimo de servicio, la parte que se puede adelantar, los días por año de la liquidación y los días de base de las vacaciones fraccionadas— van escritas por dentro, y la pantalla de prestaciones las enseña (11.10). Ninguna se corrige desde una pantalla. Si la ley cambia alguna, hay que pedir que la cambien, y mientras tanto lo que salga en pantalla se contrasta con el asesor antes de pagar nada.

De ahí sale la segunda regla, la que hace que los recibos sean defendibles: **los valores se aplican por la fecha del período, no por la de hoy.** Recalcular en agosto una nómina de marzo tiene que dar lo mismo que dio en marzo. Por eso las vigencias anteriores no se borran.

**Quién los mantiene.** Los carga recursos humanos, y **su valor lo fija quien lleva la nómina junto con su asesor laboral o contable**, con la gaceta o el decreto delante. Este manual no dice cuánto vale ninguno: se toman de la fuente y se escriben en la pantalla, dejando anotada esa fuente.

Si al calcular falta alguno, el sistema no calcula a medias: se detiene y dice cuál falta y dónde cargarlo.

#### Los papeles que salen del módulo

Todos, menos el organigrama, se abren primero en el visor, y nada se guarda hasta que se pulsa **Descargar**. El organigrama se descarga directamente.

| Papel | De dónde sale | Dónde se explica |
| --- | --- | --- |
| **Informe** de personal | La lista de **Personal**, y para una sola persona su ficha | 11.3 |
| **Planilla de ingreso** | La lista de **Personal** | 11.3 |
| **Pago bancario** | La lista de **Personal** | 11.3 |
| **Ficha completa (PDF)** | La ficha del trabajador | 11.4 |
| **Constancia de trabajo** y de cese | La ficha del trabajador | 11.4 |
| Carnet | La ficha del trabajador, y la pestaña **Carnets** | 11.4 y 11.3 |
| **Recibo de préstamo** | La tarjeta **Préstamos** de la ficha | 11.4 |
| Recibo de pago | **Recibos de pago**: **Imprimir recibo** o **Imprimir todos** | 11.8 |
| **Informe del período** | **Recibos de pago** | 11.8 |
| Organigrama | **Organigrama**, con **Descargar** | 11.13 |

**Prestaciones sociales no imprime nada**: ni la liquidación, ni el anticipo, ni el estado de cuenta (11.10).

Los papeles que llevan firma de la empresa la toman de **Parámetros de nómina** (11.9). Si el nombre del firmante no está cargado, el renglón de la firma sale en blanco, para firmar a mano.

### 11.13 Organigrama

**Organigrama**

Es una entrada propia del menú, al lado de **Nómina**. La cabecera dice: **Estructura jerárquica y plazas previstas por puesto. Pulse un puesto para ver su línea de mando.**

Responde una pregunta que ninguna otra pantalla contesta: quién depende de quién, y cuánta gente hay prevista en cada puesto.

#### Quién lo ve y quién lo cambia

**Mirarlo y descargarlo, cualquiera que haya entrado al sistema.** Saber de quién depende quién no le hace daño a nadie y le ahorra a media empresa preguntarlo. El menú, en cambio, solo lo ofrece a quien ve Nómina; los demás llegan por la dirección de la pantalla o por un enlace.

**Cambiarlo pide escritura sobre Nómina**: quien lleva el personal es quien sabe de quién depende quién. Sin ella no aparece ningún botón para cambiarlo; solo **Descargar**.

**Quien lo abre sin permiso sobre Nómina ve la estructura bien, pero no las cifras de gente.** Esas cifras salen de la lista de personal, que no puede ver: **Registrada en nómina** le sale en cero, **Departamentos sin sitio** le dice **todos colocados**, y las marcas de desajuste de cada puesto tampoco son de fiar. Las cifras buenas son las que ve quien tiene Nómina.

#### Qué se ve

Arriba a la derecha, **Descargar**, que baja el organigrama en PDF. Debajo, tres tarjetas:

| Rótulo | Qué mide |
| --- | --- |
| **Prevista en el organigrama** | Cuántas personas suman todos los puestos dibujados |
| **Registrada en nómina** | Cuántas hay activas de verdad. Debajo, **cuadra** o, por ejemplo, **3 de diferencia**, y **· 2 sin departamento escrito** si las hay |
| **Departamentos sin sitio** | Departamentos que existen en nómina y que nadie colgó de la estructura. Debajo, **todos colocados** o la lista, con cuánta gente tiene cada uno |

Debajo va la estructura, **dibujada por bancos**: una banda horizontal por cada escalón de dependencia, como se corta un frente de cantera. Arriba el primero —la gerencia— y debajo cada nivel que cuelga.

En el canto izquierdo de cada banda va el rótulo **Nivel** con su número en grande y, debajo, cuántos puestos y cuánta gente hay en él. De un vistazo se ve cuántos escalones tiene la empresa y dónde está el grueso del personal.

**No hay ni una línea dibujada.** Dentro de cada banda los puestos van reunidos bajo un rótulo pequeño —**de Administración**— que dice de quién cuelgan. Se lee igual que con líneas, y así la hoja crece hacia abajo y nunca hacia los lados: es lo que hace que el mismo dibujo sirva en un proyector y en un teléfono.

Cada puesto lleva el **nombre** —más marcado si es una unidad, más suave si es un cargo—, quién lo ocupa si tiene titular, y cuántas plazas hay previstas.

Y solo cuando hay desajuste, en ámbar, **cuántos hay en nómina de verdad**. **El acuerdo se calla y el desajuste se dice**: marcar también los que cuadran llena la pantalla de etiquetas y esconde justo lo que hay que mirar. Un puesto sin esa marca es un puesto que cuadra, o uno que no está enlazado a ningún departamento, y entonces no se sabe: pintar un cero sería mentir.

Si todavía no hay nada dibujado: **Sin organigrama definido**, con **Empiece por lo de arriba —la gerencia general— y vaya colgando de ahí. Cada puesto que añada abre el banco siguiente.** y, para quien puede cambiarlo, **Empezar por arriba**.

#### Seguir una línea de mando

**Al pulsar un puesto se enciende su línea de mando entera** —lo que tiene encima hasta la gerencia y todo lo que le cuelga— y el resto se apaga. Es señalar con el dedo en una reunión, y de paso es cómo uno se sitúa antes de tocar nada.

Pulsando el mismo puesto otra vez se suelta y vuelve a verse todo. Lo apagado no está escondido: se sigue pulsando, y con el tabulador del teclado se recorre igual.

#### Cómo se cambia

Al pulsar un puesto aparece debajo una barra con su nombre y lo que se puede hacer con él:

1. **Colgar un puesto**. Abre el formulario debajo, sin ventana emergente, con el rótulo **Nuevo puesto colgando de** y el nombre del puesto del que colgará.
2. **Editar**, con el rótulo **Editando** y el nombre del puesto.
3. **Mover**. No se arrastra —en un teléfono, arrastrar es un ejercicio de puntería—: sale la franja que nombra el puesto que se mueve y dice **Pulse el puesto del que debe colgar.**, **los destinos válidos se encienden con el borde punteado** y se elige uno pulsándolo. No se ofrecen ni lo que cuelga del puesto que se mueve —sería colgarlo de sí mismo— ni el puesto del que ya cuelga. Para dejarlo como estaba, **Dejarlo donde está**.
4. **Quitar**, que solo aparece si de ese puesto no cuelga nada. Si cuelga algo, en su sitio se lee **No se quita: tiene 3 puestos colgando**, para que se sepa por qué no está el botón.

De la cabeza del organigrama no se ofrece ni **Mover** ni **Quitar**: un organigrama sin cabeza no es un organigrama.

| Campo | Detalle |
| --- | --- |
| **Nombre** | El único obligatorio. Sin él no se enciende **Guardar** |
| **Titular** | **Se deja vacío si el puesto no tiene nombre y apellido.** |
| **Tipo** | **Unidad** o **Cargo**. Empieza en **Unidad** |
| **Cuántos** | Las plazas previstas. Empieza en 1 |
| **Departamento de nómina** | **Para contar la gente en nómina de este puesto.** Cada opción dice cuánta gente tiene; se puede dejar **Sin enlazar** |
| **Nota** | |

Se cierra con **Guardar** o con **Cancelar**.

Una **Unidad** es una dependencia —Administración, Cocina, Operaciones—; un **Cargo** es un puesto con su gente, como «Cocineros», con dos plazas.

La pantalla no deja llegar a los errores de la estructura: no ofrece crear una segunda cabeza, ni quitar un puesto con algo colgando, ni mover uno debajo de sí mismo, ni guardar sin nombre. Si alguno saliera, es porque otra persona cambió el organigrama a la vez; vuelva a cargar la pantalla y mire cómo quedó.

### 11.14 Cuando el sistema no le deja

**Algunos mensajes son generales y no dicen qué falló:** **Su usuario no tiene permiso para esta acción.**, **Ya existe un registro con ese dato, y no puede haber dos.**, **La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.** y **Eso está en uso en otra parte del sistema: no se puede borrar ni cambiar mientras algo dependa de ello.** La tabla dice qué quieren decir en cada pantalla de este módulo.

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Esta acción la realiza: Gerente general. Su usuario no tiene ese rol.» | Ese paso lo ejecuta otro rol | Pida que lo haga quien tenga el rol que nombra el mensaje |
| «Su usuario no tiene permiso para esta acción.» | Su usuario no tiene el permiso sobre Nómina, o no al nivel que pide esa acción | Pida el permiso a la administración, o que lo haga quien lo tenga |
| «Sesión no válida. Vuelva a entrar.» | Se cerró su sesión | Vuelva a entrar al sistema |
| «El período NOM-2026-0012 (quincenal) ya cubre esas fechas. Dos nóminas sobre los mismos días pagarían dos veces. Anule el período que sobra, o abra este sobre fechas que no se pisen con él.» | Ya hay un período del mismo tipo sobre esos días | Lo que dice el mensaje. **Un período especial choca con cualquier otro**, porque se lleva a todo el personal |
| «El período termina antes de empezar.» | **Hasta** es anterior a **Desde** | Corrija las fechas |
| «Ningún trabajador activo cobra de forma semanal. Los que hay cobran: quincenal. Abra el período que corresponda, o corrija la frecuencia en la ficha del trabajador.» | Nadie tiene la frecuencia de ese período | Abra el período del tipo correcto, o corrija la **Frecuencia de pago** en la ficha de quien corresponda |
| «Falta el parámetro de nómina "…" para el …. Cárguelo en Nómina › Parámetros antes de calcular.» | Falta un valor para esas fechas | Cárguelo en **Parámetros de nómina** con su fecha de vigencia y vuelva a calcular |
| «A … no se le puede descontar tanto en este periodo: entre todos los descuentos suman …, y el tope es … (un tercio de lo que gana, LOTTT 154). El que se pasa es "…". Reparte lo que falte en los periodos siguientes, o baja el monto de este.» | Los descuentos cargados a esa persona pasan del tope del período | Baje el monto y reparta la cuota en varios períodos |
| «La fecha de pago del bono (…) es anterior al cierre del período (…).» | Se difirió un bono a un día anterior al cierre | Corrija la fecha. Un bono que se paga antes que el sueldo no es diferido: es un error de tecleo |
| «El período está en "APROBADA" y ya no admite cambios.» | Se intentó cargar o corregir una novedad en una nómina ya aprobada | Pida a la gerencia general que la devuelva a calculada. Cargado ahí, no lo recogería ningún recibo |
| «El período está en "…" y ya no admite cambios.» | Ese período ya se pagó o se anuló | Lo que haya que corregir va en el período siguiente |
| «Solo se aprueba una nómina calculada. Esta está en "…".» | El período no está calculado | Pulse **Calcular** primero |
| «Este período no tiene ningún recibo. Calcúlelo antes de aprobarlo.» | No se generó ningún recibo | Revise que haya personal activo con esa frecuencia y vuelva a calcular |
| «Solo se paga una nómina aprobada. Esta está en "…".» | Falta que la gerencia general la apruebe | Pida a la gerencia general que la apruebe |
| «Esta nómina ya se pagó y no se puede anular. Corrija la diferencia en el período siguiente.» | El pago ya salió | Cargue un bono o un descuento en el período siguiente |
| «Este período ya estaba anulado.» | Alguien lo anuló antes | Revise la tarjeta: el motivo está a la vista |
| «No existe el período ….» | Ese período ya no está | Vuelva a cargar la pantalla |
| «Ya existe un registro con ese dato, y no puede haber dos.» | En una ficha: ya hay un trabajador con esa cédula. En el tabulador: ya hay un cargo con ese nombre | Busque el que ya está —en Personal, marcando **Incluir a los desincorporados**— y trabaje sobre él |
| «La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.» | En una ficha: la cédula, el RIF o el grupo sanguíneo no tienen la forma esperada —la cédula se escribe V-12345678 y el RIF V-12345678-9—. En la foto: el recuadro quedó fuera de la imagen | Corrija el dato, o arrastre la foto hasta que la cara quede dentro del recuadro |
| «La fecha de nacimiento da menos de 14 años. Es la edad mínima para trabajar (LOPNNA art. 96); revísela.» | La fecha de nacimiento está mal tecleada | Corríjala |
| «Ese cargo del tabulador ya no existe.» | El nivel se quitó mientras la ficha estaba abierta | Cierre, vuelva a abrir y elija otro cargo |
| «No existe ese trabajador.» | La ficha ya no está | Vuelva a cargar la lista |
| «La foto tiene que ser JPG, PNG o WEBP.» | El archivo no es una imagen de esas | Elija otra foto |
| «El archivo supera el tamaño admitido. Redúzcalo.» | La foto pasa de 5 MB | Sáquela con menos resolución |
| «El cargo no puede quedar vacío: es el nombre con el que las fichas se enganchan al tabulador.» | El nivel quedó sin nombre | Escríbalo |
| «El sueldo mensual tiene que ser un número de cero para arriba.» | El sueldo está vacío o en negativo | Escriba la cifra |
| «No existe ese cargo en el tabulador.» | El nivel se quitó mientras trabajaba | Vuelva a cargar la pantalla |
| «Eso está en uso en otra parte del sistema: no se puede borrar ni cambiar mientras algo dependa de ello.» | Se quiso quitar un nivel del tabulador que tiene fichas, aunque sean de gente desincorporada | Desmarque **Vigente**, o cámbieles el cargo primero (11.5) |
| «Un parámetro de texto necesita un valor escrito.» | Ese parámetro lleva palabras, no un número | Escriba el texto |
| «Un parámetro de unidad … necesita un número.» | Ese parámetro lleva una cifra, no palabras | Escriba el número |
| «Las prestaciones sociales están deshabilitadas: el 30/06/2026 están apagadas en los conceptos de ley. Se vuelven a habilitar encendiendo Prestaciones sociales en los conceptos de ley, en Nómina › Parámetros de nómina.» | Ese trimestre, mes, anticipo o liquidación cae en una fecha en que las prestaciones estaban apagadas | Si estaban bien apagadas, no hay nada que abonar. Si no, se cargan las vigencias en **Parámetros de nómina** (11.9) |
| «El corte no puede ser de una fecha futura.» | La fecha del corte es de mañana o después | Corrija la fecha |
| «El corte (…) es anterior al ingreso de … (…).» | El corte es de antes de que esa persona empezara a trabajar | Revise las dos fechas: una de las dos está mal |
| «Los anticipos (…) no pueden superar lo acumulado (…).» | En el corte hay más anticipos que garantía e intereses juntos | Revise las cifras del corte contra el papel de donde salen |
| «Ya hay trimestres calculados antes de esa fecha de corte. Anúlelos primero: si no, ese tiempo quedaría contado dos veces.» | Ese tiempo ya está abonado por trimestre y el corte lo contaría otra vez | La pantalla no anula trimestres. Pídaselo a quien administra el sistema |
| «El trimestre 4 de 2026 todavía no ha terminado: cierra el 31/12/2026.» | Se está cerrando un trimestre en curso. Entre enero y marzo pasa solo, porque la ventana propone el trimestre 1 del año en curso | Espere a la fecha que dice el mensaje, o elija el año y el trimestre que ya cerraron |
| «El mes 10/2026 todavía no ha terminado.» | Se están abonando intereses de un mes en curso | Espere a que el mes cierre. La tasa que escribió ya quedó guardada |
| «La tasa no puede ser negativa.» | La tasa se escribió con un menos | Escríbala sin signo |
| «El mes va del 1 al 12.» | El mes está mal escrito | Corríjalo |
| «El anticipo tiene que ser mayor que cero.» | El monto se escribió con un menos | Escriba el monto sin signo |
| «A … se le pueden adelantar hasta … y se están pidiendo …. La ley permite adelantar hasta el 75% de lo acumulado.» | El anticipo pasa del tope | Baje el monto al que dice el mensaje |
| «No existe la cuenta ….» | La cuenta del anticipo ya no está | Vuelva a cargar la pantalla y elija otra |
| «A … ya se le calculó la liquidación. Anúlela primero si hay que rehacerla.» | Esa persona ya tiene una liquidación calculada | Ábrala en su cuenta y revísela. Para rehacerla hay que anularla, y eso no se hace desde la pantalla |
| «La fecha de egreso es anterior a la de ingreso.» | El último día trabajado es de antes del ingreso | Corrija la fecha |
| «No se liquida con fecha futura.» | El último día trabajado todavía no ha llegado | Corrija la fecha |
| «La liquidación LIQ-2026-0001 está pagada.» | Otra persona la pagó antes | Revise la etiqueta de la liquidación en la cuenta de esa persona |
| «La liquidación … no arroja monto a pagar.» | La cuenta dio cero o menos, casi siempre por anticipos que se comieron lo acumulado | Revise los renglones del cálculo antes de seguir |
| «No existe esa cuenta.» | La cuenta de la que iba a salir la liquidación ya no está | Vuelva a cargar la pantalla y elija otra |

---

## 12. Tesorería

Tesorería es el libro del dinero. Cada banco, cada caja de efectivo y cada billetera digital de la empresa tiene aquí su cuenta, y todo lo que entra y sale de ellas queda escrito en una sola lista, en orden, con la fecha, el concepto, la referencia y el nombre de quien lo registró.

En el menú, **Administración › Tesorería** tiene cinco pantallas: **Tablero**, **Bancos y cajas**, **Reportes**, **Libro Mayor** y **Libro de tesorería**. Dos cosas del dinero se ofrecen desde otros módulos, que es donde la gente las busca:

| Pantalla | Dónde está |
| --- | --- |
| **Pagos por hacer**, con su pestaña **Por proveedor** | **Administración › Compras › Pagos por hacer** |
| **Cuentas por cobrar** | **Administración › Facturación › Cuentas por cobrar** (21.4) |

Lo que decide quién las abre es el permiso de cada uno (12.1).

Hay una idea que conviene entender antes de tocar nada, y es la misma que ordena el inventario:

**El saldo no es un número guardado. Es una suma.** El sistema no tiene apuntado en ningún lado cuántos bolívares hay en un banco. Lo que tiene es la lista de movimientos de esa cuenta, y cada vez que se abre la pantalla los suma. La propia pantalla lo dice: **Cuentas bancarias, cajas y billeteras. El saldo se calcula a partir de los movimientos registrados, no se guarda aparte.**

De ahí sale la consecuencia práctica: **para cambiar un saldo hay que escribir un movimiento**. No hay otra forma. No se corrige el número directamente, ni siquiera siendo administrador.

Y hay una segunda regla que conviene tener presente desde la primera pantalla: **una cuenta, una moneda**. Una cuenta en bolívares no guarda dólares y una cuenta en dólares no guarda bolívares. La razón está en 12.8.

### 12.0 Lo esencial, en una hoja

Esto es lo mínimo para trabajar con el módulo. Todo lo que sigue en el capítulo lo explica despacio; esta hoja es la que conviene tener al lado las primeras semanas.

**Una idea, y de ella sale todo lo demás.** El saldo no está guardado en ningún sitio: se suma del libro cada vez que se abre la pantalla. Por eso **para cambiar un saldo hay que escribir un movimiento**.

**Tesorería no decide qué se paga.** Las órdenes llegan ya aprobadas desde Compras, con su método, su moneda y su monto. Al pagar solo se dice **de qué cuenta sale** y se confirma que salió.

#### Lo primero, y una sola vez por cuenta

Registre el **Saldo de apertura** de cada banco, caja y billetera con lo que de verdad tiene hoy. Todas nacen en cero, y el Tablero cuenta cuántas siguen sin abrir. Si el disponible parece bajo, esto es lo primero que hay que mirar.

#### Dónde está cada cosa

| Para | Vaya a |
| --- | --- |
| Pagar una orden aprobada | Compras › **Pagos por hacer** |
| Ver a quién se le debe | La misma pantalla, pestaña **Por proveedor** |
| Ver todo lo que entró y salió | Tesorería › **Libro de tesorería** |
| Crear cuentas y ver cuánto hay | Tesorería › **Bancos y cajas** |
| Los libros de compras y de ventas | Tesorería › **Libro Mayor** |
| Informes de un período | Tesorería › **Reportes** |
| Ver a quién se le cobra | Facturación › **Cuentas por cobrar** |

#### El día a día

1. Abra **Pagos por hacer**. Lo que está ahí ya fue autorizado.
2. Pulse **Pagar** en la orden y elija la **Cuenta** de donde sale. Tiene que ser una cuenta **de la misma moneda** que el pago.
3. Escriba el **Número de referencia** del banco o de la plataforma. En efectivo es opcional.
4. Confirme. La línea queda escrita en el libro con su nombre y la hora, y la orden pasa a pagada.

Lo que no viene de una orden —un ingreso suelto, un gasto de caja chica, pasar dinero de una cuenta a otra— se registra desde **Bancos y cajas** con **Ingreso**, **Egreso** o **Trasladar**.

#### Cuatro reglas que conviene conocer

- **Una cuenta, una moneda.** Si la cuenta ya tiene movimientos, su moneda no se cambia: se crea otra y se archiva la vieja.
- **El sobregiro se decide cuenta por cuenta.** Las cuentas nacen con **Admite sobregiro** marcada, y entonces el libro deja sacar más de lo que dice que hay. Si se desmarca, el sistema frena la salida que deje la cuenta bajo cero.
- **La fecha la pone quien registra.** El sistema no frena una fecha futura en Tesorería: si se escribe la de mañana, queda la de mañana. Conviene mirarla antes de confirmar.
- **El libro no se edita ni se borra.** Una línea equivocada se corrige **deshaciéndola**: quedan las dos, la mala y la que la anula, y se entiende qué pasó. Un traslado se deshace con otro en sentido contrario. **El pago de una compra no se deshace desde ninguna pantalla** (12.8).

**El IGTF lo propone el sistema.** Al indicar el pago en Compras viene marcado cuando la moneda no es el bolívar, y quien lo indica puede desmarcarlo si esa operación no lo causa.

**Dos cosas que este módulo no hace:** no calcula diferencial cambiario y no concilia contra el estado de cuenta del banco. Conciliar se puede, pero a mano: cada línea lleva su fecha, su referencia y su concepto.

### 12.1 Quién entra y quién puede hacer qué

El acceso lo da el **módulo** Tesorería en la matriz de permisos (13.1), con sus niveles de siempre.

Hay **tres** puertas distintas, y conviene no confundirlas.

**La primera es ver las pantallas del módulo** —Tablero, Bancos y cajas, Reportes, Libro Mayor y Libro de tesorería—. Pide lectura sobre Tesorería. Quien no la tiene y escribe la dirección ve **Tesorería no está a su alcance**, con el texto **Su rol no tiene acceso a este módulo. Solicítelo a la administración.** y el botón **Volver al panel**.

**La segunda es mover dinero en esas pantallas.** Pide escritura sobre Tesorería para **Nueva cuenta**, **Editar**, **Saldo de apertura**, **Ingreso**, **Egreso**, **Ajustar**, **Trasladar** y **Deshacer**; y control total para **Archivar**, **Desarchivar** y **Eliminar** una cuenta.

**La tercera es registrar un pago de la cola de Compras**, y esta no es de Tesorería. El botón **Pagar** de **Pagos por hacer** solo sale a quien tiene el rol Compras o es administrador. Por eso quien paga las órdenes es compras, y por eso esa pantalla vive en el menú de Compras.

**Dar permiso sobre Tesorería no deja pagar las órdenes**, y tener el rol Compras no deja mover dinero en Bancos y cajas. Son dos llaves.

Las casillas de acción de Tesorería que se ven en la matriz no cambian nada por sí solas: lo que cuenta es el nivel del módulo.

### 12.2 El circuito del dinero

Antes de entrar en las pantallas conviene saber por dónde nace y por dónde muere cada deuda. En este módulo casi nada se teclea desde cero: la mayor parte llega sola desde Compras y desde Facturación.

#### Lo que se debe a un proveedor

1. **Alguien pide material.** Nace un pedido en Compras.
2. **Compras cotiza y prepara la orden**, y la aprueba el **Gerente general**, o quien tenga esa facultad prestada (13.1).
3. **Compras indica cómo se paga**: el método, la moneda, el monto y los datos de a dónde va el dinero. En ese momento nace la instrucción de pago, con el IGTF propuesto si la moneda no es el bolívar.
4. **La instrucción aparece sola en Compras**, en dos vistas de la misma pantalla: **Pagos por hacer**, para pagar, y su pestaña **Por proveedor**, agrupada. Nadie la carga a mano.
5. **Quien tiene el rol Compras pulsa Pagar** y dice de qué cuenta salió el dinero, con qué referencia y en qué fecha.
6. **Al pulsar Confirmar el pago**, el sistema hace todo de una vez: escribe la línea **Pago a proveedor** en el libro; si hay IGTF, escribe una segunda línea **IGTF** aparte; marca la instrucción como pagada; lo anota en la bitácora de la compra; y si con eso la orden queda saldada, la compra pasa a esperar que llegue el material.
7. **La instrucción desaparece de la cola** y la línea se queda para siempre en el libro.

Una deuda con un proveedor, por lo tanto, **se cierra pagándola, no borrándola**. Y **un pago ya confirmado no se deshace desde ninguna pantalla**: ni el libro lo deshace, porque dejaría la compra marcada como pagada y el dinero de vuelta, ni la compra deja devolver una instrucción que ya se pagó. Si un pago salió mal, avise a la administración.

#### Lo que debe un cliente

1. **Facturación emite una factura.** Si queda con saldo, la deuda aparece sola en **Facturación › Cuentas por cobrar**.
2. **El cobro se registra en Facturación › Facturas**, abriendo la factura. Ahí se elige la cuenta donde cayó el dinero, el monto, el método, la fecha, la referencia y si se le cobra el IGTF.
3. **El cobro escribe su línea en el libro de tesorería**, de tipo **Ingreso**, y sube el saldo de la cuenta. Si hay IGTF, va en una línea aparte.
4. **Cuando el saldo de la factura llega a cero**, la factura queda cobrada y desaparece de la lista.

**El cobro entra en la moneda de la cuenta donde cae el dinero, no en la de la factura.** Por eso los saldos de **Cuentas por cobrar** se muestran todos en dólares: se cobra en las dos monedas y hay que poder sumarlos.

Registrar un cobro pide escritura sobre **Facturación**.

### 12.3 Bancos y cajas

**Administración › Tesorería › Bancos y cajas**

Es la pantalla de cabecera del módulo: dónde está el dinero de la empresa y cuánto hay en cada sitio. Desde aquí se crean las cuentas, se registran los ingresos y egresos que no vienen de una compra ni de una venta, y se traslada dinero de un sitio a otro.

#### Qué se ve

Arriba, una tarjeta con el rótulo **Disponible en cuentas activas**. Junto al rótulo hay una fila de píldoras, una por cada moneda con tasa registrada, y el total se expresa en la que se elija.

Al lado, la advertencia de cómo está hecha esa suma: **Convertido con las tasas de hoy**, con la tasa entre paréntesis, **no con la del día en que entró cada saldo.**

Si falta alguna tasa del día, el total no se da y lo dice: **Falta la tasa del día para convertir. Regístrela en Sistema › Tasas de cambio; mientras tanto, el saldo de cada cuenta sí es exacto.** El sistema prefiere no dar el total antes que darlo mal.

Debajo, una tarjeta por cuenta: el nombre, el número de cuenta o el titular, la moneda arriba a la derecha, el **Saldo** en la moneda de esa cuenta —en rojo si es negativo— y una línea final, **Sin movimientos todavía** o cuántos movimientos tiene y la fecha del último. Las cuentas archivadas van en un bloque aparte al final, **Archivadas**, con la etiqueta **Archivada**.

El enlace **Ver movimientos** de cada tarjeta abre el libro de tesorería, pero **entero, no solo el de esa cuenta**: el libro no filtra por cuenta (12.7). El libro de una sola cuenta está en **Reportes › Libro de una caja** (12.10).

**Quién ve las cuentas.** Además de quien tiene Tesorería, las ven quien tiene lectura en Compras o en Facturación y quien tiene escritura en Nómina: el pago de una compra, el cobro de una factura y el pago de la nómina piden de qué cuenta sale o en cuál entra el dinero. Crear, editar, mover dinero y archivar sigue siendo de Tesorería.

#### Editar, archivar y eliminar una cuenta

**Editar** abre los mismos campos con los que se creó. Se puede cambiar cualquiera, la moneda incluida mientras la cuenta no tenga movimientos. Sin permiso de escritura, el botón es **Ver datos**.

**Una cuenta con movimientos no se borra: se archiva.** Es la contraparte de cada línea del libro, de cada cobro y de cada pago; borrarla dejaría asientos apuntando a nada. Pulse **Archivar** en la tarjeta y confirme: **Deja de salir en los selectores y en el disponible. El libro conserva sus movimientos y se puede desarchivar cuando haga falta.** **Desarchivar**, en la misma tarjeta, la devuelve.

**Con saldo no se archiva.** El disponible suma solo cuentas activas, y archivar una con saldo haría desaparecer ese dinero del total sin que nadie lo moviera. El botón sale apagado, y al pasar el ratón dice **Con saldo no se archiva: trasládelo o ajústelo a cero primero.**

**Eliminar** solo existe para una cuenta archivada que nunca movió dinero: **Solo se elimina una cuenta archivada que nunca movió dinero. Desaparece de la lista y no hay vuelta atrás; la base guarda quién la eliminó.**

No hay buscador ni filtros en esta pantalla. Si todavía no hay ninguna cuenta, aparece **Sin cuentas registradas**, con el texto **Se necesita al menos una cuenta para registrar el origen de los pagos.** y el botón **Crear la primera**.

#### Crear una cuenta

Pulse **Nueva cuenta**. La ventana tiene dos pasos, **Identificación** y **Titular y condiciones**, y lleva escrita la regla principal: **Una cuenta, una moneda.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Tipo** | Sí | **Cuenta bancaria**, **Caja / efectivo** o **Billetera digital (Binance)** |
| **Moneda** | Sí | Las monedas que lleva el sistema. Al editar avisa: **No cambia si ya tiene movimientos.** |
| **Nombre** | Sí | Sin él no se pasa al segundo paso: **Falta ponerle nombre a la cuenta.** |
| **Banco** | En cuenta bancaria | Empieza en **Seleccione el banco**. Lista de los bancos del país, con su código |
| **Número de cuenta** | En cuenta bancaria | En billetera, el mismo campo se llama **Dirección de la billetera** |
| **Correo de la plataforma** | En billetera | Hace falta este o la dirección de la billetera |
| **Red** | No | Solo en billetera |
| **Titular** | En cuenta bancaria y en caja | En caja se llama **Responsable** |
| **Cédula o RIF** | No | |
| **Nota** | No | |
| **Admite sobregiro** | — | **Viene marcada.** **Solo si el banco dio línea de crédito.** Una caja chica no entrega billetes que no tiene |
| **Activa** | — | Viene marcada |

Cierra con **Guardar**.

**La moneda no se cambia después del primer movimiento.** Si se equivocó, el camino es crear otra cuenta: cambiarla obligaría a reinterpretar como dólares todo lo que ya se registró en bolívares, y ningún saldo volvería a coincidir con el del banco.

#### Registrar dinero que entra o que sale

En la tarjeta de cada cuenta hay botones que escriben en el libro. No son intercambiables: cada uno responde a una situación distinta y así queda escrito en la línea.

| Botón | Cuándo se usa | Lo que dice la ventana |
| --- | --- | --- |
| **Saldo de apertura** | Solo aparece si la cuenta no tiene ningún movimiento | **Lo que había en la cuenta el día que empieza a llevarse aquí. Se registra una sola vez.** |
| **Ingreso** | Dinero que entró y no viene de una venta ya registrada | **Dinero que entró y no viene de una venta ya registrada.** |
| **Egreso** | Dinero que salió y no es el pago de una compra | **Dinero que salió y no es el pago de una compra: eso se registra desde la compra.** |
| **Ajustar** | Solo aparece si la cuenta ya tiene movimientos | **Solo cuando el banco dice otra cosa y ya se buscó el porqué. La diferencia queda escrita.** |

Los pasos son los mismos en los cuatro casos:

1. Pulse el botón en la tarjeta de la cuenta.
2. Escriba el **Monto**, en la moneda de la cuenta. En **Ajustar** el monto va **positivo si sobra dinero en la cuenta, negativo si falta**.
3. Escriba el **Concepto**. No aparece en el saldo de apertura.
4. En el egreso, elija la **Categoría**: sin ella, el gasto sale como «sin clasificar» en el centro de costos.
5. Rellene **De quién / a quién** y **Referencia** si es un ingreso o un egreso. Los dos son opcionales.
6. **Fecha**: si la deja en blanco, queda hoy.
7. Pulse **Registrar**.

El botón **Registrar** está apagado mientras el monto no sea mayor que cero —en el ajuste basta con que sea distinto de cero— y mientras el concepto sea demasiado corto. En el ajuste se exige una explicación más larga, porque un ajuste sin explicación es la única línea del libro que puede tapar un descuadre en vez de contarlo.

**Un pago a un proveedor no se registra aquí.** Se registra desde Pagos por hacer, para que el dinero y la orden queden atados: un egreso suelto bajaría el saldo pero dejaría la compra esperando pago para siempre.

#### Trasladar entre cuentas

Sirve para mover dinero de un sitio a otro sin que cuente como gasto ni como ingreso: **El mismo dinero cambiando de sitio. No cuenta como ingreso ni como gasto del mes.**

1. Pulse **Trasladar**.
2. Elija la **Cuenta de origen**. Cada opción se lee con el nombre de la cuenta y su saldo.
3. Escriba el **Monto**.
4. Elija la **Cuenta de destino**. La de origen ya no aparece en esta lista.
5. Si las dos cuentas son de monedas distintas, aparece **Monto en** la moneda del destino, y hay que llenarlo: **Se copia del comprobante: la casa de cambio no usa la tasa oficial.** El sistema no calcula un número que el banco pueda desmentir.
6. Rellene **Referencia** y **Fecha** si hace falta.
7. Pulse **Trasladar**.

Entre dos cuentas de la misma moneda **tiene que llegar exactamente lo que sale**. Si el banco cobró comisión, se registra aparte como un egreso: meterla dentro del traslado haría que el mismo dinero pareciera haber cambiado de valor al cambiar de sitio.

De aquí no sale ningún papel imprimible. Lo que produce esta pantalla son líneas en el libro de tesorería.

### 12.4 Pagos por hacer

**Administración › Compras › Pagos por hacer**

Es la cola de trabajo de quien paga: **Compras autorizadas pendientes de pago. Al pagarse, la compra queda a la espera de la recepción del material.**

**Por pagar a clientes.** Encima de la cola, cuando hay algo, sale una tarjeta con lo que la empresa **les debe a sus clientes**: **Pagaron una factura con material que valía más de lo que debían, y la diferencia se les devuelve en dinero.** Su botón **Pagar** pide de qué cuenta sale —solo cuentas en la misma moneda de la deuda—, cuánto, referencia y fecha, y escribe un egreso en el libro. Pide escritura sobre Tesorería.

**Pagos con material.** Si hay órdenes que se pagan con material, salen en un aviso aparte y no en la cola: no salen de una cuenta, se registran en su orden de compra.

#### Qué se ve

Arriba, dos tarjetas de resumen:

| Tarjeta | Qué muestra |
| --- | --- |
| **Por pagar** | Cuántas instrucciones esperan, y debajo cuántas llevan más de tres días |
| **Suma, con IGTF** | El total, **Al cambio de cada pago** |

Si alguna instrucción lleva más de una semana esperando, aparece un aviso: **Hay instrucciones esperando más de una semana.** El proveedor no reserva el material hasta que ve el pago, y la cotización tiene fecha de vencimiento.

Debajo está la **Cola de pagos**, con cuántos hay por pagar. Cada fila muestra el número de la orden, que es un enlace a la compra; el método; los días que lleva esperando, en naranja pasados tres días y en rojo pasados siete; el proveedor y el título de la compra; a dónde va el dinero, según el método —banco y número de cuenta, teléfono del pago móvil, correo o cuenta de Binance, o **Entregar a** y el nombre en efectivo—; el titular y su documento; y a la derecha el importe en su moneda, con el IGTF sumado cuando aplica.

Sobre la cola hay tres controles para armar las tandas:

| Control | Qué hace |
| --- | --- |
| **Prioridad** | Vacío es **Todas las prioridades** |
| **Unidad** | Vacío es **Todas las unidades**. Solo salen las que hoy tienen pagos pendientes |
| **Por dónde empezar** | El orden de la lista: **Antigüedad** —el de partida—, **Prioridad** o **Monto** |

**La lista se refresca sola**: lo que instruya Compras aparece aquí sin recargar la pantalla.

Si no hay nada pendiente: **Sin pagos pendientes**, con el texto **Aquí aparecen las órdenes autorizadas por Compras con método de pago indicado.**

#### Pagar

1. Busque la fila y pulse **Pagar**.
2. Se abre **Registrar el pago**. Arriba, el método y el importe, y un recuadro con el destino del dinero y el titular. Si hay IGTF, se dice cuánto sale en total y cuánto es de impuesto.
3. Elija la **Cuenta**: **Queda anotado en el pago. El sistema no lleva el saldo de las cuentas.** Solo salen las cuentas en la misma moneda de la instrucción; si no hay ninguna, la lista lo dice, y hay que crearla en **Bancos y cajas**. No es un olvido: pagar una instrucción en dólares desde una cuenta en bolívares obligaría al sistema a inventar la tasa a la que se hizo el cambio.
4. Escriba el **Número de referencia**: **El número que devolvió el banco o la plataforma.** En efectivo es opcional.
5. Rellene la **Fecha del pago** si no es hoy.
6. Pulse **Confirmar el pago**.

Si la cuenta no admite sobregiro y el pago la dejaría bajo cero, el libro lo frena al confirmar.

#### Pagar varias de una vez

Es lo que se usa cuando se va al banco a hacer la tanda del día.

Cada fila lleva **una casilla** a la izquierda, y solo la ve quien puede pagar. También está **Marcar los de una moneda**.

**Al marcar la primera, la moneda del lote queda fijada.** Las filas de otra moneda pierden su casilla y su botón **Pagar** mientras dure el lote: **el lote entero sale de una sola cuenta y con una sola referencia**, y una cuenta tiene una sola moneda.

Al pie aparece una barra con los pagos marcados y su suma, y a la derecha **Desmarcar** y **Registrar los N**. La ventana del lote pide la cuenta, la fecha y la referencia: **La misma para todos: es la tanda que devolvió el banco.**

**Si el banco devolvió una referencia por cada pago, no use el lote.** El lote escribe la misma en todos, y entonces el número del estado de cuenta deja de casar con el del sistema, que es justo lo que se mira cuando algo no cuadra.

### 12.5 Cuentas por pagar

**Administración › Compras › Pagos por hacer › Por proveedor**

Es la segunda pestaña de **Pagos por hacer**, y su título es **Cuentas por pagar**: **Deuda con cada proveedor por autorizaciones de compra pendientes de pago.** La cola sirve para pagar en orden; esta pantalla sirve para decidir a quién se le paga.

Arriba, la **Deuda total con proveedores** en dólares, y debajo cuántos proveedores y cuántos pagos autorizados la componen.

Luego, una tarjeta por proveedor, de mayor a menor deuda. En la cabecera van el nombre, el RIF, el total en dólares y, si la deuda más vieja pasa de siete días, una etiqueta roja con los días de la más antigua; entre cuatro y siete días, la etiqueta es naranja.

Dentro de cada tarjeta hay una tabla:

| Columna | Qué muestra |
| --- | --- |
| **Orden** | El número, que es un enlace al detalle de la compra |
| **Compra** | El título de la compra |
| **Autorizada** | La fecha en que se autorizó |
| **Monto** | El importe en la moneda de la instrucción y, debajo, el IGTF si aplica |

Si no se debe nada: **Sin deudas con proveedores**, con el texto **Todas las compras autorizadas están pagadas. Las compras aprobadas por el gerente aparecen aquí pendientes de pago.**

**Desde aquí no se paga.** Es una pantalla de solo consulta: no tiene filtros, ni acciones, ni botón de imprimir ni de exportar.

### 12.6 Cuentas por cobrar

Está en **Administración › Facturación › Cuentas por cobrar**, y la cuenta el capítulo 21 (21.4).

### 12.7 Libro de tesorería

**Administración › Tesorería › Libro de tesorería**

Es el libro contable del dinero: **Libro de ingresos y egresos. Los registros no se editan ni se eliminan: una corrección se asienta con el movimiento contrario, y ambos quedan visibles.** Aquí no se registra nada nuevo: se consulta, y si algo se registró mal, se escribe la línea contraria.

#### Qué se ve

Arriba hay **tres filtros**:

| Filtro | Qué hace |
| --- | --- |
| **Método de pago** | Empieza en **De cualquier forma** |
| **Moneda** | Empieza en **Todas** |
| **Rango de fechas** | Con atajos para los períodos de siempre |

No se filtra por cuenta: el libro de una sola cuenta está en **Reportes › Libro de una caja**.

La tabla tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Movimiento** | El número del asiento y, debajo, una etiqueta con el tipo |
| **Fecha** | La fecha del movimiento |
| **Método de pago** | Cómo se movió el dinero, y la moneda |
| **Concepto** | El texto y, debajo, la contraparte, la referencia y quién lo registró |
| **Monto** | Con signo más o menos, en la moneda del movimiento, y debajo en gris el equivalente en la otra moneda |

Los tipos que puede llevar la etiqueta son: **Saldo de apertura**, **Ingreso**, **Egreso**, **Pago a proveedor**, **IGTF**, **Comisión bancaria**, **Traslado entre cuentas**, **Ajuste** y **Reverso**. **El tipo se llama «Reverso» aunque el botón diga «Deshacer»**: es el nombre del asiento, no el del botón.

El equivalente en gris se calcula **con la tasa congelada del día del movimiento**, no con la de hoy. Así un pago de enero se puede comparar con uno de julio.

**La pantalla muestra las 200 líneas más recientes** de lo que piden los filtros, de la más nueva a la más vieja. No hay paginación: para llegar más atrás hay que acotar las fechas.

Si todavía no hay nada: **Sin movimientos registrados**, con el texto **Cada pago, ingreso o traslado se registra automáticamente en el libro.** Si los filtros no dejan nada: **Sin resultados**.

#### Deshacer una línea

1. Busque la línea equivocada.
2. Pulse **Deshacer**. Se abre la ventana con el número del movimiento y el texto **Se escribe el movimiento contrario. El equivocado se queda a la vista.** Así se entiende qué pasó.
3. Arriba verá un recuadro fijo con el concepto y el importe de lo que va a anular.
4. Escriba el **Motivo**. Mínimo diez letras. Ayuda: **Queda escrito en el movimiento nuevo.**
5. Confirme con **Deshacer**.

La línea original **se queda en el libro**. Lo que se escribe es una nueva, del mismo tamaño y en sentido contrario. Después, si hace falta, se registra la correcta.

**El botón Deshacer no aparece en cuatro casos**, y cada uno tiene su motivo:

- **La línea ya deshace otra.** Lo que ya se deshizo no se vuelve a deshacer: si la corrección estuvo mal, se registra el movimiento que corresponda.
- **La línea es el pago de una compra.** Deshacerla a solas dejaría la compra marcada como pagada y el dinero de vuelta en la cuenta (12.8).
- **La línea es una de las dos mitades de un traslado.** Deshacer solo esa devolvería el dinero al origen dejándolo también en el destino. Se deshace con un traslado en sentido contrario.
- **La línea es el pago de una nómina.** Deshacerla dejaría los recibos diciendo que se cobró y el banco diciendo que no salió nada.

Y a esos se suma el de siempre: **sin permiso de escritura sobre Tesorería, el botón tampoco se dibuja.**

### 12.8 Lo que conviene entender

#### Las cuentas van separadas por moneda, y no se mezclan

Es la primera decisión del módulo y la que más consecuencias tiene: **una cuenta en bolívares no guarda dólares.**

La razón es que el saldo de una cuenta existe para compararse con una sola cosa: lo que dice el banco. Mezclar las dos monedas en una cuenta obliga a inventar un saldo «equivalente» que ya no coincide con ningún estado de cuenta, y a partir de ahí no hay forma de saber si un descuadre es un error de registro o una diferencia de cambio.

De esa regla salen todas estas otras:

- La cuenta **no puede cambiar de moneda** una vez que tiene movimientos.
- Un pago **solo puede salir de una cuenta en la misma moneda de la instrucción**.
- Un traslado entre dos cuentas de la misma moneda **tiene que llegar completo**.
- Un traslado entre monedas distintas **exige escribir cuánto llegó**, porque ese número lo pone la casa de cambio y no el sistema.
- El saldo de cada cuenta se muestra **en su propia moneda**; solo el total de la cabecera se convierte, y con la tasa de hoy.

Hay tres tipos de cuenta y cada uno pide datos distintos: la **Cuenta bancaria** pide banco, número y titular, porque es lo que se necesita para conciliar; la **Caja / efectivo** pide un responsable, porque una caja chica no tiene estado de cuenta y lo único que responde por ella es una persona; y la **Billetera digital (Binance)** pide el correo de la plataforma o la dirección de la billetera, que es a donde llega el dinero.

**El sobregiro.** Las cuentas nacen con **Admite sobregiro** marcada. Solo tiene sentido dejarla así donde el banco haya dado línea de crédito: una caja chica no entrega billetes que no tiene, así que en una caja conviene desmarcarla. Desmarcada, el libro frena cualquier salida que deje la cuenta bajo cero.

#### El IGTF

Es el impuesto que grava los pagos hechos en divisas.

**Quién decide si se aplica.** El sistema lo propone en el momento en que Compras dice cómo se va a pagar: viene marcado cuando la moneda del pago no es el bolívar. Quien indica el pago puede desmarcar la casilla si esa operación no lo causa.

**Cuánto es.** Las pantallas muestran la alícuota escrita en sus propios textos: al indicar el pago se lee **Causa IGTF del 3%**, el cobro de una factura ofrece **Cobrarle el IGTF del 3% en esta línea**, y el concepto que queda en el libro es del estilo **IGTF 3% de la orden OC-2026-0002**. Este manual no fija ese porcentaje ni interpreta la ley: cuál es la alícuota vigente y cuándo cambia lo determina quien lleva la administración con su asesor.

**Cómo evita el sistema cobrarlo dos veces:**

1. **El monto del impuesto no se teclea: se calcula solo** a partir del monto del pago.
2. **Va en una línea aparte, no dentro del pago.** Al confirmar un pago se escriben dos líneas: **Pago a proveedor**, por el monto limpio, e **IGTF**, por el impuesto. Escrito aparte, se puede responder cuánto se pagó de impuesto en el mes sin desarmar cada pago.
3. **La segunda línea solo se escribe si hay impuesto que escribir.**
4. **Una instrucción no se puede pagar dos veces.** Al pagarla queda marcada como pagada, y un segundo intento choca con **Esta instrucción está en "PAGADA" y no se puede volver a pagar.**

En las ventas funciona al revés y también va aparte: el impuesto cobrado a un cliente entra como una línea propia, porque no es dinero de la empresa sino un impuesto que se recauda y se entrega. Y por lo mismo, **el IGTF cobrado no abona la factura**: el saldo del cliente baja solo por lo que abonó.

#### El diferencial cambiario

Cada línea del libro guarda **la tasa del día en que se registró**, congelada, y de ahí sale el equivalente que se ve en gris. Eso hace cada línea comparable con la del mes pasado, pero no es el diferencial cambiario: el sistema no reconoce ni contabiliza ganancia ni pérdida por ese motivo. Si hace falta reconocer una diferencia, se hace a mano con **Ajustar**, escribiendo qué se está reconociendo y por qué.

#### La conciliación bancaria

**Se concilia a mano**, con lo que lleva cada línea: su referencia, su fecha y su concepto. El saldo de cada cuenta se muestra en la moneda del banco, para comparar cifra contra cifra. Ninguna pantalla cruza el libro con el estado de cuenta del banco.

#### Por qué el libro no se edita ni se borra

Una línea registrada no se modifica y no se elimina. Nunca, para nadie, ni siquiera para la administración. La razón es la que hace útil al libro: un saldo que no cuadra se corrige con una línea nueva que lo explica, no borrando la que estaba mal. Es la única forma de que dentro de seis meses alguien pueda responder por qué un día salieron mil dólares de la caja.

Corregir tiene estos caminos, según qué se haya registrado mal:

1. **Deshacer** la línea, si es un ingreso, un egreso, un ajuste o un saldo de apertura.
2. **Trasladar en sentido contrario**, si lo que estuvo mal fue un traslado.
3. **El pago de una compra no tiene camino desde las pantallas.** El libro no lo deshace y la compra no deja devolver una instrucción ya pagada. Si un pago salió con la cuenta, el monto o la fecha equivocados, avise a la administración.

### 12.9 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Su usuario no tiene permiso para esta acción.» | Falta el permiso sobre el módulo | Pídalo a la administración |
| **Tesorería no está a su alcance** | No tiene lectura sobre Tesorería | Pídala a la administración |
| «Esta instrucción está en "PAGADA" y no se puede volver a pagar.» | Ese pago ya se hizo | Revise el libro: la línea ya está |
| «Falta el número de referencia de la transacción.» | Todo pago que no sea en efectivo necesita referencia | Copie el número que devolvió el banco o la plataforma |
| «La cuenta ya tiene movimientos en VES y no puede cambiar de moneda. Cree otra cuenta.» | Quiere cambiarle la moneda a una cuenta con historia | Cree otra cuenta en la moneda correcta y archive esta |
| «Esta cuenta ya tiene su saldo de apertura. Si estaba mal, corríjalo con un ajuste.» | El saldo de apertura se registra una sola vez | Pulse **Ajustar** y explique la diferencia |
| «Un ajuste de cero no ajusta nada.» | El monto del ajuste quedó en cero | Ponga la diferencia: positiva si sobra, negativa si falta |
| El nombre de la cuenta, seguido de cuánto tiene y de **No alcanza.** | La salida dejaría bajo cero una cuenta que no admite sobregiro | Si el dinero está, falta registrar su entrada: el saldo de apertura o el ingreso |
| «El origen y el destino son la misma cuenta.» | Eligió dos veces la misma cuenta | Cambie el destino |
| «Entre dos cuentas en VES debe llegar lo mismo que sale. Si el banco cobró comisión, regístrela aparte.» | Puso importes distintos entre dos cuentas de la misma moneda | Iguale los importes y registre la comisión como un egreso |
| «No hay tasa BCV registrada para el 04/08/2026 ni para ninguna fecha anterior. Regístrela en Sistema › Tasas de cambio.» | No hay ninguna tasa registrada en esa fecha ni antes | Regístrela en **Sistema › Tasas de cambio** y repita la operación |
| «El movimiento TES-000123 ya fue reversado.» | Esa línea ya se corrigió | Revise el libro: la corrección ya está |
| «La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.» al guardar una cuenta | Falta un dato que ese tipo de cuenta exige: banco, número y titular; un responsable; o el correo o la dirección de la billetera | Complete los datos del tipo de cuenta |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez. Lo que no se guardó, no quedó.» | Se cayó el internet | Reintente cuando vuelva la señal |

### 12.10 Reportes

Están en **Administración › Tesorería › Reportes**. Son cuatro, y los cuatro obedecen la misma regla: **nada se suma entre monedas**. Un bolívar y un dólar no son la misma cosa, así que no existe un total general: cada moneda va en su fila o en su sección.

Arriba se elige el **período** —por defecto, el mes en curso—, que manda sobre el resumen, los libros y los gastos. Cada reporte se abre en la vista previa, y desde ahí se descarga; la hoja de cálculo del cierre baja directamente.

| Reporte | Qué trae |
| --- | --- |
| **Resumen por moneda** | Una fila por moneda con **Debe**, **Haber**, **Saldo en cajas**, **Por pagar** y **Por cobrar**, y debajo el saldo de cada caja, banco y billetera. **Al tocar una moneda se abre su libro** |
| **Libro de una caja** | El libro clásico de siete columnas —fecha, caja, concepto, beneficiario, Debe, Haber y saldo— de la cuenta elegida, con su **saldo anterior** y su saldo al final |
| **Gastos por categoría** | En qué se fue el dinero: categoría, subcategoría, movimientos, monto y porcentaje, por moneda. **No cuenta los traslados** entre cuentas propias |
| **Cierre de mes** | El resultado del mes por moneda (ingresos, gastos, resultado) y cómo **empezó y terminó cada caja**, más los gastos del mes. En PDF y en **hoja de cálculo**, que además trae todos los movimientos del mes |

<p class="regla"><strong>En el resumen conviven dos clases de número, y el propio papel lo dice al pie.</strong> Debe y Haber suman lo movido <em>en el período</em>. Saldo en cajas, Por pagar y Por cobrar son <em>a hoy</em>, no al final del período.</p>

**Un mes cerrado vuelve a salir igual en sus totales.** El cierre no guarda una foto porque no le hace falta: el libro no se edita ni se borra, así que sumar septiembre dentro de un año da lo mismo que dio en septiembre. Lo único que puede cambiar es el reparto de **Gastos por categoría**, si después se clasifica un gasto que estaba sin clasificar. El **saldo inicial** de cada caja tampoco se guarda: es el final menos lo que se movió en el mes.

**Ni los traslados ni los saldos de apertura son ingresos o gastos.** Aparecen en el Debe y el Haber de cada caja —ahí sí se movió el dinero— pero no en el resultado del mes.

**Por cobrar** se lleva en bolívares y en dólares: lo facturado en otra divisa va en la fila del dólar por su equivalente. Quien no tiene permiso para ver lo que se debe o lo que deben ve esas columnas en cero.

### 12.11 El tablero

**Administración › Tesorería › Tablero**

La pantalla de entrada del módulo: **Saldos disponibles, su ubicación y pagos pendientes.** Arriba lleva un botón a **Bancos y cajas**.

Cuatro cifras:

| Cifra | Qué muestra |
| --- | --- |
| **En cuentas, en divisas** | Lo que hay en las cuentas activas en dólares, y debajo lo que hay en bolívares. Las cuentas en otras divisas no suman aquí |
| **Por pagar a proveedores** | Lo autorizado y sin pagar, sin el IGTF. Cuenta también los pagos con material, que la cola de Pagos por hacer aparta, así que las dos cifras pueden no coincidir |
| **Cuentas activas** | **Bancos y cajas en uso** |
| **Sin saldo de apertura** | Las cuentas activas que todavía no tienen ningún movimiento: **No suman al disponible hasta abrirlas**. Si no queda ninguna, **Todas abiertas** |

Debajo, los atajos del módulo agrupados en **Egresos**, **Ingresos** y **Movimientos**: **Pagos autorizados**, **Cuentas por pagar**, **Cuentas por cobrar**, **Mover entre cuentas**, **Libro de tesorería**, **Libro Mayor** y **Reportes**. A cada persona le salen solo los que su permiso alcanza.

El atajo **Mover entre cuentas** abre el libro de tesorería; el traslado en sí se hace con **Trasladar**, en **Bancos y cajas**.

### 12.12 El Libro Mayor

**Administración › Tesorería › Libro Mayor**

Son los dos libros fiscales que pide el SENIAT, en dos pestañas: **Compras** y **Ventas**. Arriba hay un solo filtro, **Mes**, que empieza en el mes pasado, y el botón **Descargar**, que baja el mes en hoja de cálculo.

**Compras.** **IVA pagado a los proveedores, deducible del IVA cobrado. Es uno de los dos libros que exige el SENIAT.** Trae el resumen del mes —compras exentas, base imponible, crédito fiscal y total, todo en bolívares a la tasa que congeló cada factura— y una fila por factura de proveedor, por fecha de emisión. Las facturas anuladas no entran. Si no hubo ninguna: **Si hubo compras, falta registrar la factura del proveedor. Sin ella su IVA no se puede descontar.**

**Ventas.** **IVA cobrado a declarar. Las facturas suman y las notas de crédito restan.** Trae el resumen —ventas exentas, base imponible, débito fiscal y total, en bolívares— y una fila por documento. Las facturas anuladas salen en cero con la etiqueta **Anulada**, porque la numeración de control tiene que correr sin huecos. Si el mes no tuvo ventas: **Un mes sin ventas se declara igualmente, en cero.**

Los dos archivos se llaman **libro-compras-AAAA-MM.csv** y **libro-ventas-AAAA-MM.csv**.

La pantalla pide lectura sobre Tesorería, pero los datos de cada libro piden además lectura sobre Compras o sobre Facturación. Quien abre la pestaña de Ventas sin permiso sobre Facturación la ve vacía.

## 13. Configuración

Configuración es donde se decide quién entra al sistema, a qué llega cada quien, qué datos de la empresa salen impresos en los papeles que emite y dónde quedan guardados los documentos legales. Es también donde vive el registro de auditoría, que anota todo lo que se escribe en el sistema.

La idea que conviene entender antes de tocar nada es que **aquí hay dos capas distintas de autorización**, y confundirlas es el error más caro del módulo:

- **La matriz de permisos por módulo** decide a qué llega cada rol y qué puede hacer ahí. Los tres niveles son una escalera, no tres casillas sueltas: control total incluye escritura, y escritura incluye lectura. Darle **escritura en Nómina** a un rol lo habilita para escribir en Nómina de verdad, no solo para ver la pantalla.
- **Los roles con nombre propio** guardan lo que no es acceso sino responsabilidad. **Gerente general** aprueba compras y nóminas; **Administrador del sistema** crea usuarios y reparte permisos. Eso no cuelga de ningún nivel de la escalera, y por eso no se puede repartir desde la matriz.

La razón de la segunda capa es la separación de tareas: si «control total en Compras» bastara para aprobar, el mismo comprador que arma la orden la firmaría. Y si la administración de usuarios colgara de un nivel, quien administra un módulo podría darse a sí mismo todos los demás.

Un efecto secundario que conviene saber: **cargar la tasa del BCV pasó a pedir escritura en Tasas de cambio.** Antes lo podía hacer cualquiera que entrara al sistema, y la tasa es con lo que se valora cada cotización, factura y recibo. Hoy la tienen administración, la gerencia general y recursos humanos; quien solo la consulta ve la pantalla completa pero sin el formulario.

### 13.1 Usuarios y permisos

**Sistema › Configuración › Usuarios y roles**

**Quién entra al sistema y a qué llega cada quien.**

Esta pantalla la maneja el rol de Administrador del sistema. Quien tenga permiso para verla pero no ese rol lee arriba un aviso naranja: **Estás viendo esta pantalla en solo lectura. Crear usuarios y cambiar permisos lo hace quien tiene el rol de administrador del sistema.** No aparecen **Nuevo usuario** ni **Nuevo rol**, no hay botones en las filas y las casillas de la matriz salen apagadas.

La pantalla tiene dos pestañas, como en MGG: **👤 Usuarios** y **🛡 Roles y permisos**. Desde el 9 de noviembre de 2026 no hay permisos extendidos ni restringidos por persona: lo que alguien puede hacer es la matriz de su único rol.

**El aviso de solo lectura vale para las dos primeras, no para la tercera.** El gerente general lo lee arriba y, sin embargo, **sí puede extender y retirar permisos**: esa pestaña la manejan el administrador del sistema y la gerencia general. Es lo único de esta pantalla que la gerencia puede usar de verdad.

#### La pestaña Usuarios

Arriba queda dicho cómo funciona el alta: **Las cuentas las crea la administración: no hay registro abierto. Quien entra lo hace con nombre de usuario, no con correo.** Buena parte de la plantilla no tiene correo.

La tabla tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Usuario** | El nombre de usuario. En su propia fila lleva la etiqueta **Tú** |
| **Nombre** | Nombre y apellido |
| **Cargo** | El cargo, si se llenó |
| **Ficha de personal** | Si la cuenta está relacionada con un trabajador. Ver abajo |
| **Rol** | Su único rol, con el punto de color del rol. Si no tiene: **Sin rol** |
| **Estado** | **Activo** o **Inactivo**, más el botón de la llave para cambiar la clave, el del muñeco para inactivar o reactivar y, cuando la cuenta ya está inactiva, el de la caja para archivarla |

Pulsar cualquier parte de la fila abre la ficha del usuario. Arriba están el selector **En uso** / **Archivados**, con el número de cuentas de cada lado, y desde el 9 de noviembre de 2026, como en MGG, **Buscar** (por usuario, nombre, cédula o rol), **Rol** (**Todos los roles** o uno) y **Estado** (**Todos los estados**, **Activos** o **Inactivos**).

#### La columna «Ficha de personal»

Es el espejo de lo que ya hace la ficha del trabajador, que dice si esa persona tiene cuenta. Aquí se lee al revés: si esa cuenta es de alguien de la plantilla.

| Lo que dice | Qué significa |
| --- | --- |
| **Ficha 0018 · Jesmary Barco** | La cuenta está atada a ese trabajador |
| En naranja: **Hay una ficha con su cédula** | No está atada, pero existe un trabajador con la misma cédula. **Es lo único de esta columna sobre lo que hay que hacer algo** |
| En gris | Ni atada ni hay ficha con esa cédula. Es lo normal en una cuenta de sistemas o de un tercero |

**Sirve para dos cosas distintas.** La primera es no darle dos identidades a la misma persona. La segunda es más útil de lo que parece: cuando alguien egresa, saber qué cuenta era suya es lo que evita que se quede abierta.

#### Crear un usuario

1. Entre en la pestaña **Usuarios**.
2. Pulse **Nuevo usuario**. La ventana avisa: **Los roles deciden a qué llega. Se pueden cambiar después.**
3. Escriba el **Nombre de usuario**. **De 3 a 32 caracteres: letras, números, punto y guion.** Se pasa solo a minúsculas y se le quitan los espacios.
4. Escriba el **Nombre y apellido**. Se escribe solo en mayúsculas y sin tildes.
5. Escriba la **Clave inicial**. **Mínimo 8 caracteres. Désela en persona y que la cambie.**
6. Rellene el **Cargo**, la **Cédula** y el **Teléfono** si los tiene. Los tres son opcionales, y los tres se guardan.
7. Elija su **Tipo de rol** (viene **Básico**). Debajo se lee la descripción del rol. Al lado, como en MGG, **+ Nuevo** crea un rol sin salir de la ficha (y queda elegido) y **⚙** abre la **Gestión de roles**.
8. Pulse **Guardar**. Aparece el aviso **Usuario p.ramirez creado. Dígale la clave en persona, no por escrito.**

La primera vez que esa persona entre, el sistema le obliga a ponerse una clave propia antes de dejarle ver nada. El motivo es que la clave que pone administración la saben dos personas, y mientras eso sea así la sesión existe pero no identifica a nadie.

Los roles que trae el sistema son **diez**, con la descripción que se lee al lado de cada casilla. 

| Rol | Qué dice el sistema de él |
| --- | --- |
| **Administrador del sistema** | **Puede todo. Se reserva a quien administra el sistema, no a la gerencia.** |
| **Gerente general** | **Única figura que aprueba una compra antes de que se pague.** |
| **Compras** | **Aprueba requisiciones, carga cotizaciones y prepara la orden.** |
| **Almacén** | **Recibe material, cuenta existencias y despacha.** |
| **Ventas** | **Cotiza, despacha material, factura y registra cobros.** |
| **Operaciones** | **Registra producción, voladuras y consumo en el frente.** |
| **Recursos humanos** | **Personal, asistencia y nómina.** |
| **Básico** | **Ve el panel y hace solicitudes de pedido. Es el rol con el que nace un usuario.** |
| **Consulta** | **Solo lectura.** |
| **Respaldo de la base** | **Puede descargar la copia completa de los datos. Es el archivo más sensible del sistema: no se reparte.** |

Una advertencia sobre el reparto de roles, y no es menor: el sistema se instala con el administrador teniendo todos los roles a la vez, para poder probar el circuito completo. **En operación real, el rol de Gerente general debe estar en manos de la gerencia y no del administrador del sistema.** Si quien carga la cotización es el mismo que la aprueba, el control no existe.

#### Editar un usuario, cambiarle la clave, inactivarlo

**Editar.** Pulse la fila. Se abre **Editar usuario**: **El nombre de usuario no cambia.** Es con lo que entra y con lo que quedó firmado lo que ya hizo. Cambia lo que haga falta y pulsa **Guardar**.

**Cambiar la clave.** Pulse el botón de la llave en la fila. Se abre **Cambiar la clave**, con un solo campo, **Clave nueva**, y la ayuda **Mínimo 8 caracteres.** Cambiarle la clave a alguien **cierra todas sus sesiones abiertas** y le obliga a ponerse una propia la próxima vez que entre. Es lo mismo que pasa con un usuario nuevo, y por el mismo motivo.

**Inactivar.** Pulse el botón del muñeco. La ventana explica qué pasa: **Se queda sin permiso para nada desde ya: si entra con su clave, ve el sistema vacío. Lo que hizo hasta hoy se conserva entero: su nombre sigue en lo que pidió, aprobó o pagó. Si se fue de malas, repónle además la clave desde la llave, que es lo que le cierra la sesión. Una vez inactivo, se puede archivar.** Y debajo: **Los usuarios no se borran.** Un documento firmado por alguien que ya no existe no serviría de nada. Al reactivar, el texto es **Recupera sus roles y sus permisos con la misma clave que tenía. Si no la recuerda, cámbiasela desde la llave.**

**Hasta el 4 de septiembre de 2026 esa ventana decía «Deja de poder entrar al sistema desde ya», y no era verdad.** Inactivar nunca ha cerrado la puerta: apaga los permisos. La persona puede seguir entrando con su clave y encontrarse el sistema vacío. Lo que de verdad le cierra la sesión es cambiarle la clave.

#### Archivar una cuenta

Una cuenta no se borra, pero tampoco tiene por qué quedarse para siempre en la lista de las que trabajan. **Archivar** la saca de **En uso** y la guarda en **Archivados** con la fecha, el motivo y quién la archivó.

**La regla: primero se inactiva, después se archiva.** El botón de la caja solo aparece en las filas que ya están inactivas. Y no es solo el botón: el sistema no deja archivar una cuenta encendida, ni encender una cuenta archivada.

1. Inactiva la cuenta con el botón del muñeco.
2. Pulse el botón de la caja. Se abre **Archivar a …** con el texto **Sale de la lista de en uso y queda en el archivo con la fecha, el motivo y su nombre. Sigue sin poder hacer nada, igual que inactivo, y su nombre sigue en todo lo que firmó. Para volver a encenderlo habrá que sacarlo del archivo primero.**
3. Escriba el **Motivo**. Es obligatorio, mínimo cuatro letras. Es lo que va a leer quien lo busque dentro de un año.
4. Pulse **Archivar**.

En **Archivados** cada fila muestra cuándo se archivó, quién lo hizo y el motivo, con el botón de la caja abierta para **Sacar del archivo**. Al sacarla, la cuenta vuelve a **En uso** pero **inactiva**: sacar algo del archivo no es decidir que la persona vuelve a entrar. Si tiene que entrar, se reactiva aparte con el muñeco.

**Quién puede archivar.** El administrador siempre. Y cualquier persona a la que se le dé la casilla **Archivar o sacar del archivo una cuenta** del módulo Usuarios, ya sea marcada en su rol o por un permiso extendido. Esa casilla no la concede ningún nivel del módulo: hay que darla a mano.

**Un usuario no se borra nunca.** No existe forma de hacerlo. Un usuario firmó cosas: pidió material, aprobó órdenes, pagó facturas. Borrarlo dejaría todos esos documentos firmados por nadie, que es exactamente lo mismo que no estar firmados.

#### La pestaña Roles y permisos

Desde el 7 de noviembre de 2026 esta pestaña trabaja como la de MGG: **todo es por casillas y se guarda solo**. Arriba a la derecha se lee en qué va: **💾 Los cambios se guardan automáticamente**, **⏳ Guardando…**, **✓ Guardado automáticamente** o **⚠ Error al guardar**. No hay botón Guardar.

**Los administradores tienen control total sobre todo**: todos los módulos, aprobar órdenes de compra, aprobar salidas, todas las pantallas de teléfono y el respaldo de la base. No hace falta marcarles nada.

**La solicitud de pedido la hace cualquier usuario.** Está arriba en el menú, debajo de **Panel**, para todos, y abre **Pedidos / Compras** (9.3). Quien no lleva compras ve solo **Solicitudes de Pedido**: crea las suyas con **+ Nueva solicitud** (código **SP-…**, con su **💬 WhatsApp de la SP**) y sigue en qué fase van; el resto del proceso —revisión del almacén, cotizar, aprobar la OC, pagar, recibir y finalizar— es de quien tenga el módulo **Compras** (9.1). **Aprobar las órdenes de compra y registrar su pago** es de Compras en control total, de administración y de quien esté en **Usuarios autorizados para aprobar** con **Aprobar órdenes de compra**. **Pide siempre a su nombre**: elegir a otro solicitante —un usuario u «Otra persona — no tiene usuario»— es de Compras, Operaciones, Almacén, Recursos humanos o de quien tenga Compras en escritura. Si no, cualquiera podría firmar un pedido como la gerencia.

##### Usuarios autorizados para aprobar

Es el primer recuadro. Es **una lista por persona**, aparte de los roles: aprobar es firmar, y la firma es de alguien, no de un cargo.

| Columna | Qué es |
| --- | --- |
| **Usuario** | Nombre, usuario y qué aprueba: **Aprueba compras y salidas**, **Aprueba órdenes de compra** o **Aprueba salidas** |
| **Aprobar órdenes de compra** | Casilla |
| **Aprobar salidas** | Casilla |
| **Firma** | La firma, o **Sin firma**. **Cargar firma** / **Cambiar** abre el editor (trazarla, escribirla o cargar una foto); la **✕** la quita |
| **Quitar** | Le quita todo. Pregunta antes: **… ya no podrá aprobar órdenes de compra ni salidas. Lo que ya aprobó se conserva con su firma.** |

- **Agregar usuario autorizado** abre una ventana: se elige el **Usuario** (solo activos que aún no están) y qué **Podrá**: **Aprobar órdenes de compra**, **Aprobar salidas** o **Ambas opciones**.
- Si se intenta desmarcar las dos casillas, sale: **Debe quedar al menos una opción. Para quitarle todo, use «Quitar».**
- Al estrenarla quedaron **Norbelis Sequea** (compras y salidas) y **Diana de la Rans** (salidas), que eran quienes aprobaban.
- Los administradores aprueban siempre, sin estar en la lista.

##### Buscar, gestionar y crear

- **Buscar rol**: filtra por nombre o descripción y dice **N de M roles**. **✕ Limpiar** lo vacía.
- **⚙ Gestionar** abre **Gestión de roles**: **Filtrar roles** y una tabla con todos los roles —color, nombre, **Sistema**, **📱 Solo teléfono**, descripción y cuántos usuarios—. **✎ Editar** corrige ahí mismo el nombre, la descripción, el color y **📱 Solo teléfono** (**Guardar** o **Cancelar**; Enter guarda y Escape cancela), y la **🗑** sale si el rol es propio y no tiene usuarios.
- **Nuevo rol**: **Nombre del rol** (la clave sale sola del nombre y se lee debajo: *clave: SUPERVISOR_DE_PATIO*), **Descripción**, **Color** y **📱 Solo teléfono**. Nace viendo el **Panel** y nada más.
- **Eliminar** pregunta antes: **Se eliminará el rol «…». Esto borra también sus permisos.** No se puede eliminar un rol del sistema ni uno que tenga usuarios.

##### Lo nuevo en cada tarjeta

- **El color** del rol, en la raya de arriba.
- **↺ Por defecto**: vuelve la matriz del rol a como estaba el 7 de noviembre de 2026 (o, si el rol es posterior, a solo **Panel** en lectura).
- **📱 Pantallas de teléfono**: una casilla por pantalla — **Surtidor**, **Cocina**, **Almacén** y **Compras**. La pantalla sola no abre los datos: hace falta además la lectura de su módulo. Si falta, avisa **No se abre: falta lectura en …**.
- **Solo teléfono**: entra directo a sus pantallas de teléfono y no ve las de escritorio. Sin pantallas marcadas avisa **Sin pantallas marcadas, este rol no tiene nada que abrir.**
- **💾 Respaldo de la base de datos**: una sola casilla. Deja generar, descargar y enviar por correo el respaldo. Ya no sale como fila de la matriz.

Hay una tarjeta por rol. En la cabecera van el nombre en mayúsculas, la etiqueta **Sistema** o **Propio**, la descripción y cuántos usuarios lo tienen — **3 usuarios asignados** o **Sin usuarios asignados** —, que está ahí para que se vea a cuánta gente afecta lo que vas a cambiar. Los roles propios llevan además **Editar** y, si nadie lo tiene asignado, **🗑 Eliminar**.

La tarjeta de **Administrador del sistema** no tiene botones y muestra: **El administrador llega a todo por definición. No se recorta.** Sus casillas están bloqueadas incluso para otro administrador, porque ese rol es la salida de emergencia: si alguien pudiera bajarle el nivel, un clic dejaría el sistema sin nadie capaz de volver a subirlo.

Dentro de cada tarjeta está la matriz, con estas columnas:

| Columna | Qué es |
| --- | --- |
| **Módulo** | El módulo del sistema |
| **Lectura** | Casilla |
| **Escritura** | Casilla |
| **Control total** | Casilla |

**Los módulos que aparecen en la matriz son once, en este orden:**

**Panel · Maquinaria · Combustible · Inventario · Asignaciones · Compras · Nómina · Tasas de cambio · Configuración · Usuarios y roles · Respaldo de la base**

Falta uno de los quince, y no es un olvido: **la matriz esconde los módulos que no se ofrecen** —hoy solo **Tesorería**—. Repartir permisos sobre lo que nadie puede abrir solo sirve para que alguien crea que tiene acceso a algo.

Explotación, Despachos y Ventas faltaban aquí hasta el 28 de agosto y ya aparecen, con lo que tuvieran repartido.

**Había un hueco al repartir Ventas y se cerró el 31 de agosto.** Quien tuviera **Ventas en Escritura** podía cambiar precios de venta subiendo una planilla de artículos, aunque poner precios desde su propia pantalla exigiera Total. Las dos puertas piden ya lo mismo: **Total**. Se corrigió antes de que nadie tuviera ese nivel, que era la condición — una vez repartido, subir el listón le habría quitado a alguien algo que ya usaba.

Los quince del sistema, para referencia, son:

| # | Módulo | |
| --- | --- | --- |
| 1 | **Panel** | |
| 2 | **Explotación** | |
| 3 | **Maquinaria** | |
| 4 | **Combustible** | |
| 5 | **Inventario** | |
| 6 | **Asignaciones** | |
| 7 | **Despachos** | |
| 8 | **Compras** | |
| 9 | **Ventas** | |
| 10 | **Nómina** | |
| 11 | **Tesorería** | *(retirada: no sale en la matriz)* |
| 12 | **Tasas de cambio** | |
| 13 | **Configuración** | |
| 14 | **Usuarios y roles** | |
| 15 | **Respaldo de la base** | |

**Lo que un módulo en obra tuviera repartido no se pierde**: sigue guardado aunque su columna no se vea, y vuelve a la matriz el día que el módulo vuelva al menú. Lo que no se puede es repartirlo mientras tanto.

**El Organigrama no tiene fila propia**: se gobierna con el permiso de Nómina.

**Qué significa cada nivel en la práctica:**

| Nivel | Qué le da al rol |
| --- | --- |
| Ninguna casilla marcada | El módulo no aparece en el menú. Si alguien escribe la dirección a mano, ve la tarjeta **Compras no está a su alcance** |
| **Lectura** | Entra al módulo y consulta lo que hay. No escribe nada |
| **Escritura** | Además de consultar, registra en ese módulo |
| **Control total** | El escalón más alto de la matriz: abre el módulo entero |

**Los tres niveles son una escalera, no tres opciones sueltas.** Marcar **Control total** marca también **Escritura** y **Lectura**; desmarcar **Lectura** apaga las tres. Es así porque escribir sin poder leer no significa nada, y una matriz que lo permitiera solo serviría para dejar gente con permisos que no se pueden usar.

Y la advertencia que conviene repetir: **ningún nivel de esta matriz convierte a nadie en gerente ni en administrador.** Marcarle **Control total** en Tesorería al rol de Almacén no le da el botón de pagar: seguirá chocando con la regla que exige el rol **Compras**, y esa no sale de esta matriz. Para prestarle a alguien una facultad concreta está la tercera pestaña, **Permisos extendidos**.

**La tarjeta de cada rol enseña solo los módulos a los que llega.** Desde el 5 de octubre de 2026 la matriz ya no lista los veintitantos módulos del sistema en cada tarjeta: la fila de un módulo aparece cuando el rol tiene algo en él, y desaparece al quitárselo todo. Un rol recién creado sale como una tarjeta corta que dice que no llega a ningún módulo todavía, igual de organizada que las demás.

**Y en un rol detallado, las casillas de cada módulo vienen plegadas.** En vez de desplegar las siete casillas de Compras y las once de Nómina una debajo de otra, la fila del módulo dice **cuántas tiene marcadas de cuántas hay** —*3 de 7 casillas*— y se abre con el triangulito cuando se van a tocar. Así la tarjeta de un rol detallado se lee de un vistazo en lugar de ser un rollo de cien renglones.

#### Cambiar un permiso

1. Entre en la pestaña **Roles y permisos**.
2. Busque la tarjeta del rol.
3. En la fila del módulo, marca o desmarca la casilla.
4. Para un módulo que la tarjeta no enseña, úsese el selector **Darle acceso a otro módulo**, al pie de la tarjeta: el módulo elegido aparece con sus casillas en blanco y ahí se marca lo que le toca. Si no se marca nada, la fila se va sola la próxima vez.

**Se guarda al instante.** No hay botón de guardar y no se pide confirmación. Y recuerda lo principal: **no le está dando permiso a una persona, se lo está dando a un rol.** Todos los que tengan ese rol quedan afectados por el mismo clic.

**El reparto se ajusta desde esta misma pantalla, así que la referencia buena es la matriz que tenga delante**, no una tabla impresa. Esta de aquí es orientativa y sirve para ver la forma que tiene el reparto:


Nómina, Tesorería y Ventas quedan fuera del rol de Consulta a propósito: «solo lectura» de lo que gana cada quien sigue siendo ver el sueldo de todo el mundo.

**El Respaldo de la base es la única excepción a que el administrador llegue a todo.** Ese módulo no se le da a nadie por el hecho de administrar el sistema: hace falta el rol **Respaldo de la base**. «Puede administrar el sistema» y «puede llevarse todos los datos de la empresa en un archivo» no son la misma autorización. Está explicado en 13.5.

#### Crear y editar roles

**Nuevo rol** abre la ventana de MGG. Avisa de dónde empieza: nace viendo solo el panel, y después se le da un nivel en cada módulo y sus **⭐ Acciones especiales**.

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Nombre del rol** | Sí | Es lo que se lee en la tarjeta. De él sale la clave interna, en mayúsculas y sin tildes, que no se puede cambiar después. Si ya existe, avisa **ya existe** |
| **Descripción** | No | Para qué sirve este rol |
| **Color** | No | La raya de la tarjeta |
| **📱 Solo teléfono** | No | Trabaja desde sus pantallas de teléfono; no ve las de escritorio |

**Un rol nuevo nace siempre con niveles por módulo**, como los diez roles de la casa: ninguno, lectura, escritura o control total. El alta ya no pregunta cómo repartirlo, y es a propósito — lo que una persona concreta necesite de más o de menos **no se arregla inventando un rol a su medida**, sino en las pestañas de **Permisos extendidos** y **Permisos restringidos**.

**Los roles «permiso por permiso» son la excepción, y se eligen al editar.** Esa clase apaga la escalera de niveles del módulo y obliga a marcar una por una cada cosa que la persona puede hacer; su tarjeta lo dice con la etiqueta **Detallado**. Si un rol quedó así sin querer, en su propia tarjeta se explica el camino de vuelta: **Editar** y elegir **Por módulo entero**, y entonces vuelve a mandar el nivel de cada módulo.

Al editar, la **Clave** queda bloqueada y la ventana lo dice: **La clave no cambia.** Hay otras partes del sistema que la nombran.

**Los roles que trae el sistema no se pueden borrar.** Solo se borran los que creó la empresa, y solo si no los tiene nadie. Si un rol del sistema sobra en alguien, el camino no es borrarlo sino quitárselo a quien no deba tenerlo: borrarlo dejaría sin dueño todas las reglas que lo nombran.

#### Cinco atajos entre el nivel y el rol

Hay una regla del sistema que no se ve en ninguna pantalla y explica muchas sorpresas: **para cinco casos, tener el nivel equivale a tener el rol.**

Cuando una acción pide un rol y no lo tiene, el sistema mira además si tiene el nivel equivalente. Si lo tiene, pasa.

| Tener este rol… | …es lo mismo que tener |
| --- | --- |
| **Recursos humanos** | Nómina en **escritura** |
| **Almacén** | Inventario en **escritura** |
| **Compras** | Compras en **control total** |
| **Operaciones** | Explotación en **escritura** |

**Compras va a control total y no a escritura, y no es un descuido.** «Compras en escritura» lo tienen también Operaciones y Recursos humanos, que son quienes **piden** material. Si el comprador y el que pide compartieran nivel, cualquiera podría confirmar un pedido o dar de alta un proveedor. **Pedir es escritura; comprar es total.**

**Esto solo vale para las acciones que piden un rol.** Las que piden un permiso de módulo no tienen atajo: ahí el nivel es el nivel y nada más.

**Y el administrador del sistema pasa siempre**, tenga o no el rol y tenga o no el nivel.

Es la razón por la que en este manual casi nunca se dice «este rol, y nadie más»: casi siempre hay una segunda puerta.

#### La pestaña «Permisos extendidos»

Es la tercera capa de autorización del sistema, y la más reciente. Las otras dos reparten por **rol**; esta presta una facultad **a una persona concreta y por un plazo**.

Nació de un caso real: el gerente general es el único que aprueba compras, y cuando no está, la empresa deja de comprar. Extenderle esa facultad a alguien de confianza por dos semanas resuelve el viaje sin repartirle el rol de gerente a nadie.

**Lo que se presta es una acción, no un módulo.** El sistema tiene un catálogo de unas **180 acciones** repartidas en dieciocho módulos —aprobar una compra, anular un carnet, autorizar un despacho sin guía—, y se extienden acciones sueltas, no el módulo como tal.

Con el botón **Extender un permiso** se pide:

| Campo | Detalle |
| --- | --- |
| **A quién** | Una persona activa del sistema |
| **Qué se le extiende** | Una o varias acciones del catálogo, agrupadas por módulo y con buscador. La misma justificación vale para todas. La ayuda dice el límite: *"Solo puede extender lo que usted mismo puede hacer."* |
| **Desde** | En blanco, desde hoy |
| **Hasta** | En blanco, **indefinida**. Conviene poner fecha |
| **Justificación** | Obligatoria: *"Por qué hace falta."* Dentro de un mes es lo único que va a explicar por qué esta persona pudo hacer esto |

**Para marcar muchas de una vez** está **Marcar todas**, encima de la lista: sin buscar nada marca el catálogo entero, y buscando algo —«compras»— marca solo las que se ven. Cada módulo tiene además su **todo el módulo**. Las que la persona ya tiene por su rol se saltan solas, y al terminar se dice en una línea cuántas fueron; las que no entraron por otra razón se listan con el porqué, y la ventana no se cierra hasta que se leen.

**Nadie puede extender lo que él mismo no puede hacer.** Es lo que impide que esta pantalla se use para escalar permisos: el administrador puede prestar cualquier cosa porque lo puede todo, pero el gerente general solo presta lo suyo.

**Lo que se hace con un permiso extendido queda marcado como tal.** No es lo mismo aprobar una compra porque es su puesto que aprobarla porque alguien le prestó la facultad: la orden impresa dice *bajo autorización de* seguido del nombre, y a quien la usa se le exige subir el papel que la respalda. Está contado en 9.5.

**Un permiso extendido se retira**, no se borra, y al retirarlo se pide **Por qué se retira**: queda el rastro de que existió, de quién lo dio, por qué y hasta cuándo.

**La lista va agrupada por persona, y recogida.** Desde el 5 de octubre de 2026 cada persona sale una sola vez, como una **ficha plegada** que dice su nombre, cuántos permisos vigentes tiene y en qué módulos: *«2 permisos · Compras · Tesorería»*. Se abre con el triangulito la que se quiera mirar, y sus permisos salen **agrupados por módulo**, cada uno con su motivo, quién lo autorizó y sus fechas. Primero van las personas con algo vigente.

**Buscar abre lo que encuentra**: al escribir en el buscador las fichas se despliegan solas, porque quien busca «aprobar compras» quiere ver el permiso y no la ficha cerrada de quien lo tiene. Con una sola persona en pantalla tampoco se recoge nada.

La pestaña **Permisos restringidos** —la cara contraria: quitarle a una persona concreta algo que su rol le daría— se lee exactamente igual, y tiene su mismo buscador: por persona, casilla, módulo, quién la puso o el motivo escrito.

**En las ventanas de extender y de restringir, el catálogo también viene plegado.** Son dieciocho módulos y unas 180 casillas: cada módulo dice cuántas lleva marcadas de cuántas tiene —*3/7*— y se abre el que se va a repartir. El enlace **todo el módulo** sigue a mano sin necesidad de abrirlo, y al escribir en el filtro los módulos que coinciden se despliegan solos.

#### Lo que ni siquiera el administrador puede hacer

Conviene saberlo antes de intentarlo, porque cada límite tiene su razón:

- **Recortarle permisos al propio rol de administrador.** Es la salida de emergencia del sistema: si se pudiera bajar, nadie podría volver a subirlo.
- **Desactivarse a sí mismo.**
- **Quedarse como último administrador activo y quitarse el rol o desactivarse.** Hay que nombrar a otro antes.
- **Borrar un rol del sistema.**
- **Borrar un usuario.**
- **Editar o borrar una línea del libro de tesorería o del registro de auditoría.**
- **Ver la clave de alguien.** Ninguna clave se guarda en un sitio donde se pueda leer, ni la vieja ni la nueva.

### 13.2 Datos de la empresa

**Sistema › Configuración › Datos de la empresa**

Guarda la identidad fiscal de la empresa: **Lo que dice el registro. Sale impreso en cada papel que emite el sistema.** De aquí salen los datos de los recibos, los carnets y las guías que emiten los demás módulos, así que un dato mal escrito aquí sale mal escrito en todas partes.

**Los trece papeles del sistema llevan la misma cabecera, y sale entera de esta pantalla.** Todos abren con la razón social, la actividad, el RIF y el domicilio fiscal, tal como estén aquí:

| Módulo | Papeles |
| --- | --- |
| Inventario | Nota de salida, acta de existencias, libro de movimientos, constancia de entrega |
| Combustible | Vale de combustible |
| Compras | Orden de compra, comprobante de pago |
| Ventas | Factura, cotización, nota de entrega |
| Nómina | Recibo de pago, ficha del trabajador, constancia de trabajo |

**El carnet es el único que no.** Mide 54 × 86 mm y tiene su propio diseño; no le cabe una cabecera de hoja A4.

**Cuatro campos forman el domicilio fiscal, y salen impresos juntos.** El sistema arma una sola dirección con **Domicilio fiscal**, **Ciudad**, **Estado** y **Zona postal**, en ese orden. Los cuatro figuran como opcionales porque el sistema funciona sin ellos, pero **una factura con el domicilio fiscal incompleto es una factura mal emitida**, y eso lo mira un fiscal. Llénalos los cuatro.

**El teléfono y el correo también salen impresos**, en el mismo renglón del RIF, si están cargados. Si los dos están vacíos, el renglón lleva solo el RIF y no queda ningún hueco.

**Solo pueden cambiarla el Administrador del sistema y el Gerente general.** Para el resto los campos salen apagados y en lugar del botón aparece: **Solo la gerencia y quien administra el sistema pueden cambiar estos datos.**

Si al RIF le quedan noventa días o menos para vencer, arriba del todo sale un aviso. En naranja si está por vencer — **El RIF vence el 04 jul 2028, dentro de 45 días.** — y en rojo si ya venció: **El RIF venció el 04 jul 2028. Con el RIF vencido no se puede facturar.** Va arriba del todo porque es lo único de esta pantalla que puede detener la operación de un día para otro.

La pantalla es un formulario largo, repartido en dos tarjetas.

**Identificación** — **La razón social va tal como está registrada, en mayúsculas y sin tildes.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **RIF** | Sí | Tiene que tener la forma **J-50209170-0**. Si no, sale debajo en rojo: **Debe ser como J-50209170-0.** |
| **Razón social** | Sí | Se escribe sola en mayúsculas y sin tildes |
| **Domicilio fiscal** | Conviene | La calle. Es la primera parte de la dirección impresa |
| **Ciudad** | Conviene | Segunda parte |
| **Estado** | Conviene | Tercera parte |
| **Zona postal** | Conviene | Va pegada al estado: **BOLIVAR 8001** |
| **Teléfono** | No | Sale junto al RIF en la cabecera de los papeles |
| **Correo** | No | Sale junto al RIF, detrás del teléfono |

**Registro fiscal** — **Del comprobante del SENIAT. Se actualiza cada vez que se renueva el RIF.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Inscripción** | No | Fecha |
| **Última actualización** | No | Fecha |
| **Vence** | No | Fecha. Es la que dispara el aviso de arriba |
| **N° de comprobante** | No | |
| **Gerencia regional** | No | |
| **Condición ante el IVA** | No | |
| **Retención de IVA** | No | **Porcentaje del impuesto causado que retienen los agentes de retención.** Solo se admite un valor entre 0 y 100 |

Se cierra con **Guardar cambios**, abajo a la derecha. Al terminar aparece **Guardado.** en verde. El botón está apagado mientras el RIF no tenga forma válida o la razón social esté vacía.

Estos datos salen del comprobante del SENIAT, no de la memoria de nadie. Cópielos del papel.

**No se puede tener más de una empresa.** El sistema lleva los datos de una sola.

### 13.3 Documentos legales

**Sistema › Configuración › Documentos legales**

Aquí se guardan los papeles de la empresa: el acta de alianza con la Gobernación, el comprobante del RIF, el registro mercantil, las concesiones y los permisos. **Los papeles de la empresa, guardados dentro del sistema y no en una carpeta pública.** La idea es poder consultarlos sin buscarlos en el correo de nadie.

Arriba hay un aviso fijo que conviene leer una vez: **Estos archivos no se publican en internet. Al abrir uno, el sistema firma una dirección contra la sesión de quien lo pide y esa dirección deja de servir a los diez minutos.**

#### Qué se ve

Una tarjeta por documento. Cada una muestra el nombre, una etiqueta con el tipo y, si caduca pronto, la etiqueta **Vencido** en rojo o los días que le quedan en naranja, a partir de los noventa días antes. Debajo, la línea de detalle: **Emitido el 04 jul 2025** — o **Sin fecha de emisión** —, la fecha de vencimiento si la tiene, y el peso del archivo. Luego la nota, si la lleva.

A la derecha van los botones: **Ver** para todos los que ven la lista, y para quien puede gestionarlos, un lápiz para corregir y una papelera para quitar.

**No hay buscador ni filtros.** Si todavía no hay nada: **Todavía no hay documentos cargados**, con el texto **El acta de alianza con la Gobernación, el comprobante del RIF, el registro mercantil y lo que haga falta van aquí.** y el botón **Cargar el primero**.

#### Quién ve y quién carga

Son dos grupos distintos:


Está repartido así a propósito: cargar y quitar papeles de la empresa es de la gerencia. Quien consulta estos papeles para hacer su trabajo hoy es compras, que paga contra ellos.

#### Cargar un documento

1. Pulse **Cargar documento**. La ventana dice lo que admite: **PDF o imagen, hasta 50 MB. Queda guardado dentro del sistema.**
2. Elija el **Tipo de documento**. Empieza en **Elige el tipo**.
3. Escriba el **Nombre**, mínimo tres letras, como lo buscará quien lo necesite dentro de un año. Se escribe solo en mayúsculas y sin tildes.
4. Elija el **Archivo**.
5. Rellene **Emitido el** y **Vence el** si las sabe. Las dos son opcionales; la ayuda de la segunda avisa cuando ese tipo de papel suele caducar.
6. Escriba una **Nota** si hace falta.
7. Pulse **Cargar**.

Los tipos disponibles son once, en este orden: **Alianza de la cantera – Gobernación**, **Registro Único de Información Fiscal (RIF)**, **Acta constitutiva**, **Acta de asamblea**, **Registro mercantil**, **Concesión minera**, **Permiso ambiental**, **Contrato**, **Solvencia**, **Poder o autorización** y **Otro documento**.

**Qué formatos admite: PDF, JPG, PNG y WEBP.** Cualquier otro no se puede elegir.

**Qué tamaño admite: hasta 50 MB.** Si el archivo se pasa, debajo aparece en rojo el nombre, su peso y el aviso de que pasa del tope, y el botón se apaga. El límite está puesto en 50 MB porque un acta escaneada con firmas y sellos pesa de verdad — la alianza con la Gobernación son 17 MB —; el tope existe para que nadie suba un vídeo, no para pelear con un escáner.

#### Corregir un documento sin volver a subirlo

**Sí se puede, y es lo normal.** Pulse el lápiz: **Cambia lo que haga falta. El archivo solo se toca si se sube uno nuevo.**

Se pueden cambiar el tipo, el nombre, las fechas y la nota sin que el archivo se mueva. El campo del archivo cambia de etiqueta a **Reemplazar el archivo** y queda opcional: **Déjalo vacío y se queda el que ya está. Solo elige uno si llegó una versión nueva del papel.** Con papeles de diecisiete megas, esa diferencia es la que hay entre corregir una fecha y no corregirla nunca.

Si sí eliges un archivo nuevo, el viejo se borra solo.

Ten cuidado con una cosa: **la fecha de vencimiento no puede ser anterior a la de emisión**, y el sistema lo rechaza. El aviso que aparece en ese caso todavía no está escrito en lenguaje llano, así que si al guardar sale un mensaje que no se entiende, revisa primero esas dos fechas.

#### Quitar un documento

Pulse la papelera. La ventana nombra el documento y lo dice sin rodeos: **… y también el archivo. Esto no se puede deshacer: si es el único ejemplar que queda, tendrá que volver a escanearlo.** Confirme con **Quitar**.

#### Ver y descargar

Pulsa **Ver** y el papel se abre a pantalla completa, en una ventana negra con el título arriba y el documento en el centro. Si es un PDF, desde ahí se puede pasar página, acercar e imprimir con los controles del navegador; si es una imagen —un acta fotografiada, por ejemplo— se ve entera y encajada en la ventana. Abajo hay dos botones, **Cerrar** y **Descargar**; la tecla **Escape** también cierra la vista.

En la lista, el icono de cada renglón dice cuál de las dos cosas es antes de pulsar.

Al descargar, el archivo se guarda con el nombre del documento y con la extensión que le corresponde —`.pdf` o la de la imagen—, y no con el nombre revuelto con el que estaba guardado, para que se pueda encontrar después en la carpeta de descargas.

**La dirección desde la que se abre deja de servir a los diez minutos.** No sirve para pasársela a nadie por mensaje: quien la reciba encontrará un enlace muerto. Si alguien necesita el papel, lo correcto es que lo abra desde el sistema con su propio usuario, y si no llega es porque su rol no debe verlo.

### 13.4 Auditoría

**Sistema › Configuración › Auditoría**

**Todo lo que se escribe en el sistema queda aquí, con la fecha, la hora y quién lo hizo. Esta pantalla la abre solo la administración.**

#### Qué registra

Todo lo que **se escribe**, en cinco clases de movimiento: **Creaciones**, **Modificaciones**, **Borrados**, **Entradas al sistema** y **Cambios de clave**. Se anota por debajo de las pantallas, así que da igual desde dónde venga el cambio: se escriba desde una pantalla, desde una operación automática o desde fuera del sistema, la línea queda anotada igual.

De cada movimiento guarda **cuándo**, **quién** — con el nombre que esa persona tenía ese día, no el de hoy —, **sobre qué**, una **referencia** que se pueda leer, **cómo estaba antes**, **cómo quedó después**, **qué cambió exactamente** y **desde qué dirección se hizo**.

Y hay cosas que **no** registra, cada una por su motivo. Conviene conocerlas, porque un hueco documentado no es un hueco: es una decisión que alguien puede discutir.

| Qué no registra | Por qué |
| --- | --- |
| Las consultas | Anota lo que cambia, no lo que se mira |
| El contador de los números de documento | |
| Las notificaciones | Leer un aviso no es un movimiento |
| Los renglones de los recibos de nómina | Serían cientos de líneas por una sola acción. El recibo y el período sí quedan anotados |
| Las claves | Que alguien cambió una clave sí se anota; cuál era, jamás |
| Las salidas del sistema | Se anota la entrada, no la salida: desde dentro no hay forma de distinguir «cerró sesión» de «se le venció la sesión», y escribir una por otra sería falso |

Y no hay nada anterior a su activación: **El registro empieza a llenarse desde que se activó. Lo que pasó antes de eso no está aquí, y no se puede inventar.**

#### Qué se ve

Arriba hay seis filtros:

| Filtro | Qué hace |
| --- | --- |
| **Buscar** | Texto libre. **Nombre, usuario, número de documento** |
| **Quién** | Empieza en **Cualquiera** |
| **Qué hizo** | Empieza en **Todo**. Opciones: **Creaciones**, **Modificaciones**, **Borrados**, **Entradas al sistema**, **Cambios de clave** |
| **Sobre qué** | Empieza en **Todo el sistema**. La lista se arma con lo que hay anotado |
| **Desde** | Fecha |
| **Hasta** | Fecha. Incluye el día entero elegido |

Debajo va el recuento — **Contando…**, **Ningún movimiento con estos filtros**, o el número de movimientos — y, si hay algún filtro puesto, el botón **Quitar filtros**.

La tabla tiene estas columnas:

| Columna | Qué muestra |
| --- | --- |
| **Cuándo** | Fecha y hora |
| **Quién** | El nombre y, debajo, el nombre de usuario, tal como eran ese día |
| **Qué hizo** | **Entró al sistema**, **Cambió una clave**, o creó, modificó o borró algo |
| **Sobre qué** | La referencia legible, o el número de la fila, o **sin referencia**. Debajo, qué campo cambió o cuántos |

Se ven sesenta movimientos por página, con los botones **Anterior** y **Siguiente** y el número de página en medio.

El botón **Ver** de cada fila abre el detalle: **Usuario**, **Sobre**, **Referencia** y **Desde**, que es la dirección desde la que se hizo, o **no registrada**. Si fue una modificación, aparece la tabla **Lo que cambió** con las columnas **Campo**, **Antes** y **Después**. Si fue un alta, **Como quedó**, con todo el contenido. Si fue un borrado, **Lo que había antes de borrarlo**, también entero.

Aquí **solo se mira y se filtra**. No hay botones de crear, editar ni borrar, y tampoco hay exportación a Excel ni a PDF.

#### Quién puede verla

**Solo el rol de Administrador del sistema.** Es la única pantalla del sistema que exige un rol por encima de la matriz de permisos: no se puede dar «Auditoría en lectura» a nadie, porque no aparece en la matriz de módulos como un permiso repartible.

Quien llegue escribiendo la dirección a mano ve una tarjeta: **Esto lo ve la administración**, con el texto **Solo para el rol de administrador.**

El motivo es el contenido, no la desconfianza. Los demás módulos se reparten sin problema: a alguien de tesorería se le puede dar Nómina en lectura. La auditoría no se reparte, porque es el registro de lo que ha hecho todo el mundo — incluida la propia administración — y quien la lee ve de una sentada los sueldos, las cédulas y las cuentas bancarias que pasaron por el sistema. Eso no es un permiso más: es una llave aparte.

El candado está puesto dos veces, y la segunda no sobra. Aunque alguien lograra abrir la pantalla, no recibiría ninguna línea; pero una pantalla vacía se lee como «no ha pasado nada», que en un registro de auditoría es exactamente la mentira que no puede contar. Por eso la pantalla ni siquiera se abre.

#### Por qué no se puede modificar ni borrar

Ninguna línea de la auditoría se cambia y ninguna se borra. No hay un botón para hacerlo, no hay una pantalla para hacerlo, y quien lo intente desde fuera choca con el mismo aviso: **El registro de auditoría no se modifica ni se borra. Es lo único que lo hace valer.**

La frase resume la razón entera, y conviene leerla despacio. Un registro que se puede editar o borrar no sirve para lo único que existe. Quien quisiera tapar algo tendría que empezar por tapar la prueba de que lo hizo, y eso es justamente lo que aquí no se puede.

Conviene decir también lo que no es. **La auditoría no está para vigilar a las personas.** Está para que las cifras se puedan sostener. Cuando el saldo de una cuenta no cuadra, cuando una existencia no aparece, cuando alguien pregunta por qué una orden se aprobó por ese monto, la respuesta no puede ser el recuerdo de nadie: tiene que ser una línea con fecha, hora y nombre. Sin ese registro, cualquier número del sistema es una afirmación que hay que creer. Con él, es un dato que se puede revisar.

De ahí sale otra decisión que a primera vista parece un descuido: **el registro no está atado a la ficha de los usuarios.** Es a propósito. Si lo estuviera, inactivar o modificar a una persona podría arrastrar su rastro, y el rastro de quien ya no está es justo el que hace falta el día que se investiga algo.

### 13.5 Respaldo de la base

**Configuración › Respaldo de la base**

Una copia de todos los datos del sistema, para guardarla fuera de aquí. Conviene bajarla antes de cualquier carga grande.

#### Quién puede

**Solo quien tenga el rol Respaldo de la base.** No lo abre nadie más, y **tampoco lo abre quien administra el sistema por el hecho de administrarlo**: en todo lo demás el administrador pasa por encima de la matriz de permisos, y aquí a propósito no. «Puede administrar el sistema» y «puede llevarse todos los datos de la empresa en un archivo» no son la misma autorización.

Un administrador sí puede otorgarse ese rol desde Usuarios y roles —esa llave no se le puede quitar sin dejar el sistema sin salida de emergencia—, pero tiene que hacerlo, y ese movimiento queda escrito en la auditoría con su nombre.

Quien entre sin el rol ve la pantalla, no el botón, y una explicación de por qué.

#### Qué lleva y qué no

**Lleva todos los datos**: personal, inventario, compras, ventas, tesorería, nómina y la bitácora de auditoría completa.

**No lleva las contraseñas.** Viven cifradas en otro sitio que el respaldo no toca. Al restaurar hay que volver a crear los usuarios.

**No lleva la estructura de la base**, que son las migraciones del repositorio. La pantalla lo dice en **Para reconstruir la base**: hacen falta las dos cosas y en ese orden —primero la estructura, después este archivo, que son los datos—.

#### Cómo se descarga

Pulsa **Descargar respaldo**. Una ventana repite qué es lo que va a bajar y hay que confirmarlo. El archivo se llama `respaldo-lacantera-AAAA-MM-DD-HHMM.sql`, con la fecha delante para que se ordenen solos en la carpeta cuando ya haya varios.

La pantalla dice cuántas tablas tiene la base, cuántas filas tiene aproximadamente, y cuándo fue el último respaldo y quién lo bajó.

#### Cuidado con este archivo

**Es el archivo más delicado que produce el sistema.** Lleva juntas las cédulas, los sueldos y las cuentas bancarias de todo el personal, los precios, los clientes y la bitácora entera. Todo lo que aquí dentro está repartido por permisos, ahí queda junto y **sin ninguna protección**: quien lo abra lo ve todo.

Guárdalo donde guardarías el libro de nómina en papel. No lo mandes por correo ni lo dejes en la carpeta de descargas de una computadora que usa más gente.

**Cada descarga queda anotada en la auditoría**, con el nombre de quien la pidió, la fecha y la hora.


### 13.6 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Esta acción la realiza: Administrador del sistema. Su usuario no tiene ese rol.» | Estás en la pantalla pero sin el rol que la maneja | Pide a administración que lo haga, o que te dé el rol |
| «Está viendo esta pantalla en solo lectura. Crear usuarios y cambiar permisos lo hace quien tiene el rol de administrador del sistema.» | Aviso, no error: se puede consultar pero no cambiar | Si necesita un cambio, pídalo a administración |
| «Asigne al menos un rol. Un usuario sin roles no puede hacer nada.» | Se intentó guardar un usuario sin marcar ningún rol | Marque al menos uno. **Básico** es el mínimo |
| «El usuario "p.ramirez" no es válido: de 3 a 32 caracteres, solo letras, números, punto, guion y guion bajo.» | El nombre de usuario tiene caracteres que no se admiten | Escríbalo con letras, números, punto y guion, sin espacios ni tildes |
| «El usuario "p.ramirez" ya existe.» | Ese nombre de usuario está ocupado | Elija otro. Si la persona ya tiene cuenta, búsquela en la lista y reactívela |
| «El usuario necesita un nombre.» | Falta el nombre y apellido | Escríbalo |
| «La clave debe tener al menos 8 caracteres.» | La clave inicial es demasiado corta | Pon una de ocho caracteres o más y dásela en persona |
| «Un usuario sin roles no puede hacer nada. Desactívelo en vez de dejarlo sin roles.» | Le quitó todos los roles a alguien que sigue activo | Si ya no trabaja aquí, inactívelo desde el botón del muñeco |
| «No puede desactivar su propio usuario.» | Estás intentando cerrarte la puerta a ti mismo | Que lo haga otro administrador |
| «Es el único administrador activo. Nombre otro antes de desactivarlo.» | Quedaría el sistema sin nadie que lo administre | Déle el rol de administrador a otra persona y repita |
| «Es el único administrador activo. Nombre otro antes de quitarle el rol.» | Lo mismo, quitando el rol en vez de desactivar | Nombre a otro administrador primero |
| «El administrador tiene acceso completo por definición y no se puede recortar.» | Se intentó mover las casillas del rol de administrador | No se pueden mover: es la salida de emergencia del sistema |
| «El código de un rol va en mayúsculas, sin espacios y con al menos tres letras. Por ejemplo: SUPERVISOR_PATIO.» | El código del rol nuevo no tiene la forma admitida | Escríbalo en mayúsculas, con guion bajo en vez de espacios |
| «El rol necesita un nombre.» | Falta el nombre del rol | Escríbalo: es lo que se lee en la tarjeta |
| «El rol "TESORERIA" es del sistema y no se puede borrar. Quíteselo a quien no deba tenerlo.» | Los roles del sistema no se borran | Quíteselo a quien no deba tenerlo, desde su ficha |
| «El rol todavía lo tienen 3 usuario(s). Quíteselo antes de borrarlo.» | El rol está en uso | Quíteselo a esas personas y vuelva a intentarlo |
| «Esta acción la realiza: Administrador del sistema o Gerente general. Su usuario no tiene ese rol.» | Los datos de la empresa y los documentos legales los cambian esos dos roles | Pídalo a la gerencia o a administración |
| «Solo la gerencia y quien administra el sistema pueden cambiar estos datos.» | Ve los datos de la empresa pero no los puede tocar | Pide el cambio a quien corresponda |
| «La razón social no puede quedar vacía.» | Falta la razón social | Cópiela del registro, tal como está inscrita |
| «El RIF "J-5020917" no tiene forma de RIF. Debe ser como J-50209170-0.» | El RIF está incompleto o mal escrito | Cópielo del comprobante, con la letra, el guion y el dígito final |
| «Póngale nombre al documento. Una lista de archivos sin nombre no se consulta.» | Falta el nombre del papel | Póngale el nombre con el que lo buscarían dentro de un año |
| «Falta el archivo.» | Se está cargando un documento nuevo sin elegir archivo | Elija el archivo. Al corregir uno ya cargado sí se puede dejar vacío |
| «acta.pdf · 62,3 MB — pasa del tope de 50 MB.» | El archivo pesa más de lo admitido | Escanéalo con menos resolución, o divídelo, y vuelve a intentarlo |
| «No se pudo subir el archivo: …» | La carga se cortó | Revise la conexión y repítala. Lo que no subió, no quedó |
| «No se pudo abrir el documento: …» | La dirección del papel no se pudo preparar | Recargue la pantalla y pulse **Ver** otra vez |
| «No se pudo preparar el documento.» | El visor no logró mostrar el papel | Cierra la vista y vuelve a abrirla. Si sigue, avisa a quien administra el sistema |
| «Esto lo ve la administración» | Llegaste a la Auditoría sin el rol de administrador | La auditoría no se reparte. Pide lo que necesites saber a quien administra el sistema |
| «El registro de auditoría no se modifica ni se borra. Es lo único que lo hace valer.» | Se intentó cambiar o quitar una línea del registro | No hay forma de hacerlo, ni la habrá. Es lo que sostiene las cifras |
| «Su usuario no tiene permiso para esta acción.» | Falta el permiso sobre el módulo | Pida el permiso a administración |
| «No hay conexión con el servidor. Revise la red e inténtelo otra vez.» | Se cayó el internet | Reintente cuando vuelva la señal. Lo que no se guardó, no quedó |

---

## 14. Las reglas que el sistema impone

Estas son las reglas que explican la mayoría de los casos en que el sistema no le deja avanzar. **No son fallas.** Cada una está puesta a propósito, y aquí se explica por qué.

### 14.1 Lo que se registra, se queda

Un movimiento de inventario no se modifica ni se elimina. Una nómina pagada no se anula. Una factura anulada se queda con su número. Un cobro anulado no desaparece: queda anulado y a la vista.

La razón es la misma en todos los casos. Si un dato se puede borrar, ningún número del sistema significa nada, porque siempre cabe la sospecha de que alguien arregló lo que no cuadraba. Corregir consiste en **escribir un movimiento nuevo que explique la corrección** —un reverso, un ajuste, una nota de crédito—, de modo que el error y su arreglo queden los dos visibles. Hasta un vale de combustible que se corrige conserva su número y queda marcado **Corregido**, con quién y cuándo.

Es más incómodo. También es lo único que hace que las cifras se puedan defender frente a un auditor, un socio o el SENIAT.

### 14.2 Una sola puerta para cada cosa

Un pesaje de la romana se usa en un solo despacho. Una guía de movilización ampara un solo viaje. Una salida deja una sola nota de entrega. Una nota de entrega que espera en una factura por autorizar no entra en otra.

Todas estas reglas dicen lo mismo de formas distintas: **dos puertas al mismo sitio es como se cuenta dos veces lo mismo**. Un ticket usado dos veces es un camión que pesó una vez y salió dos.

Cuando algo queda libre otra vez —al anular una nota, el ticket y la guía vuelven a quedar disponibles— es porque el hecho físico sigue siendo cierto: el camión se pesó igual.

### 14.3 Cada documento guarda su tasa

Un documento emitido hoy conserva para siempre la tasa de hoy. Si mañana el BCV publica otra, ese documento no cambia. Una nota de crédito toma la tasa de la factura que corrige, no la del día.

Esto elimina de raíz un problema clásico: que el informe en bolívares y el informe en dólares dejen de cuadrar entre sí. No pueden desincronizarse, porque cada línea lleva su propia tasa congelada.

### 14.4 No se saca lo que no hay

Ninguna operación puede dejar una existencia por debajo de cero: ni una salida, ni un traslado, ni un despacho, ni deshacer una entrada o una devolución.

Una existencia negativa no es un dato: es un error que alguien va a tener que deshacer más adelante, cuando ya nadie recuerde de dónde salió. Es preferible detenerse en el momento y registrar la entrada que falta.

### 14.5 Los documentos se numeran solos

Los números de los documentos los pone el sistema, en orden y sin repetir: el prefijo, el año y cuatro dígitos, como **NE-2026-0001**. Se reinician cada enero. Nadie los escribe a mano. El número de control de las facturas y las notas de crédito es la excepción: es una sola serie que no se reinicia (10.10).

Dos personas registrando al mismo tiempo nunca obtienen el mismo número. Y un documento que se anula se queda con su número.

### 14.6 Dos personas pueden trabajar a la vez

Cuando dos personas intentan actuar sobre el mismo documento, el mismo material o el mismo pesaje en el mismo instante, el sistema atiende a una y detiene a la otra con un aviso. Nunca deja que las dos avancen.

Es lo que impide que dos personas aprueben el mismo despacho, que dos despachos se lleven el mismo material del patio, o que un ticket de romana se gaste dos veces. Si le toca recibir el aviso, no perdió nada: vuelva a abrir el documento, compruebe cómo quedó y siga desde ahí.

### 14.7 Todo queda registrado

Cada operación guarda quién la hizo y cuándo. El registro de auditoría no se puede modificar ni borrar, y solo lo abre la administración (13.4).

No es vigilancia sobre las personas. Es lo que permite responder una pregunta concreta —quién autorizó este pago, quién anuló esta nota, quién cambió este precio— sin que la respuesta dependa de la memoria o la buena voluntad de nadie. Un sistema donde no se puede responder eso no sirve para controlar nada.

### 14.8 Las excepciones se conceden, pero se anotan

Hay **dos maneras** de salirse de una regla, y conviene no confundirlas.

**La primera es por control total sobre el módulo.** Algunas reglas admiten excepción para quien tenga el escalón más alto: facturar a crédito por encima del límite del cliente, o corregir un vale de combustible de otro día. La facultad viene del nivel de permiso.

**La segunda es por una casilla**, que no viene del nivel sino de que alguien le dio a una persona una facultad concreta: vender por debajo del precio mínimo o dar un renglón sin cargo, aprobar despachos, autorizar facturas. Y entre las casillas, **los permisos extendidos**, que se prestan a una persona y por un plazo: aprobar una compra sin ser el gerente general es el caso típico. Está contado en 13.1.

**Todas quedan registradas en la auditoría**, con el nombre de quien actuó. Nunca pasan en silencio.

**Y el permiso extendido deja además rastro en el papel.** Quien aprueba una compra con un permiso prestado no firma como si fuera suyo: la orden impresa dice **Bajo autorización de** seguido del nombre de quien se lo extendió, y el sistema le pide subir el papel que lo respalda. **El respaldo se pide solo ahí**: a quien actúa por su puesto no se le pide nada, porque no hay nada que justificar.

### 14.9 Sobre la separación de funciones

La regla es que quien pide algo no sea quien lo aprueba. **En tres sitios la impone el sistema**, comparando quién es quién:

- **Un despacho** no lo aprueba quien lo pidió (10.6).
- **Una solicitud de salida** no la aprueba quien la pidió (26.2).
- **Una factura** no la autoriza quien la preparó (21.2).

En los tres, el sistema responde aunque la persona tenga la casilla: «Una factura no la autoriza quien la preparó.»

**En compras, no.** Al aprobar una compra el sistema no compara identidades, así que una persona con los dos permisos —pedir y aprobar— puede recorrer sola el circuito. Tampoco compara a quien aprueba con quien recibe el material.

Se dice aquí con claridad porque es la diferencia entre un control real y uno supuesto. Donde el sistema no lo impone, la protección consiste en **no darle a la misma persona el permiso de pedir y el de aprobar**, y en revisar la auditoría con regularidad. El capítulo 13 explica cómo se reparten los permisos.

---

## 15. Lo que el sistema no hace, y dónde tener cuidado

Este capítulo reúne lo que el sistema **no hace** y los puntos donde conviene tener cuidado, para que nadie organice su trabajo contando con algo que no puede hacer.

Lo que hoy está escondido del menú —Despachos entero y tres pantallas de Explotación— está explicado en 1.5 y no se repite aquí: **este capítulo habla de lo que falta, no de lo que está escondido.**

### 15.1 Puntos donde hay que tener cuidado

Estos no son cosas que falten, sino cosas que hoy pueden salir mal si nadie las sabe. Son las más importantes del capítulo.

**Una compra se puede pagar dos veces por caminos distintos.** El dinero puede salir por la instrucción de pago de la orden, en **Pagos por hacer**, y también por el pago registrado sobre la factura del proveedor. Los dos descuentan de una cuenta real y **el sistema no los cruza**: si la orden ya se pagó por su instrucción, su factura nace debiendo el total igual. Las dos pantallas lo avisan, pero no lo impiden. Hasta que eso se cruce, conviene acordar en la empresa un solo camino y usar siempre ese. La compra directa no tiene el problema: su factura nace ya descontada.

**El sistema pregunta con qué entrega el proveedor, pero no comprueba que se cumpla.** Antes de pagar hay que declarar si entrega **Nota de entrega** o **Factura**, y sin eso no se puede pagar. Lo que no hay es una pantalla que enseñe cuáles prometieron factura y no la registraron. El cotejo sigue siendo trabajo de la oficina.

**Con qué entrega el proveedor no se corrige desde la pantalla.** Se declara una vez, en la ficha de la compra, y después solo se lee. Si una orden quedó sin declarar, la pantalla no ofrece dónde hacerlo, y esa orden no se puede pagar.

**Una factura de proveedor cubre una sola orden.** Si el proveedor factura dos órdenes en un mismo papel, el sistema no lo puede registrar.

**Liquidar va antes que dar de baja.** Los botones **Liquidar** y **Anticipo** de prestaciones solo aparecen mientras la persona está activa. El camino es liquidar y después **Pagar y dar de baja**, que la saca de la nómina en el mismo paso. Si se le da de baja por otro lado antes de liquidar, la liquidación ya no se puede calcular desde la pantalla. Y **dar de baja no le cierra la entrada al sistema**: si la persona tenía usuario, se desactiva aparte, en **Configuración › Usuarios y roles**.

**El anticipo de prestaciones se puede descontar dos veces.** Existe como concepto en las novedades del período y también como operación propia en la pantalla de prestaciones, y la liquidación solo ve el segundo. Si se carga por los dos lados, se descuenta dos veces. Use uno solo.

**Las tasas se registran solas, y solo se enmiendan el mismo día.** El sistema toma varias veces al día el dólar y el euro que publica el BCV, y el USDT del mercado entre particulares de Binance. El USDT es una referencia de mercado, no una publicación con respaldo: conviene mirarlo en **Tasas de cambio** el mismo día, porque pasado ese día una tasa ya no se enmienda. Si la toma del USDT se frena —porque falta el dólar del día o la cifra se sale de lo razonable—, los documentos se valoran con la última registrada, y la pantalla lo dice.

### 15.2 Lo que falta dentro de módulos que sí funcionan

**Costo de producción.** Lo que entra al inventario por producción entra valorado en cero. **Centro de costo** ya calcula un **Costo por m³** y un **Precio sugerido por m³**, pero solo con lo que hoy tiene de dónde salir —la propia tarjeta dice qué incluye—: la nómina y el combustible no entran. Y ese costo no pasa al inventario. Consecuencia práctica: **el valor en dólares del material producido no es una cifra en la que apoyarse.**

**En Compras.**

- No hay matriz de aprobación por monto: toda compra del tablero necesita una sola aprobación, valga lo que valga, y la **Compra directa** —que registra una compra ya hecha— no pasa por aprobación.
- La factura del proveedor nace desde la ficha de su compra y lleva su orden dentro, pero **el sistema no cruza las cifras**: no compara lo pedido con lo recibido y lo facturado. Ese cotejo lo sigue haciendo la persona.
- La **Retención de IVA** se propone sola al elegir el proveedor, si está marcado como contribuyente especial. La de ISLR se escribe a mano. **No se imprime comprobante de retención.**
- Lo que se debe por facturas no llega a **Compras › Pagos por hacer › Por proveedor**, que lee solo las instrucciones de pago de las órdenes.
- Se imprimen la orden de compra, las cotizaciones recibidas y el comprobante de pago. **El tablero, no.**

**En Inventario.** Un artículo se puede corregir y borrar, pero **su código no se escribe a mano**: es con lo que se pide en el almacén y ya está impreso en lo emitido. Si el artículo cambió de categoría y el prefijo ya no le cuadra, el botón **Ponerle el código que le toca** lo renumera, mientras no haya salido en ningún papel. **Borrar solo funciona mientras nada lo haya tocado**; en cuanto aparece en una orden o en un movimiento, el camino es desactivarlo. El administrador tiene además **Eliminar duplicado**, para el artículo repetido que solo tiene movimientos: los reversa y lo desactiva, sin generar ninguna salida.

**En Despachos**, hoy escondido (1.5). El sistema comprueba el cliente, el tipo, el estado y la vigencia de los papeles, pero **no compara cifras**: ni las toneladas de la guía contra los renglones, ni el peso neto del ticket contra la nota —salvo cuando la nota lleva un solo renglón en toneladas, que toma el neto de la romana—. Cuadrar eso sigue siendo trabajo de la persona. Además, la nota despachada sin guía **no se marca en ninguna pantalla**.

**En Facturación.** **No hay nota de débito**, que es el papel contrario a la de crédito: para cobrarle de más a un cliente al que se le facturó de menos, hoy hay que emitir otra factura. La factura directa admite descuento en cada renglón, pero no un descuento sobre el total. **La nota de crédito no se imprime**: se registra, entra en el libro de ventas y lleva su número de control propio, pero el papel que se le entrega al cliente se hace por fuera.

**La factura impresa no está completa ante el SENIAT.** Tiene el número, el número de control, el RIF de las dos partes, la dirección del cliente, la fecha, el vencimiento, la condición de pago, la retención, la tasa del día, la **base imponible** y el **total exento** (21.2), y el IGTF cuando corresponde. **Le falta el desglose por alícuota**: cada factura lleva una sola alícuota, así que una factura mixta no se puede expresar.

**Los datos de la imprenta y la alícuota general del IVA se escriben** en **Configuración › Datos de la empresa**, y la factura los imprime (21.2).

**En Nómina.** Aunque la mayoría de los parámetros se cargan en pantalla, **algunas cifras de ley de las prestaciones están escritas por dentro** y no se pueden corregir desde ninguna pantalla: si la ley cambia, hay que pedir que las cambien. **Desde la ficha del trabajador no se registra dotación ni asignación**: sus tarjetas **Dotación** y **Asignación** son de solo lectura, y el botón **Entregar** manda a otra pantalla, que abre en asignación aunque se pulse desde la dotación. Lo que sí funciona es que **la persona ya llega puesta** cuando se entra desde la dotación (18.4). Y una ausencia anotada como incidencia **no descuenta sola de la nómina**.

**En las incidencias del personal.** Si se elige un tipo que no pide reposo —**Conflicto**, **Llegada tarde** u **Otra**— y a la vez se marca **Varios días**, el campo de los días de reposo no se dibuja y el guardado falla con un mensaje que no dice por qué: «La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.» **Para varios días, use un tipo que pida reposo.** Anotar la duración en el motivo solo sirve si no se marca **Varios días**.

**El combustible que entra sin costo abarata lo que sale de su tanque.** Lo trasladado desde otra empresa del grupo se carga con la casilla **Sin costo** y entra en cero, en un tanque aparte que no admite lo que tiene precio. Mientras esté en cero, **el costo por máquina de lo que salga de ese tanque queda por debajo de lo que de verdad cuesta**. El tanque aparte impide que contamine al resto (20.6), pero no inventa la cifra que falta. Si algún día se sabe lo que se pagó, se puede poner con **Corregir el costo** en **Inventario › Inventario › Existencias**, que pide un permiso propio; lo que ya salió a cero no cambia.

**El 3 % de obra social de la alianza se guarda y no se calcula.** El convenio con la Gobernación tiene tres porcentajes: 14 % para la Gobernación, 86 % para la empresa y un 3 % sobre los ingresos netos destinado a obra social. Los dos primeros los calcula la base, pero **ninguna pantalla los enseña todavía**; el tercero está guardado y no lo aplica nadie. Como 14 y 86 ya suman cien, ese 3 % no sale del mismo bruto: o sale de la parte de la empresa, o es una obligación aparte, y eso en el sistema no está resuelto.

**En Tesorería.** No hay conciliación bancaria: ninguna pantalla cruza el libro con el estado de cuenta del banco. Lo más cercano es **Ajustar el saldo**, en **Bancos y cajas**, que deja escrita la diferencia a mano. Tampoco se calcula el diferencial cambiario; lo que sí existe es la tasa congelada en cada línea.

### 15.3 Detalles de la pantalla que conviene conocer

- **Mantener sesión abierta**, en la pantalla de entrar, no cambia nada: la sesión se guarda siempre, se marque o no.
- **Olvidé mi contraseña** no lleva a ninguna parte. La clave la repone la administración, desde **Configuración › Usuarios y roles**.
- **Las cifras del panel son reales**: salen de lo registrado en el sistema, y ninguna es de ejemplo.
- **Las listas largas se cortan en los registros más recientes.** No tienen páginas —la única que las tiene es Auditoría—, pero muchas tienen filtro de fechas, y acotando las fechas se llega a lo antiguo. Los topes que más se notan:

| Lista | Cuántos enseña |
| --- | --- |
| **Inventario › Inventario › Movimientos** | Los 1000 más recientes, y avisa si hay más |
| **Salidas y traslados › 📜 Historial** | Los 200 más recientes, y avisa si hay más |
| **Salidas y traslados › ↘ Salidas** | Las 1000 solicitudes más recientes; cada columna del tablero enseña diez y el resto está en **📚 Histórico** |
| **Compras › Recepciones** (flujo anterior) y **Tesorería › Libro de tesorería** | 200 |
| **Facturación** (facturas, notas de crédito y notas de entrega), **Ventas › Cotizaciones** y los vales de **Combustible** | 200 |
| **Salidas y traslados › ↔ Traslados**, **Compras › Historial de directas** y **Maquinaria › Historial de taller** | 300 |
| **Compras › Proveedores › Facturas recibidas** | 400 |
| El historial de **Tasas de cambio** | 60 por moneda |

- **Qué se descarga hoy.** Casi todo papel del sistema baja en PDF: la orden y las cotizaciones de compra, el comprobante de pago, la cotización de venta, la factura, la nota de entrega, la nota de salida y la de traslado, el vale de combustible, la constancia de entrega, el acta de existencias y el libro de movimientos, los recibos de pago, la ficha y la constancia del trabajador, el carnet —también en imagen—, el organigrama, el cierre de caja, los reportes de tesorería y el registro de viajes. En hoja de cálculo bajan los libros de compras y de ventas, el cierre de tesorería, el pago de viajes y el registro de auditoría; en Excel, la planilla de control de despacho, los visitantes, los contactos y las plantillas de carga. Los contactos bajan además como tarjetas para el teléfono. **El respaldo de la base baja comprimido en .zip**, y también se puede mandar por correo. **La nota de crédito no tiene papel.**


---

## 16. Preguntas frecuentes

**¿Puedo usar el sistema desde mi teléfono?**
Sí. Solo hace falta un navegador e internet, con el mismo usuario y la misma clave. No hay aplicación que instalar. El teléfono está pensado para el trabajo de patio —el surtidor de combustible tiene su propia vista de teléfono (20.4)—; las tareas de oficina, como procesar la nómina o aprobar compras, son más cómodas en la computadora.

**Se me fue el internet mientras registraba algo. ¿Se perdió?**
Si no llegó a guardarse, sí. El sistema necesita conexión para guardar y no trabaja sin señal. Vuelva a registrarlo cuando vuelva el internet.

**Busco un módulo en el menú y no está. ¿Se borró?**
No. Cada persona ve solo los módulos sobre los que tiene permiso (3.1), y además hay unas pocas pantallas que no están en el menú para nadie. El apartado 1.5 trae la lista entera del menú y dice cuáles son esas.

**Escribí la dirección de una pantalla y me salió «En construcción».**
Es lo previsto: esa pantalla existe, pero no está en el menú, y lo que se haga ahí puede perderse o no cuadrar con el resto. No es un problema de permisos: pedir el permiso no lo cambia.

**¿Por qué no veo el mismo menú que mi compañero?**
Porque tienen permisos distintos. Cada quien ve los módulos que necesita para su trabajo. No es una falla.

**¿Cómo llego rápido a una pantalla sin recorrer el menú?**
Con **Ctrl+K**, en cualquier momento. Encuentra pantallas y también documentos: el número de una orden de compra, el RIF de un proveedor, la cédula de un trabajador, la placa de un camión. Y entiende cómo habla la gente: «convertir» lleva a la calculadora de tasas, «stock» a Existencias, «gasoil» a Combustible.

**Entré y no veo ningún módulo.**
Su usuario existe, pero todavía no tiene permisos asignados. Pídaselos a la administración.

**Veo la pantalla, pero no me aparece ningún botón para registrar.**
Su permiso sobre ese módulo es de consulta. Ver y registrar son dos permisos distintos.

**Me aparece un botón, lo pulso y el sistema me dice que no tengo permiso.**
Pasa: algunos botones se ven aunque la acción pida algo más. El mensaje dice qué falta —un rol, una casilla o un nivel— y eso es lo que se pide a la administración.

**¿Los precios se escriben con punto o con coma?**
Con lo que tenga a mano: **el sistema entiende las dos**. Escriba «3,20» o «3.20», guarda tres con veinte. En Venezuela el decimal es la coma, y el teclado del teléfono la ofrece.

**Pegué «1.500,25» copiado de una factura y salió bien. ¿Y «1.500» a secas?**
Cuando hay dos separadores, el decimal es el último y el otro es de millar: «1.500,25» son mil quinientos con veinticinco. Pero **«1.500» a secas el sistema lo lee como uno y medio**, porque con un solo separador manda el decimal, y no hay forma de acertar siempre. **Para mil quinientos, escríbalo sin punto: 1500.**

**En un campo de número no me deja escribir letras.**
Es a propósito. Esos campos aceptan cifras, un solo separador decimal y el signo menos delante, y nada más.

**Se perdió el carnet de un trabajador. ¿Qué hago?**
Entre en su ficha, tarjeta del carnet, y pulse **Se perdió: anular y emitir otro**. Sale uno nuevo con un código nuevo, y **el anterior queda anulado**: si alguien lo encuentra y lo escanea, la página dirá que no vale. Si el carnet no se perdió y solo hace falta otra copia impresa, use **Imprimir el carnet**, que no anula nada.

**¿Puedo mandar a la imprenta un solo reverso para todos los carnets?**
**No.** El reverso lleva el código QR que identifica a esa persona, así que cada uno es distinto. Un reverso repetido haría que todos los carnets apuntaran al mismo trabajador.

**Un dato está mal. ¿Lo corrijo?**
Depende de qué sea. Los catálogos —clientes, proveedores, almacenes— se corrigen normalmente. Los movimientos y los documentos ya emitidos no se editan: se corrigen con un documento nuevo que explica la corrección (14.1). Si no tiene claro cuál es el caso, pregunte antes de tocar nada.

**Me equivoqué al crear un artículo. ¿Lo borro?**
Se corrige con el lápiz del catálogo. Y se puede borrar **solo mientras nada lo haya tocado**: en cuanto aparece en un documento o en un movimiento, el sistema responde «Este artículo ya se usó en documentos o movimientos, así que borrarlo dejaría esa historia sin sentido. Desactívelo: deja de ofrecerse en los formularios y lo ya emitido sigue cuadrando.» Aun así, conviene revisar el nombre y la unidad antes de guardar.

**Tengo que cargar cien artículos. ¿Uno por uno?**
No. Con el botón **Cargar por planilla** del **Catálogo de artículos**: se baja la plantilla, se llena en Excel, se sube y el sistema enseña qué va a pasar con cada fila antes de escribir nada. Sirve también para corregir los que ya están. Está en 7.10.

**Tengo diez cascos, pero no me deja entregar ninguno.**
Porque están todos en manos de alguien. Existir y estar disponible no es lo mismo: lo prestado sigue contando como existencia —es de la empresa— pero no se puede volver a entregar. En Existencias se lee **0 disponibles · 10 en manos de alguien**.

**¿Dónde veo todo lo que le ha pasado a un artículo?**
En su trazabilidad. Se abre con **📋** en su fila de la pantalla de inventario, o pulsando su fila en el **Catálogo de artículos**: el kardex lista todo lo que movió existencia, con el saldo que quedó en cada almacén, la fecha y el nombre de quien lo registró, y **Préstamos y taller**, al final, las entregas, devoluciones y viajes al taller (7.9).

**El sistema me dice que no hay material, pero yo lo estoy viendo en el patio.**
Falta registrar su entrada. Regístrela, o haga un conteo físico, desde **Inventario › Inventario › Existencias** (7.4), y después repita la operación.

**¿Hace falta la guía de movilización para despachar?**
No en el sistema: es opcional. Si el despacho lleva guía, se elige al pedirlo (10.6).

**¿Quién puede ver lo que yo hago?**
Todo queda registrado: quién, cuándo y qué cambió. Ese registro lo consulta la administración (13.4). No es vigilancia sobre las personas: es el requisito que hace confiables las cifras de todos.

**¿Por qué el sistema no dice si me equivoqué en el usuario o en la clave?**
A propósito. Si lo dijera, cualquiera podría averiguar qué usuarios existen probando nombres.

**Nadie me tiene que pedir la clave.**
Ni la administración, ni sistemas, ni la gerencia. Nadie necesita su clave para hacer su trabajo. Si alguien se la pide, no la dé y avise.

---

## 17. A quién acudir

| Situación | A quién |
| --- | --- |
| No puedo entrar, olvidé la clave, no tengo permisos | Administración |
| La tasa del día está mal o no se ha cargado | Administración |
| Un dato de un documento está equivocado | A su supervisor, antes de tocar nada |
| Una cifra no cuadra y no sé por qué | A su supervisor |
| El camión espera y falta un papel | A su supervisor |
| El sistema muestra un error o se comporta raro | Sistemas |

Al reportar un problema a sistemas, la información que sirve es siempre la misma:

1. **En qué pantalla estaba.**
2. **Qué botón pulsó.**
3. **Qué decía exactamente el mensaje.**

Una fotografía de la pantalla ahorra media hora de ida y vuelta. Si el mensaje trae un número de documento, cópielo tal cual.

---

## 18. Asignaciones

**Va al final del documento y no entre el 7 y el 8, que es donde le tocaría por el menú.** El motivo es el mismo por el que los capítulos no se reordenan cuando un módulo entra o sale: meterlo en medio correría diez números debajo de quien tiene el manual impreso, y rompería las remisiones —«ver 11.9», «está en 13.2»— que hay repartidas por todo el documento.

Es lo que se le entrega a una persona: el casco, las botas, el uniforme, el juego de llaves para montar una banda. Y lo que pasa después: que vuelva, que se pierda, que se rompa, o que haya que descontarlo.

**Existir no es estar disponible.** Un casco prestado sigue contando como existencia —es de la empresa, nadie lo compró de nuevo— pero no se puede volver a entregar. Es la misma idea de 7.12 y aquí es donde se ve: la ficha de un artículo dice **0 disponible · 10 en manos de alguien**.

**Dotación y asignación no se distinguen por si vuelve, sino por para qué se dio.**

| | Qué es |
| --- | --- |
| **Dotación** | Lo que le toca por su cargo: casco, botas, uniforme, equipo |
| **Asignación** | Lo que se le dio para una faena concreta y hay que recuperar |

Una laptop es dotación y vuelve; unas mascarillas son dotación y se gastan; un kit de llaves para montar una banda es asignación. **Si un bien vuelve o no lo dice cada artículo en el catálogo**, en su campo **Al entregarlo a una persona** (7.8), y eso es un eje aparte.

### 18.1 Quién entra y quién puede entregar

Hay dos puertas y hoy dan el mismo resultado, pero salen de sitios distintos y conviene saberlo porque el día que alguien toque los permisos dejarán de coincidir.

**La primera es el permiso sobre Asignaciones**, el de la matriz que se reparte en Configuración (13.1).

**La segunda es el rol.** Los botones que entregan y que cierran casos solo se dibujan para **Almacén**, **Recursos humanos** y **Administrador**. No sale de la matriz: está escrito en la pantalla.

Hoy los dos conjuntos son el mismo, así que nadie ve un botón que luego le falle. **Si algún día administración le da escritura a otro rol y ese rol no ve los botones, no es una falla del permiso: es que la pantalla mira el rol.**

### 18.2 Quién tiene qué

**Operación › Asignaciones › Quién tiene qué**

La pantalla lo dice: *"Quién tiene qué, desde cuándo, y qué queda por entregar. Lo que vuelve no descuenta del almacén: el bien sigue siendo de la empresa."*

Dos filtros: **Buscar** —acepta el trabajador, la ficha, la cédula o el artículo— y **Almacén**. Si no hay nada que enseñar, la pantalla lo dice: **Sin bienes disponibles para asignar**.

La columna del estado dice en qué quedó cada cosa:

| Etiqueta | Qué significa |
| --- | --- |
| **Entregado** | Se gastó al usarlo. No hay nada que devolver |
| **En su poder** | Lo tiene, y se le va a pedir de vuelta |
| **Devuelta** | Ya volvió |
| **Perdida** | No apareció |
| **Dañada** | Volvió rota o dejó de servir |
| **Repuesta** | El caso se cerró: se le descontó, la repuso o se le exoneró |

Desde aquí se saca la **Constancia de entrega**, que es el papel que firma quien recibe.

**Informe PDF**, en la cabecera, pide un rango de fechas y arma un papel con el alcance del período —cuántas entregas, cuántas son préstamo y cuántas dotación, cuántas siguen sin devolver, cuántas se devolvieron y cuántas se perdieron o dañaron— y una tabla con cada entrega del período, con su estado. Es el mismo molde que el informe de Alimentación (25.6): se ve antes de descargar.

### 18.3 Entregar a un trabajador

**No está en el menú.** Se llega por el botón de la cabecera de **Quién tiene qué**.

La pantalla lo resume: *"Varias cosas de una vez. Lo que vuelve queda a su nombre; lo que se gasta sale del almacén."*

1. En **A quién y de dónde**: el **Trabajador**, el **Almacén** del que sale y la **Fecha**. Si lo entregado hay que recuperarlo, se pone una **Fecha límite**.
2. En **Qué se lleva**, se escriben las cantidades. La ayuda lo dice: *"Deja en blanco lo que no se entrega."*
3. La **Nota** es opcional, y su ejemplo dice para qué sirve: *"Para qué frente, quién autorizó."*

Si el almacén elegido no tiene nada entregable, la pantalla lo dice en vez de enseñar una lista vacía: **Sin bienes disponibles en este almacén**.

**Se entrega de varias cosas a la vez a propósito.** Un trabajador que empieza se lleva casco, botas y uniforme en el mismo acto, y hacerlo en tres pantallas es tres veces la misma ficha.

### 18.4 Dotación por cargo

**Operación › Asignaciones › Dotación por cargo**

*"Qué le corresponde a cada puesto y cada cuánto se repone. De aquí sale la lista de a quién le toca hoy."*

Se define una vez por cargo y sirve para todos los que lo tengan. La ventana **Dotación del cargo** pide: **Cargo**, **Artículo**, **Cantidad**, **Frecuencia de reposición (meses)** y una **Nota**. Si todavía no hay ninguna, la pantalla dice **Sin dotación definida**.

Arriba está la tarjeta **A quién le toca ahora**, que es lo que se mira todos los días: quién debería tener algo y no lo tiene, o lo tiene vencido.

**Ojo con esta trampa, que hace perder tiempo:** esa lista **solo ve a quien tenga un cargo del tabulador en su ficha**. Un trabajador con el cargo escrito a mano, sin cargo del tabulador asignado, **no aparece nunca**, por mucha dotación que le corresponda. Si falta alguien en esa lista, lo primero que hay que revisar es su ficha en **Nómina › Personal**, no la dotación.

#### Entregar desde aquí

Hay dos caminos, y responden a dos formas de trabajar.

**Por la lista**, cuando se va bajando por los pendientes: cada persona lleva un botón **Entregar** en su primer renglón. Se lleva a la pantalla de entrega **con ella puesta y con todo lo que se le debe**, no solo el renglón que se pulsó — quien llega al almacén se lleva de una vez lo suyo, y tres botones iguales en tres renglones seguidos harían pensar que entregan cosas distintas.

**Por la persona**, cuando llega alguien concreto: el botón **Entregar a alguien**, arriba, que abre **Entregarle la dotación a alguien**. Se elige el **Cargo** —que es solo un filtro para acortar la lista, y se puede dejar en blanco— y después **A quién**. La ventana enseña lo que se le va a entregar antes de continuar.

| Si la persona… | Se propone |
| --- | --- |
| Debe algo | **Lo que se le debe ahora mismo** |
| Está al día | **Esto es lo que corresponde a su cargo**, por si hay que reponerle unas botas rotas antes de tiempo |
| No tiene cargo del tabulador | Nada: el sistema no sabe qué le toca. Se entrega a mano desde **Quién tiene qué** |

**Lo que le toca se rellena al elegir el almacén, no antes.** Lo que le corresponde por su cargo no tiene por qué estar en el almacén desde el que se entrega hoy, y **lo que no esté se dice**: sale un aviso con el nombre de lo que falta. Se le entrega lo que sí hay y el resto después.

**Las cantidades se pueden corregir.** Vienen propuestas, no impuestas: el sistema sabe qué le toca, no cuántas botas quedan en la caja.

### 18.5 Incidencias

**Operación › Asignaciones › Incidencias**

*"Bienes perdidos o dañados que siguen sin resolverse. Falta decidir qué pasa con quien los tenía."*

**No es lo mismo que las incidencias de la ficha del trabajador.** Aquí una incidencia es *un bien perdido o dañado*; allí (11.4) es *algo que le pasó a una persona* —una enfermedad, una ausencia, un conflicto—. Comparten palabra y nada más.

Al abrir un caso, la ventana lleva el artículo y el nombre, y arriba dice lo que costaba: **Costaba $ 45,50 el día que se perdió.** Hay que elegir una de tres:

| Opción | Qué hace |
| --- | --- |
| **Se le descuenta** | *"Va como deducción en la nómina del período."* |
| **La repuso** | *"Trajo otra. Entra al almacén por su recepción, no desde aquí."* |
| **No se le cobra** | *"Se rompió trabajando o se decidió no cobrársela."* |

La **Nota** *"queda en el registro de la asignación"*. Se cierra con **Cerrar el caso**.

#### Qué pasa de verdad al elegir «Se le descuenta»

Esto conviene entenderlo antes de pulsarlo, porque **sale del sueldo de una persona**.

El sistema **mete una deducción de verdad en la nómina**: por el costo del bien **en dólares**, en el último período que todavía admita cambios, y con una nota que deja rastro —el número de la asignación, el artículo, la cantidad y el motivo—, que es lo que se lee en el recibo.

Tres cosas que hay que saber:

**No se puede descontar lo que no tiene costo.** Si la herramienta no tiene costo calculado, el sistema no deja y lo dice: *«Esa herramienta no tiene costo calculado, así que no hay cuánto descontar. Sáldela con reposición o exoneración.»*

**Si no hay ningún período abierto, tampoco.** El mensaje es: *«No hay ningún período de nómina que admita cambios donde cargar el descuento. Abra el período, o sáldela con reposición o exoneración.»*

**Si el período ya está calculado, hay que volver a calcularlo.** La deducción entra igual, pero el recibo no la recoge hasta que se recalcule. El sistema no lo avisa: es cosa de quien lleva la nómina acordarse.

### 18.6 El módulo avisa solo

Asignaciones es de los pocos sitios del sistema que trabajan sin que nadie abra la pantalla. Hay dos avisos automáticos:

| Cuándo | Qué avisa | A quién |
| --- | --- | --- |
| **Todos los días** | Cada asignación cuya fecha de vuelta ya pasó y sigue sin devolver, con el número, la persona y los días de retraso | Almacén y administración |
| **Los lunes** | A quién le toca dotación y no la tiene | Almacén y administración |

**El aviso de retraso sale una sola vez por asignación**, no todos los días hasta que vuelva. Es deliberado: un aviso que se repite se deja de leer.

### 18.7 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Esa herramienta no tiene costo calculado, así que no hay cuánto descontar. Sáldela con reposición o exoneración.» | El artículo no tiene costo | Ciérrelo como reposición o exoneración |
| «No hay ningún período de nómina que admita cambios donde cargar el descuento. Abra el período, o sáldela con reposición o exoneración.» | Ningún período en borrador ni calculado | Abra el período en Nómina, o cierre el caso de otra forma |
| «Esa asignación está … : solo se cierra lo que tuvo una incidencia.» —el estado va en el hueco— | El bien ya volvió, o nunca tuvo incidencia | No hay nada que cerrar |
| **Sin bienes disponibles en este almacén** | El almacén elegido está sin existencias entregables | Elija otro almacén, o cargue la entrada primero |
| No aparece el botón de entregar | Su rol no es Almacén, Recursos humanos ni Administrador | Pídalo a administración |

---

## 19. Maquinaria

Es la flota: cada excavadora, cada cargador, cada planta y cada camión, con lo que lleva trabajado y **cuánto le falta para su próximo mantenimiento**. La pantalla lo resume: **Equipos y camiones: uso acumulado, margen hasta el próximo mantenimiento y capacidad de carga.**

**La idea que hay que entender antes de nada es el horómetro.** Una máquina no se mantiene por calendario sino por horas de trabajo, y el sistema no las adivina: **alguien las anota**. De ahí sale todo lo demás: cuándo toca el taller, cuántos litros por hora consume, si vale lo que cuesta.

El menú **Maquinaria** tiene dos pantallas: **Equipos** e **Historial de taller**.

### 19.1 Quién entra y quién puede registrar

| Qué | Lo decide |
| --- | --- |
| Ver la flota, las fichas y el historial de taller | El módulo **Maquinaria** en la matriz de permisos (13.1) |
| Registrar y editar máquinas, anotar el horómetro, meterlas y sacarlas del taller, cambiar su estado | **Maquinaria** en escritura |
| Dar de alta y corregir un camión | **Maquinaria** o **Despachos** en escritura, o la casilla **Dar de alta y corregir un vehículo** |
| Asignar o traspasar el chofer de un camión | **Maquinaria** o **Despachos** en escritura, o su casilla |
| Poner la carga útil de un camión | La casilla **Poner la carga útil de un camión** |

A quien solo tiene lectura, cada máquina le ofrece **Ver** en vez de **Editar**, y no le aparecen los botones que escriben.

### 19.2 Equipos

**Operación › Maquinaria › Equipos**

Arriba, los botones **Historial de taller**, **Nueva máquina** —para excavadoras, cargadores, plantas, generadores y vehículos livianos, lo que lleva horómetro y taller— y **Nuevo camión** (19.7).

Si alguna máquina pasó su tope de horas, lo primero de la pantalla es el aviso de cuántas son.

#### Cómo se mira la flota

Debajo, tres mandos:

- **De quién**, si hay más de un dueño: **Todas** o cada empresa propietaria. Cambia lo que dicen las cifras, no solo la lista.
- **De qué clase**, si hay más de una: **Todo**, **Maquinaria** —lo que trabaja en la mina—, **Vehículo liviano** —lo que lleva gente y encargos; los camiones de carga van aparte— y **Equipo** —una planta, un generador—.
- **Cómo verla**: **Fichas** (cada equipo con su detalle y sus botones), **Lista** (una línea por máquina) o **Patio** (solo el código y cómo está, todo en una pantalla). No filtra nada: cambia cómo se mira lo mismo.

Después, una tarjeta por estado con cuántas máquinas hay en cada uno; pulsar una filtra la lista por ese estado. La de las activas avisa, si las hay, de cuántas pasaron su tope o cuántas hay que atender.

Y la barra de búsqueda: **Buscar** —por código, nombre, marca, serial, placa o transportista— y **Tipo**, si hay más de uno. Si hay máquinas que atender, el atajo **Ver solo las N que hay que atender** las deja solas; **Quitar los filtros** vuelve a todo. Al lado, la cuenta: cuántas máquinas se ven de cuántas, y cuántos camiones.

Sin máquinas registradas: **Sin máquinas registradas**, con **Cargar la primera**. Si la búsqueda no encuentra nada: **Sin resultados**. **Las máquinas desincorporadas solo se muestran al filtrar por ese estado.**

#### El semáforo de mantenimiento

Es lo primero que se mira, y ordena la lista: lo peor arriba.

| Semáforo | Qué significa |
| --- | --- |
| **Dentro del intervalo** | Casi no se ve: lo normal no debe llamar la atención |
| **Aviso**, en ámbar | Pasó el primer umbral. Hay que ir pensando en programarlo |
| **Alarma**, en naranja | Quedan pocas horas para el tope |
| **Tope superado**, en rojo y titilando | **No debería estar trabajando** |

**El rojo titila a propósito.** Una máquina que se pasó del tope sigue arrancando —el sistema no apaga motores— pero cada hora que trabaja así se paga después, y más cara.

**El tope que se mide no es siempre el configurado en la máquina.** Si el último mantenimiento cerrado fijó un intervalo propio para ese ciclo (19.5), el semáforo —y el «Desde el último mantenimiento»— se miden contra ese número hasta el próximo mantenimiento. Sin un intervalo propio, es el tope de siempre.

#### El estado

Es otra cosa distinta del semáforo: el semáforo dice **si le toca taller**; el estado dice **dónde está**.

| Estado | Qué significa |
| --- | --- |
| **Activa** | Trabajando o asignada a un frente |
| **En espera** | Sana y disponible, sin asignar |
| **En el taller** | Dentro, con una orden abierta. Lo pone solo el taller (19.5) |
| **Fuera de servicio** | Averiada o parada sin fecha. No se puede mandar a trabajar |
| **Desincorporada** | Ya no es de la flota. Se conserva por su historial |

**Una máquina no se borra: se desincorpora.** Su historial —lo que consumió, lo que costó tenerla— es justamente lo que sirve para decidir sobre la siguiente.

**Cambiar estado** abre **Estado de** y la máquina: **Estado actual: … «Fuera de servicio» si se dañó; «desincorporada» si ya no es de la empresa.** Para fuera de servicio o desincorporada hay que escribir el **Motivo**, que **queda en la ficha de la máquina y se avisa a operaciones.** Una máquina en el taller no cambia de estado a mano: sale cerrando su mantenimiento.

#### Los botones de cada máquina

En la vista de fichas, cada máquina lleva su semáforo, su estado, el operador, cuántas horas lleva desde el último mantenimiento y la fecha de la última lectura, y los botones **Horómetro**, **Meter al taller** —o **Sacar del taller**, si está dentro—, **Cambiar estado** y **Editar**.

### 19.3 Anotar el horómetro

**Es la tarea diaria del módulo, y de ella depende todo lo demás.**

**Horómetro** abre la ventana de esa máquina: **Copie las dos lecturas del horómetro.** Se piden la **Fecha**, la lectura **Inicial** y la **Final**, y debajo se lee cuánto trabajó: **Trabajó 8 horas ese día.** Si ese día ya tiene lectura, el botón dice **Corregir la lectura**.

**No se anota la diferencia, se anotan las dos lecturas.** Quien copia dos números del tablero se equivoca menos que quien hace una resta de cabeza en el patio, y si algo no cuadra, las dos lecturas dejan ver dónde.

**Un horómetro no retrocede.** La lectura de un día no puede arrancar por debajo de donde terminó la del día anterior, y el sistema lo dice con los dos números. Si a la máquina le cambiaron el reloj, eso no se anota aquí: se corrige la ficha. Con la máquina en el taller, el botón está apagado.

### 19.4 La ficha de una máquina

Se llega con **Editar** —o **Ver**—, y **Nueva máquina** abre la misma ficha en blanco: **El código la identifica en todo el sistema.**

| Bloque | Qué guarda |
| --- | --- |
| **Fotos del equipo** | **Estado en que se recibió.** Para registrar una máquina hacen falta **al menos dos fotos**: el día que se discuta un golpe, vale lo que se fotografió al recibirla |
| **Identificación** | **El código es con el que se la nombra en el patio y en todos los papeles.** Código, nombre, clase, tipo, dueño, estado, marca, modelo, serial, año, el **Operador** —quien responde por ella— y el **Almacén** donde se guarda, si tiene sitio fijo |
| **Combustible** | **El vale de combustible comprueba el tipo y la capacidad.** Qué combustible quema y la capacidad del tanque |
| **Umbrales de mantenimiento** | **Aviso**, **Alarma** y **Tope**, en horas desde el último mantenimiento, y la **Duración estimada del mantenimiento (días)** |
| **Observaciones** | Datos de la máquina que no tienen campo propio |
| **Modificaciones** | **Lo que se le añadió después de recibirla.** Ver abajo |
| **Historial** | Combustible, horas trabajadas, pasos por el taller, repuestos, modificaciones y cambios de estado, de lo más reciente a lo más viejo |

Los tipos de máquina son **Excavadora**, **Cargador**, **Camión**, **Planta**, **Perforadora**, **Vehículo**, **Generador** y **Otro**. El estado de una máquina nueva se elige al registrarla, y después **se cambia desde la ficha, explicando por qué**.

**Los tres umbrales van en orden: primero el aviso, después la alarma, y el tope al final.** Son los que encienden el semáforo, y **si no se llenan, la máquina nunca avisa de nada**: se queda en blanco para siempre, que parece estar bien y no lo está.

**El bloque del combustible no es informativo, es un candado.** Con él puesto, el vale de combustible (20.3) no ofrece la máquina para otro combustible y no deja pasar de lo que le cabe el tanque. Sin él, no se comprueba nada.

**Dos fichas no pueden tener el mismo serial**: serían dos fichas de la misma máquina, y las horas y el combustible se repartirían entre las dos.

#### Las modificaciones

Lo que se le monta a una máquina después de recibirla —un equipo, una pieza— se registra con **Nueva modificación**: **Queda en su ficha y en su historia, con la fecha.** Se dice el **Artículo** del catálogo —o se escribe, si no está—, el **Origen** —si sale de un almacén, **Se descuenta de ese almacén al guardar: deja de estar disponible.**—, **Qué se le montó**, el **Motivo**, **Quién lo hizo**, el **Serial del equipo** montado, la **Cantidad**, la **Fecha** y, como referencia, el **Costo (USD)**, que **no entra en el valor del inventario**.

Quitarla abre **Quitar** y su nombre: **No se borra: queda en la historia con la fecha en que se quitó.** Se dice el motivo y su **Destino**: si vuelve a un almacén, **vuelve a contarse ahí, al mismo costo con el que salió**; si se gastó o se fue, no vuelve a ningún estante.

### 19.5 Mandarla al taller

**Meter al taller** abre la ventana con el nombre de la máquina y su situación: **Lleva 412 horas desde el último mantenimiento, sobre un tope de 500.** Primero se elige qué clase de trabajo es, porque cambia lo que pasa al salir:

| Trabajo | Ejemplo | Al salir |
| --- | --- | --- |
| **Mantenimiento** | Le tocaba: motor, correas, filtros, cambio de aceite | **Al salir, el contador de horas vuelve a cero** |
| **Reparación** | Se dañó algo y hay que arreglarlo | No toca el contador: sigue debiendo su mantenimiento |
| **Servicio** | Engrase, combustible, revisión rápida | No toca el contador |

| Campo | Detalle |
| --- | --- |
| **Motivo** | **Lo que se sabe ahora. El trabajo realizado se anota al sacarla.** |
| **Fecha** | |
| **Taller** | **Los repuestos salen de aquí.** Es un almacén de tipo Taller (7.11). O **Sin taller / externo** |
| **Días estimados** | Contra los que se mide el retraso |
| **Urgencia** | **Normal** (entra en la cola cuando toque), **Alta** (antes que lo normal, sin parar lo demás) o **Urgente** (la máquina no trabaja hasta que salga) |
| **Especialidad** | El oficio. **Si el taller declaró sus oficios y este no está, no lo acepta** (7.5) |

Se guarda con **Meterla al taller**. Mientras esté dentro, queda **En el taller** y su estado no se cambia a mano.

**Sacar del taller** abre la salida: el **Trabajo realizado**, la **Fecha de salida**, la **Mano de obra (USD)** —los repuestos se suman aparte, a su costo promedio—, el **Técnico o taller que hizo el trabajo**, los **Repuestos** que se usaron, cada uno con su cantidad, y el **Estado de salida**: **En espera** (lista, sin asignar todavía), **Activa** (vuelve al frente hoy mismo) o **Fuera de servicio** (salió sin quedar operativa). Se guarda con **Sacarla del taller**. Si la orden se abrió por error, **Anular la orden** la cierra sin trabajo.

**El técnico es quién hizo el trabajo de verdad** —el mecánico o el taller externo—, distinto de quién lo anota en el sistema. Se pide siempre, para dejar constancia de quién respondió por ese trabajo.

**En un Mantenimiento hay además Próximo mantenimiento en (horas).** Si se deja en blanco, el próximo aviso se mide contra el tope que tiene configurado la máquina (19.4), igual que siempre. Si se escribe un número, **ese intervalo vale solo para este ciclo**: sirve para un cambio de aceite especial que dura menos que el estándar de la máquina, sin tener que tocar su configuración. El aviso y la alarma se corren en la misma proporción, así que el semáforo sigue teniendo sus tres etapas.

**El taller que se elige es de dónde salen los repuestos**, así que la orden descuenta del inventario de ese taller y no de otro. Sin taller no se descuentan repuestos.

### 19.6 Historial de taller

**Operación › Maquinaria › Historial de taller**

**Órdenes de mantenimiento: ingreso, duración, trabajo realizado y costo. Las órdenes abiertas corresponden a máquinas paradas.**

Esa última frase es la razón de que esta pantalla exista aparte: **una orden abierta no es un registro, es una máquina que no está trabajando.** Filtra por **Buscar** y por **Estado**. Cada orden dice la máquina, la clase de trabajo, cuándo entró y salió —y si tardó más de lo estimado—, el horómetro, los repuestos con su costo, el técnico que hizo el trabajo y el motivo. Sin órdenes: **Sin órdenes de mantenimiento**.

**Informe** saca en PDF el histórico de órdenes, por una **máquina** —todo su historial— o por un **rango de fechas** —todas las máquinas de ese período—. Sin fechas elegidas, arma el informe con las órdenes más recientes que ya están cargadas en pantalla.

El papel trae primero un índice compacto de todas las órdenes del alcance elegido, y después **cada orden en su propia hoja**, firmable a mano: fecha de entrada y salida, equipo con marca, modelo y serial, técnico —con si es de la casa o externo—, la **casilla de tipo de intervención** marcada o sin marcar igual que en el papel de taller, descripción del problema, acciones realizadas, el horómetro y, si se fijó uno, el próximo mantenimiento de ese ciclo, los repuestos con su costo real, y la avería que esa orden atendió, si atendió alguna.

### 19.7 Los camiones

Los camiones de carga van en su propio bloque, **Camiones**, debajo de la flota, en dos grupos: **Flota propia** —**Llevan horómetro y mantenimiento. El semáforo viene de su ficha de máquina.**— y **Transportistas** —**Sin mantenimiento: no son de la empresa. Agrupados por empresa propietaria.**—. Los que están fuera de servicio se esconden; **Ver los fuera de servicio** los trae.

**Nuevo camión**, o **Editar** en uno, abre la ventana del camión: **Se guarda en mayúsculas y sin espacios.**

| Campo | Detalle |
| --- | --- |
| **Placa** | |
| **Tipo** | **Camión de volteo**, **Chuto con volqueta**, **Gandola**, **Cava**, **Cisterna** u **Otro** |
| **Descripción** | |
| **Empresa** | De quién es. Si no está registrada, **Otra empresa…** y su nombre |
| **Ficha de máquina** | Si es propio. **Enlazarlo hace que el semáforo de mantenimiento se vea aquí y al momento de despachar.** |
| **Metros cúbicos** y **Toneladas** | La capacidad |
| **Carga útil en m³** | **Metros cúbicos por viaje, medidos por paladas. No supera la capacidad. Sin ella, los viajes no suman metros cúbicos.** Pide su casilla |
| **Nota** | |

Un camión sin carga útil lo dice en su tarjeta: **Sin carga útil: sus viajes no suman m³**.

**La ficha del camión** se abre desde su tarjeta. Tiene el **Chofer** —quién lo maneja ahora y **Antes lo manejaron**—, la **Actividad** —**Pesajes, despachos, guías, choferes y —si es propio— también su combustible, sus horas y sus pasos por el taller.**—, **La ficha** con sus datos y, si es propio, el **Mantenimiento** de su ficha de máquina.

**El chofer se asigna o se traspasa** desde ahí: **Asignar chofer a** la placa, o **Traspasar**, si ya tiene uno. El chofer puede ser **De la casa** —está en nómina, y su cédula y su cargo salen de ella— o **Del transportista**, con su nombre y su cédula. Se dice **Desde** cuándo y el **Motivo**. Al traspasar, el período del chofer anterior se cierra el día antes de la fecha nueva.

> **Ojo con esta confusión, que ya ha costado tiempo.** El tipo de una **máquina** —excavadora, cargador, planta— **no es** el tipo de un **camión** —volteo, chuto, gandola—. Uno describe qué hace el equipo; el otro, qué carga. Un camión propio puede estar en los dos sitios, atado por su ficha de máquina.

### 19.8 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Su usuario no tiene acceso a ….» | Su permiso sobre Maquinaria no llega a escritura | Pídalo a la administración, o que lo haga quien lo tenga |
| «Hacen falta al menos dos fotos de la maquina para registrarla.» | Se quiso registrar una máquina con menos de dos fotos | Añada las fotos de los dos lados |
| «Ya existe una máquina con el código ….» | Ese código ya es de otra máquina | Use otro código |
| «Ese serial ya lo tiene la maquina ….» | Dos fichas con el mismo serial serían la misma máquina | Búsquela: ya está registrada |
| «El aviso (…) tiene que ir antes que la alarma (…), y la alarma antes que el tope (…).» | Los umbrales están desordenados | Póngalos en orden: aviso, alarma, tope |
| «El horómetro no retrocede: el final (…) no puede ser menor que el inicial (…).» | La lectura final quedó por debajo de la inicial | Revise las dos casillas |
| «El horómetro no retrocede. La lectura del … terminó en …, así que la del … no puede arrancar en ….» | La lectura arranca por debajo de donde terminó la anterior | Copie bien el tablero. Si le cambiaron el reloj, eso se corrige en la ficha |
| «No se anota una jornada que todavía no ocurrió.» | La fecha es de mañana o después | Corrija la fecha |
| «La máquina "CAT-01" está en el taller. Se saca cerrando su mantenimiento.» | Se quiso cambiar el estado de una máquina que está dentro | Use **Sacar del taller** |
| «Para meter una máquina al taller hay que abrir su mantenimiento, no cambiarle el estado.» | Se buscó el estado «en el taller» a mano | Use **Meter al taller** |
| «La máquina "CAT-01" ya está en el taller.» | Ya tiene una orden abierta | Sáquela primero, o siga con esa orden |
| «La máquina "CAT-01" está desincorporada: ya no es de la flota.» | No se manda al taller una máquina desincorporada | Si vuelve a la flota, cámbiele el estado primero |
| «Hay que decir por qué entra al taller.» | Falta el motivo | Escriba lo que se sabe ahora |
| «En "…" no se hace ….» | Ese taller no hace esa especialidad | Mire en **Talleres** cuál la hace, o añádale esa especialidad (7.5) |
| «Hay que decir qué se hizo.» | Al sacarla falta el trabajo realizado | Escríbalo |
| «El taller solo tiene … de "…": no alcanza para ….» | Se anotaron más repuestos de los que hay en ese taller | Revise la cantidad, o registre la entrada del repuesto en ese taller |
| «Al salir del taller una máquina queda en espera, activa o fuera de servicio.» | Falta el estado de salida | Elija uno |
| «Hay que describir qué pasó.» | Al reportar una avería falta la descripción, o tiene menos de 3 letras | Escriba qué se dañó |
| «Esa avería no existe, no es de esta máquina, o ya no está pendiente.» | Se quiso enlazar al abrir una avería de otra máquina, o ya atendida | Elija una avería de esta máquina que siga pendiente |
| «La avería "…" ya está …» | Se quiso marcar atendida o anular una avería que ya no está pendiente | Revise su estado actual |
| «El origen del técnico es INTERNO o EXTERNO.» | Dato interno de la base; no debería verse desde la pantalla | Repórtelo si aparece |

### 19.9 Averías

**Averías** —el botón sale en cada tarjeta y también en la ficha de la máquina— es para dejar constancia de lo que se dañó, en el momento en que se nota, sin esperar a que alguien decida qué hacer con eso.

**Es un papel aparte del mantenimiento, y responde una pregunta distinta.** Reportar una avería **no cambia el estado de la máquina**: eso se decide aparte, en **Cambiar estado** (19.2). Son dos preguntas que no se deben mezclar —¿se resolvió el papel de la avería? / ¿la máquina sirve hoy?—: si se mezclaran, una pila de averías sin cerrar haría ver la flota peor —o mejor— de lo que está de verdad.

**Reportarla** pide la **Categoría** —Motor, Hidráulica, Eléctrica, Tren de rodaje, Estructura u Otra— y **Qué pasó**. Queda **Pendiente**, con su propio número (**AVE-2026-…**), y se le pueden añadir fotos de referencia.

Una avería pendiente se resuelve de dos formas:

- **Dentro de una orden de taller.** Al **Meter al taller** (19.5), si la máquina tiene averías pendientes aparece **¿Atiende una avería reportada?**: se elige, y al **Sacar del taller** queda la casilla **Dar por atendida la avería …**, marcada por defecto. Desmarcarla no la anula: la deja pendiente para una próxima orden.
- **A mano, sin pasar por el taller.** Desde el listado de averías, **Marcar atendida** — para lo que se resolvió sin abrir una orden formal.

**Anular** es solo para una avería que se reportó por error —la máquina equivocada, un duplicado—; pide el motivo. No se anula una ya atendida.

El listado separa **Pendientes** de **Resueltas**, y una avería atendida por una orden de taller dice en cuál.

### 19.10 Qué se hizo, en detalle: origen del técnico y tipo de intervención

Al **Sacar del taller** (19.5), aparte del técnico, dos datos más:

- **Origen**: **De la casa** o **Externo**. Solo cambia la etiqueta del campo —**Técnico** o **Proveedor o taller externo**— y queda guardado aparte, para poder distinguir después quién hizo cada trabajo.
- **Tipo de intervención**: **Mecánica, Electricidad, Mangueras/hidráulica, Soldadura, Repuesto, Servicio** u **Otra**, y se puede marcar más de una a la vez. Es otra pregunta que el **Mantenimiento/Servicio/Reparación** de la entrada (19.5): ese decide si el contador de horas vuelve a cero; esto solo describe qué clase de trabajo fue.

El **informe de mantenimiento** (19.6) ya trae estos datos, y también la avería que cada orden atendió, si atendió alguna.

---

## 20. Combustible

Es el gasoil y la gasolina: cuánto queda, cuánto consume cada máquina y a qué se le echó. La pantalla lo resume: **Existencias de combustible, consumo por máquina y destino de cada despacho. Ingresa por compra recibida o por carga manual.**

**El combustible es un artículo del inventario como cualquier otro**, guardado en un almacén de tipo Combustible (7.11). Lo que este módulo añade es lo que el inventario no sabe: a qué máquina se le echó y con qué horómetro, que es lo que convierte litros en **litros por hora**.

### 20.1 Quién entra y quién puede despachar

| Qué | Lo decide |
| --- | --- |
| Ver los tanques, el consumo y los vales | El módulo **Combustible** en la matriz de permisos (13.1) |
| Despachar, corregir o anular un vale del día, editar la lista de usos, añadir o quitar fotos de un vale | **Combustible** en escritura |
| Corregir o anular un vale de otro día | **Combustible** en control total |
| Cargar combustible a un tanque, o pasarlo de un sitio a un tanque | El rol **Almacén** |
| Entrar directo a la vista de teléfono al abrir el sistema | La casilla **Entrar directo al surtidor del teléfono** (13.1) |

Quien opera las máquinas es quien les echa combustible, así que el reparto suele seguir al de Maquinaria. Quién tiene cada cosa se mira en la matriz.

### 20.2 Qué se ve

Arriba, los botones: **Vista de teléfono** (20.4), **Usos** —la lista de para qué se echa combustible—, **Tanques**, que lleva a **Inventario › Almacenes**, donde se crean, **Cargar** (20.6) y **Despachar** (20.3). Si un tanque está en su mínimo o por debajo, sale un aviso arriba: **GASOIL en el mínimo o por debajo.**

**En el tanque**: una tarjeta por tanque y combustible, con lo que queda, el costo por litro —o **Sin costo registrado**— y el mínimo si lo tiene. Si no hay combustible en ningún tanque: **El tanque está vacío**.

**Fuera de tanque**, si lo hay: combustible que entró a un almacén que no es un tanque. La pantalla lo dice: **Combustible fuera de un tanque. No se despacha desde ahí: páselo primero a un tanque.** Cada tarjeta tiene **Pasarlo a un tanque**, que abre **Pasar al tanque**: **Se mueve con su costo. El total de la empresa no cambia.** Se elige el **Destino**, la **Cantidad** y el **Motivo**.

**Consumo por máquina**: **Litros despachados entre las horas del parte diario. Sin lecturas de horómetro, la columna va vacía.** Columnas: **Máquina**, **Litros**, **Horas**, **L/hora**, **USD/hora** y **Gasto**. Una máquina con despachos pero sin horómetro sale marcada: **Falta anotar el horómetro en el parte diario.** Sin despachos todavía: **Sin despachos a máquinas**.

**Últimos despachos**: cada vale con sus litros, el combustible y el destino, la máquina o el chip **Sin ficha**, el uso —en naranja si es «Otro», con su detalle pegado— y debajo la fecha, la hora y el número. Un vale corregido lleva el chip **Corregido**; uno anulado, **Anulado**, en gris. A la derecha, los botones del vale (20.5). Sin vales: **Sin despachos registrados**.

### 20.3 Despachar combustible

**Despachar** abre **Despachar combustible**: **Se descuenta del tanque al costo promedio que tenga ahora.**

| Campo | ¿Hace falta? | Detalle |
| --- | --- | --- |
| **Tanque** | Sí | Solo los que tienen combustible, cada uno con lo que queda |
| **Uso** | Sí | Para qué se usa, no a qué máquina. Sale de la lista de usos |
| **Detalle del uso** | Según el uso | Solo en los usos que piden explicación. Ayuda: **En pocas palabras.** |
| **Máquina** | No | De la flota. Si no está: **No está en la ficha**. Solo salen las que queman ese combustible, y cada una dice cuánto le cabe |
| **Destino** | Sin máquina, sí | A qué se le echó, cuando no es una máquina con ficha |
| **Horómetro** | Con máquina, sí | Lo que marca el tablero. Debajo dice lo último anotado |
| **Cantidad (litros)** | Sí | Debajo dice cuánto alcanza |
| **Fecha** | Sí | Empieza en hoy |
| **Receptor** | Sí | Quien recibió el combustible, de la nómina. Si no está: **No está en la nómina**, y se escriben el **Nombre del receptor** y la **Cédula** |
| **Nota** | No | |

El botón **Despachar** está apagado mientras falte algo de lo obligatorio, el horómetro retroceda, la cantidad pase lo que hay o la máquina haya llegado a su tope del día.

**Sin máquina no hay consumo por hora.** La ayuda lo dice: **Sin máquina no hay consumo por hora: solo cuenta para el gasto.** Con máquina, el horómetro queda anotado en el vale y es lo que permite comparar dos equipos o notar que uno empezó a beber más de la cuenta.

**En la lista de equipos solo salen las máquinas operativas** (estado **Activa** en Maquinaria) desde el 12/11/2026, en la computadora y en el teléfono. Desde el 13/11/2026 la lista sale **directamente de Maquinaria**, no del catálogo de Combustible: una máquina dada de alta después del 10/11 aparece sola en cuanto está en estado **Activa**, y una en espera, en mantenimiento o fuera de servicio no sale. Se ofrecen las máquinas, los vehículos y los equipos de Maquinaria; los equipos sin ficha y los bidones ya no se ofrecen para surtir. El catálogo (**Catálogos → Equipos**) solo sirve para apagar **¿Puede surtir?** o limitar los tanques de una máquina. Al corregir un movimiento viejo, el equipo que ya tenía se conserva aunque hoy esté fuera de servicio.

**Desde el 12/11/2026 el horómetro y el kilometraje son opcionales** al surtir, en la computadora (**Nuevo movimiento de tanque**, sección **Medidores del equipo (opcional)**) y en el teléfono, porque todavía no se lleva el control por horómetro. Si se escriben, se siguen revisando: **no pueden retroceder** respecto de la última lectura del equipo. Sin horómetro, ese surtido no suma horas al mantenimiento ni da consumo por hora.

**Un horómetro no retrocede.** Si la lectura es menor que la última, la ayuda lo dice antes de guardar: **Un horómetro no retrocede: lo último anotado marcaba 1250.** **Y el contador es uno solo, aunque se apunte en dos sitios**: el sistema compara con la lectura más alta anotada hasta la fecha del vale, venga del vale o del parte diario. El aviso de antes de guardar solo mira los vales: una lectura puede pasar el aviso y no guardarse, y entonces el mensaje dice con qué lectura choca.

**Acarreo interno (13/11/2026).** En la computadora, **Nuevo movimiento de tanque** con el tipo **Uso (consumo de equipo)** trae la casilla **Acarreo interno**, para el combustible que se gasta moviendo material dentro de la cantera. Al marcarla desaparecen **Equipo** y **Destino**, y también el vale y los medidores: solo queda **Autorizado por**, que pasa a ser obligatorio. El movimiento se registra con el motivo **Operación** y el equipo **ACARREO INTERNO**, y quien autoriza consta también como quien recibió. En el libro y en el vale se ve como cualquier otro uso, con el equipo **ACARREO INTERNO**; se anula igual que un vale. Si el motivo **Operación** está apagado en los catálogos, la pantalla lo dice y no deja guardar. Por ahora la casilla está solo en la computadora, no en el teléfono.

**Tres vales por máquina al día, como máximo.** La pantalla lo avisa antes de llenar el resto —**Es el surtido 2 de 3 de ese día para esta máquina.**— y al llegar al tope apaga el botón: **Ya se surtió 3 veces ese día. Son 3 al día como máximo.** Y no hay otro camino: el sistema no deja un cuarto.

#### La lista de usos

El botón **Usos** abre **Usos del combustible**: **La lista que sale al despachar. Los cambios no alteran los vales emitidos.** Cada uso lleva su nombre, una pista que explica cuándo se usa y, si hace falta, la marca de que **pide explicación**: con ella, el vale no se guarda sin el **Detalle del uso**.

**La lista la toca quien despacha**: es quien sabe para qué se echa combustible en esta cantera, y quien descubre que falta un uso. Si un mismo «Otro» se repite mucho, conviene que sea un uso propio de la lista.

### 20.4 Surtir desde el teléfono

Es la misma operación, hecha para usarla **de pie al lado del tanque**, con el celular en una mano. Se abre con **Vista de teléfono**, y la puede abrir cualquiera que pueda despachar.

Va en dos pasos. Primero **¿De qué tanque?**: **Toque el tanque del que va a surtir.**, en botones grandes que dicen cuánto queda; si solo hay un tanque con combustible, ese paso se salta. Después el vale: **Cantidad**, **Máquina**, **Destino** si no es una máquina con ficha, **Horómetro**, el uso, **Receptor**, y las **Fotos del despacho**. Los usos son botones, no una lista desplegable, porque es lo que más se toca. La **Fecha** y la **Nota** están plegadas hasta que hagan falta. Se guarda con **Surtir**.

**Las reglas son las mismas** que en la computadora: el tope de tres vales por máquina al día, el horómetro (opcional desde el 12/11/2026) que no retrocede y quien recibe, obligatorio. No es un atajo: es la misma puerta.

<p class="regla"><strong>Si la señal está mala, el sistema lo dice.</strong> Cuando el guardado tarda, aparece: <strong>Está tardando por la señal. El vale ya se está guardando: no lo cargue otra vez.</strong> Es el error más común en la mina: el que espera vuelve a pulsar, y salen dos vales del mismo gasoil.</p>

**Las fotos se suben después de que el vale queda guardado**, a propósito: si la señal se cae a mitad de la subida, el vale no se pierde. El acuse lo avisa —**El vale quedó guardado, pero las fotos no subieron por la señal. Añádalas aquí abajo cuando mejore.**— y se añaden ahí mismo. Una foto se quita solo diciendo por qué, y quitarla no la borra: queda el rastro.

Al guardar, la pantalla dice **Quedó anotado**, con el número del vale, y ofrece **Pasarlo por WhatsApp**, que es como se avisa en el patio, y **Surtir otra vez**. El vale en papel se saca desde la computadora.

**Y el error se arregla ahí mismo.** En el acuse están **Corregir este vale** —vuelve al formulario con todo puesto, y se guarda con el mismo número— y **Anular**, que pide el motivo y devuelve el combustible al tanque con un reverso. Es para el vale que se acaba de emitir, que es donde se descubre el error.

**Quien además lleva el almacén ve «Otras operaciones»**: la entrada de combustible y el traslado a un tanque, con las mismas ventanas y reglas del escritorio.

**Todo se refleja al momento.** Lo que se guarda en el teléfono aparece solo en la pantalla de la oficina, y al revés.

**Quién entra directo.** A quien tiene la casilla **Entrar directo al surtidor del teléfono**, al abrir el sistema le aparece esta pantalla, sin pasar por el tablero. Es para la persona que está en la bomba. **La casilla no da permiso de nada por sí sola**: para despachar hace falta escritura en Combustible. **Al administrador del sistema no le aplica**: entra en el tablero, tenga la casilla o no.

### 20.5 El vale

Cada vale tiene en **Últimos despachos** sus botones: imprimir, las fotos, corregir y anular.

**Imprimir el vale** saca el **Vale de combustible** en papel: **Este papel es el que se firma.** Lleva la misma cabecera que el resto de los papeles del sistema (13.2). Lo firma quien recibe el combustible, y por eso se imprime al despachar y no después.

**Un vale anulado se imprime como anulado.** Lleva el cuño **ANULADO** cruzado sobre la hoja, el motivo de la anulación en vez de las rayas de firma —lo que no se firma, no se raya— y lo dice también el nombre del archivo. Se puede imprimir a propósito: sirve de constancia de que se anuló, y con el cuño encima no se confunde con uno vigente.

**Las fotos**, con el botón de la cámara: se ven las que subió quien surtió, se añaden las que falten y se quita una diciendo por qué.

**Un vale se corrige o se anula; nunca se edita por debajo ni se borra.**

- **Corregir el vale** abre el mismo formulario con el vale puesto. Se cambia lo que haga falta —litros, máquina, horómetro, quién recibió, fecha— y se escribe el **Motivo**: **El vale queda marcado corregido con su nombre y la hora.** Conserva su número. Si cambió la cantidad o la fecha, el libro de inventario lo cuenta con un reverso y una salida nueva, a la vista. **El tanque no se cambia**: **El tanque del vale no se cambia: para eso se anula y se emite otro.**
- **Anular el vale** pide el motivo y devuelve el combustible al tanque con un reverso. El vale queda en gris, con su motivo, y deja de contar para el tope de tres y para el horómetro.

**El vale del día lo corrige o lo anula quien despacha; el de otro día, el control total.** Los botones salen igual en los vales de otros días, y la ventana de anular lo advierte: **No es de hoy: requiere control total.**

### 20.6 Cargar combustible a mano

El combustible entra normalmente **por una compra recibida**. Para lo demás está **Cargar**, que abre **Cargar combustible al tanque**: **Para lo que entra sin una compra de por medio: el saldo con el que arranca el tanque, algo comprado por fuera, un traslado. Si llegó con una orden de compra, entra al recibirla.** Lo hace el rol Almacén.

| Campo | Detalle |
| --- | --- |
| **Tanque** | Solo tanques. Si no hay ninguno: **Sin tanques registrados. Se crean en Inventario › Almacenes, con tipo Combustible.** |
| **Combustible** | Solo artículos de esa categoría |
| **Cantidad (litros)** | Mayor que cero |
| **Costo por unidad (USD)** | **Con esto se valora lo que se despache después. Sin costo, cada vale sale en cero.** |
| **Sin costo** | Viene desmarcada. **Para material trasladado desde otra empresa del grupo, donde ya se registró el gasto.** Ver abajo |
| **Fecha** | |
| **Referencia** | Factura, guía, nota |
| **Origen** | De dónde vino |

**Si el costo se sale mucho del que ese tanque viene teniendo** —más de diez veces, para arriba o para abajo—, la ventana lo advierte con las dos cifras y pide **Compruebe la factura.** Para guardarlo así hay que marcar **Es correcto, guárdelo así — quedará anotado en el movimiento.** Un cero de más en una entrada se arrastra a cada vale que salga después.

#### Lo que llega sin costar nada aquí

Hay combustible que llega a la cantera trasladado desde otra empresa del grupo, donde **ya se registró el gasto**. No es una compra sin precio: **es un traslado entre empresas**. Por eso la casilla dice que no costó nada para esta empresa, en vez de dejar el costo en blanco: un costo vacío no se distingue de un descuido, y este no lo es.

Al marcar **Sin costo**:

- El costo se pone en cero y el campo se apaga: **Entra en cero: el gasto lo asumió la otra empresa.**
- **El origen pasa a exigir una explicación entera** —de dónde vino y quién asumió el gasto—, porque dentro de un año esa nota es lo único que lo va a contestar. Pide **al menos quince letras**, y el campo lo dice: **Obligatorio: de dónde vino y quién asumió el gasto.** Si falta algo para poder cargar, justo encima del botón **Cargar** sale dicho, enumerado como se habla: **Para cargar falta el tanque, la cantidad y el origen.**
- **El tanque cambia solo** al que admite lo que entra sin costo: **Lo que entra sin costo va a su propio tanque.**

#### Por qué va en un tanque aparte

Porque si no, **el costo de todo el combustible se hunde**.

El sistema lleva un costo promedio por tanque. Con 1.000 litros comprados a $0,42 y 20.000 más entrando a cero, el promedio del conjunto cae a $0,02 — **veintiuna veces menos**. A partir de ahí cada vale carga a la máquina una veintiunava parte de lo que cuesta el gasoil, y con él se hunden el consumo por máquina, el gasto por unidad y el centro de costos. Y no se notaría hasta cuadrar el mes, con cien vales mal valorados.

En tanques aparte, cada uno conserva su costo y cada vale sale valorado según de qué tanque salió, que es la verdad: unos litros costaron y otros no.

**La separación la impone el sistema, no la atención.** Un tanque se marca, en **Inventario › Almacenes**, como el que admite lo que entra sin costo, y el sistema no deja mezclar en ninguno de los dos sentidos (20.7). Lo mismo al pasar combustible de un sitio a otro: no se mueve entre el tanque sin costo y uno con costo.

**Y conviene saberlo:** ese combustible **sí costó dinero**, solo que en la otra empresa. Mientras esté a cero, el costo por máquina de lo que salga de ese tanque queda por debajo de lo que de verdad cuesta. Si algún día se sabe lo que se pagó, entrarlo con ese costo dejaría bien a la vez el promedio, el costo por máquina y el centro de costos.

### 20.7 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Esta acción la realiza: Almacén. Su usuario no tiene ese rol….» | Cargar combustible o pasarlo a un tanque es del almacén | Que lo haga quien tenga el rol Almacén |
| «Su usuario no tiene acceso a ….» | Su permiso sobre Combustible no llega: despachar pide escritura, y un vale de otro día, control total | Pídalo a la administración, o que lo haga quien lo tenga |
| «Hace falta el horómetro de "CAT-01" para surtirla. …» | Se eligió una máquina y no se escribió el horómetro | Escriba lo que marca el tablero |
| «El horómetro de "CAT-01" no retrocede: lo último anotado marcaba … y se está surtiendo con …. …» | La lectura es menor que la más alta anotada, en un vale o en el parte diario | Revise el tablero. Si se ve mal o le cambiaron el reloj, eso se corrige en Maquinaria |
| «A "CAT-01" ya se le surtió … veces el …. El máximo son … al día. …» | La máquina llegó a su tope del día | Si de verdad hizo falta más, hay que revisar por qué esa máquina consume así |
| «Hay que decir quién recibió el combustible. …» | Falta el receptor | Elíjalo de la nómina, o escriba su nombre si no es de la nómina |
| «Hay que decir a qué se le echó.» | Sin máquina y sin destino | Escriba el destino |
| «Con el motivo "…" hay que decir en pocas palabras para qué fue.» | Ese uso pide explicación | Escriba el **Detalle del uso** |
| «El motivo "…" ya no se usa.» | El uso se quitó de la lista mientras se llenaba el vale | Elija otro uso |
| «En el tanque solo quedan … … de ….» | Se despacha más de lo que hay | Despache lo que hay, o cargue el tanque primero |
| «El combustible sale del tanque, no de "…". Ese almacén es de tipo …. …» | Se quiso despachar desde un almacén que no es un tanque | Páselo primero a un tanque |
| «No se despacha combustible con fecha futura.» | La fecha es de mañana o después | Corrija la fecha |
| «El vale … está anulado: lo anulado no se corrige, se emite otro.» | Se quiso corregir un vale anulado | Emita otro vale |
| «Diga por qué se anula.» | Falta el motivo de la anulación | Escríbalo |
| «Aquí no entra material sin costo: se hundiría el costo promedio de lo que ya hay.» | Se marcó **Sin costo** apuntando a un tanque que no admite lo que entra sin costo | **Métalo en el tanque de combustible inicial, que es el que lo lleva aparte**, como dice el propio mensaje (20.6) |
| «Aquí solo entra lo que no costó nada. Lo que tiene precio va al tanque de siempre.» | Se quiso meter combustible comprado al tanque sin costo | Elija el otro tanque y escriba lo que costó |
| «Una entrada sin costo hay que explicarla entera: de dónde vino y quién asumió el gasto. Dentro de un año esa nota es lo único que lo va a contestar.» | El origen quedó corto | Escriba de dónde vino y quién pagó |
| «Hay que decir cuánto costó la unidad. Si el gasto lo asumió otra empresa del grupo, marque «no costó nada para esta empresa» y explique de dónde vino.» | Se dejó el costo vacío sin marcar **Sin costo** | Escriba el costo, o marque **Sin costo** si de verdad no costó |
| «Si el material no costó nada para esta empresa, el costo tiene que ir en cero. Quite la marca o ponga el costo en cero.» | Está marcada **Sin costo** y hay un costo escrito | Lo que dice el propio mensaje |
| «La cantidad que entra tiene que ser mayor que cero.» | Los litros están vacíos o en cero | Escriba cuántos entran |
| «Ese almacén no existe o está inactivo.» | El tanque se desactivó mientras tenía la ventana abierta | Recargue la pantalla |

---

## 21. Facturación

Facturación convierte en factura lo que salió con nota de entrega, corrige lo facturado con notas de crédito y registra lo que pagan los clientes. **Una factura gasta un número de control que no se recupera, y deja a un cliente debiendo**: por eso es un módulo aparte de Ventas, con su propio permiso.

El menú **Facturación** tiene cuatro pantallas, en el orden del trabajo: **Notas de entrega**, **Facturas**, **Notas de crédito** y **Cuentas por cobrar**. La de notas de entrega se cuenta en el capítulo de Ventas (10.6), porque es el paso de la venta que saca el material. El libro de ventas está en **Tesorería › Libro Mayor** (12.12).

### 21.1 Quién entra y quién puede hacer qué

| Qué | Lo decide |
| --- | --- |
| Ver las pantallas de Facturación | El módulo **Facturación** en la matriz de permisos (13.1) |
| Ver los montos de las facturas y lo que deben los clientes | La casilla **Ver las facturas y lo que deben los clientes**. Sin ella los documentos se ven, pero los montos llegan vacíos |
| Preparar una factura y enviarla a autorizar, registrar cobros | **Facturación** en escritura |
| Autorizar y emitir una factura, o rechazarla | La casilla **Autorizar y emitir facturas** (13.1) |
| Anular facturas y cobros, emitir y anular notas de crédito, dejar pasar una factura por encima del límite de crédito del cliente | **Facturación** en control total |

**Quien prepara una factura no la autoriza**, aunque tenga la casilla: la emite otra persona. No hay forma de saltárselo.

Los clientes, su crédito y la lista de precios son de Ventas (10.3 y 10.4): desde aquí se leen para facturar, pero se registran y se corrigen allá.

### 21.2 Facturas

**Facturación › Facturas**

La pantalla lo resume: **Facturas contra notas de entrega —una, o todas las de la semana de un cliente— o sin nota, con renglones propios.**

#### Qué se ve

Arriba, dos botones: **Factura sin nota** y **Facturar notas**, que dice cuántas esperan —**Facturar notas (3 sin factura)**— y está apagado cuando no hay ninguna. Las notas que se ofrecen son las **Despachadas** que se pueden facturar; las que se generaron como solo respaldo de una nota de salida no aparecen (10.10).

Debajo, la lista de facturas.

| Columna | Qué muestra |
| --- | --- |
| **Factura** | **FAC-2026-0012** y, debajo, el número de control **00-00000034** |
| **Cliente** | Razón social |
| **Fecha** | La de emisión *(11/11/2026: las cuentas por cobrar ya no vencen; ver el aviso al inicio de «Pendiente por cobrar».)* |
| **Total** | En la moneda de la factura |
| **Saldo** | **Siempre en dólares**, y solo mientras la factura está **Por cobrar** |
| **Estado** | **Por cobrar**, **Cobrada** —o **Saldada con nota de crédito**, cuando lo que la dejó sin saldo fue una nota de crédito y no entró dinero— o **Anulada** |

Si todavía no hay ninguna, **Sin facturas emitidas**, con el botón que toque: **Facturar notas** si hay notas esperando, o **Factura sin nota** si no.

#### La factura se emite al momento

**Desde el 10/11/2026 la venta lleva una sola aprobación: la del despacho** (10.2). La factura ya no pasa por «Por autorizar»: quien tiene **Facturación** en escritura pulsa **Emitir la factura** y sale en ese momento, con su número de control, la fecha y la tasa de ese día. Al emitirse se abre la factura con su mensaje de WhatsApp, y al registrar un cobro sale el del cobro o abono.

**Si al emitir algo no cuadra** —el patio no alcanza, el cliente pasó su límite de crédito—, **no se emite nada** y el aviso dice qué falta.

#### Preparar una factura de notas de entrega

1. Pulse **Facturar notas**. Se abre **Preparar factura**: **Marque las notas de entrega que van en esta factura. Tienen que ser del mismo cliente y la misma moneda.**
2. Marque las notas. Cada una muestra su número, el cliente, la fecha, la placa, cuántos renglones trae y su total.
3. **En cuanto marca la primera, las que no son compatibles se apagan solas.** Compatible quiere decir mismo cliente y misma moneda: una factura es de un solo cliente, y bolívares y dólares no se suman en un mismo total.
4. Elija la **Condición de pago**, o déjela en **La que tenga el cliente**. La ayuda avisa: **A crédito, el sistema comprueba el límite del cliente antes de emitir.**
5. Escriba la **Observación**, si hace falta.
6. Decida los impuestos. La casilla **Esta operación lleva IVA** llega marcada o no según la ficha de la empresa (13.2), con su **Alícuota (%)**; la de **Esta operación lleva IGTF** llega desmarcada y, marcada, arranca en el 3 % de ley. **Una factura lleva IVA, IGTF o los dos**: sin ninguno, el botón se apaga y la ventana lo dice. Si el cliente es exento: **ACME C.A. es exento de IVA: la factura sale sin IVA.**
7. Revise el resumen: **2 nota(s) de ACME C.A.** con su suma, el IVA y el IGTF si los lleva, y el **Total de la factura**.
8. Pulse **Enviar a autorizar**.

Si abre la ventana y no hay cola, dentro dice **Sin notas pendientes de facturar** y **Todas las notas despachadas están facturadas. Facturar una nota es opcional.**

**Al facturar, los renglones se copian a la factura**, que guarda los suyos: lo que dice la factura no se lee de la nota cada vez.

#### La factura sin nota

**Factura sin nota** abre **Factura sin nota de entrega**: **Con sus propios renglones. Si el material sale con ella, se descuenta del patio al emitirla; si no, sale después con notas de entrega que se enlazan a esta factura.**

Se llenan el **Cliente**, la **Moneda**, la **Condición de pago**, los renglones —con el mismo bloque de la cotización (10.5), incluida la casilla **Exento de IVA**—, la **Observación** y las casillas del IVA y del IGTF. Y una casilla que decide qué pasa con el material, **El material sale del patio con esta factura**, que viene marcada:

- **Marcada**: **Se descuenta al emitirla. A esta factura no se le podrán enlazar notas de entrega: el material ya salió.** Se elige el **Patio**, y cada renglón puede salir de otro. Un servicio, como un flete, no sale de ninguno.
- **Desmarcada**: **No toca el patio. El material sale después con notas de entrega, que se enlazan a esta factura desde la nota** (10.6, **Enlazar a una factura**).

Se envía a autorizar igual que la de notas.

#### Ver una factura y cobrarla

Pulse en la fila. El título trae el número y el número de control —**FAC-2026-0012 · control 00-00000034**—. Dentro están los chips del estado, la condición de pago, **Agente de retención** si el cliente retiene y, si es sin nota, **Sin nota · sacó el material del patio** o **Sin nota · el material sale con notas enlazadas**. Si está anulada, en rojo: **Anulada:** y el motivo. Después, los renglones y los totales, que **cuando hay retención añaden dos líneas**: **Retención de IVA**, en negativo, y **A cobrar**.

Mientras la factura está **Por cobrar** se lee debajo **Abonado $ 400,00 · falta $ 800,00** y **El saldo se lleva en dólares.** Va en dólares porque se cobra en las dos monedas.

Si hay cobros, aparece la tarjeta **Cobros**: cada uno con su número y su método, la fecha y la hora, la cuenta, la referencia y el IGTF si lo hubo. Los anulados se ven más pálidos, con **· anulado**.

| Botón | Cuándo aparece | Qué hace |
| --- | --- | --- |
| **Cerrar** | Siempre | Cierra la ventana |
| **Imprimir** | Siempre | Genera el PDF y lo abre en el visor **Factura** |
| **Registrar cobro** | Mientras está **Por cobrar** | Abre la ventana de cobro. Lo hace quien escribe en Facturación |
| **Anular** | Mientras está **Por cobrar** | Abre la ventana de anulación. Lo hace quien tiene control total sobre Facturación |

#### Registrar un cobro

Se abre **Cobrar la factura FAC-2026-0012**, con el cliente y cuánto falta en el subtítulo. **Un cobro puede llevar varias líneas, y se registran todas o ninguna**: si una no pasa, no queda ninguna a medias. Hay tres clases de línea.

**En dinero.** Cada línea lleva:

| Campo | Detalle |
| --- | --- |
| **Cuenta** | A qué cuenta entró. **El cobro se registra en la moneda de la cuenta** |
| **Monto** | Dice la moneda de la cuenta elegida: **Monto en USD**, **Monto en VES** |
| **Método de pago** | Solo los que sirven para la moneda de esa cuenta. Si el elegido no sirve: **Pago móvil no se usa en USD.** |
| **Referencia** | **Número de la transferencia**. En efectivo, **Se genera sola** |
| **Cobrarle el IGTF del 3% en esta línea** | Viene marcada cuando la empresa cobra IGTF, la cuenta no es en bolívares y la factura no lo lleva ya. Se puede desmarcar |

**Otra cuenta o método** añade otra línea, para el cliente que paga parte por transferencia y parte en efectivo. **El IGTF de un cobro no baja el saldo**: es un impuesto que se recauda aparte. Si el cliente debe $800 y se le cobra el impuesto, sigue debiendo $800 hasta que pague los $800.

**Con crédito del cliente.** Si el cliente tiene un crédito abierto —lo que le sobró de un intercambio anterior—, aparece **Usar el crédito que tiene**, con la cifra. Se elige cuál, en **Saldo**, y cuánto; solo se usa en facturas de la misma moneda que el crédito.

**Con material.** **El cliente paga con material** abre la línea del intercambio: el **Material**, el **Patio** al que entra, la **Cantidad** y la **Unidad**, y el **Precio** al que se toma: de lista, con descuento o acordado. La ventana calcula cuánto vale, cuánto se le aplica a la factura y cuánto sobra. Tres reglas:

- **La factura no baja al registrarlo.** Baja cuando **almacén confirma que el material llegó**, desde la tarjeta **Material de clientes por recibir** del tablero de Inventario (7). Hasta entonces, la ventana de cobro de esa factura avisa: **Esta factura ya tiene material por recibir: … Hasta que almacén lo confirme, el saldo no baja. No lo vuelva a registrar.** Así no se cobra con piedra que nunca llegó, y quien vende no es quien cuenta.
- **Por encima de la lista lo firma el control total.** Al vender, el riesgo es regalar; al recibir material del cliente, el riesgo es pagarle de más. Valorar su material por encima del precio de lista, o sin lista con qué comparar, exige control total sobre Facturación, y la ayuda del precio lo dice.
- **Si el material vale más de lo que falta, hay que decir qué pasa con lo que sobra** en **Excedente**: **Crédito del cliente**, que **se le descuenta de su próxima factura**, o **Por pagarle**, que **aparece en Pagos por hacer y sale de una cuenta de tesorería** (12.4).

Cuando almacén confirma, el material **entra al inventario con costo**: lo que se le descontó al cliente por cada unidad, en dólares a la tasa de la factura. Es una compra, aunque se pague con una venta. El cobro aparece en la tarjeta **Cobros** como un intercambio, sin cuenta.

Al pie, la ventana resume cuánto falta, cuánto entra hoy y cuánto cuando llegue el material, y avisa: **Cifras estimadas con la tasa de hoy; las definitivas se calculan con la tasa de cada documento.** Se guarda con **Registrar el cobro**.

**Cuando el saldo baja de un centavo de dólar, la factura pasa sola a Cobrada.**

#### Anular una factura, y anular un cobro

**Anular** abre **Anular la factura FAC-2026-0012**: **La factura no se borra: se queda con su número, marcada como anulada. Sus notas de entrega vuelven a quedar despachadas, sin factura.** Y dentro, el límite de la herramienta: **Anular sirve mientras la factura no haya salido de la empresa. Una que ya está en manos del cliente se corrige con nota de crédito, no anulándola.**

El **Motivo** es obligatorio —**Queda en el registro de auditoría con su nombre y la hora.**— y el botón **Anular la factura** está apagado hasta las cuatro letras. **No anular** cierra sin hacer nada.

Dos cosas impiden anular: **los cobros registrados**, que se anulan primero, porque el dinero entró y tiene que salir del libro con su propio asiento; y **las notas de crédito**, porque una factura se corrige con notas o se anula, no las dos (21.3).

Un cobro se anula con el botón **Anular** de su fila en la tarjeta **Cobros**. **No pide motivo**: el sistema graba uno fijo, **ANULADO DESDE LA FACTURA**. Si la anulación necesita explicación, conviene escribirla en otro sitio, porque el registro de auditoría de ese cobro no la va a dar. Anular un cobro devuelve la factura a **Por cobrar** y, si hubo IGTF, también lo reversa. Exige control total sobre Facturación.

**Un cobro con material ya recibido no se anula.** El material ya está en el patio y pudo usarse. Se corrige como todo lo que ya salió de la empresa: nota de crédito para la factura y una salida para devolver el material. Mientras esté por recibir sí se anula, porque no movió nada.

#### Qué sale de aquí

El PDF sale con la cabecera de la casa (13.2) y, a la derecha, cuatro datos: **N° FACTURA**, **FECHA**, **VENCE EL** y **N° DE CONTROL**. Debajo, centrado, el rótulo **FACTURA**. En el recuadro del cliente van **CLIENTE**, **RIF** —o **CÉDULA**—, **DIRECCIÓN** y **CONDICIÓN DE PAGO**.

**Un renglón exento de IVA lleva la marca (E)** pegada a su descripción, y al pie de la tabla sale la línea que la explica: **(E) Renglón exento de IVA.**

Los totales son **Subtotal**; **Descuento** y **Flete** si los hay; **Total exento** si hay renglones exentos; **Base imponible**; **IVA** con su alícuota; **IGTF** si lo lleva; raya y **TOTAL**. Si hay retención, **Retención de IVA** y **A pagar**. Debajo, el equivalente en la otra moneda. Firman **Por la empresa** y **Aceptado por el cliente**.

El pie dice: **La retención del IVA, cuando aplica, la declara y entera el comprador. Original: cliente. Copia: archivo.** Y detrás, **si la empresa tiene cargados los datos de su imprenta autorizada** en **Configuración › Datos de la empresa**, el renglón que exige el SENIAT: **Imprenta:** el nombre, su RIF y el número de autorización. **Solo en la factura**: una cotización o una nota de entrega no lo llevan, y ponérselo les daría un aire fiscal que no tienen. Sin esos datos, el renglón no sale: un pie que dijera «Imprenta: —» no cumpliría el requisito.

**Lo que esta factura no puede expresar** es el **desglose por alícuota**: admite una sola, así que una factura con tarifa general y reducida no se puede emitir (21.6).

### 21.3 Notas de crédito

**Facturación › Notas de crédito.** La pantalla lo resume: **Notas de crédito: corrigen una factura ya emitida.** Es el papel que corrige una factura que ya salió de la empresa. Solo la emite quien tiene Facturación en control total, y solo a esa persona le aparece el botón **Emitir nota de crédito**.

Si no hay ninguna: **Sin notas de crédito emitidas**, con la regla que la separa de anular: **Una factura que no ha salido de la empresa se anula y se emite de nuevo. La nota de crédito corrige una factura ya entregada al cliente.**

| Columna | Qué muestra |
| --- | --- |
| **Nota** | Su número y, debajo, su número de control y su fecha |
| **Factura** | La que corrige, con su fecha |
| **Cliente** | Razón social |
| **Motivo** | Cuál de los cuatro y, si devolvió material, **volvió material al patio** |
| **Monto** | En negativo |
| **Estado** | **Vigente** o **Anulada** |

Sirve para cuatro cosas, y se elige cuál en **Por qué se corrige**. Cada una lleva su ayuda:

| Motivo | Cuándo |
| --- | --- |
| **Devolución de material** | **El cliente devolvió lo despachado. Elija el patio y el material vuelve a existencia.** |
| **Corrección** | **El precio o la cantidad quedaron por encima de lo acordado.** |
| **Descuento posterior** | **Una rebaja acordada después de emitir la factura.** |
| **Anulación** | **La venta no ocurrió, pero la factura ya estaba en manos del cliente.** |

#### Cómo se emite

Con **Emitir nota de crédito**. La ventana avisa: **Se arma sobre los renglones de la factura: marque lo que sobra y ajuste la cantidad o el precio.**

1. Elija la **Factura**. Empieza en **Seleccione la factura…**. **Las anuladas no aparecen**, porque a una factura sin efecto no hay nada que restarle. Al elegirla, la ventana dice la tasa que va a usar: **La nota toma la tasa de la factura (Bs … por dólar), no la de hoy.**
2. La **Fecha de la nota** empieza en hoy, y **no puede ser anterior a la factura**.
3. Elija **Por qué se corrige**.
4. Escriba el **Motivo**. La ayuda lo dice: **Sale en la nota: lo leen el cliente y el SENIAT.** Dentro de un año será lo único que la explique.
5. En la tabla de renglones de la factura, marque el que sobra y ajuste su **Cantidad** o su **Precio**. En **Patio**, elija adónde vuelve el material, o deje **No vuelve material**.
6. Revise la suma. Debajo dice cuántos renglones van y, si la factura ya tiene notas, cuánto le queda por acreditar.
7. Pulse **Emitir**.

**La nota se arma sobre los renglones de la factura, no en blanco.** Corregir es decir «de esto que facturé, esto de aquí sobra», y para eso hay que tener delante lo que se facturó.

**El material puede volver o no volver.** Si se despachó piedra 2 cuando pidieron piedra 1 y el cliente la devuelve, ese renglón lleva patio y el material entra al inventario con su propio movimiento. Si lo que se corrige es el precio, no se mueve ninguna piedra. Es el mismo papel para las dos cosas porque para el SENIAT lo es.

#### Lo que la nota hace y lo que no hace

- **Toma la tasa de la factura, no la de hoy.** Una nota que devuelve cien dólares de una factura de hace tres semanas tiene que restar los mismos bolívares que aquella sumó. Con la tasa de hoy restaría otra cosa, y la factura no cerraría nunca en cero.
- **Gasta su propio número de control**, de la misma serie que las facturas: la numeración autorizada corre continua sobre todos los documentos fiscales, no una por cada tipo de papel.
- **Baja lo que el cliente debe**, y también lo que tiene consumido de su límite de crédito.
- **Si deja la factura sin nada que cobrar, la cierra.** En la lista de facturas se lee entonces **Saldada con nota de crédito**. Si después se anula la nota y la factura vuelve a deber, regresa sola a **Por cobrar**.
- **No mueve dinero.** Si la factura ya estaba cobrada, lo que haya que devolverle al cliente sale de tesorería con su propio asiento. La nota baja lo que se debe; no firma cheques.
- **No puede pasarse.** Entre todas las notas de una factura no se devuelve más de lo que la factura cobró. Antes de dejar guardar, la ventana lo dice con números: **Con lo que ya se acreditó, a esta factura solo le quedan $ 300,00 por devolver.**

#### Ver y anular una nota

Pulse en la fila. El título es su número y el subtítulo dice qué corrige: **Corrige la factura FAC-2026-0012 · control 00-00000041**. Mientras está vigente, quien tiene control total ve **Anular**.

Anular abre **Anular la nota** con su número: **El número de control se gastó y no vuelve: queda la nota anulada con su motivo, que es lo que el SENIAT espera encontrar. Si volvió material al patio, vuelve a salir.** Pide el **Motivo**.

**No se anula si ese material ya se vendió otra vez**: deshacer la devolución dejaría el patio en negativo. El sistema lo dice con la cantidad exacta.

#### Corregir o anular, no las dos

Una factura que ya tiene notas de crédito **no se anula**. O se corrige con notas o se deja sin efecto, porque si no quedarían notas colgando de una factura que ya no existe. Si de verdad hay que anularla, primero se anulan sus notas.

### 21.4 Cuentas por cobrar

**Facturación › Cuentas por cobrar**

Lo que le deben a la empresa: **Facturas emitidas con saldo pendiente. El saldo se expresa en dólares.**

Arriba, tres indicadores: **Por cobrar**, el total en dólares sin céntimos; **Documentos por cobrar**; y **Clientes con saldo**.

Debajo, una lista desplegable por cliente *(desde el 29/12/2026)*, **ordenada de quien más debe a quien menos**. Al abrir la pantalla solo se ve el resumen de cada cliente (nombre, identificación, cuántas facturas y notas, el total y el chip **Por cobrar**); al tocar la fila se despliega el detalle de sus documentos. Desde el 11/11/2026 no hay vencido, antigüedad ni mora.

| Columna | Qué muestra |
| --- | --- |
| **Factura** | El número y, debajo, el número de control |
| **Emitida** | La fecha de emisión |
| **Total** | El importe de la factura |
| **Saldo** | Lo que falta por cobrar |
| **Estado** | **Por cobrar** |

**Proveedores con saldo.** Debajo de los clientes va un segundo bloque, si hay a quién poner: proveedores que **pagaron una compra con material que valía más que la orden, y la diferencia quedó por cobrarles en dinero**. Cada saldo va en la moneda de su orden, con las columnas **Saldo**, **Compra**, **Desde**, **Original**, **Pendiente** y **Estado** (**Por cobrar**). Al total de arriba solo suman los que están en dólares, porque esos saldos no llevan tasa congelada y convertirlos con la de hoy sería inventar.

Al pie queda dicho dónde se cobra: **Los cobros a clientes se registran desde Facturación › Facturas, abriendo la factura. Lo que debe un proveedor se cobra desde Compras › Proveedores, en sus saldos.** Los dos textos llevan a esas pantallas.

Si no debe nadie: **Sin saldos por cobrar**, con el texto **Todas las facturas emitidas están cobradas y ningún proveedor adeuda diferencias. Aparecen aquí las facturas a crédito, las que quedan con saldo y los pagos con material que dejan un monto por cobrar.**

**Desde aquí no se cobra.** No hay filtros, ni acciones, ni descarga.

### 21.4.1 Inversión y balance *(29/12/2026)*

**Facturación › Inversión** *(solo para administración, tesorería y gerencia)*

Consolida en un solo sitio los **cuatro pilares de control**: (1) **Financiero y patrimonio** (cuánto hay en caja hoy, cuentas por cobrar y por pagar, e inventario propio vs. terceros en custodia), (2) **Producción y flota / camiones** (toneladas producidas, horas operativas y de paro, notas despachadas, volúmenes por unidad, combustible consumido y mantenimiento de camiones como desglose operativo informativo sin sumarse de nuevo a Compras), (3) **Inversión y cruce de egresos** (aportes guardados permanentemente en `aportes_inversion` —ya sea clasificados desde una entrada de Tesorería con **Guardar fijo** o registrados desde otras empresas del dueño, con anulación por motivo y sin borrado— más compras pagadas, nómina cerrada y gastos operativos transcritos, con alerta automática de posibles duplicados) y (4) **Proyección a 3, 6 y 12 meses** (calculada sobre el ritmo mensual real del período, con plantillas editables guardadas en el navegador para rubros técnicos como Ingeniero de minas / Geólogo, Impacto ambiental y sociocultural / Nueva Ley de Minas, Camión u otros, sin inventar montos). Permite exportar **CSV (Excel)** y **Reporte PDF** con título de reunión opcional e interruptores de qué secciones mostrar.

### 21.5 El libro de ventas

El libro de ventas está en **Tesorería › Libro Mayor**, pestaña **Ventas**, y se cuenta en el 12.12. Dos cosas de él conciernen a quien factura:

**Las notas de crédito van en ese mismo libro, restando.** No son un anexo ni un libro aparte: para el SENIAT son ventas del período con signo contrario. Las facturas anuladas salen en cero y marcadas, porque la numeración de control tiene que correr sin huecos.

**Lo que se vende sin IVA va entero en la columna de exentas.** Cuando un documento no lleva IVA —porque el cliente está marcado como exento o porque se desmarcó la casilla del IVA—, todo su monto es exento y la base imponible queda en cero.

### 21.6 Lo que el módulo no hace

Lo que el módulo no hace, para que nadie lo descubra con una factura en la mano:

- **Nota de débito.** No existe: para cobrarle de más a un cliente al que se le facturó de menos, hay que emitir otra factura.
- **Varias alícuotas en una misma factura.** Admite una sola, así que una factura con tarifa general y reducida no se puede expresar.
- **Papeles.** No salen en PDF la nota de crédito, el recibo de un cobro ni el estado de cuenta de un cliente. El libro de ventas se descarga en hoja de cálculo (12.12).
- **El comprobante de retención que entrega el cliente.** La retención se descuenta en la factura, pero no hay dónde anotar el número, la fecha ni el período del comprobante.
- **Cómo se asigna el número de control.** Lo pone el propio sistema, en una sola serie continua para facturas y notas de crédito. Si la empresa emite con imprenta digital o con máquina fiscal, eso cambia, y es una decisión que se toma con el contador.

### 21.7 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «Su usuario no tiene acceso a ….» | Su permiso sobre Facturación no llega al nivel que pide esa acción | Registrar cobros pide escritura; anular facturas y cobros y las notas de crédito, control total (21.1). Pídalo a la administración, o que lo haga quien lo tenga |
| «Su usuario no tiene permiso para ….» | Falta la casilla: autorizar facturas, o ver los montos | Se da en la matriz de permisos (13.1) |
| «Una factura lleva IVA, IGTF o los dos: marque al menos uno.» | Las dos casillas quedaron desmarcadas | Marque el IVA, el IGTF o los dos |
| «Alguna de las notas ya no está esperando factura.» | Otra persona facturó o anuló una de las notas mientras usted marcaba | Cierre, vuelva a abrir **Facturar notas** y marque las que sigan en la cola |
| «Alguna de esas notas ya está en una factura por autorizar (PRE-2026-0001).» | Esa nota espera en otra factura | Que se autorice, se rechace o se retire esa factura primero |
| «Una factura es de un solo cliente y en una sola moneda.» | Se mezclaron notas de clientes o de monedas distintas | Prepare una factura por cliente y por moneda |
| «No hay notas de entrega que facturar.» | No se marcó ninguna nota | Marque al menos una |
| «El cliente "ACME C.A." está inactivo.» | Al cliente se le dio de baja | Actívelo en **Ventas › Clientes**, o facture a otro |
| «Una factura no la autoriza quien la preparó.» | Quien prepara no autoriza | Que la autorice otra persona con la casilla |
| «La factura PRE-2026-0001 ya no está por autorizar.» | Otra persona la autorizó, la rechazó o la retiró | Mire la tarjeta: ya está resuelta |
| «Diga por qué se rechaza: quien la preparó lo va a leer.» | Falta el motivo del rechazo | Escríbalo |
| «Solo quien la preparó la retira. Quien autoriza la rechaza.» | Se quiso retirar una factura ajena | Recházela con su motivo |
| «A "ACME C.A." no se le tiene autorizado crédito. Fije su límite o factúrele de contado.» | El cliente no tiene límite fijado | Que Ventas le fije el límite (10.3), o facture de contado |
| «Con esta factura "ACME C.A." quedaría debiendo … $ y su límite es … $.» | La factura pasa el límite de crédito | Cobre lo pendiente, facture de contado, o que la emita quien tenga control total sobre Facturación |
| «En "PATIO PRINCIPAL" hay … de "GRANZÓN" y se están facturando ….» | La factura sin nota saca más material del que hay | Corrija la cantidad, o registre la entrada del material primero |
| «Hay material sin patio: elija de qué patio sale la factura, o el de cada renglón.» | Falta el patio en una factura sin nota que saca material | Elija el patio |
| «No se factura con fecha futura.» | La fecha es de mañana o después | Corrija la fecha |
| «La factura FAC-2026-0012 está … y no admite cobros.» | Ya está cobrada o anulada | Revise la tarjeta **Cobros** de la factura |
| «A la factura FAC-2026-0012 le faltan … $ y se están abonando … $. Si el cliente pagó de más, regístrelo como dos cobros o revise la tasa del día.» | El abono es mayor que lo que falta | Lo que dice el propio mensaje |
| «El monto del cobro tiene que ser mayor que cero.» | El monto quedó vacío o en cero | Escriba lo que entró |
| «No se registra un cobro con fecha futura.» | La fecha es de mañana o después | Corrija la fecha |
| «No hay ninguna línea que cobrar.» | La ventana de cobro quedó sin líneas | Añada al menos una: en dinero, con crédito o con material |
| «Escriba por qué se anula. Una factura anulada sin motivo no se puede explicar.» | El motivo quedó vacío o muy corto | Escriba qué pasó |
| «La factura FAC-2026-0012 tiene 1 cobro(s) registrados. Anúlelos primero: el dinero entró y tiene que salir del libro con su propio asiento.» | La factura tiene dinero cobrado encima | Anule los cobros uno por uno y después la factura |
| «La factura FAC-2026-0012 ya tiene 1 nota(s) de crédito. Se corrige con notas o se anula, no las dos: anúlelas primero si de verdad hay que dejar la factura sin efecto.» | Ya se corrigió con notas | Lo que dice el propio mensaje |
| «La factura FAC-2026-0012 ya estaba anulada.» | Alguien se le adelantó | Ya está anulada |
| «El cobro COB-2026-0003 ya estaba anulado.» | Ese cobro ya se reversó | Cierre y vuelva a abrir la factura |
| «La factura FAC-2026-0012 está anulada. Una factura sin efecto no se corrige: no hay nada que restarle.» | Se quiso emitir una nota sobre una factura anulada | No hace falta nota |
| «La nota es del … y la factura que corrige es del …. Una corrección no puede ser anterior a lo que corrige.» | La fecha de la nota es anterior a la factura | Corrija la fecha de la nota |
| «La nota necesita al menos un renglón: qué se corrige y por cuánto.» | No se marcó ningún renglón | Marque el que sobra |
| «Escriba por qué se emite. …» | Falta el motivo de la nota | Escríbalo: sale en la nota |
| «La nota NCR-2026-0002 devolvió … al patio y ahora solo hay …. Ese material ya salió otra vez: no se puede deshacer la devolución.» | El material devuelto ya se volvió a despachar | La devolución ya no se deshace: la nota se queda vigente |

---

## 22. Control de despacho

> **Desactivado desde el 12/11/2026, hasta nuevo aviso.** Ya no sale en el menú. Lo que sigue describe cómo funcionaba, para cuando se vuelva a encender.

**Es la planilla de lo que salió.** Se entra por **Administración › Control de despacho**, justo antes de Facturación, porque es lo que se mira para saber qué falta por cobrar.

Esa planilla se llevaba en Excel y se llenaba entera a mano: había que copiar el número de la nota, la fecha, el cliente, el material y la cantidad de cada despacho antes de poder anotar lo único que no está en ninguna parte del sistema —el precio acordado, el estado del cobro y las observaciones—. **Aquí la mitad izquierda se llena sola**, leyendo las notas de entrega y las notas de salida, y solo quedan cinco cosas por escribir.

### 22.1 Las tres ideas que lo ordenan

**La mitad izquierda se lee de la nota cada vez, y aquí no se edita.** El número, la fecha, el cliente, el material y la cantidad no se copian a esta planilla: se consultan. Por eso, si mañana se corrige la nota, la planilla se corrige sola; y por eso una cantidad equivocada se arregla en la nota, no aquí.

**Este módulo recibe información y no la manda a ningún lado.** Todo lo que se escribe se guarda en las tablas propias de Control de despacho. Ninguna de sus funciones escribe en notas de entrega, notas de salida, inventario, clientes ni facturación: solo los lee. No hay forma de dañar un documento desde esta pantalla, ni siquiera siendo administrador.

**La serie se enseña entera, con sus huecos.** No lista solo las notas que existen: lista todos los números que la numeración gastó. El que no tiene documento detrás sale diciendo «Sin documento», y eso es un despacho que pudo salir sin registrarse. Es justo lo que en el Excel se escribía a mano poniendo «SISTEMA» en la fila.

### 22.2 Quién entra y quién puede hacer qué

**Lectura** ve la planilla, filtra, busca y descarga el Excel y el PDF. **Escritura** además llena las filas a mano, carga desde Excel y dice a qué cliente corresponde un nombre escrito a mano. **Control total** además cambia la lista de status y el nombre de la columna libre.

El módulo nació con el permiso en **Ninguno para todos los roles**: hasta que administración lo reparta (13.1), solo lo ve el administrador.

### 22.3 La pantalla

Se filtra por fecha, con **Desde** y **Hasta** —arranca en el día 1 del mes en curso—, por **Status** —donde **Sin status** deja la lista de lo que falta por revisar— y con el campo **Buscar**, que mira a la vez el número, el cliente, el RIF, el material y las observaciones. Si los filtros no encuentran nada, la pantalla lo dice: **Sin resultados en el período**. La casilla **«Solo lo despachado»** quita lo anulado, las salidas internas, los respaldos de salida y los números sin documento: es la vista para pasar el informe.

Sobre la tabla, una línea dice cuántos despachos hay, la cantidad **separada por unidad** —los metros cúbicos no se suman con las toneladas—, el monto en dólares y dos avisos: cuántas filas van **sin precio** y cuántas **sin RIF**.

Una nota con tres materiales son **tres filas**, porque cada material tiene su cantidad y su precio. **El número de cada fila es un enlace** a su nota, para quien tenga permiso de esa pantalla. Y las filas que no suman se ven en gris, diciendo qué pasó con ese número: anulada, salida interna, deshecha, respaldo de una salida o sin documento.

**La fila de respaldo también dice su material.** La nota de entrega que nació de una nota de salida sale en gris con su material, su cantidad y a qué NS respalda: **Respaldo de una salida · OPTIMAVIAL C.A · ARENA INTEGRAL 16,00 M3 · Respalda la nota de salida NS-2026-0025**. No lleva precio ni entra en los totales a propósito: ese dinero ya lo cuenta la fila de la NS, y sumarlo aquí lo contaría dos veces.

### 22.4 Lo que se escribe aquí

Cinco columnas, y solo cinco: **RIF o cédula**, **Precio US$**, **Status**, **Observaciones** y una columna libre que se llama **Otra** hasta que se le cambie el nombre. El **monto** no se teclea: es cantidad por precio.

Dos de ellas pueden venir puestas:

- **El RIF**, cuando la nota trae un cliente registrado. No se copia: se consulta, así que si el RIF se corrige en la ficha del cliente, todas las filas pasan a decir el correcto. El que se escribe a mano manda sobre ese.
- **El precio**, cuando la nota de entrega está **en dólares**. Una nota en bolívares llega sin precio y la fila lo dice, porque traerlo a una columna en dólares obligaría a inventar una tasa que nadie eligió. Las notas de salida nunca traen precio: son documentos de almacén.

**El destino de una nota de salida es texto libre**, y así viene escrito. Como no coincide con el nombre de ningún cliente registrado, la primera vez se dice a qué cliente corresponde ese nombre; desde ahí, toda salida escrita igual trae su cliente y su RIF sola. Esa equivalencia se apunta en una tabla del módulo: **la ficha del cliente no se toca**.

### 22.5 Cargar muchas filas desde Excel

Para completar veinte o cuarenta despachos de una sentada. Son tres pasos y están en el botón **Cargar desde Excel**:

1. **Descargar la plantilla.** No es una hoja en blanco: trae las filas que se ven en pantalla —o solo las marcadas—, ya identificadas y con lo que tengan escrito. Las columnas que se llenan van con la cabecera en otro color.
2. **Llenarla y subirla.** Admite archivos .xlsx y .csv.
3. **Revisar antes de guardar.** El sistema enseña fila por fila qué va a cambiar, y cuántas vienen iguales. Una hoja mal pegada se ve aquí y no después.

Tres reglas que conviene tener claras:

- **La columna CLAVE es lo que ata cada fila de Excel con la suya**, y no se toca. El número de nota no sirve, porque una nota puede ser varias filas. Sin esa columna, la carga se rechaza entera.
- **Lo que se sube es cómo queda la fila**: una celda vacía borra lo que había. Como la plantilla baja con lo que ya está escrito, subirla tal cual no pierde nada.
- **Una columna que falte entera, en cambio, se respeta.** Así se carga un solo campo: se deja CLAVE y PRECIO, se borran las demás, y se cargan precios sin rozar los RIF ni las observaciones.

**Se guarda todo o no se guarda nada.** Si una fila trae un error —un status que no existe, un precio negativo, una clave repetida— no se guarda ninguna: se corrige la hoja y se vuelve a subir. El límite es de 2.000 filas por carga.

### 22.6 Sacar la información

**Lo que se marca es lo que sale.** Cada fila tiene su casilla y la cabecera marca todas las que se ven; sin ninguna marcada, sale todo lo que hay en pantalla con los filtros puestos.

- **Excel.** Un libro de verdad: cabecera de color, los números como números para poder sumarlos allá, y el RIF y el número de nota como texto para que no pierdan los ceros.
- **PDF.** El papel con el membrete de la empresa. Se ve en el visor antes de descargarlo. Arriba deja constancia del alcance —período, si son las filas marcadas, cuántos despachos, monto, lo que falta por completar y quién lo emitió— y al pie el total de lo despachado.

### 22.7 La lista de status y la columna libre

En el botón **Status y columna**, que abre la ventana **Status y columna libre**, con control total sobre el módulo. Para añadir uno se escribe en **Status nuevo**. La lista de status empieza con **CONTADO**, **CRUCE** y **AUTORIZADO**, que son los que ya usaba el Excel, y se le agregan los que hagan falta. **Un status que ya se usó no se borra: se apaga**, deja de ofrecerse y las filas que lo tienen lo conservan.

La columna libre está para lo que no encaja en ninguna otra —un número de guía, una placa, una referencia—. Al renombrarla cambia en la tabla, en el Excel, en el PDF y en la plantilla, y lo ya escrito en ella no se pierde.

### 22.8 Lo que este módulo no hace

No emite ni anula notas, no corrige lo que dice una nota, no mueve inventario, no crea clientes, no factura y no registra cobros: el status que se pone aquí es una anotación, no un pago. Cada una de esas cosas se hace en su pantalla.

---

## 23. Control de asistencia

Está en **Administración › Control de asistencia** y sirve para saber quién entró, quién salió y a qué hora: con el **carnet** —el mismo que ya tiene el QR de verificación— o cargado a mano por quien tenga permiso.

### 23.1 La idea que lo ordena: la jornada, no la marca

Otros sistemas guardan marcas sueltas —entrada, salida, entrada…— y después intentan emparejarlas. Eso se rompe con el turno de noche, con la salida que alguien olvidó marcar, y con dos lectores escaneando a la vez.

Aquí **cada fila es una jornada entera**: la entrada y la salida juntas, de una misma persona. Una jornada con la salida en blanco está **abierta**. Corregir es cambiar dos horas de una fila. Y una salida olvidada es una fila abierta que se ve, se completa a mano o se queda así: **la entrada del día siguiente nunca la cierra**.

<p class="regla"><strong>La hora la pone el sistema, no el teléfono.</strong> Al escanear, la hora es la del servidor. Un teléfono con el reloj mal puesto no cambia a qué hora entró alguien. Solo la carga a mano trae sus propias horas, y por eso queda marcada como cargada a mano y con el nombre de quien la cargó.</p>

### 23.2 Quién entra y quién puede hacer qué

**Lectura** ve el día de hoy, el calendario y saca el reporte. **Escritura** además **marca** —con el carnet o eligiendo a la persona—, **carga a mano** y **corrige** horas. **Control total** además **anula** una jornada y cambia los **ajustes**.

El módulo nació con el permiso en **Ninguno para todos los roles**: hasta que administración lo reparta (13.1), solo lo ve el administrador.

### 23.3 Marcar

Arriba de la pantalla, la tarjeta **Marcar**. Hay tres maneras, y en las tres **el sistema decide si es entrada o salida**:

| Cómo | Detalle |
| --- | --- |
| **Lector USB** | Se escanea el QR del carnet con el campo «Carnet» activo. El lector teclea la dirección y pulsa Enter solo. Es la manera para un puesto fijo |
| **Cámara** | El botón **Cámara**, en el teléfono o el computador, con cualquier navegador. La primera vez el navegador pregunta si permite la cámara: hay que decir que sí. Apunta al QR del reverso y marca en cuanto lo lee. Si dice que la cámara está bloqueada, se permite desde el candado junto a la dirección |
| **A mano** | En **O elija a la persona** se busca por nombre o ficha y se pulsa **Marcar**. Para quien dejó el carnet en casa |

Debajo aparece en grande lo que pasó: **Entrada · 07:12 · Nombre**, o **Salida**. Si salió mal —carnet anulado, persona que ya no está en el personal, doble escaneo—, lo dice ahí mismo.

**Cómo decide.** Si la persona tiene una jornada abierta con menos de **16 horas** —el campo **Horas máximas de una jornada**, en **Ajustes de asistencia**, admite de 4 a 24—, el toque es su **salida**. Si no tiene ninguna, o la que tiene ya se pasó de las 16 horas, el toque es una **entrada nueva**, y la vieja queda abierta para que alguien la revise: el propio aviso lo dice.

**Dos toques seguidos** del mismo carnet en menos de **2 minutos** —el campo **Minutos para considerar un doble escaneo**, de 0 a 30—: el segundo se rechaza. Es un candado, no un aviso.

### 23.4 Hoy

Quién está **adentro** ahora mismo, quién **ya salió** con sus horas, y —aparte y en amarillo— las jornadas de **otros días que quedaron sin salida**, que son las que hay que corregir.

**El aviso amarillo cuenta, no enumera.** Dice cuántas jornadas sin salida hay y de qué días —*«62 jornadas de otros días sin salida. En 4 días, del 23 de septiembre al 3 de octubre»*— y se despliega con el triangulito si se quieren ver; desplegado van **agrupadas por día**, con los nombres y la hora de entrada en texto corrido.

**Y conviene saber por qué se acumulan:** una jornada sin salida **no se cierra nunca sola**. Si al día siguiente la persona vuelve a marcar entrada, se le abre una jornada nueva y la vieja se queda esperando a que alguien la corrija desde el calendario. Veinte personas que olvidan marcar la salida dejan veinte jornadas abiertas cada día, y se van sumando. La cuenta solo baja corrigiéndolas.

### 23.5 El calendario

Un mes de un vistazo, con cuántas personas marcaron cada día y cuántas jornadas quedaron sin salida. La casilla **Solo una persona** lo reduce a quien se elija. Al tocar un día se ve su gente: entrada, salida, horas, turno (☀️ día si entró entre las 6 y las 18, 🌙 noche el resto), y si vino del carnet o se cargó a mano.

Desde ahí, con permiso:

- **Corregir**: cambiar la entrada, la salida o la nota. Queda anotado quién y cuándo.
- **Anular**: con un motivo. No se borra: queda anulada y a la vista.

**Debajo de la gente que marcó, la pantalla dice quién no marcó ese día** —*«3 sin marcar ese día»*, con el nombre, la ficha y el cargo de cada uno—, o **Todo el personal activo marcó ese día** si no falta nadie. Solo se calcula hasta hoy: un día futuro no enseña esta lista, porque todavía no pasó.

<p class="regla"><strong>Esto no es un registro de faltas, es una resta.</strong> El sistema no sabe qué días trabaja cada quien, ni quién está de vacaciones, de reposo o con un permiso: cuenta a todo el personal activo —sin los eventuales, que no tienen obligación de marcar todos los días— y resta a quien tenga una jornada sin anular ese día. No descuenta domingos, feriados ni permisos que no se hayan registrado como marcación, así que antes de tomarlo como una falta hay que revisarlo. Si alguien ya ingresó después de esa fecha, tampoco sale en la lista: no se le puede pedir que marcara antes de existir en el sistema.</p>

### 23.6 Cargar a mano

El botón **Cargar a mano** abre **Cargar una jornada a mano**: **Persona**, **Entrada**, **Salida** —opcional: vacía, la jornada queda abierta— y una **Nota**. El sistema no deja cargar una jornada que se cruce con otra de la misma persona, ni una de más de 24 horas: si fueron dos días, se cargan como dos.

### 23.7 El reporte

El botón **Reporte** abre **Reporte de asistencia**: **Desde**, **Hasta** y, si se quiere, una sola persona. Sale con el membrete de la empresa, en dos tablas: **por persona** —días, horas, jornadas sin salida— y **jornada por jornada**. Se ve en el visor antes de descargarlo.

<p class="regla"><strong>Una jornada sin salida cuenta como día presente pero no suma horas.</strong> Nadie sabe a qué hora se fue esa persona, y sumarle cero es mentir menos que inventarle ocho.</p>

### 23.8 Lo que no hace

**No alimenta la nómina.** Las horas se ven y se imprimen, y ahí terminan: las faltas y las horas extra se siguen cargando en Nómina › Novedades. Si algún día conviene que salgan de aquí, es una decisión aparte. Tampoco calcula retardos ni amonestaciones.

### 23.9 Los visitantes

Gente de afuera que entra a la cantera —un chofer de otra empresa, un inspector, un cliente que viene a ver el material, un técnico— y que no está en la nómina ni tiene carnet. La tarjeta **Visitantes**, debajo de **Hoy**, es donde se les marca la entrada y la salida. Usa el mismo permiso del módulo: quien marca al personal marca visitantes; quien anula jornadas anula visitas.

**El visitante se registra una vez; después solo se le marca.** Cada persona de afuera está una sola vez en la lista de **Conocidos**, con su nombre, cédula, empresa y teléfono. Cada vez que viene, se le busca y se le marca la entrada: sus datos no se vuelven a escribir. Y la visita sigue la misma idea que la jornada: una fila con la entrada y la salida juntas; sin salida, **sigue adentro**, y no se cierra sola.

| Qué | Cómo |
| --- | --- |
| **Marcar entrada** | El botón de la tarjeta. Se busca al visitante por nombre, cédula, empresa o teléfono; debajo dice cuántas veces ha venido y cuándo fue la última. Se agrega, si se quiere, **a quién visita** del personal, el motivo, la placa del vehículo y una nota. Con la **entrada vacía, la hora la pone el sistema** en ese momento; se llena solo para cargar una visita de antes, con su salida si ya se fue |
| **Es nuevo: registrarlo** | Si no aparece en la búsqueda, se registra como nuevo: puede que esté escrito de otra manera, así que conviene probar antes con la cédula o la empresa. Ese enlace abre los datos de la persona en la misma ventana; se llenan y se pulsa **Registrar y marcar entrada**. Queda registrado y adentro de una vez |
| **Del directorio** | Si el visitante ya está en **Contactos**, se elige arriba y se rellenan solos el nombre, la cédula, la empresa y el teléfono. Solo lo ve quien tiene lectura en Contactos; los demás escriben todo a mano |
| **Salida** | Al lado de cada persona que está adentro. La hora la pone el sistema ahora mismo. Si se fue antes y nadie lo anotó, la casilla **poner la hora real** deja escribirla |
| **Conocidos** | La lista de todos los que han venido, con cuántas visitas lleva cada uno. Desde ahí se **editan** los datos de la persona, que cambian en todas sus visitas, y se deja **inactivo** al que no debe volver a entrar: a un inactivo no se le puede marcar entrada hasta activarlo. También se puede registrar a alguien sin marcarle entrada todavía |
| **Corregir** y **Anular** | En la lista de visitas del día elegido en el calendario, como con las jornadas: corregir cambia las horas, el motivo o la persona, y queda anotado quién lo hizo; anular pide motivo y control total, y no borra |
| **Excel del mes** | Saca las visitas del mes que muestra el calendario, una por fila, con todas sus columnas |

<p class="regla"><strong>Los repetidos los decide el sistema.</strong> Al registrar o editar a un visitante, si otro ya tiene esa cédula o ese teléfono, no se guarda y el aviso dice quién: <em>Ya existe «PEDRO VISITANTE» con la cédula V-12345678</em>. El teléfono se compara por sus dígitos, sin el 58 ni el 0 de adelante, así que 0414-1234567 y +58 414 1234567 son el mismo. Si de verdad es otra persona, aparece la casilla <strong>Es otra persona: registrarlo igual</strong>; marcarla es decir que se miró, y entonces pasa. Y si la cédula o el teléfono coinciden con alguien del directorio de Contactos, el visitante queda enlazado a ese contacto solo: es la misma persona vista desde dos módulos.</p>

**La misma persona no puede estar adentro dos veces.** Si sigue adentro y se le intenta marcar otra entrada, el aviso dice desde qué hora, y hay que registrarle la salida primero. Las visitas de otros días que quedaron sin salida aparecen en la misma lista de **Adentro ahora**, con la marca amarilla **Sin salida**, para que se cierren con la hora real.

Los visitantes **no entran al calendario del personal, ni al reporte de asistencia, ni a la nómina**: son otra tabla, y se sacan por su propio Excel.

## 24. Contactos

> **Desactivado desde el 12/11/2026, hasta nuevo aviso.** Ya no sale en el menú. La libreta sigue guardada y Asistencia › Visitantes la sigue usando. Lo que sigue describe cómo funcionaba, para cuando se vuelva a encender.

**Administración › Contactos**

El directorio general de la empresa: personas y empresas con las que se trata, con sus teléfonos, correos, dirección, etiquetas y quién los atiende. No es un módulo que mueva nada: no factura, no paga, no descuenta. Es donde se busca a alguien.

**Quién entra.** Nace con el permiso cerrado para todos menos administración. Se reparte en Configuración › Usuarios, fila **Contactos**: **lectura** ve y exporta; **escritura** crea, edita e importa; **control total** además bloquea, desbloquea, elimina y edita las etiquetas.

### 24.1 Qué se ve

Arriba, los botones **Excel** y **vCard**, que sacan lo que se ve en pantalla o, si hay contactos marcados, solo esos; **Importar**, y **Nuevo contacto**.

Debajo, el campo **Buscar** y cinco filtros: **Tipo** (personas o empresas), **Etiqueta**, **Estado**, **Región** y **Asignado a**. Se combinan: «los proveedores de Puerto Ordaz que estén activos» es escribir «puerto ordaz» y marcar dos selectores. El estado empieza en **Activo**, para que lo inactivo y lo bloqueado no estorben; se cambia a **Cualquiera** cuando hace falta verlo. Si no hay nada que mostrar, la pantalla distingue los dos casos: **El directorio está vacío** cuando no hay contactos, y **Sin resultados** cuando los filtros no encuentran ninguno.

**El buscador entiende trozos y no le importan los acentos.** Busca en el nombre, la empresa, el cargo, los correos, los teléfonos con y sin formato, la ciudad, las etiquetas y la nota. Cada palabra escrita tiene que estar: «perez 0414» encuentra a Pérez por su celular.

La lista tiene siete columnas —**Contacto**, **Empresa · cargo**, **Canales**, **Dónde**, **Etiquetas**, **Atiende** y **Estado**—. El nombre va con su tratamiento y su documento, y los **canales son enlaces**: el WhatsApp abre el chat, el celular y la oficina llaman, el correo abre el correo. Pulsar en la fila abre su ficha.

Si dos contactos comparten un correo o un teléfono, arriba aparece un aviso amarillo con cuántas parejas hay y el botón **Ver solo esos**; en la lista, cada uno lleva la marca **· repetido**. Puede ser la misma persona dos veces, o dos personas con el teléfono de la misma oficina: lo decide quien lo mira.

### 24.2 La ficha

**Nuevo contacto** o pulsar una fila abre la ficha, en bloques:

| Bloque | Qué lleva |
| --- | --- |
| **Quién es** | El **Tipo**: persona o empresa. Persona: **Tratamiento**, **Nombres**, **Apellidos**, **Cargo**, y la empresa en uno de dos campos — **Empresa registrada**, del directorio, o **Empresa no registrada**, escrita a mano—. Empresa: **Razón social**. El documento cambia de nombre con el tipo: **Cédula o RIF** para una persona, **RIF** para una empresa. Es opcional, con la letra y los guiones |
| **Cómo se le habla** | Celular, WhatsApp, teléfono de oficina con extensión, correo y correo secundario. Debajo, los enlaces para llamar o abrir el chat |
| **Dónde está** | Dirección, ciudad, estado (con la lista de estados de Venezuela como ayuda), código postal, país, y el enlace **Ver en el mapa**, que se arma con la dirección escrita. No hay mapa dentro del sistema |
| **En la web** | Sitio web, LinkedIn, Instagram, Facebook |
| **Cómo se clasifica** | Las **etiquetas**, que son botones y admiten varias (cliente, proveedor, prospecto, socio, contratista, ente público, competidor, otro); **Origen**, de dónde vino, texto libre con sugerencias; **Asignado a**, un usuario del sistema; y el **Estado**, con su **Motivo** cuando no es activo |
| **Es el contacto de…** | El cliente, el proveedor o el trabajador que ya existe en el sistema, para no tenerlo dos veces. Y la nota |

**El control de repetidos lo hace el sistema.** Al guardar, si otro contacto ya tiene ese correo o ese teléfono, no se guarda y el aviso dice quién: **Ya existe «JOSE PEREZ» con el teléfono 4141234567.** El teléfono se compara por sus dígitos, sin el 58 ni el 0 de adelante, así que 0414-1234567, +58 414 1234567 y 4141234567 son el mismo; el correo, sin importar mayúsculas. Debajo del aviso aparece la casilla **Es otra persona: guardar igual**. Marcarla es decir que se miró; entonces pasa.

**Bloquear, o quitar el bloqueo, pide control total.** Un contacto bloqueado sigue en el directorio, con su motivo, y sale con la etiqueta roja. **Eliminar**, también con control total, borra el contacto; queda en la auditoría quién lo hizo. Una empresa con personas enlazadas no se elimina hasta desenlazarlas. Si un contacto solo dejó de ser útil, márquelo inactivo en vez de borrarlo.

### 24.3 Importar y exportar

**Importar** abre la ventana **Cargar contactos desde Excel**, en tres pasos como la del control de despacho: bajar la plantilla, llenarla en Excel, subirla y revisar antes de guardar. La plantilla trae dos filas de ejemplo que se borran, y las columnas obligatorias en realce: TIPO y, según sea, NOMBRES o RAZON SOCIAL. El orden de las columnas da igual, se casan por su título; una que falte se deja vacía. Las etiquetas van separadas por coma, con el nombre que tienen aquí.

**Cargar crea contactos nuevos, nunca pisa los que ya están.** Cada fila pasa por las mismas reglas que la ficha, incluido el repetido: si la fila 12 trae el celular de alguien que ya está, o de la fila 3 del mismo archivo, no se guarda ninguna y el aviso dice **Fila 12: Ya existe «…»**. Lo que ya está se corrige en la pantalla, uno por uno, que es donde se ve el repetido.

**Excel** baja lo que se ve o lo marcado, con todas las columnas más quién lo atiende y el estado. **vCard** baja un archivo `.vcf` que el teléfono, Outlook y WhatsApp importan solos: es la manera de pasarle al celular de alguien los contactos del directorio.

### 24.4 Lo que este módulo no hace

No envía correos ni mensajes: abre el canal y ahí termina. No lleva historial de conversaciones ni recordatorios. No sustituye a Clientes ni a Proveedores: esos siguen llevando lo que factura y lo que se compra; el contacto se enlaza a ellos para no escribir dos veces el mismo teléfono.


## 25. Alimentación

**Administración › Alimentación**

Registra cada comida servida al personal —desayuno, almuerzo o cena— con cuántas personas comieron y qué víveres se gastaron. **Los víveres se descuentan del inventario al servir**, al costo promedio que tengan en ese momento, y de ahí sale el número que justifica el módulo: **el costo por plato**.

**Quién entra.** Nace con el permiso cerrado para todos menos administración; se reparte en Configuración › Usuarios, fila **Alimentación**. **Lectura** ve las comidas y el costo; **escritura** sirve comidas y anula las de hoy; **control total** anula las de cualquier día.

### 25.1 Los víveres

Un víver es un artículo de la categoría **Víveres**, con códigos VIV-0001 en adelante. Se crean en Inventario › Artículos y **entran por una compra recibida**, como todo. Si la cocina tiene su propio almacén, los víveres se le llevan con un **traslado** — un traslado no pierde existencia, así que no hay doble descuento: la única resta la hace la comida al servirse.

### 25.2 Servir una comida

Desde la pantalla, el botón **Servir comida** abre la ventana **Servir una comida**: se elige **Desayuno**, **Almuerzo** o **Cena**, y después **Platos** —cuántos comieron—, **Almacén**, **Fecha**, y la lista de víveres con su **Víver** y su **Cantidad**. Hay además una **Nota**, por si la comida necesita explicarse. La pantalla estima el costo con el promedio actual; **la cifra final la pone el sistema** al guardar, y queda congelada: el plato de ayer no cambia de precio con la compra de mañana.

El sistema no deja servir con fecha futura, ni con un víver repetido en la lista, ni más cantidad de la que hay en el almacén. Cada comida queda con su número — **COM-2026-0001** en adelante — y sus consumos se ven también en el libro de inventario, uno por víver, con el número de la comida en la nota.

**Cuánto se gastó, en gramos o en mililitros.** Un víver que se cuenta en **KG** o en **L** trae, al lado de la **Cantidad**, un selector con su subdivisión — **Gramos** o **Mililitros** —: se elige, se teclea «500» y debajo se enseña la cuenta, «= 0,5 KG», antes de guardar. No es una unidad nueva del catálogo: es solo una forma más cómoda de escribir un gasto chico sin hacer la división de cabeza; lo que se guarda sigue siendo en la unidad del víver. Un víver en **UND** no trae ese selector: no hay nada que subdividir.

### 25.3 La cocina en el teléfono

La vista para quien cocina, con el mismo molde del surtidor de combustible (20.4): se abre desde el botón **Vista de teléfono**, se toca 🍳, 🍽️ o 🌙 —desayuno, almuerzo o cena—, se ponen los **Platos**, se elige el **Almacén** y se escriben las cantidades al lado de cada víver, con el mismo selector de **Gramos** o **Mililitros** para el víver que lo admite. El buscador de arriba filtra la lista cuando el catálogo es largo. Si la señal está mala y el guardado tarda más de doce segundos, el aviso dice que **ya se está guardando y no hay que cargarla otra vez**. Al guardar, el acuse dice el costo por plato y se puede **pasar por WhatsApp**.

**Quién entra directo.** En Configuración › Usuarios, entre los permisos extendidos de Alimentación, está la casilla **Entrar directo a la cocina del teléfono**: quien la tiene abre el sistema y aparece ya en esa pantalla. No da permiso de nada por sí sola, y nadie la tiene de entrada. Si una misma persona tuviera también la del surtidor, aterriza en el surtidor.

### 25.4 Anular

Una comida no se edita ni se borra: **se anula con motivo**, y los víveres vuelven al inventario con un reverso que queda a la vista. Quien tiene escritura puede anular **la del mismo día** —el error se corrige donde se cometió—; anular una de otro día cambia costos que alguien pudo haber mirado, y por eso pide control total. **La ventana lo avisa antes de pulsar**: «No es de hoy: requiere control total.»

### 25.5 Pedir el mercado

El botón **Pedir el mercado** arma la lista de compra de la cocina sin teclearla: aparecen **todos los víveres del catálogo, ya marcados**, con la cantidad de la última solicitud de mercado como sugerencia y, al lado de cada uno, cuánto hay en existencia. El trabajo es quitar lo que no hace falta y ajustar números. Si falta algo que no es víver —la escoba, el jabón— se agrega **cualquier artículo del catálogo** con el campo **Artículo**; y lo que no existe todavía se escribe en **Descripción**, como texto libre, para que la oficina decida al cotizar. Abajo están **Para dónde es** y una **Nota para la oficina**.

Lo que sale de ahí **no es un papel aparte: es la Solicitud de Mercado de Pedidos / Compras** (9.14) — código **SP-…**, URGENTE, con la finalidad «PEDIDO PARA RESTABLECER EL MERCADO» y la unidad COCINA — que entra en **Pendiente**, sin pasar por la revisión del almacén, y sigue el circuito de siempre: aprobar, cotizar, aprobar la OC, pagar y recibir. **Se recibe en el almacén general**, y la recepción es la entrada de inventario que repone los víveres. **Para dónde es** puede quedar sin elegir —dice «Se recibe en el almacén general»—; si se elige otro almacén, queda escrito en la nota para que se traslade desde el general. Las observaciones y la **Nota para la oficina** van en la nota de la solicitud. Para pedirlo basta la **escritura en Alimentación**: no hace falta el permiso de Compras, porque de la solicitud en adelante todo lo decide la oficina.

### 25.6 Reporte e informe del período

En **Comidas servidas**, al lado del rango de fechas, hay dos botones que trabajan sobre ese mismo rango —el que ya está elegido en la pantalla, sin preguntarlo otra vez—:

- **Reporte** abre el mensaje para compartir por WhatsApp: cuántas comidas y platos, cuánto se gastó, el costo por plato, el desglose por desayuno/almuerzo/cena y los **víveres con mayor gasto del período**. Es un resumen, no una lista completa; si hace falta el detalle de cada comida, para eso está el informe en PDF. Se copia o se descarga como **.txt**; no se guarda en el sistema.
- **Informe PDF** arma un papel con el mismo período: el alcance (comidas, platos, gastado, costo por plato, cuántas anuladas), una tabla con cada comida y otra con **todos los víveres consumidos**, cantidad y valor de cada uno. Se enseña en una vista previa antes de descargarlo, igual que el resto de los papeles del sistema.

Las comidas anuladas se cuentan aparte en los dos: no entran en los totales ni en la tabla de víveres, porque lo que se anuló no se gastó.

### 25.7 Lo que este módulo no hace

No asocia la comida a un trabajador concreto: cuenta platos, no nombres. No lleva menú ni recetas. Y su analítica de ciclos de mercado —inventario teórico contra conteo, merma, ración por persona— no se trajo todavía: se decidirá con un mes de comidas registradas delante.

### 25.8 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| «En "X" no se conoce el costo de "Y" todavía: corríjalo en Inventario antes de servir la comida.» | Ese víver entró al almacén sin que se declarara su costo, y todavía nadie lo corrigió con la factura en mano | Vaya a **Inventario › Movimientos** y corrija su costo (19/10/2026: pasó con 30 víveres cargados por planilla sin cifra) |
| «En "X" hay … de "Y" y la comida pide …» | No alcanza la existencia de ese víver en ese almacén | Baje la cantidad o traslade más víveres al almacén de la cocina |
| «Cada víver lleva su cantidad, mayor que cero.» | Un renglón quedó sin víver o sin cantidad | Complete o quite esa línea |
| «Hay un víver repetido en la lista: junta sus cantidades en una sola línea.» | El mismo víver aparece dos veces | Súmelo en un solo renglón |

---

## 26. Salidas y traslados

**Operación › Salidas y traslados**

Es el módulo de lo que sale del almacén y de lo que se mueve entre almacenes: por qué salió, para quién y quién lo entregó. Tiene su propio permiso (26.1).

**En el menú es una sola entrada**, que abre las solicitudes de salida. Lo demás se recorre con la cabecera de la pantalla, como en MGG:

- Arriba, **↘ Salidas** y **↔ Traslados**: qué se está mirando.
- Debajo, la vista: **🗂 Solicitudes** —el tablero de lo que está en curso—, **📚 Histórico** —todas, con filtros y quién hizo cada cosa—, **📜 Historial** —lo que ya movió existencia— y, solo en Salidas, **📊 Resumen** —el gasto de material por destino o por área—.

Al pasar de Salidas a Traslados la pantalla se queda en la misma vista. Cada vista tiene su dirección propia, así que se puede guardar o compartir, y el botón de atrás del navegador hace lo que se espera.

Hay dos ideas que ordenan todo el módulo:

- **Nada sale sin solicitud, y nada se descuenta hasta entregarlo.** Una salida se pide, la aprueba quien responde por el almacén y la entrega alguien de almacén. Solo al entregarla sale la nota y baja la existencia. Las salidas **directas**, hechas sin solicitud, están en el **📜 Historial**; desde ninguna pantalla se crea una nueva. La salida del teléfono y la del **↕ Movimiento** de inventario también pasan por solicitud: si quien la registra puede aprobarla y entregarla, los tres pasos se dan de una vez (7.14).
- **Las ventas no salen por aquí.** Lo que se le vende a un cliente sale por **Facturación › Notas de entrega**, con su precio y su número; las compras se llevan en Compras.

### 26.1 Quién entra y quién puede hacer qué

Para entrar a cualquiera de sus vistas basta con tener **Salidas y traslados** en lectura. Lo demás depende de cada paso:

| Para | Hace falta |
| --- | --- |
| Solicitar una salida | Lectura sobre el módulo |
| Aprobar o no aprobar una salida | Ser el **Responsable** del almacén de donde sale —se pone en **Inventario › Almacenes y talleres**—, o tener la casilla **Aprobar las solicitudes de salida**, que trae el gerente general. **Quien pidió una salida no la aprueba** |
| Entregar una salida | Escritura sobre el módulo |
| Cancelar una salida | Haberla pedido, o poder aprobarla |
| Hacer un traslado | Escritura sobre el módulo. Para enviarlo, además, ser el responsable del almacén de donde sale; para uno directo, de los dos almacenes |
| Aprobar y enviar un traslado, confirmar que llegó o cancelarlo | Ser el responsable del almacén que toca. Aquí no cuenta el nivel del módulo |
| Generar la nota de entrega de una salida | La casilla **Generar la nota de entrega de una salida**. No la trae ningún rol: se le presta a cada persona (13.1) |

El gerente general y el administrador hacen de respaldo en todos los pasos de los almacenes: aprueban, envían, reciben y cancelan aunque no sean los responsables.

El **📜 Historial** y los traslados se leen, además, con el permiso de Inventario. Quien tiene uno suele tener el otro; si a alguien le salen esas dos pantallas vacías teniendo Salidas y traslados, es lo primero que hay que mirar.

### 26.2 Salidas

**WhatsApp en cada paso (10/11/2026).** Cada solicitud tiene su botón **WhatsApp**: por aprobar, aprobada, no aprobada o cancelada (con el motivo). Al aprobarla y al no aprobarla el mensaje se abre solo; la entregada sigue con su **Reporte**, con fotos.

**Operación › Salidas y traslados › ↘ Salidas › 🗂 Solicitudes**

La pantalla dice: **Solicitudes de salida de material de un almacén. Ninguna salida descuenta existencias hasta que la aprueba el responsable del almacén y el personal de almacén la entrega. Las ventas salen por Facturación › Notas de entrega; las compras se gestionan en Compras.** Arriba a la derecha, **Vista de teléfono** —la entrega de lo ya aprobado, en el teléfono— y **Solicitar salida**.

Las solicitudes se ven de dos maneras, **▦ Kanban** o **☰ Lista**, y la pantalla recuerda la última.

**▦ Kanban** es el tablero de MGG, con cuatro columnas:

| Columna | Qué quiere decir |
| --- | --- |
| **Por aprobar** | Se pidió y espera a quien responde por el almacén |
| **Por entregar** | Se aprobó y espera a que alguien de almacén la entregue |
| **Entregada** | Salió: tiene su nota de salida y ya descontó la existencia |
| **Rechazada / Cancelada** | Quien responde por el almacén no la aprobó, o se anuló antes de entregarla |

- Arriba, la fila **Mostrar**, con un botón por columna, su color y cuántas tiene. Un clic oculta la columna o la vuelve a enseñar; con alguna oculta aparece **✕ Mostrar todas**. La pantalla lo recuerda.
- Cada columna enseña las diez más recientes. Si tiene más, al pie dice **📚 Ver las 25 anteriores**, que abre el **📚 Histórico** ya filtrado por esa columna.
- Dos filtros: **👤 Usuario (quien la hizo)**, quien la pidió en el sistema, y **🏷 Solicitante**, para quién es —la persona, el área o quien sea de fuera—.
- Cada tarjeta lleva el número de la solicitud y, si ya salió, el de la nota; el material, el almacén, para quién es y el motivo. **Pulsar una tarjeta abre la solicitud**: **Solicitud SS-2026-0001**, con todos sus datos, sus materiales, sus fotos, la historia de cada paso —**Solicitada**, **Aprobada**, **No aprobada**, **Entregada**…— con quién y cuándo, y los botones que le tocan a usted.

**☰ Lista** es la lista de tarjetas de siempre, con sus botones a la vista. Arriba hay dos botones: **Esperan**, con cuántas, que enseña las que faltan por aprobar o por entregar, y **Todas**.

Todo el que entra al módulo ve todas las solicitudes, no solo las suyas.

En la tarjeta, lo que falta va en otro color: **Falta que la apruebe quien responde por** el almacén **o quien tenga el permiso de aprobar salidas.**, o **Aprobada. Falta que alguien de almacén la entregue: al entregarla sale la nota y se descuenta la existencia.**

#### Solicitar una salida

1. Pulse **Solicitar salida**. Se abre **Solicitar salida de material**. También se llega desde la pestaña **Existencias** de Inventario, con el botón **Solicitar salida** de cada fila, y entonces el material y el almacén ya vienen puestos.
2. Elija el **Almacén predeterminado**: es el de todos los renglones que no digan otro.
3. En cada renglón, elija el **Artículo**, el **Almacén** —si solo un sitio lo tiene, se pone solo— y la **Cantidad**. Debajo de la cantidad se ve cuánto hay. Si el artículo tiene presentaciones —tambores, pailas, sacos—, puede contar en ellas y escribir en **Fracción en** la unidad lo que queda del último empezado.
4. Si en ese almacén hay material de varios dueños, aparece **Dueño**: diga de cuál sale.
5. Para otro material, pulse **Añadir otro material**.
6. Diga **¿Quién lo va a recibir?**:
   - **Alguien de la empresa**: un área o un cargo del organigrama.
   - **Alguien de fuera de la empresa**: escriba el **Destino** —la empresa o la persona— y elija el **Responsable**, que firma la nota. Si no es de la empresa, elija **Otra persona — no es de la empresa** y escriba su nombre.
7. Escriba el **Motivo**. Es lo que lee quien la aprueba, y queda en la nota cuando se entregue.
8. Si se lo lleva un vehículo, marque **Se lo lleva un vehículo y alguien lo recibe** y diga el **Vehículo**, quién lo recibe (**Recibido por**) y su **Cédula**. El nombre y la cédula salen en el papel, en el cuadro, como **Recibido por**.
9. Si quiere, adjunte hasta cuatro fotos o PDF del vehículo con **Adjuntar fotos o PDF**. No salen en el papel impreso.
10. Pulse **Enviar solicitud**.

**Una solicitud es de un solo almacén.** Si algún renglón sale de otro almacén, el botón dice **Enviar 2 solicitudes** y sale una por cada almacén, cada una para que la apruebe quien responde por el suyo. O salen todas, o ninguna.

**Una venta no se solicita aquí, y el motivo lo vigila.** Si dice *venta*, *cliente*, *permuta*, *canje* o *pago con material*, la pantalla lo para: **Dice «venta»: una venta no se solicita aquí, se registra en Facturación › Notas de entrega. Si no es una venta, dígalo sin esa palabra; quien la aprueba lee el texto entero.**

El motivo, el destino y el responsable se guardan en mayúsculas.

**Las fotos se pueden añadir y quitar después**, desde la tarjeta, mientras la salida no esté rechazada ni cancelada. Subirlas pide escritura sobre el módulo. Una foto quitada no se borra: queda tachada, con quién la quitó y por qué.

#### Aprobar o no aprobar

Quien responde por el almacén ve en la tarjeta —y en la ventana de la solicitud— **Aprobar** y **No aprobar**.

**Aprobar** no mueve nada: deja la salida **Por entregar**. Si tiene su firma guardada, antes le pregunta si la pone en **Autorizado por**; si no, aprueba al instante.

**No aprobar** pide un **Motivo**: **Lo lee quien la pidió.** La salida queda **Rechazada**, y quien la pidió ve en su tarjeta quién la rechazó y por qué. Tampoco mueve nada.

#### Entregar

Quien tiene escritura sobre el módulo ve **Entregar material** en las salidas **Por entregar**.

**Un solo clic entrega**: no hay confirmación. En ese momento el sistema vuelve a comprobar que haya existencia, crea la nota de salida —**NS-2026-0001**—, descuenta el material al costo promedio del almacén y abre la nota para imprimirla.

**Y sale un aviso: «Material entregado — el reporte para compartir ya está listo.»** Igual que al aprobar un despacho (13.4): no interrumpe, y su botón **Ver reporte** abre el mensaje para WhatsApp de esa salida —con la orden **SS-** y la nota **NS-** juntas, el material, para quién salió, el vehículo y quién la pidió, aprobó y entregó—. **Copiar el mensaje** o **Compartir con fotos** (las de esa salida, si el teléfono lo permite). El botón **Reporte**, al lado de **Orden** y **Nota** en cada tarjeta, lo vuelve a abrir cuando haga falta.

#### Cancelar

Una salida **Por aprobar** o **Por entregar** se cancela con **Cancelar**, y pide un **Motivo**: **Queda escrito y no se puede editar después.** No cambia ninguna existencia, porque nada se descontó antes de entregar. **Una salida entregada ya no se cancela.**

### 26.3 Traslados

**Operación › Salidas y traslados › ↔ Traslados › 🗂 Solicitudes**

La pantalla dice: **Traslados de material entre almacenes: solicitados, enviados o directos. Cada fila indica lo pendiente y a quién le corresponde.**

Trasladar no cambia lo que vale el material: **el costo viaja con él**, y llega con el mismo con el que salió. Tampoco cambia de dueño: el traslado lo lleva.

#### Tres maneras de trasladar

Pulse **Nuevo traslado**. Lo primero que pregunta es **¿Qué quiere hacer?**, y cada opción dice quién hace cada paso:

| Opción | Qué pasa | Botón |
| --- | --- | --- |
| **Pedir material de otro almacén** | **Queda pedido y todavía no se mueve nada. Lo aprueba y envía quien responde por el almacén de donde sale; quien responde por el de destino confirma que llegó.** | **Pedir traslado** |
| **Enviar material a otro almacén** | **Sale ahora de un almacén por el que responde y queda «En tránsito». Quien responde por el de destino confirma que llegó.** | **Enviar ahora** |
| **Traslado directo** | **Sale y llega en este mismo momento, sin esperar a nadie. Solo si responde por los dos almacenes, o es administración.** | **Trasladar ahora** |

La opción que no está a su alcance sale apagada y dice por qué.

Después:

1. Elija el **Origen**. Solo salen los almacenes que tienen algo que trasladar.
2. Elija el **Destino**. No puede ser el mismo: **No puede ser el mismo de donde sale.**
3. Elija el **Artículo** y escriba la **Cantidad**. Debajo se ve cuánto hay disponible. Como en las salidas, se puede contar en presentaciones.
4. Si en el origen hay material de varios dueños, diga de cuál en **Dueño**.
5. Escriba el **Motivo**.
6. Pulse el botón de la opción elegida.

El traslado queda con la fecha de hoy: no hay campo de fecha.

Mientras va de camino, el material no desaparece: sigue contando en el inventario, en un sitio que se llama **En camino**, y de ahí sale al confirmar la llegada.

**Lo que entró sin costo** —como el combustible trasladado de otra empresa del grupo— solo se traslada con **Traslado directo**, y solo a sitios que también admiten material sin costo. Así no se mezcla con lo que sí costó.

#### El tablero

Como las salidas, los traslados se ven en **▦ Kanban** o en **☰ Lista**, y la pantalla recuerda la última.

**▦ Kanban** tiene cuatro columnas, con la misma fila **Mostrar**, las diez más recientes por columna y **📚 Ver las 25 anteriores** al pie:

| Columna | Qué quiere decir |
| --- | --- |
| **Solicitado** | Pedido. No se ha movido nada |
| **En tránsito** | Salió del origen y espera a que confirmen la llegada |
| **Recibido** | Llegó |
| **Cancelado** | Se anuló. Si ya había salido, volvió al origen |

Los filtros son **👤 Usuario (quien lo pidió)** y **🏬 Almacén destino**. Pulsar una tarjeta abre el traslado, con sus botones.

**☰ Lista** es la tabla de siempre. Arriba hay dos botones: **Pendientes**, con cuántos, y **Todos**. Se abre en **Pendientes**, que son los pedidos y los que van de camino. Cada fila dice el número —**TRA-2026-0001**—, su estado, cómo nació (**Pedido**, **Enviado** o **Directo**), el artículo con su motivo, la cantidad, el **Recorrido** de un almacén al otro y el **Seguimiento**: quién dio el último paso y lo que falta.

Salen los trescientos más recientes.

#### Los pasos de cada traslado

- **Aprobar y enviar**: lo ve quien responde por el almacén de origen en un traslado **Solicitado**. El material sale y queda **En tránsito**.
- **Confirmar llegada**: lo ve quien responde por el almacén de destino en un traslado **En tránsito**. El material entra al destino y queda **Recibido**.
- **Nota**: abre la nota de traslado, en cuanto el material ha salido.
- **Cancelar**: pide un **Motivo**. Un traslado **Solicitado** lo cancela quien lo pidió o quien responde por cualquiera de los dos almacenes; uno **En tránsito**, quien responde por cualquiera de los dos. Si el material ya había salido, vuelve al origen, al mismo costo. **No se borra nada: el traslado queda cancelado con su motivo, y si el material ya había salido, su vuelta queda escrita en el libro.**

Si tiene su firma guardada, al enviar y al recibir le pregunta si la pone en **Envió** o en **Recibió** de la nota de traslado.

**Un traslado recibido no se cancela ni se deshace.** Si hay que devolver el material, se hace un traslado nuevo en sentido contrario.

El inventario también tiene un botón **Trasladar**, en la pestaña **Existencias** de Inventario, que abre esta misma ventana con el almacén ya puesto. Los traslados directos de la pantalla de inventario (**⇄**) y del teléfono (**🔁 Traslado**) no pasan por aquí: salen y llegan en el acto, y quedan en el **📜 Historial**.

### 26.4 Histórico, Historial y Resumen

#### 📚 Histórico

**Todas las solicitudes, con filtros y quién hizo cada cosa.** El tablero enseña las diez últimas de cada columna; lo demás se busca aquí. Se llega con el botón **📚 Histórico** de la cabecera, o con **📚 Ver las 25 anteriores** de una columna, y entonces llega con esa columna y los filtros del tablero ya puestos.

En las salidas, los filtros son **🔎 Buscar** —**Número, nota, material, destino…**—, **🗂 Estado**, **👤 Quien hizo la acción**, **🏷 Solicitante**, **📅 Creada desde** y **📅 Hasta**, y las columnas **Fecha**, **Número**, **Estado**, **Material**, **Origen → Dirigido a** y **Realizado por**. En los traslados, **🔎 Buscar** —**Número, artículo, origen, destino…**—, **🗂 Estado**, **🏬 Almacén destino** y **📅 Creado desde**, con **Artículo** y **Origen → Destino** entre sus columnas.

Se recorre de cincuenta en cincuenta con **↓ Ver 50 más · faltan 120**. Pulsar una fila abre la misma ventana del tablero, con sus botones.

#### 📜 Historial

Es la consulta de todo lo que ya movió existencia: salidas entregadas y traslados. **Aquí no se registra nada.** Lo dice la pantalla: **Solo aparece lo que ya movió existencia. Una solicitud de salida sin entregar o un traslado pedido sin enviar todavía no está aquí: se ven en su pestaña.**

Los filtros:

- **Buscar una nota**: **Trae la nota entera, con todos sus renglones, aunque sea vieja.** Se busca por el número de la nota de salida —**NS-2026-0012**— o por el del movimiento.
- **Ver**: **Salidas y traslados**, **Solo salidas** o **Solo traslados**. Desde **↘ Salidas** llega en **Solo salidas**, y desde **↔ Traslados**, en **Solo traslados**.
- **Desde** y **Hasta**, con los atajos **Hoy**, **Esta semana**, **Este mes** y **Mes pasado**. Cuentan el día en que pasó el movimiento.
- **Artículo**, **Almacén**, **Registrado por** y **Destino**.

Salen los doscientos más recientes. Si hay más, lo dice: **el libro trae los 200 más recientes: acote las fechas para ver más atrás**.

Las columnas son **Movimiento**, **Artículo**, **Almacén**, **Destino** y **Cantidad**. En **Movimiento** va el número, la clase de salida, cuándo y quién la registró, y debajo los botones de los papeles:

- **Orden SS-…**, en las salidas que vinieron de una solicitud.
- **Nota NS-…**, en todas las salidas.
- **Nota de traslado**, en los traslados.

El detalle completo de cada movimiento está en el libro de movimientos (7.6), y la pantalla lleva un enlace al pie.

#### 📊 Resumen

Solo en Salidas: **Gasto de material por destino** o **por área o cargo**, según el botón —**Por destino**, la persona, el área o quien sea de fuera; **Por área o cargo**, el área del organigrama o el cargo en nómina—. **Salidas entregadas, al costo con el que salieron del almacén. Lo que se deshizo después no cuenta.**

Se elige el período con las fechas. Arriba, **Gasto total** y cuántas **Salidas**; debajo, un renglón por destino o por área, que se abre para ver cada salida —**Fecha / hora**, **Nota**, **Artículo**, **Registró**, **Cantidad** y **Valor ($)**—. Si alguna salida tiene renglones sin valorar, lo dice: **\* Tiene renglones sin valorar: su valor no se sumó.** El botón **↓ PDF** lo saca en papel.

### 26.5 Los papeles

Todos se abren primero en una vista previa, con **Cerrar** y **Descargar**.

**Orden de salida.** Es la solicitud en papel: lo que se pidió y en qué estado está. Se imprime en cualquier estado y no lleva costos. La vista previa lo dice: **Lo solicitado y su estado. Lo que sale consta en la nota de salida, al entregar.** Si la salida se rechazó o se canceló, lleva cruzado el sello **RECHAZADA** o **CANCELADA**.

**Nota de salida.** Es lo que de verdad salió, y es el papel que firma quien recibe: **La firma quien recibe el material.** Compruébela antes de imprimirla. Sale sola al entregar, y se vuelve a sacar con el botón **Nota** de la tarjeta o del **📜 Historial**.

- Lleva el número de la nota y el de su orden, la fecha, el almacén, para quién es, el vehículo y **Recibido por** con su cédula, si se dijeron al solicitar.
- Debajo, el motivo y la tabla del material, con **Código**, **Artículo**, **Cantidad** y **Unidad**. Si se contó en presentaciones, el artículo lo dice.
- La casilla **Incluir costos** de la vista previa añade el costo y el total. Viene desmarcada.
- Las rayas de firma son **Solicitado por** y **Autorizado por**, con la firma digital de cada uno si la eligió. Las salidas directas, hechas sin solicitud, firman **Entregó** y **Recibió conforme**.

Si la salida fue para alguien de fuera de la empresa, quien tenga la casilla **Generar la nota de entrega de una salida** ve en la vista previa la opción **Generar nota de entrega**: una nota de entrega que respalda lo mismo que ya salió, sin volver a descontar material. Se explica en 10.10.

**Nota de traslado.** Sale en cuanto el material deja el almacén de origen, y se vuelve a sacar con el botón **Nota**. Lleva el origen, el destino, el estado, cómo nació, quién dio cada paso y el motivo. Las rayas de firma son **Envió** y **Recibió**. Si el traslado se canceló, lleva cruzado el sello **CANCELADO**.

### 26.6 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
| --- | --- | --- |
| **Dice «venta»: una venta no se solicita aquí…** al escribir el motivo | El motivo nombra una venta, un cliente o un pago con material | Si es una venta, regístrela en **Facturación › Notas de entrega**. Si no lo es, dígalo sin esa palabra |
| **Ahí solo quedan** y una cantidad, en rojo | Pide más de lo que hay en ese almacén | Baje la cantidad, o saque el resto de otro almacén en otro renglón |
| «Su usuario no tiene permiso para esta acción.» al pulsar **Aprobar** | Lo más probable: la solicitud la pidió usted. Nadie aprueba lo suyo | Que la apruebe otra persona que responda por ese almacén, o el gerente general |
| «La base no admite ese valor. Revise los datos de la operación; si no escribió nada, avise a soporte.» al solicitar en presentaciones | Hoy, pedir presentaciones enteras sin nada suelto falla | Pídalo en la unidad del artículo |
| **La solicitud** y el número **quedó hecha, pero las fotos no subieron** | La salida se pidió, pero las fotos no llegaron | Añádalas desde su tarjeta. Si no le deja, es que subir fotos pide escritura sobre el módulo |
| **No puede ser el mismo de donde sale.** | El destino del traslado es el mismo que el origen | Elija otro destino |
| La opción **Enviar** o **Traslado directo** apagada | No responde por el almacén de origen, o por los dos | Use **Pedir material de otro almacén**, y que lo envíe quien responde por el origen |
| Un mensaje que dice que el traslado **ya se recibió y no se cancela** | El material ya llegó | Haga un traslado de vuelta |
| El Historial o los traslados vacíos, teniendo el módulo | Le falta el permiso de lectura sobre Inventario | Pídalo a la administración |

---

## 27. Gastos

Gastos es la bitácora de las facturas físicas que paga la empresa fuera de una orden de compra: la ferretería, los víveres, una reparación. Cada factura se transcribe con su categoría, su monto en la moneda en que se pagó, para qué se usó lo comprado y su foto. No mueve ninguna cuenta de Tesorería.

### 27.1 Quién entra y quién puede hacer qué

| Qué se hace | Qué hace falta |
|---|---|
| Ver el historial, el **Informe por categoría** y el **Informe de gastos** en PDF | Gastos en lectura |
| **Registrar factura** | Gastos en escritura |
| **Anular** una factura | Gastos en total |
| El reporte **Gastos vs. ventas** | Gastos en lectura y, además, Ventas o Facturación en lectura |
| Sumar las **órdenes de Compras pagadas** al comparativo | Además, Compras en lectura |
| Sumar la **nómina** a los reportes PDF | Además, Nómina en lectura |

**Una factura no se corrige: se anula** con su motivo y queda a la vista, tachada. Las anuladas no salen en el historial salvo que se marque **Mostrar anuladas**, y nunca suman en los informes.

### 27.2 Los reportes PDF (10/11/2026)

El botón **Reportes PDF**, arriba en Gastos, emite dos informes en formato ejecutivo A4 con membrete institucional, tarjeta de control en el encabezado y numeración `Página X de Y` (sin sección «Alcance»):

- **Informe ejecutivo de gastos.** Presenta un panel principal dividido entre el **Total de gastos operativos del período** (equivalente en dólares BCV y bolívares) y la **Facturación en moneda de origen** (desglosando los documentos emitidos en bolívares y en dólares). Incluye tres tarjetas de indicadores ejecutivos (*Documentos procesados*, *Mayor categoría de gasto* y *Moneda de emisión original*), seguidas de la tabla **Ejecución de gastos por categoría** con barras de proporción y la tabla **Evolución de gastos por período**. En modalidad **Resumen + detalle** añade la relación individual de cada factura y, si se solicita, la sección de auditoría de **Facturas de gasto anuladas** (sin sumarlas al total).
- **Comparativo de gastos y ventas.** Compara los **ingresos por ventas cobradas** —notas de entrega despachadas, de contado o a crédito ya pagadas— frente a los **egresos por gastos registrados** (y compras pagadas, si se habilita). Su recuadro principal de **Balance operativo del período** muestra en tres columnas los *Ingresos por ventas (cobradas)*, los *Egresos por gastos operativos* y el *Resultado neto (ventas − gastos)* con pastilla de **Superávit** o **Déficit**, además de una **barra visual comparativa de ancho completo** que ilustra qué porcentaje de los ingresos fue absorbido por el gasto y qué porcentaje permanece como margen operativo neto. Debajo presenta tres tarjetas de indicadores (*Desempeño comercial*, *Concentración del gasto* y *Relación egreso / ingreso*), la **Evolución comparativa por período** con barra de absorción y estado, la **Distribución de gastos por categoría** (con doble porcentaje: `% del gasto` y `% sobre ventas`) y los **Ingresos por cliente (ventas cobradas)**.

**Las notas que siguen por cobrar no se computan como ingreso cobrado.** Si se mantiene activo **Informar el saldo pendiente por cobrar**, el recuadro principal muestra una nota informativa con la cantidad de entregas pendientes de cobro y su importe total, sin sumarlas a las ventas cobradas. Tampoco se incluyen las notas pendientes de despacho ni las anuladas.

Las opciones:

| Opción | Qué hace |
|---|---|
| **Modalidad del informe** | **Solo resumen** (indicadores, cuadros comparativos y tablas ejecutivas) o **Resumen + detalle** (añade al final el desglose documento por documento) |
| **Período** | Desde y hasta, con los atajos habituales (hoy, esta semana, este mes, mes pasado), **O un mes completo**, **Este trimestre** y **Este año** |
| **Agrupar por** | Mes, semana (de lunes a domingo) o día |
| **Montos en** | Dólares, bolívares, o ambos |
| **Categorías de gasto** | Todas, o las seleccionadas |
| **Informar el saldo pendiente por cobrar** | Solo en el comparativo. Muestra en el recuadro principal las notas despachadas pendientes de cobro, sin sumarlas a los ingresos |
| **Incluir la nómina** (11/11/2026) | En los dos informes. Suma cada nómina **aprobada o pagada** como un gasto más, en la categoría **Nómina**: una línea por período (no por trabajador, así no se ven sueldos), por **lo asignado más los aportes patronales**, en bolívares y a la tasa de la propia nómina. Cuenta en el mes en que **termina** su período: la quincena del 16 al 31 de octubre va a octubre aunque se haya pagado en noviembre. Las nóminas en borrador, calculadas sin aprobar o anuladas no salen. Viene encendido para quien ve Nómina; quien no la ve lo encuentra apagado. Las categorías elegidas arriba filtran solo las facturas |
| **Incluir las órdenes de Compras pagadas** | Solo en el comparativo. Consolida las órdenes del módulo Compras, según su fecha de pago, en una columna adicional. Viene desactivado |
| **Incluir relación de facturas anuladas** | Solo en el informe de gastos. Lista aparte las facturas anuladas con su motivo, sin sumarlas |
| **Incluir logo institucional** | Emite el encabezado con o sin el logotipo de la empresa |

**Cómo se comparan bolívares con dólares.** Nunca se suman tal cual. Cada nota de entrega ya trae su total en bolívares y en dólares a la tasa del día en que se hizo; cada factura de gasto se lleva a su equivalente con la **tasa BCV del día de la factura**. Lo que se suma son esos equivalentes, y el papel lo dice al pie de la tabla.

**Cuidado con el mes en curso.** Si el período incluye el mes de hoy, puede haber gastos que todavía no se han cargado y el comparativo saldrá mejor de lo que es. La ventana lo advierte.

### 27.3 Cuando el sistema no le deja

| Lo que ve | Qué significa | Qué hacer |
|---|---|---|
| **Gastos vs. ventas** apagado, con «Hace falta acceso a Ventas o a Facturación» | Su usuario no ve las ventas | Pida el permiso a la administración, o use el **Informe de gastos** |
| «No hay ventas ni gastos en ese período con esas opciones.» | El rango o las categorías elegidas dejan el papel vacío | Amplíe el período o vuelva a **Todas** las categorías |
| «La fecha final no puede ser anterior a la inicial.» | Las fechas están al revés | Corrija el rango |

### 27.4 Pendiente por pagar (12/11/2026)

**Gastos › Pendiente por pagar** es la hoja «Cuentas pendientes por pagar» dentro del sistema: las facturas o servicios que se deben y que **no vienen de una orden de compra** (esas se pagan en **Compras › Pagos por hacer**). Ejemplos: viajes de acarreo de una semana, repuestos que aún no entregan factura, dinero para tener en resguardo. No mueve ninguna cuenta de Tesorería.

**Quién hace qué.** Solo las personas de la lista del módulo registran, abonan, corrigen y anulan. La lista se ve arriba de la pantalla. Todos los demás que entran a Gastos —**también los administradores**— solo pueden ver: no les salen los botones, y si lo intentaran por otra vía el sistema lo rechaza con el mensaje «Las cuentas por pagar solo las registran y modifican quienes las llevan». Un administrador puede cambiar la lista con **Cambiar quién las lleva**; nadie se borra, se quita y queda anotado quién lo hizo.

**Bolívares y dólares, uno al lado del otro.** Cada cuenta se escribe en **una** moneda (Bs o $) y ese monto **no cambia nunca**: es el que va en negrita. Al lado sale el mismo monto en la otra moneda **a la tasa BCV de hoy**, cuya fecha se ve en la tarjeta **Tasa BCV**. Así, una deuda en dólares dice cuántos bolívares cuesta pagarla hoy. Si hoy no hay tasa publicada se usa la última y se avisa; si no hay ninguna, sale «sin tasa» en vez de un número inventado.

Arriba, cuatro tarjetas: **Se debe hoy en $**, **Se debe hoy en Bs** (todo lo pendiente llevado a cada moneda), **Cuentas por pagar** (con cuántas tienen abonos y cuántas están vencidas) y la **Tasa BCV** usada. Debajo se dice además cuánto se debe en cada moneda tal como se escribió, sin convertir.

**Registrar una cuenta.** Botón **Nueva cuenta**: a quién se le debe (proveedor o concepto), descripción, monto y moneda, fecha, vencimiento si tiene, y el número de factura o la casilla **Aún no entregan factura**. Si ya hay otra cuenta del mismo proveedor con el mismo número de factura, avisa sin impedir guardar.

**Abonar.** Botón **Abonar** en la fila (o en el detalle): fecha del pago, monto y moneda. **Pagar todo lo que falta** rellena el saldo. Si se paga en la otra moneda, el sistema lo convierte con la **tasa BCV del día del pago** y esa tasa queda fija en el abono. Antes de guardar dice cuánto descuenta y cuánto quedaría. No deja pagar de más.

**El estado sale solo:** **Pendiente** (sin abonos), **Abonada** (con abonos y saldo), **Pagada** (saldo en cero; la fila se pinta de verde, como en la hoja de Excel) o **Anulada**.

**Corregir y anular.** Tocando una fila se abre su detalle con todos los abonos. Mientras no tenga abonos, una cuenta se puede **Corregir** o **Anular** (con motivo). Con abonos ya no: si hubo un error, se anula primero el abono (**Anular abono**, con motivo) y el monto vuelve a quedar por pagar. Nada se borra: lo anulado queda a la vista, tachado, con quién y por qué.

**Filtros.** **Mostrar**: por pagar (pendientes y abonadas, lo que sale al entrar), solo pendientes, abonadas, pagadas o todas. Además **Solo las que aún no entregan factura**, **Mostrar anuladas** y la búsqueda por proveedor, descripción o número. En el teléfono cada cuenta es una tarjeta con los dos montos y un botón **Abonar** grande.

**El PDF.** Botón **PDF**: hoja horizontal con el mismo formato de la de Excel —logo, «CUENTAS PENDIENTES POR PAGAR», **Ítem**, **Factura / concepto**, **Descripción**, **Monto Bs**, **Monto $** y **Monto total**—. Cada monto es lo que falta por pagar; debajo del concepto se anotan los abonos («Abonó $960,00 el 21/10/2026»). Al pie dice la tasa BCV usada. Opciones: **Incluir las pagadas** (salen en verde y no suman al total) e **Incluir logo institucional**. Respeta la búsqueda y «solo sin factura» de la pantalla; las anuladas nunca salen.

| Lo que ve | Qué significa | Qué hacer |
|---|---|---|
| No hay botón **Nueva cuenta** ni **Abonar** | Usted no está en la lista de quienes llevan estas cuentas | Si debe llevarlas, pídale a un administrador que lo agregue |
| «El abono pasa de lo que se debe: el saldo es …» | Se intentó pagar más de lo que falta | Abone el saldo, o use **Pagar todo lo que falta** |
| «No hay tasa BCV para el … con que convertir el abono.» | Se abona en la otra moneda y ese día no tiene tasa | Registre la tasa en **Tasas de cambio**, o abone en la moneda de la deuda |
| «Esa cuenta ya tiene abonos: no se corrige.» | La cuenta tiene pagos | Anule primero el abono equivocado |
