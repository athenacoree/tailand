# Sawasdee Life — estado del proyecto

**Repositorio:** https://github.com/athenacoree/tailand  
**Rama principal:** `main`  
**Rama de este cambio:** `fix/realistic-avatar-model-paths`  
**Fecha del informe:** 26 de diciembre de 2026

## Objetivo en curso
Conectar los modelos 3D riggeados que ya están subidos al repositorio con el cargador de avatares, y después completar su integración en el mundo del juego.

## Modelos encontrados
En `public/assets/avatars/` están:
- `man-base-character-rigged.glb`
- `woman-base-character-rigged.glb`

El cargador anterior buscaba `/assets/avatars/male.glb` y `/assets/avatars/female.glb`. Los nombres no coincidían, por lo que la carga fallaba y se mantenía el avatar procedural de respaldo.

## Cambio realizado en esta rama
- Se actualizaron las rutas del cargador para que coincidan con los nombres reales de los dos archivos GLB.
- Se conserva el sistema existente de caché, clones independientes del esqueleto, mixer de animaciones y fallback procedural.
- No se modificó la rama `main` directamente.

## Trabajo que ya existía
- Cargador GLTF para los modelos riggeados.
- Caché de modelos y clones independientes para cada instancia.
- Soporte del cargador para clips llamados `walk` y `run`.
- Fallback procedural cuando el modelo no puede cargarse.
- Los modelos GLB ya están almacenados en el repositorio.

## Pendiente
1. Ejecutar validación y compilación sobre esta corrección.
2. Abrir/revisar el PR y confirmar que GitHub Actions termina correctamente.
3. Probar en GitHub Pages que ambos GLB se descargan y se ven correctamente (escala, orientación, materiales y rig).
4. Integrar el cargador en los avatares de jugadores del mundo, no solamente en la vista previa de Avatar Studio.
5. Conectar la apariencia/género seleccionado con el modelo correcto y comprobar que los cambios de personalización se reflejen en el modelo 3D.
6. Comprobar animaciones en el mundo: reposo, caminar y correr; revisar transiciones y limpieza al retirar jugadores.
7. Resolver el acceso multijugador sin cuenta: actualmente el hook del mundo exige una sesión y se desconecta si no existe; no crea una sesión invitada automáticamente.
8. Hacer pruebas con varios jugadores simultáneos para verificar rendimiento, caché y que cada avatar tenga su propio esqueleto/animación.

## Alcance y límites de esta entrega
- No se añadieron edificios ni elementos de construcción del mapa.
- No se cambió la lógica de otros sistemas del juego.
- Esta corrección de rutas no significa todavía que los modelos estén integrados en todos los personajes del mundo.
- El informe separa lo realizado de lo pendiente; los puntos pendientes no deben considerarse terminados hasta probarlos.

## Estado al generar este informe
La corrección de rutas y este documento están preparados en la rama indicada. La validación automática y la integración completa en el mundo quedan pendientes de los resultados del CI y de los siguientes cambios.


## Actualización: entrada sin editor ni cuenta obligatoria

- Se quitó del arranque la pantalla obligatoria `WelcomeCreatorScreen`, que combinaba bienvenida, editor de avatar y formulario de cuenta.
- El juego debe abrir directamente con el perfil y apariencia iniciales guardados localmente.
- Se modificó el hook multijugador para reutilizar una sesión existente o crear automáticamente una sesión anónima de invitado.
- El jugador no necesita introducir correo ni contraseña para obtener identidad de jugador online.
- El registro permanente queda como opción separada para quien quiera respaldar su partida o usar funciones ligadas a una cuenta.

### Requisito externo para que funcione el modo invitado

En el proyecto Supabase debe estar habilitado **Authentication → Sign In / Providers → Anonymous Sign-Ins**. Si está desactivado, Supabase rechazará la sesión de invitado y el multijugador no podrá conectarse. Además, las políticas RLS de las tablas usadas por presencia/chat deben permitir las operaciones necesarias a usuarios anónimos autenticados (`authenticated` con identidad anónima), sin abrir datos privados.

### Pendiente de validar
- Ejecutar lint, TypeScript y build.
- Probar primera visita en navegador limpio: debe abrir directamente el mundo.
- Probar que dos visitantes sin cuenta aparecen mutuamente en el mundo.
- Probar chat y llamadas entre invitados; llamadas requieren HTTPS y permisos de micrófono.
- Confirmar configuración de Anonymous Sign-Ins y políticas RLS en Supabase.
- Verificar que el editor de avatar siga disponible desde dentro del juego si existe una entrada independiente; no debe mostrarse como requisito de entrada.
