/* Information pages. Each line is [English, Spanish]; "# " starts a heading, "- " a list item.
   DRAFT: the store's lawyer supplies the final legal text before real orders start. */
const INFO={
privacy:{title:['Privacy','Privacidad'],draft:true,text:[
['This page explains what this demo website saves, and where.','Esta página explica qué guarda este sitio de demostración y dónde.'],
['# What is saved','# Qué se guarda'],
['- Your cart, orders, name, email, phone, address and date of birth, if you type them in.','- Tu carrito, pedidos, nombre, correo, teléfono, dirección y fecha de nacimiento, si los escribes.'],
['- Your choice of night mode and language.','- Tu elección de modo noche e idioma.'],
['- The last four digits of a test card. The full number is never saved.','- Los últimos cuatro dígitos de una tarjeta de prueba. El número completo nunca se guarda.'],
['# Where it is saved','# Dónde se guarda'],
['Only in this browser, on this device. Nothing is sent to the store. Anyone who uses this browser can see it, so please use made-up details.','Solo en este navegador, en este dispositivo. No se envía nada a la tienda. Cualquiera que use este navegador puede verlo, así que usa datos inventados.'],
['# How to delete it','# Cómo borrarlo'],
['Clear the site data for this website in your browser settings.','Borra los datos de este sitio en la configuración de tu navegador.'],
['# Still to be decided','# Falta por decidir'],
['Before real orders start, the store must state which companies handle payments, texts and email, how long records are kept, and how to ask for your data.','Antes de aceptar pedidos reales, la tienda debe indicar qué empresas manejan los pagos, mensajes y correos, cuánto tiempo se guardan los registros y cómo pedir tus datos.']]},
terms:{title:['Terms','Términos'],draft:true,text:[
['# Who can order','# Quién puede pedir'],
['You must be 21 or older. We check a valid photo ID when you get your order. If the ID does not match the order, we cannot hand it over.','Debes tener 21 años o más. Revisamos una ID con foto válida cuando recibes tu pedido. Si la ID no coincide con el pedido, no podemos entregarlo.'],
['# This is a demo','# Esto es una demostración'],
['Products, prices, phone and hours are samples. Orders placed here are not real, and no payment is taken.','Los productos, precios, teléfono y horario son de muestra. Los pedidos hechos aquí no son reales y no se cobra nada.'],
['# Prices and stock','# Precios e inventario'],
['Deals come off by themselves in the cart. A bottle can sell out in the store before your order is placed. If that happens, checkout tells you which one.','Las ofertas se aplican solas en el carrito. Una botella puede agotarse en la tienda antes de que hagas tu pedido. Si eso pasa, al pagar te decimos cuál.'],
['# Delivery and shipping','# Entrega y envío'],
['An adult aged 21 or older must sign for the order. We never leave alcohol at the door.','Un adulto de 21 años o más debe firmar el pedido. Nunca dejamos alcohol en la puerta.'],
['# Still to be decided','# Falta por decidir'],
['The store and its lawyer must supply the full terms of sale, the rewards rules and the licence details.','La tienda y su abogado deben proporcionar los términos de venta completos, las reglas de recompensas y los datos de la licencia.']]},
returns:{title:['Returns','Devoluciones'],draft:true,text:[
['# If you change your mind','# Si cambias de opinión'],
['Call the store before your order is handed over. When staff cancel an order, the full amount is refunded and any points you used go back to your account.','Llama a la tienda antes de que te entreguen el pedido. Cuando el personal cancela un pedido, se reembolsa el total y los puntos que usaste vuelven a tu cuenta.'],
['# If a bottle is broken or wrong','# Si una botella está rota o no es la correcta'],
['Keep the bottle and call the store with your order number.','Guarda la botella y llama a la tienda con tu número de pedido.'],
['# Still to be decided','# Falta por decidir'],
['The store must confirm if opened or unopened bottles can come back, how many days you have, and how long a refund takes.','La tienda debe confirmar si se aceptan botellas abiertas o cerradas, cuántos días tienes y cuánto tarda un reembolso.']]},
accessibility:{title:['Accessibility','Accesibilidad'],text:[
['We want everyone to be able to shop here.','Queremos que todos puedan comprar aquí.'],
['# What the site supports','# Lo que ofrece el sitio'],
['- Every page can be used with a keyboard.','- Todas las páginas se pueden usar con el teclado.'],
['- If your device is set to reduce motion, movement is turned off.','- Si tu dispositivo está configurado para reducir el movimiento, las animaciones se apagan.'],
['- Night mode and Spanish are in the menu bar at the top.','- El modo noche y el español están en la barra superior.'],
['- Text can be made larger with your browser zoom.','- Puedes agrandar el texto con el zoom de tu navegador.'],
['# What we have not checked yet','# Lo que aún no hemos revisado'],
['The site has not been tested with screen readers yet.','El sitio aún no se ha probado con lectores de pantalla.'],
['# Need help?','# ¿Necesitas ayuda?'],
['Call the store and we will take your order by phone or help you in person.','Llama a la tienda y te ayudaremos por teléfono o en persona.']]},
credits:{title:['Photo credits','Créditos de las fotos'],text:[
['These photos come from Wikimedia Commons. We removed the backgrounds, cropped them and changed their size. Our edited versions of the CC BY-SA photos are shared under the same licence as the original.','Estas fotos vienen de Wikimedia Commons. Quitamos los fondos, las recortamos y cambiamos su tamaño. Nuestras versiones editadas de las fotos CC BY-SA se comparten con la misma licencia que la original.'],
['The licences cover the photos only. Brand names and labels belong to the brands. The other bottles are temporary pictures made for this site.','Las licencias cubren solo las fotos. Los nombres y etiquetas pertenecen a las marcas. Las demás botellas son imágenes temporales hechas para este sitio.']]}
};
const CREDITS=[
["Catena Malbec", "Lu5dwt1", "CC BY-SA 4.0", "Foto_catena_malbec.jpg"],
["Veuve Clicquot Yellow Label", "Oleg Yunakov", "CC BY-SA 4.0", "Champagne_Veuve_Clicquot_Brut.jpg"],
["Maker's Mark", "David (brokentaco, Flickr)", "CC BY 2.0", "Maker's_Mark_Kentucky_Straight_Bourbon_Whisky_(52927666607).jpg"],
["The Glenlivet 12", "ChickenFalls", "CC BY-SA 3.0", "The_Glenlivet_-_12_yr_Single_Malt.JPG"],
["Bulleit Rye", "David (brokentaco, Flickr)", "CC BY 2.0", "Bulleit_95_Rye_Frontier_Whiskey_(52057370044).jpg"],
["Jameson", "Datenralfi", "CC BY-SA 3.0 DE", "Jameson_Irish_Whiskey.JPG"],
["Tito's", "Kenneth C. Zirkel", "CC BY-SA 4.0", "Tito's_Vodka_bottle_1.75L_size.jpg"],
["Grey Goose", "Indrajit Das", "CC BY-SA 4.0", "Grey_Goose_Original_Vodka_01.tif"],
["Casamigos Blanco", "Indrajit Das", "CC BY-SA 4.0", "Casamigos_Blanco_Tequila_01.jpg"],
["Hendrick's Gin", "H005", "CC BY-SA 3.0", "Hendrick's_Gin_1l.jpg"],
["Disaronno", "AndreasArgirakis", "CC BY-SA 3.0", "Disaronno_Originale.jpg"],
["Baileys Original", "Indrajit Das", "CC BY-SA 4.0", "Baileys_Irish_Cream_Liqueur_01.jpg"]
];
const LIC={'CC BY-SA 4.0':'by-sa/4.0/','CC BY 2.0':'by/2.0/','CC BY-SA 3.0':'by-sa/3.0/','CC BY-SA 3.0 DE':'by-sa/3.0/de/'};
function infoPage(k){
  const P=INFO[k],tel=S.settings.phone;let h='',list='';
  for(const[t]of P.text){
    if(t.startsWith('- ')){list+=`<li>${esc(t.slice(2))}</li>`;continue}
    if(list){h+=`<ul>${list}</ul>`;list=''}
    h+=t.startsWith('# ')?`<h2>${esc(t.slice(2))}</h2>`:`<p>${esc(t)}</p>`;
  }
  if(list)h+=`<ul>${list}</ul>`;
  if(k==='credits')h+=`<ul class="creds">${CREDITS.map(([n,by,lic,src])=>`<li><b data-noi18n>${esc(n)}</b><span><span>Photo by</span> <span data-noi18n>${esc(by)}</span><br><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(src)}">Original photo</a>, <a href="https://creativecommons.org/licenses/${LIC[lic]}" data-noi18n>${lic}</a></span></li>`).join('')}</ul>`;
  else h+=`<p style="margin-top:28px"><a class="btn ghost" href="tel:${tel.replace(/[^\d+]/g,'')}">Call the store</a></p>`;
  return `<div class="wrap info"><h1>${P.title[0]}</h1>${P.draft?'<p class="demo"><b>Draft.</b> <span>A lawyer must approve this page before the store takes real orders.</span></p>':''}${h}</div>`;
}
