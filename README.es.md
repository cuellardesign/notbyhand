<h1 align="center">NotByHand</h1>
<p align="center"><b>¿Tu web parece hecha con IA? Mira qué la delata, rodeado sobre la propia página, y cómo arreglarlo.</b></p>
<p align="center"><a href="README.md">English</a> · Español</p>

![El resultado: parece hecha con IA, 96 %, rodeado a lápiz rojo, en una escala de a mano a con IA](docs/cifra.es.webp)

NotByHand abre cualquier web en un navegador de verdad, recorre la página entera y busca las costumbres que repite la IA: degradados
morados, tarjetas iguales, frases hechas, clientes inventados. También busca rastros directos de generadores como Lovable, v0 o Bolt.

Cada señal viene con dónde está, por qué delata y qué hacer, en llano.

![Una señal rodeada en la página, con una tarjeta que la explica y dice cómo arreglarla](docs/fallo.es.webp)

## Pruébalo

Necesitas [Node.js](https://nodejs.org) 22 o posterior, y Chrome o Edge.

1. **[Descarga el ZIP](../../archive/refs/heads/main.zip)** y descomprímelo.
2. En Windows, haz doble clic en **`notbyhand.bat`**. La primera vez instala lo que falta y crea **`NotByHand.exe`**, que es lo que abrirás a partir de entonces.
3. Escribe una dirección o prueba una de las dos webs de ejemplo.

En otros sistemas debería bastar con `npm ci` y `npm start`, pero solo lo he probado en Windows. Está hecho para pantalla de ordenador.

Todo se queda en tu ordenador. Sin cuenta, sin claves y sin subir nada.

## Qué significa el porcentaje

Dice **cuánto se parece la web a una hecha con IA**. No demuestra quién la hizo.

- **Nunca dice 100 %.** Desde fuera nadie puede estar seguro.
- **«Prueba» se reserva para rastros directos** de un generador en el código. Lo demás son indicios.
- **Las personas también usan estas cosas.** A un diseñador le puede gustar el morado. Si una señal no viene al caso, pulsa *No contar* y la cifra se vuelve a calcular.
- **Una cifra baja tampoco demuestra nada.** Una web de IA bien retocada puede pasar.
- **Si no puede ver la página, lo dice** y no da cifra.

## El informe

![La primera página del informe](docs/informe.es.webp)

Con un clic se abre un informe con lo más importante primero y un recorte de cada señal. Puedes guardarlo en PDF.

## Desde la terminal

```bash
node cli.mjs https://ejemplo.com --es --html informe.html
```

Añade `--json` para los datos en bruto. Las pruebas se pasan con `npm test`.

## Licencia

[MIT](LICENSE). Las letras, [Bricolage Grotesque](app/fuentes/Bricolage-OFL.txt) y [Jost](app/fuentes/Jost-OFL.txt), mantienen su licencia SIL OFL 1.1.

Hecho por [Cuéllar Design](https://cuellardesign.es), con IA. Y sí, la hemos pasado por nuestra propia web.
