# Cocina Studio 0.6.5

Versión de prueba de un planificador de cocinas original, pensado para Android. Incluye una interfaz en castellano adaptada a orientación vertical y horizontal. El diseño funciona sin conexión. Al abrir la aplicación se consulta GitHub en segundo plano. Sin conexión, el editor sigue funcionando en silencio.

[Descargar la última versión para Android](https://github.com/mariolopsan05/Cocina-Studio/releases/latest)

## Novedades de 0.6.5

Al crear un proyecto con cuenta de Google se inicia el guardado local y en Drive. Si aún no tienes un archivo vinculado, Android abre el selector para que confirmes la ubicación. Los proyectos posteriores se añaden al mismo archivo. Si cancelas, tu diseño sigue en el dispositivo.

Cada 30 segundos, con el editor abierto, se guarda la copia local y se envían a Drive los cambios pendientes. También se guarda al pasar a segundo plano. Los cambios se conservan localmente tras cada edición. Si Drive no responde, se reintenta en el siguiente intervalo y al recuperar la conexión. Si otro dispositivo ha cambiado el archivo, abre la copia de Drive para combinar ambos diseños.

## Novedades de 0.6.4

En Muebles → Columna de nevera hay seis medidas, con costados y armario superior. En propiedades se puede ajustar el hueco y ocultar la nevera. Alto de nevera sigue disponible para añadir solo el armario superior.

En Electrodomésticos → Horno con cajón puedes quitar la vitrocerámica. Las dimensiones del horno, de la placa y del mueble se editan por separado en milímetros. El horno también se puede dimensionar en las columnas. En puertas y ventanas el grosor de la hoja comienza en 30 mm y se ajusta entre 10 y 200 mm sin cambiar el muro.

### Cuenta de Google y Drive en Android

1. Abre Mis proyectos → Continuar con Google. El selector de Android permite elegir una cuenta de Google del dispositivo. Cocina Studio guarda el identificador de cuenta para separar los proyectos locales. No recibe tu contraseña ni usa un servidor de usuarios.
2. Pulsa Nuevo proyecto y crea el diseño. Si aún no tienes un archivo vinculado, se abrirá el selector de Android. En el menú lateral del selector de archivos elige la misma cuenta en Google Drive y una carpeta privada. El archivo JSON incluye el correo de la cuenta y sus proyectos. Evita las carpetas compartidas. Necesitas la aplicación de Drive instalada y acceso de lectura y escritura. Pulsa Copiar diseños del dispositivo si quieres incorporar los diseños anteriores a la cuenta.
3. Los cambios se guardan automáticamente en el archivo vinculado. Sin acceso a Drive se conserva la copia local. Usa Guardar ahora en Drive para reintentar. En otro móvil selecciona la misma cuenta y pulsa Abrir de Drive para combinar los proyectos. Si hay un conflicto se conserva una copia. Evita editar desde dos dispositivos a la vez. El límite por archivo es 4 MB.
4. Cerrar sesión vuelve al espacio local. Las copias del perfil se mantienen en el dispositivo. Este selector de perfiles no protege los diseños frente a otras personas que puedan desbloquear el teléfono. No hay autenticación OAuth en un servidor externo ni sincronización simultánea entre dispositivos.

## Novedades de 0.6.3

Selecciona el frigorífico y abre sus propiedades para añadir un costado de 18 mm a cada lado o un armario superior. Son piezas independientes. También están en Catálogo → Muebles. El alto deja 20 mm sobre la nevera como referencia visual. Comprueba las distancias de ventilación del fabricante.

En las propiedades de Placa y horno, Columna horno y Columna horno y microondas puedes activar el cajón bajo el horno. En Acabados → Diseño de frentes se puede aplicar un diseño liso, enmarcado o alistonado a la cocina y a los nuevos módulos. Se respetan las vitrinas y las puertas de la estancia. Puedes deshacer el cambio.

La lavadora incluye la encimera. El acabado de sillas y taburetes se aplica al asiento y al respaldo. Las puertas y ventanas se encajan en el grosor del muro, sin poyete en la ventana.

## Actualización y vitrinas

Al iniciar la versión 0.6.5 (compilación 13) se ofrece la descarga si hay una versión estable posterior con el APK disponible. Puedes pulsar Descargar o Ahora no. Para repetir la consulta abre ⋮ → Buscar actualizaciones. Si hay una versión más reciente, confirma la descarga. La aplicación comprueba el identificador, la versión y la firma del APK antes de abrir el instalador. Android puede pedir permiso para instalar desde esta fuente. La consulta de versiones no envía diseños a GitHub.

Las seis vitrinas admiten cristal liso o con cuarterones. Selecciona la vitrina, abre Propiedades y elige Cristal liso o una cuadrícula de 2 × 2, 2 × 3, 3 × 3 o 3 × 4.

Para publicar otra versión aumenta versionCode y versionName, firma con la misma clave privada y crea una publicación estable en GitHub con etiqueta vX.Y.Z y adjunto Cocina-Studio-X.Y.Z.apk. No incluyas claves ni credenciales en el repositorio.

## Edición

Al arrastrar un mueble se ajusta al contacto con otro y puede deslizarse por su lado libre. El cálculo usa las dimensiones del módulo, sin incluir tiradores, soportes ni el recorrido de las hojas. Si elevas una estantería por encima de un mueble, puedes pasarla por encima y bajarla hasta apoyarla.

En Básico y Avanzado, tanto en 2D como en 3D, selecciona el mueble y desliza sobre X para moverlo a izquierda o derecha, sobre Y para subirlo o bajarlo y sobre Z para ajustar la profundidad. Los ejes siguen el plano de la estancia aunque gires la cámara. Toca un eje para escribir su posición en milímetros. X y Z se miden desde el centro de la estancia e Y desde el suelo.

Toca un objeto y arrástralo en 2D o 3D. Si arrastras fuera de la selección se mueve la cámara. Las puertas y ventanas se desplazan a lo largo del muro asignado. El modo Vista permanece bloqueado para edición.

Muros tiene su propia barra de dibujo, separada de Herramientas. En Catálogo → Electrodomésticos encontrarás Lavadora y Columna horno y microondas. Elige el color del aparato en las propiedades o pulsa Acabados → Selección. El cristal, los mandos y los detalles metálicos conservan sus materiales.

## Interfaz

El APK admite la actualización directa de la versión 0.4.1. El catálogo empieza plegado. Toca Catálogo para abrirlo o desliza su cabecera hacia abajo para cerrarlo. Cámara agrupa plano, vista 3D, vista interior, centrado y zoom. Herramientas incluye Estancia, modo básico y avanzado, comprobaciones, calidad, inventario y exportación de imágenes.

La flecha superior oculta los menús manteniendo la edición. Toca un mueble para recuperar sus acciones. Vista desactiva la selección y la edición, permite girar y acercar y oculta automáticamente la interfaz a los tres segundos. Un toque recupera Cámara y Editar. El botón Atrás también sale de Vista. Minimiza una ficha con − y usa Volver para continuar con los mismos valores. Los cambios pendientes se aplican al confirmar el formulario.

## Planos y mobiliario

El APK entregado conserva el identificador y certificado de Cocina Studio versión 0.2.0. Instálalo encima de ella. Para trasladar proyectos desde 0.1.0, utiliza exportar e importar JSON.

En Estancia define las medidas máximas del área de dibujo. En Muros elige una plantilla o usa Dibujar y marca las esquinas sucesivas. El contorno se cierra automáticamente. En Editar arrastra los puntos o toca un tramo para añadir una esquina. Las coordenadas se miden desde arriba a la izquierda. Tabique permite marcar dos extremos y ajustar altura y grosor. Pulsa Aplicar plano. Cambiar las dimensiones máximas escala el plano. Revisa las posiciones de los módulos y huecos tras cambiar el perímetro. En 3D puedes ocultar temporalmente los tabiques.

Hay seis opciones por cada una de 13 familias. Pulsa la tarjeta y elige una variante. También puedes cambiar el modelo desde el engranaje de la selección. Los modelos ajustan medidas, proporciones, número de frentes, alturas de cajones o niveles según la familia. Algunos comparten geometría y varían por dimensiones. El listado CSV incluye el nombre de la variante.

En Acabados toca la superficie, elige textura y color o introduce un valor HEX y aplica. La vista Interior acerca la cámara. En Detalles agrega una puerta o ventana, selecciona el elemento y pulsa el engranaje de la selección. Los botones verdes indican opciones activas. La moldura es el remate exterior, el marco estructural permanece. Las ventanas fijas no giran. El ángulo representa una posición de las hojas. La detección de colisiones no incluye el recorrido de apertura y no se simula la vista al exterior. Los muebles con puertas y el frigorífico también permiten modificar la apertura.

Texturas fotográficas integradas de Poly Haven, con tintado en el editor. Archivos originales de referencia en https://polyhaven.com/a/white_marble y https://polyhaven.com/a/oak_veneer_01.

## Instalación

Instala el APK firmado de desarrollo `Cocina-Studio-0.6.5.apk` en un dispositivo Android 8.0 o posterior. El dispositivo debe disponer de un Android System WebView moderno con WebGL 2 y aceleración gráfica. El archivo no se distribuye a través de Google Play: Android puede solicitar permiso para instalar aplicaciones de esta fuente.

## Funciones implementadas

- Modo básico y avanzado, con dimensiones en milímetros. En el avanzado se pueden editar coordenadas, elevación, rotación, ajuste de rejilla y tiradores.
- Vista 3D orbitable y vista superior 2D con cotas de estancia. Zoom, desplazamiento, movimiento de objetos con ajuste a rejilla, rotación y duplicación.
- Distintos tipos de módulos paramétricos (muebles bajos y altos, cajonera, despensa, módulos de fregadero y horno, isla, electrodomésticos, ventanas, puertas, mesa, asientos y decoración). Colocación automática buscando una posición libre.
- Estancia poligonal de medidas editables, plantillas lineal, L, U y con isla; posibilidad de empezar con estancia vacía.
- Acabados de muebles, encimeras, paredes y suelos; texturas fotográficas y procedurales. Iluminación y sombras en tiempo real; modo fluido para equipos modestos.
- Comprobación orientativa de límites, solapes rectangulares, triángulo de trabajo y distancia de la isla.
- Historial de deshacer/rehacer, varios proyectos y guardado local automático. Importación y exportación de proyectos JSON, capturas PNG y listado de módulos CSV.
- Motor 3D WebGL/Three.js y contenedor Android WebView; recursos empaquetados localmente. La consulta de versiones se realiza desde Android. Android presenta el selector de archivos del sistema para importar y exportar.

## Limitaciones de 0.6.5

Esta es una versión alfa funcional, no un producto industrial certificado. El perímetro admite tramos rectos sin cruces. Los muebles giran en pasos de 90 grados. Las distribuciones automáticas L/U describen la colocación de muebles. Las comprobaciones son aproximadas y no validan normas de ergonomía, instalaciones, aperturas, seguridad ni medidas de fabricación. Los modelos y acabados se renderizan en tiempo real, no renders fotorrealistas ni catálogos comerciales. No hay integración de realidad aumentada, presupuestos de proveedores, despiece industrial, planos de instalaciones, edición colaborativa en tiempo real o publicación en Play Store. No se ha ejecutado el APK en un teléfono físico ni emulador Android en este entorno; el editor se ha verificado por separado en Chromium con WebGL, y la firma del APK se ha verificado con apksigner.

## Compilar

Requisitos: Node.js y npm, JDK 17 o posterior (o el compilador Eclipse ECJ), Android SDK Platform 35, Android SDK Build Tools 35.0.0, utilidades zip y keytool. En Linux o WSL, instala los componentes de Android desde Android Studio o sdkmanager y ejecuta:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
npm ci
./build.sh
```

También se pueden establecer `BUILD_TOOLS` y `ANDROID_JAR` como rutas explícitas. Si no está instalado `javac`, establece `ECJ_JAR` con la ruta del compilador Eclipse. El script crea una clave de desarrollo si no existe; no se incluye aquí la clave privada usada para firmar el APK entregado. Para distribuir y actualizar una aplicación comercial, firma todas las versiones con la misma clave propia y utiliza el proceso de publicación oficial. El resultado estará en `build/Cocina-Studio-0.6.5.apk`.

Para probar únicamente el editor web:

```bash
npm ci
npm run bundle
python3 -m http.server 8000 --directory web
```

Abre `http://localhost:8000` en un navegador con WebGL 2. La versión web descarga archivos desde el navegador en lugar de abrir el selector nativo.

## Estructura

- `web/main.js`: editor, escena Three.js, lógica de proyectos y UI.
- `web/index.html`, `web/styles.css`: interfaz original.
- `web/app.js`: paquete JavaScript listo para ejecutar offline.
- `android/`: actividad Java, manifiesto y recursos Android.
- `build.sh`: compilación, empaquetado y firma.
- `THREE-LICENSE.txt`: licencia MIT de Three.js.

El proyecto no contiene recursos de la aplicación de referencia.

## Publicación con GitHub Actions

Para preparar una versión nueva con los cambios ya revisados, ejecuta `python3 scripts/version.py 0.6.6` con el número que corresponda. El script incrementa el código interno de Android y ajusta la versión del editor y del proyecto. Revisa los cambios, crea el commit y súbelo a main.

El flujo Cocina Studio Android compila y verifica el APK. Solo crea una publicación estable cuando la versión es posterior a la última publicada y el código interno aumenta. Cada APK usa el nombre que espera el actualizador. Para repetir una prueba sin publicar, en Actions elige Run workflow en main y deja desmarcada la opción de publicación.

El entorno android-release necesita los secretos COCINA_KEYSTORE (almacén en base64) y COCINA_PASSWORD (contraseña). Mantén una copia de seguridad privada de la clave de firma. La verificación comprueba la huella del certificado original de las actualizaciones. Nunca añadas el almacén, las contraseñas ni tokens al repositorio.

Si faltan los dos secretos se hace una prueba con una firma temporal que nunca se publica. Si falta solo uno, la ejecución falla.
