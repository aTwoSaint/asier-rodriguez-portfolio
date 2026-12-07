# Mi portfolio

Hola, soy Asier. Esta es mi web de portfolio: un sitio sencillo donde cuento quién soy, qué he hecho en mis prácticas, qué tecnologías conozco y en qué proyectos estoy metido. Busco mi primera oportunidad como desarrollador web junior.

Puedes verla aquí: https://atwosaint.github.io/asier-rodriguez-portfolio/

## Cómo está hecha

Es una web estática: solo HTML, CSS y JavaScript, sin frameworks y sin paso de compilación. No me hacía falta nada más, y así es fácil de abrir, tocar y desplegar.

La portada abre con mi nombre a pantalla completa. El brillo sigue al puntero y las letras suben y se desvanecen al bajar. La escena de visión nocturna proyecta una fotografía de archivo sobre una malla con profundidad. El paisaje se desplaza lateralmente y se funde con «Proyectos seleccionados». Las estrellas se desvanecen a medida que el monitor 3D entra girando sobre el mismo fondo. Puedes girarlo, abrir su carcasa y simular una alerta de temperatura. En pantallas amplias, la escena acompaña el scroll mientras las piezas revelan la interfaz, la API y el histórico. La demo usa datos ficticios y funciona en el navegador.

Tras el monitor, el fondo funde a violeta para presentar aTwoSaint, mi marca musical. Los CDs 3D flotan, se abren al bajar y cambian de inclinación con el puntero. Los reflejos y la serigrafía de los discos se generan en el navegador.

Los CDs se desvanecen mientras entra «Sobre mí». Un labrador negro 3D cruza por delante del título al ritmo del scroll. El perfil permite saltar a experiencia, formación, competencias o idiomas. Las tecnologías están a la vista y el flujo de la aplicación se puede desplegar.

La fotografía de la intro es de William Rider-Rider, Passchendaele, 1917, fondo PA-002167 de Library and Archives Canada. [Ficha y licencia en Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Second_Battle_of_Passchendaele_-_Barbed_wire_and_Mud.jpg).

El caso de Monitor Industrial incluye un cuaderno que se puede hojear y explica la regla temporizada y el flujo de datos.

## Qué hay en cada carpeta

```
index.html                          Portada, proyectos, perfil y contacto
proyectos/monitor-industrial.html    Caso de estudio
css/styles.css                       Estilos compartidos y carcasa del monitor
js/opening.js                        Letras y capas de la intro vinculadas al scroll
js/opening-depth.js                  Proyección y cámara 3D de la fotografía de archivo
js/main.js                           Simulación de temperatura en la portada
js/lab.js                            Interacción y navegación por las capas del monitor
js/monitor-scene.js                  Modelo 3D, iluminación y pantalla del monitor
js/saint.js                          Carga y movimiento de la escena de aTwoSaint
js/saint-discs.js                    Geometría, serigrafía y reflejos de los CDs
js/crossing.js                       Transición vinculada al scroll hacia Sobre mí
js/dog-scene.js                      Modelo 3D del labrador y animación de la marcha
js/vendor/                           Three.js 0.180.0 y su licencia MIT
assets/                              Imágenes de los proyectos
fonts/                               Tipografías con sus licencias
scripts/check.mjs                    Comprobación de enlaces y recursos locales
vercel.json                          Configuración de despliegue en Vercel
```

## Probarla en tu ordenador

Con cualquier servidor de archivos estáticos vale. Por ejemplo:

```bash
python3 -m http.server 8000
# o, si tienes Node.js:
npm start
```

Luego abre http://localhost:8000 (o el puerto que te diga el comando).

Si quieres comprobar que los enlaces y las anclas funcionan:

```bash
npm run check
```

## Cómo se publica

Está en GitHub Pages: *Settings → Pages → Deploy from a branch → main / root*. Cada vez que hago `git push` a `main`, la web se actualiza sola en uno o dos minutos. Todas las rutas son relativas, así que funciona sin problema dentro de la subruta `/asier-rodriguez-portfolio/`.

También se puede desplegar en Vercel: importa el repositorio, deja el framework en *Other* y sin comando de build (ya está todo en `vercel.json`).

Este portfolio es independiente de mi proyecto musical, que tiene su propio repositorio y despliegue. [aTwoSaint](https://www.atwosaint.com/)

## Accesibilidad y rendimiento

Intento que se pueda usar bien con teclado, lector de pantalla y en el móvil:

- La web está en español y tiene un enlace para saltar al contenido.
- Los controles de la demo, el modelo y el cuaderno admiten teclado. Los cambios de estado de la alerta se anuncian a los lectores de pantalla.
- La preferencia de movimiento reducido muestra una apertura estática y desactiva las transiciones, el desplazamiento suave y el cambio de capas al hacer scroll.
- Las escenas 3D se cargan al llegar a su tramo. Los discos dejan de dibujarse al salir de la vista. La demo del monitor y la presentación de aTwoSaint tienen versiones en HTML y CSS para navegadores sin WebGL 2.
- Las fuentes y las imágenes se sirven desde el propio portfolio.

## Tipografías

Bricolage Grotesque y Space Grotesk para el contenido. La apertura usa Bodoni Moda, con archivos reducidos a los caracteres del nombre y de «Proyectos seleccionados». Las tres familias tienen licencia SIL Open Font License 1.1 y las copias están en `fonts/`.
