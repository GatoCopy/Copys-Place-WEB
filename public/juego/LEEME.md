# Nueve Vidas: como crear niveles

El motor vive en `js/game.js` (logica a 60 Hz fijos, lienzo logico de 320x176, baldosas de 16 px) y los niveles en `js/levels.js` (`window.NV_LEVELS`). La interfaz (menus y opciones) esta en `juego/`.

## Un nivel nuevo
Copia un nivel de `js/levels.js`, cambia el mapa y agregalo al final de `NV_LEVELS`.

- `id`: se usa para guardar el progreso; no lo cambies despues.
- `name`, `intro` (frase corta, sin tildes dentro del juego).
- `theme`: `day`, `dusk` o `night`.
- `music`: `alegre`, `ocaso` o `noche`.
- `par`: segundos para la tercera estrella.
- `map`: 11 filas de texto, todas del mismo largo (minimo 20 columnas).

## Caracteres del mapa
- `#` suelo, `=` plataforma que se atraviesa desde abajo
- `B` caja de carton (da un pez), `b` caja vacia
- `P` inicio del gato, `>` camita (meta), `c` rascador (punto de control)
- `f` pez (+10), `o` ovillo (+50 y una vida)
- `m` raton (se pisa), `v` aspiradora (siempre hace dano), `w` charco (dano), `u` pepino (trampolin)
- `.` aire

## Probar rapido
`/juego/?level=N` abre el nivel N (empieza en 0) y `?debug` muestra datos del motor.

## Agregar una entidad nueva
1. Elige un caracter libre y leelo en el bucle que construye el nivel (cerca de `if (ch === "P")` en `game.js`).
2. Escribe su comportamiento en la actualizacion y su dibujo en el dibujado.
3. Usa solo rectangulos de pixel: el estilo del juego es 8 bits.
