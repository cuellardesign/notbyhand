// Cada señal contada en llano: cómo se llama, por qué delata y qué hacer. Lo usan la ventana y el informe.
const CLARO = {
  'huella-generador-ia': [
    ['Lleva la firma de un generador', 'El código conserva marcas que dejan herramientas como Lovable, v0 o Bolt. Es la prueba más directa que hay.', 'Quita esas marcas del código. Y no te quedes en borrarlas: rehaz los textos y las secciones que siguen como salieron.'],
    ['It carries a generator’s signature', 'The code still has marks left by tools like Lovable, v0 or Bolt. It is the most direct proof there is.', 'Remove those marks from the code. Don’t stop there: redo the copy and sections that are still as they came out.']],
  'paleta-oscura-morada': [
    ['Fondo oscuro con morados', 'Fondo casi negro y degradados violetas o azules. Es lo primero que da la IA cuando le pides una web «moderna».', 'Parte de los colores de tu marca o de tus fotos. Con un fondo liso y un solo color de acento basta.'],
    ['Dark background with purples', 'Near-black background with violet or blue gradients. It’s the first thing AI gives you when you ask for a “modern” site.', 'Start from your brand colours or your photos. A plain background and a single accent colour is enough.']],
  'estilo-editorial-ia': [
    ['El estilo «revista» de la IA', 'Fondo crema, letra clásica enorme, una palabra en cursiva y tono teja. Es la segunda plantilla de la IA, la que usa cuando le dices que no quieres morado.', 'Cambia al menos dos de esas cosas: el color por el de tu marca, la letra por una menos vista, y fuera la cursiva y los «01 —».'],
    ['AI’s “magazine” look', 'Cream background, huge serif, one word in italics and a terracotta tone. It’s AI’s second template, the one it uses when you say no purple.', 'Change at least two of those: use your brand colour, pick a less common typeface, and drop the italic word and the “01 —”.']],
  'titulo-gradiente': [
    ['Titular con las letras en degradado', 'Las letras del titular cambian de color de lado a lado. Es uno de los gestos más repetidos de las webs generadas.', 'Pon el titular de un solo color que contraste bien. Si quieres que destaque, hazlo más grande.'],
    ['Headline with gradient letters', 'The headline letters shift colour from side to side. It’s one of the most repeated moves in generated sites.', 'Set the headline in a single, high-contrast colour. If you want it to stand out, make it bigger.']],
  'brillos-blur': [
    ['Manchas de luz en el fondo', 'Hay círculos de color difuminados detrás del contenido. La IA los pone para rellenar cuando no hay fotos.', 'Quítalos. En ese hueco va mejor una foto tuya, o simplemente espacio vacío.'],
    ['Blobs of light in the background', 'There are blurred circles of colour behind the content. AI adds them as filler when there are no photos.', 'Remove them. A photo of yours works better there, or simply empty space.']],
  'glassmorphism-exceso': [
    ['Demasiadas tarjetas de cristal', 'Muchas cajas son medio transparentes y borrosas. Repetido por toda la página, canta a plantilla.', 'Ponles un fondo liso. Deja el efecto cristal solo para algo que flote de verdad, como un menú.'],
    ['Too many glass cards', 'Many boxes are half-transparent and blurry. Repeated across the page, it screams template.', 'Give them a solid background. Keep the glass effect for something that really floats, like a menu.']],
  'pastilla-sobre-h1': [
    ['Etiqueta redonda encima del titular', 'Una pastillita del tipo «✨ Nuevo» justo encima del titular. Casi todas las webs de IA empiezan así.', 'Quítala y deja que el titular abra la página. Si el aviso importa, mételo en la frase de debajo.'],
    ['Rounded tag above the headline', 'A little “✨ New” pill right above the headline. Almost every AI site starts like this.', 'Remove it and let the headline open the page. If the notice matters, put it in the sentence below.']],
  'tipografia-default-ia': [
    ['La letra de siempre', 'Toda la web usa una de las letras que la IA elige por defecto, sin combinarla con nada.', 'Elige otra letra para los titulares, una que pegue con tu negocio, y deja esta solo para los párrafos.'],
    ['The usual typeface', 'The whole site uses one of the typefaces AI picks by default, with nothing to pair it.', 'Pick another typeface for headlines, one that suits your business, and keep this one for paragraphs.']],
  'palabra-serif-cursiva': [
    ['Una palabra suelta en cursiva', 'El titular tiene una sola palabra con otra letra, clásica y en cursiva. Es el truco de la IA para parecer elegante.', 'Escribe el titular entero con la misma letra. Si quieres resaltar algo, que sea con las palabras.'],
    ['A single word in italics', 'The headline has just one word in a different, italic serif. It’s AI’s trick to look elegant.', 'Set the whole headline in the same typeface. If you want emphasis, let the words do it.']],
  'emojis-decorativos': [
    ['Emojis de adorno', 'Hay cohetes, rayos o estrellitas en titulares y botones. La IA los reparte para dar entusiasmo.', 'Bórralos de titulares y botones. El texto tiene que entenderse igual sin ellos.'],
    ['Decorative emojis', 'There are rockets, bolts or sparkles in headlines and buttons. AI sprinkles them to sound excited.', 'Delete them from headlines and buttons. The text should read just as well without them.']],
  'eyebrows-repetidos': [
    ['Etiquetas en mayúsculas en cada sección', 'Cada apartado lleva encima una palabrita en mayúsculas («SERVICIOS», «PRECIOS») que repite lo que ya dice el título.', 'Quítalas todas o deja solo la que aporte algo que el título no diga.'],
    ['Uppercase tags on every section', 'Every section has a tiny uppercase word on top (“FEATURES”, “PRICING”) repeating what the title says.', 'Remove them all, or keep only one that adds something the title doesn’t say.']],
  'hero-plantilla-ia': [
    ['La portada de plantilla', 'Titular centrado, frase gris debajo y dos botones genéricos. Es la portada que da casi cualquier IA a la primera.', 'Deja un solo botón que diga qué pasa al pulsarlo («Pide cita», «Ver la carta») y rompe el centrado con una foto tuya.'],
    ['The template cover', 'Centred headline, grey sentence below and two generic buttons. It’s the cover almost any AI gives at first try.', 'Keep one button that says what happens when pressed (“Book a visit”, “See the menu”) and break the centring with a photo of yours.']],
  'grid-tarjetas-clonicas': [
    ['Tarjetas todas iguales', 'Varias cajas del mismo tamaño, con un icono y dos líneas cada una. Como pesan lo mismo, no se recuerda ninguna.', 'Quédate con las dos o tres cosas que importan. Da más sitio a la principal y enseña una foto o un ejemplo en lugar del icono.'],
    ['Identical cards', 'Several boxes of the same size, each with an icon and two lines. They all weigh the same, so none is remembered.', 'Keep the two or three things that matter. Give the main one more room and show a photo or an example instead of the icon.']],
  'precios-tres-planes': [
    ['Los tres planes de siempre', 'Una tabla de tres precios con el del medio destacado. La IA la pone aunque el negocio no venda así.', 'Enseña los precios tal como cobras: por trabajo, por hora o «desde». Si solo hay uno, pon uno.'],
    ['The usual three plans', 'A three-price table with the middle one highlighted. AI adds it even if the business doesn’t sell that way.', 'Show prices the way you charge: per job, per hour or “from”. If there’s only one, show one.']],
  'cifras-vanidad-ia': [
    ['Cifras redondas sin respaldo', 'Números como 99,9 %, 10x o 50k+ todos juntos. Suelen ser inventados y quien los lee lo nota.', 'Cámbialos por datos tuyos que se puedan comprobar («desde 2019», «143 trabajos») o quita esa franja.'],
    ['Round numbers with nothing behind', 'Figures like 99.9%, 10x or 50k+ all together. They’re usually made up, and readers can tell.', 'Swap them for facts of yours that can be checked (“since 2019”, “143 jobs”) or remove that strip.']],
  'banner-cta-final-ia': [
    ['El cierre «¿Listo para…?»', 'La página acaba con una caja que pregunta si estás listo para transformar algo. Es el final de fábrica de la IA.', 'Termina con lo que el cliente necesita: teléfono, horario, dirección o un «Escríbeme y te contesto hoy».'],
    ['The “Ready to…?” ending', 'The page ends with a box asking if you’re ready to transform something. It’s AI’s factory ending.', 'End with what the customer needs: phone, opening hours, address or “Write to me and I’ll reply today”.']],
  'cliches-copy-ia': [
    ['Frases hechas de IA', 'Hay palabras que suenan bien y no dicen nada: «potencia», «transforma», «sin esfuerzo».', 'Escríbelo como se lo dirías a un cliente en persona: qué haces, para quién y un dato concreto.'],
    ['Stock AI phrases', 'There are words that sound good and say nothing: “unlock”, “seamless”, “elevate”.', 'Write it as you’d tell a customer in person: what you do, who for, and one concrete fact.']],
  'antitesis-no-solo': [
    ['«No es solo esto, es aquello»', 'El texto usa ese contraste para sonar convincente. Es la muletilla más reconocible de la IA al escribir.', 'Borra la primera mitad y deja la segunda: di directamente lo que es.'],
    ['“It’s not just this, it’s that”', 'The copy uses that contrast to sound convincing. It’s the most recognisable tic in AI writing.', 'Delete the first half and keep the second: say directly what it is.']],
  'abuso-rayas-largas': [
    ['Demasiadas rayas largas (—)', 'El texto está lleno de rayas largas. Casi nadie las escribe a mano; la IA, constantemente.', 'Cámbialas por puntos o comas. Muchas frases quedarán mejor partidas en dos.'],
    ['Too many long dashes (—)', 'The copy is full of long dashes. Few people type them by hand; AI does it constantly.', 'Swap them for full stops or commas. Many sentences will read better split in two.']],
  'nombres-ficticios-ia': [
    ['Clientes que no existen', 'Aparecen nombres que la IA inventa una y otra vez para los testimonios.', 'Pon opiniones reales, con nombre y permiso. Si aún no tienes, quita la sección: una falsa resta más que ninguna.'],
    ['Customers who don’t exist', 'There are names AI makes up again and again for testimonials.', 'Use real reviews, with name and permission. If you have none yet, remove the section: a fake one hurts more than none.']],
  'inundacion-iconos-lucide': [
    ['Iconos por todas partes', 'Muchos iconos de línea, todos del mismo juego gratuito. Cuando cada frase lleva el suyo, dejan de ayudar.', 'Deja solo los que sirvan para algo, como el del teléfono o el carrito. El resto, fuera.'],
    ['Icons everywhere', 'Lots of line icons, all from the same free set. When every sentence has one, they stop helping.', 'Keep only the useful ones, like the phone or the cart. Drop the rest.']],
  'cajitas-icono-tintadas': [
    ['Iconos metidos en cuadraditos', 'Cada icono va dentro de una cajita de color suave. Es el detalle más copiado de las tarjetas de IA.', 'Quita las cajitas. Si la tarjeta necesita imagen, enseña el producto o el trabajo.'],
    ['Icons inside little squares', 'Each icon sits in a softly tinted box. It’s the most copied detail in AI cards.', 'Remove the boxes. If the card needs an image, show the product or the work.']],
  'fotos-stock-unsplash': [
    ['Fotos de banco de imágenes', 'Hay fotos gratuitas enlazadas desde fuera. No enseñan tu negocio, y si el enlace falla, desaparecen.', 'Haz fotos tuyas, aunque sea con el móvil y buena luz, y súbelas a tu propia web.'],
    ['Stock photos', 'There are free photos linked from elsewhere. They don’t show your business, and if the link breaks they vanish.', 'Take your own photos, even with a phone in good light, and host them on your own site.']],
  'sin-fotografia-real': [
    ['Ni una foto real', 'Es una página larga hecha solo de texto e iconos. Quien entra no ve nada de verdad.', 'Añade al menos una foto grande arriba: tu local, tu producto, tu trabajo o tú.'],
    ['Not one real photo', 'It’s a long page made only of text and icons. Visitors see nothing real.', 'Add at least one big photo at the top: your place, your product, your work or you.']],
  'sopa-clases-tailwind-ia': [
    ['Código típico de IA', 'Cada pieza repite la misma lista larga de estilos. No se ve en pantalla, pero sí al abrir el código.', 'Agrupa los estilos repetidos en unos pocos componentes y borra los efectos que no se noten.'],
    ['Typical AI code', 'Every piece repeats the same long list of styles. It doesn’t show on screen, but it does in the code.', 'Group repeated styles into a few components and delete the effects nobody notices.']],
  'punto-pulso-decorativo': [
    ['Puntito que parpadea', 'Un punto de color late como si algo pasara en directo, y no pasa nada.', 'Quítalo, o déjalo solo si avisa de algo real, como «Abierto ahora».'],
    ['Blinking dot', 'A coloured dot pulses as if something were live, and nothing is.', 'Remove it, or keep it only if it signals something real, like “Open now”.']],
  'favicon-plantilla': [
    ['Sin icono propio en la pestaña', 'La pestaña del navegador no lleva tu símbolo. Es lo típico de publicar sin repasar.', 'Haz uno cuadrado con tu logo o tu inicial y ponlo como icono de la web. Son cinco minutos.'],
    ['No icon of its own in the tab', 'The browser tab doesn’t show your symbol. It’s what happens when a site ships without a final check.', 'Make a square one with your logo or initial and set it as the site icon. It takes five minutes.']],
};

// Citas que solo dicen algo a quien programa.
const TECNICAS = new Set(['huella-generador-ia', 'sopa-clases-tailwind-ia', 'punto-pulso-decorativo', 'favicon-plantilla', 'inundacion-iconos-lucide', 'cajitas-icono-tintadas', 'fotos-stock-unsplash', 'abuso-rayas-largas']);

export function claro(s, lang) {
  const cita = TECNICAS.has(s.id) ? '' : s.cita || '';
  const c = CLARO[s.id]?.[lang === 'en' ? 1 : 0];
  return c ? { titulo: c[0], fallo: c[1], arreglo: c[2], cita } : { titulo: s.titulo[lang], fallo: s.quePasa[lang], arreglo: s.comoArreglar[lang], cita };
}
