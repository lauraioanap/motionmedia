/* Motion Media — limbi: RO (original), EN, FR, ES, HI.
   Textele românești din pagină sunt cheile; traducerile sunt în ordinea [en, fr, es, hi]. */
(function () {
  var LANGS = ['ro', 'en', 'fr', 'es', 'hi'];
  var LABEL = { ro: 'Română', en: 'English', fr: 'Français', es: 'Español', hi: 'हिन्दी' };
  var D = {
    'Motion Media — reclama ta, peste tot în oraș': ['Motion Media — your ad, all over the city', 'Motion Media — votre publicité, partout en ville', 'Motion Media — tu publicidad, por toda la ciudad', 'Motion Media — आपका विज्ञापन, पूरे शहर में'],

    // prima secțiune
    'brandul tău': ['your brand', 'votre marque', 'tu marca', 'आपका ब्रांड'],
    "în trafic.": ["in traffic.", "dans les bouchons.", "en el tráfico.", "ट्रैफ़िक में।"],
    "la fiecare semafor.": ["at every red light.", "à chaque feu rouge.", "en cada semáforo.", "हर लाल बत्ती पर।"],
    "parcat în fața mall-ului.": ["parked outside the mall.", "garée devant le centre commercial.", "aparcada frente al centro comercial.", "मॉल के बाहर खड़ा।"],
    "pe strada ta.": ["on your street.", "dans votre rue.", "en tu calle.", "आपकी गली में।"],
    "în fiecare ambuteiaj.": ["in every traffic jam.", "dans chaque embouteillage.", "en cada atasco.", "हर जाम में।"],
    "în fața sălii de sport.": ["outside the gym.", "devant la salle de sport.", "frente al gimnasio.", "जिम के बाहर।"],
    "la ușa biroului.": ["outside the office.", "devant le bureau.", "en la puerta de la oficina.", "ऑफ़िस के बाहर।"],
    "pe fiecare bulevard.": ["on every main road.", "sur chaque grand boulevard.", "en cada avenida.", "हर मुख्य सड़क पर।"],
    "la ușa restaurantului.": ["outside the restaurant.", "devant le restaurant.", "en la puerta del restaurante.", "रेस्टोरेंट के बाहर।"],
    "în drum spre serviciu.": ["on the morning commute.", "sur le trajet du matin.", "de camino al trabajo.", "सुबह दफ़्तर के रास्ते में।"],
    "chiar lângă concurență.": ["right next to your competitors.", "juste à côté de vos concurrents.", "justo al lado de tu competencia.", "आपके प्रतियोगियों के ठीक बगल में।"],
    "în drum spre casă.": ["on the way home.", "sur le chemin du retour.", "de vuelta a casa.", "घर लौटते हुए।"],
    "livrând shaorma la 2 dimineața.": ["delivering shawarma at 2 a.m.", "en livrant un kebab à 2 h du matin.", "repartiendo un kebab a las 2 de la madrugada.", "रात 2 बजे शावरमा पहुँचाते हुए।"],
    "parcat „la întâmplare”.": ["parked “creatively”.", "garée « avec créativité ».", "aparcada «con creatividad».", "“अपने अंदाज़ में” खड़ा।"],
    "zi de zi. peste tot.": ["every day. everywhere.", "tous les jours. partout.", "todos los días. en todas partes.", "हर दिन। हर जगह।"],
    "Transformăm kilometrii livratorilor în vizibilitate pentru brandul tău.": ["We turn the kilometres couriers ride into visibility for your brand.", "Les kilomètres parcourus par les livreurs deviennent de la visibilité pour votre marque.", "Convertimos los kilómetros que recorren los repartidores en visibilidad para tu marca.", "डिलीवरी राइडर्स जितने किलोमीटर चलते हैं, हम उन्हें आपके ब्रांड की पहचान में बदल देते हैं।"],
    "cere oferta →": ["Request an offer →", "Recevoir mon offre →", "Recibe tu oferta →", "अपना ऑफ़र पाएँ →"],
    'cum funcționează ↓': ['how it works ↓', 'comment ça marche ↓', 'cómo funciona ↓', 'यह कैसे काम करता है ↓'],

    // problema
    'Problema': ['The problem', 'Le problème', 'El problema', 'समस्या'],
    "în București nu mai există oră de vârf.": ["Bucharest doesn't have a rush hour anymore.", "À Bucarest, il n'y a plus d'heure de pointe.", "En Bucarest ya no hay hora punta.", "बुखारेस्ट में अब रश आवर नहीं होता।"],
    "pare… una continuă.": ["the whole day feels like one.", "toute la journée en est une.", "todo el día lo es.", "पूरा दिन ही रश आवर है।"],
    "Șoferii petrec ore bune în trafic, dar cu ochii la drum. Așadar, panourile stradale trec, de obicei, neobservate.": ["People spend hours in traffic, but with their eyes on the road. So billboards usually go unnoticed.", "On passe des heures dans les bouchons, mais les yeux rivés sur la route. Résultat : les panneaux publicitaires passent souvent inaperçus.", "Pasamos horas en el tráfico, pero con la vista en la carretera. Por eso las vallas publicitarias suelen pasar desapercibidas.", "लोग घंटों ट्रैफ़िक में बिताते हैं, लेकिन उनकी नज़र सड़क पर रहती है। इसलिए होर्डिंग अक्सर किसी की नज़र में नहीं आते।"],

    // ideea
    "Ideea": ["The idea", "L'idée", "La idea", "आइडिया"],
    "orașul stă pe loc.": ["the city is stuck in traffic.", "la ville est coincée dans les bouchons.", "la ciudad está atascada.", "शहर ट्रैफ़िक में फँसा है।"],
    "curierii, nu.": ["couriers aren't.", "pas les livreurs.", "los repartidores, no.", "राइडर्स नहीं।"],
    'scutere active': ['active scooters', 'scooters actifs', 'scooters activos', 'सक्रिय स्कूटर'],
    'până la 11 h': ['up to 11 h', "jusqu'à 11 h", 'hasta 11 h', '11 घंटे तक'],
    "pe zi în trafic": ["a day on the road", "par jour sur la route", "al día en la calle", "रोज़ सड़क पर"],
    '4 orașe': ['4 cities', '4 villes', '4 ciudades', '4 शहर'],
    'București, Iași, Cluj-Napoca, Constanța': ['Bucharest, Iași, Cluj-Napoca, Constanța', 'Bucarest, Iași, Cluj-Napoca, Constanța', 'Bucarest, Iași, Cluj-Napoca, Constanța', 'बुखारेस्ट, यासी, क्लुज-नापोका, कॉन्स्टांटा'],
    "Fiecare kilometru parcurs de curieri devine vizibilitate pentru brandul tău, chiar acolo unde se află publicul tău.": ["Couriers cover thousands of kilometres a day, and every one of them puts your brand in front of the people you want to reach.", "Chaque jour, les livreurs parcourent des milliers de kilomètres, et chacun d'eux place votre marque sous les yeux de votre public.", "Cada día, los repartidores recorren miles de kilómetros, y cada uno de ellos pone tu marca delante de tu público.", "राइडर्स हर दिन हज़ारों किलोमीटर चलते हैं, और हर किलोमीटर आपके ब्रांड को आपके ग्राहकों के सामने लाता है।"],
    "Iată ce face ea și un panou static nu poate:": ["Here's what that gives you that a billboard can't:", "Voici ce qu'ils vous offrent, et qu'un panneau fixe ne peut pas offrir :", "Esto es lo que te ofrecen y una valla fija no puede:", "ये फ़ायदे कोई होर्डिंग नहीं दे सकता:"],
    "Fiecare kilometru parcurs de curieri devine vizibilitate pentru brandul tău, chiar acolo unde se află publicul tău. Iată ce face ea și un panou static nu poate:": ["Couriers cover thousands of kilometres a day, and every one of them puts your brand in front of the people you want to reach. Here's what that gives you that a billboard can't:", "Chaque jour, les livreurs parcourent des milliers de kilomètres, et chacun d'eux place votre marque sous les yeux de votre public. Voici ce qu'ils vous offrent, et qu'un panneau fixe ne peut pas offrir :", "Cada día, los repartidores recorren miles de kilómetros, y cada uno de ellos pone tu marca delante de tu público. Esto es lo que te ofrecen y una valla fija no puede:", "राइडर्स हर दिन हज़ारों किलोमीटर चलते हैं, और हर किलोमीटर आपके ब्रांड को आपके ग्राहकों के सामने लाता है। ये फ़ायदे कोई होर्डिंग नहीं दे सकता:"],
    "tot orașul, nu o intersecție.": ["the whole city, not just one corner.", "toute la ville, pas un seul carrefour.", "toda la ciudad, no una sola esquina.", "पूरा शहर, सिर्फ़ एक कोना नहीं।"],
    "Același buget, sute de scutere în loc de un panou.": ["For the same budget, hundreds of scooters instead of a single billboard.", "Pour le même budget, des centaines de scooters au lieu d'un seul panneau.", "Con el mismo presupuesto, cientos de scooters en lugar de una sola valla.", "उसी बजट में, एक होर्डिंग की जगह सैकड़ों स्कूटर।"],
    "mai multe audiențe, o singură campanie.": ["many audiences, one campaign.", "plusieurs publics, une seule campagne.", "muchas audiencias, una sola campaña.", "कई तरह के लोग, एक ही कैंपेन।"],
    "Șoferi, pietoni, terase, birouri.": ["Drivers, pedestrians, café terraces, offices.", "Automobilistes, piétons, terrasses, bureaux.", "Conductores, peatones, terrazas, oficinas.", "ड्राइवर, पैदल चलने वाले, कैफ़े, ऑफ़िस।"],
    "lucrează și în pauză.": ["your ad never takes a break.", "votre pub ne prend jamais de pause.", "tu anuncio nunca descansa.", "आपका विज्ञापन कभी ब्रेक नहीं लेता।"],
    "Între livrări, scuterul e parcat în fața mall-urilor, restaurantelor sau birourilor. Reclama nu ia pauză, ba chiar prinde o poziționare și mai bună.": ["Between deliveries, scooters park outside malls, restaurants and offices, often in an even better spot than on the road.", "Entre deux livraisons, les scooters stationnent devant les centres commerciaux, les restaurants et les bureaux, souvent à un endroit encore plus visible.", "Entre entregas, los scooters aparcan frente a centros comerciales, restaurantes y oficinas, a menudo en un sitio aún más visible.", "डिलीवरी के बीच स्कूटर मॉल, रेस्टोरेंट और ऑफ़िस के बाहर खड़े रहते हैं, अक्सर और भी अच्छी जगह पर।"],
    "plătești pe ce se vede.": ["you pay for what gets seen.", "vous payez ce qui est vu.", "pagas por lo que se ve.", "जितना दिखे, उतना भुगतान।"],
    "Raport GPS lunar: kilometrii, ore, zone acoperite. Știi exact în ce ai investit.": ["A monthly GPS report with kilometres, hours and areas covered. You know exactly what you're paying for.", "Un rapport GPS mensuel : kilomètres, heures, zones couvertes. Vous savez exactement ce que vous payez.", "Un informe GPS mensual con kilómetros, horas y zonas cubiertas. Sabes exactamente qué estás pagando.", "हर महीने GPS रिपोर्ट: किलोमीटर, घंटे और इलाके। आपको ठीक पता होता है कि पैसा किस पर लगा।"],

    // unde stă
    "unde stă": ["where your ad", "où roule", "por dónde va", "आपका विज्ञापन"],
    "reclama ta.": ["goes.", "votre pub.", "tu anuncio.", "यहाँ दिखेगा।"],
    "Curierii parcurg zilnic mii de kilometri prin oraș. Fiecare kilometru e o nouă ocazie să fii văzut.": ["Couriers ride thousands of kilometres across the city every day. Every kilometre is a new chance for your brand to be seen.", "Chaque jour, les livreurs parcourent des milliers de kilomètres en ville. Chaque kilomètre est une nouvelle occasion de voir votre marque.", "Cada día, los repartidores recorren miles de kilómetros por la ciudad. Cada kilómetro es una nueva oportunidad para que vean tu marca.", "राइडर्स हर दिन शहर में हज़ारों किलोमीटर चलते हैं। हर किलोमीटर आपके ब्रांड के दिखने का नया मौका है।"],
    "personalizează cu logo-ul tău": ["see it with your logo", "essayez avec votre logo", "pruébalo con tu logo", "अपने लोगो के साथ देखें"],
    'schimbă logo-ul': ['change the logo', 'changer de logo', 'cambiar el logo', 'लोगो बदलें'],
    "Simulare orientativă.": ["Preview only.", "Simulation indicative.", "Simulación orientativa.", "सिर्फ़ झलक।"],
    'revino la imaginea inițială': ['back to the original image', "revenir à l'image d'origine", 'volver a la imagen original', 'मूल तस्वीर पर लौटें'],

    // pași
    'Cum începi': ['How to start', 'Comment commencer', 'Cómo empezar', 'शुरुआत कैसे करें'],
    "trei pași.": ["three steps.", "trois étapes.", "tres pasos.", "तीन कदम।"],
    "zero ambuteiaj.": ["zero traffic.", "zéro bouchon.", "cero atascos.", "कोई झंझट नहीं।"],
    "alegi flota.": ["pick your scooters.", "choisissez vos scooters.", "elige tus scooters.", "स्कूटर चुनें।"],
    "Ne spui pe câte scutere vrei să apară brandul tău și primești oferta personalizată.": ["Tell us how many scooters you want your brand on, and get an offer made for you.", "Dites-nous sur combien de scooters vous voulez votre marque, et recevez une offre sur mesure.", "Dinos en cuántos scooters quieres tu marca y recibe una oferta a tu medida.", "बताइए कितने स्कूटरों पर आपका ब्रांड चाहिए, और पाइए आपके लिए बना ऑफ़र।"],
    "vezi cum arată.": ["see how it looks.", "découvrez le rendu.", "mira cómo queda.", "देखिए कैसा दिखेगा।"],
    "Îți trimitem gratuit o simulare cu logo-ul tău, înainte să semnezi ceva.": ["We send you a free mock-up with your logo before you sign anything.", "Nous vous envoyons gratuitement une maquette avec votre logo, avant toute signature.", "Te enviamos gratis una maqueta con tu logo antes de firmar nada.", "साइन करने से पहले, हम आपके लोगो के साथ मुफ़्त डिज़ाइन भेजते हैं।"],
    "pornim motoarele.": ["we hit the road.", "c'est parti.", "¡en marcha!", "सड़क पर उतरते हैं।"],
    "Ne ocupăm de print, montaj și GPS. În 7 zile, brandul tău e în mișcare.": ["We take care of printing, installation and GPS tracking. Within 7 days, your brand is on the move.", "Nous nous occupons de l'impression, de la pose et du suivi GPS. En 7 jours, votre marque prend la route.", "Nos encargamos de la impresión, la instalación y el seguimiento GPS. En 7 días, tu marca ya está en la calle.", "प्रिंटिंग, स्कूटर पर लगाना और GPS ट्रैकिंग हम संभालते हैं। 7 दिनों में आपका ब्रांड सड़कों पर।"],
    "pornim?": ["ready to roll?", "on y va ?", "¿empezamos?", "शुरू करें?"],

    // contact
    'Contact': ['Contact', 'Contact', 'Contacto', 'संपर्क'],
    "îți facem loc": ["we'll make room for you", "on vous fait de la place", "te hacemos sitio", "हम आपके लिए जगह बनाते हैं"],
    "Spune-ne cine ești și îți arătăm doar ce te interesează.": ["Tell us who you are and we'll only show you what's relevant to you.", "Dites-nous qui vous êtes : nous vous montrons uniquement ce qui vous concerne.", "Dinos quién eres y te enseñamos solo lo que te interesa.", "बताइए आप कौन हैं, हम सिर्फ़ वही दिखाएँगे जो आपके काम का है।"],
    'Cine ești?': ['Who are you?', 'Qui êtes-vous ?', '¿Quién eres?', 'आप कौन हैं?'],
    'sunt brand': ["I'm a brand", 'je suis une marque', 'soy una marca', 'मैं ब्रांड हूँ'],
    'am flotă de scutere': ['I have a scooter fleet', "j'ai une flotte de scooters", 'tengo una flota de scooters', 'मेरे पास स्कूटर फ़्लीट है'],
    "Hai să-ți punem brandul": ["Let's get your brand", "Mettons votre marque", "Pongamos tu marca", "चलिए आपके ब्रांड को"],
    "în mișcare.": ["moving.", "en mouvement.", "en movimiento.", "सड़क पर उतारें।"],
    'Pune-ți flota': ['Put your fleet', 'Mettez votre flotte', 'Pon tu flota', 'अपनी फ़्लीट को'],
    'la treabă.': ['to work.', 'au travail.', 'a trabajar.', 'काम पर लगाइए।'],
    "Curierii parcurg zilnic mii de kilometri prin trafic. Te ajutăm să-i transformi în vizibilitate pentru brandul tău.": ["Couriers ride thousands of kilometres through traffic every day. We help you turn that into visibility for your brand.", "Chaque jour, les livreurs parcourent des milliers de kilomètres dans le trafic. Nous vous aidons à en faire de la visibilité pour votre marque.", "Cada día, los repartidores recorren miles de kilómetros entre el tráfico. Te ayudamos a convertirlos en visibilidad para tu marca.", "राइडर्स हर दिन ट्रैफ़िक में हज़ारों किलोमीटर चलते हैं। हम इसे आपके ब्रांड की पहचान में बदलने में मदद करते हैं।"],
    "Curierii tăi parcurg oricum mii de kilometri prin oraș. Hai să-i transformăm într-un venit în plus.": ["Your couriers already ride thousands of kilometres a day. Let's turn that into extra income.", "Vos livreurs parcourent déjà des milliers de kilomètres par jour. Transformons-les en revenu supplémentaire.", "Tus repartidores ya recorren miles de kilómetros al día. Convirtámoslo en un ingreso extra.", "आपके राइडर्स वैसे भी रोज़ हज़ारों किलोमीटर चलते हैं। चलिए इसे अतिरिक्त कमाई में बदलें।"],
    'Numele tău *': ['Your name *', 'Votre nom *', 'Tu nombre *', 'आपका नाम *'],
    'Brandul *': ['Brand *', 'Marque *', 'Marca *', 'ब्रांड *'],
    'Firma sau flota *': ['Company or fleet *', 'Entreprise ou flotte *', 'Empresa o flota *', 'कंपनी या फ़्लीट *'],
    'Telefon sau e-mail *': ['Phone or email *', 'Téléphone ou e-mail *', 'Teléfono o e-mail *', 'फ़ोन या ईमेल *'],
    "Fără ambuteiaj de e-mailuri. Promitem.": ["No inbox traffic jams. Promise.", "Pas d'embouteillage dans votre boîte mail. Promis.", "Sin atascos en tu bandeja de entrada. Prometido.", "आपके इनबॉक्स में कोई जाम नहीं। वादा।"],
    'Orașul': ['City', 'Ville', 'Ciudad', 'शहर'],
    'București': ['Bucharest', 'Bucarest', 'Bucarest', 'बुखारेस्ट'],
    'alt oraș': ['another city', 'autre ville', 'otra ciudad', 'दूसरा शहर'],
    'Care oraș?': ['Which city?', 'Quelle ville ?', '¿Qué ciudad?', 'कौन-सा शहर?'],
    "Pe câte scutere vrei reclama?": ["How many scooters do you want your ad on?", "Sur combien de scooters voulez-vous votre pub ?", "¿En cuántos scooters quieres tu anuncio?", "कितने स्कूटरों पर विज्ञापन चाहिए?"],
    'Câte scutere ai?': ['How many scooters do you have?', 'Combien de scooters avez-vous ?', '¿Cuántos scooters tienes?', 'आपके पास कितने स्कूटर हैं?'],
    'nu știu încă': ["don't know yet", 'je ne sais pas encore', 'aún no lo sé', 'अभी पता नहीं'],
    'sub 30': ['under 30', 'moins de 30', 'menos de 30', '30 से कम'],
    'Când vrei să începi?': ['When do you want to start?', 'Quand voulez-vous commencer ?', '¿Cuándo quieres empezar?', 'कब शुरू करना चाहते हैं?'],
    'luna asta': ['this month', 'ce mois-ci', 'este mes', 'इसी महीने'],
    'luna viitoare': ['next month', 'le mois prochain', 'el mes que viene', 'अगले महीने'],
    'în 2 – 3 luni': ['in 2 – 3 months', 'dans 2 – 3 mois', 'en 2 – 3 meses', '2 – 3 महीनों में'],
    'doar mă informez': ['just looking', 'je me renseigne', 'solo me informo', 'बस जानकारी ले रहा हूँ'],
    'Acorduri obligatorii': ['Required consents', 'Consentements obligatoires', 'Consentimientos obligatorios', 'ज़रूरी सहमति'],
    'Accept': ['Accept', 'Accepter', 'Aceptar', 'स्वीकार करें'],
    'Accept|form': ['I accept the', "J'accepte les", 'Acepto los', 'मैंने स्वीकार किए:'],
    'Termenii și condițiile': ['Terms and conditions', 'Conditions générales', 'Términos y condiciones', 'नियम और शर्तें'],
    'și am citit': ['and have read the', "et j'ai lu la", 'y he leído la', 'और पढ़ी:'],
    'Politica de confidențialitate': ['Privacy policy', 'Politique de confidentialité', 'Política de privacidad', 'गोपनीयता नीति'],
    'Sunt de acord să fiu contactat de Motion Media în legătură cu această cerere. *': ['I agree to be contacted by Motion Media about this request. *', "J'accepte d'être contacté par Motion Media au sujet de cette demande. *", 'Acepto que Motion Media me contacte en relación con esta solicitud. *', 'मैं इस अनुरोध के बारे में Motion Media से संपर्क के लिए सहमत हूँ। *'],
    '✓ Simularea cu logo-ul tău se trimite împreună cu cererea.': ['✓ The preview with your logo is sent together with your request.', '✓ La simulation avec votre logo est envoyée avec votre demande.', '✓ La simulación con tu logo se envía junto con tu solicitud.', '✓ आपके लोगो वाली झलक अनुरोध के साथ भेजी जाएगी।'],
    "vreau să aflu cât pot câștiga →": ["See how much I can earn →", "Voir combien je peux gagner →", "Descubre cuánto puedes ganar →", "देखें आप कितना कमा सकते हैं →"],
    'Câmpurile marcate cu * sunt obligatorii.': ['Fields marked with * are required.', 'Les champs marqués * sont obligatoires.', 'Los campos marcados con * son obligatorios.', '* वाले फ़ील्ड ज़रूरी हैं।'],
    "ai prins": ["you've got the", "feu", "luz", "आपको मिल गई"],
    'verde.': ['green light.', 'vert.', 'verde.', 'हरी झंडी।'],
    'Revenim cât de repede putem cu oferta potrivită pentru tine.': ["We'll get back to you as soon as we can with the right offer for you.", 'Nous revenons vers vous dès que possible avec l’offre qui vous convient.', 'Te responderemos lo antes posible con la oferta adecuada para ti.', 'हम जल्द से जल्द आपके लिए सही ऑफ़र के साथ लौटेंगे।'],
    'Revenim cât de repede putem cu o estimare pentru flota ta.': ["We'll get back to you as soon as we can with an estimate for your fleet.", 'Nous revenons vers vous dès que possible avec une estimation pour votre flotte.', 'Te responderemos lo antes posible con una estimación para tu flota.', 'हम जल्द से जल्द आपकी फ़्लीट के लिए अनुमान के साथ लौटेंगे।'],
    'Simularea cu logo-ul tău ți-am trimis-o și pe e-mail.': ['We have also emailed you the preview with your logo.', 'Nous vous avons aussi envoyé la simulation par e-mail.', 'También te hemos enviado la simulación por e-mail.', 'आपके लोगो वाली झलक हमने ईमेल पर भी भेज दी है।'],
    "Păstrează simularea de mai jos, o discutăm împreună.": ["Keep the preview below. We'll go through it together.", "Gardez la simulation ci-dessous, nous en parlerons ensemble.", "Guarda la simulación de abajo, la vemos juntos.", "नीचे दी गई झलक रख लें, हम साथ में बात करेंगे।"],
    'programează o discuție →': ['book a call →', 'planifier un appel →', 'agenda una llamada →', 'कॉल बुक करें →'],
    'ne vedem': ['see you', 'on se voit', 'nos vemos', 'मिलते हैं'],
    'Site operat de': ['Site operated by', 'Site exploité par', 'Sitio operado por', 'साइट संचालक:'],
    '· CUI 48725895 · Nr. Reg. Com. J2023016418405 · Sediu: Intr. Gheorghe Simionescu nr. 19, Sector 1, București ·': ['· Tax ID 48725895 · Trade Reg. No. J2023016418405 · Registered office: Intr. Gheorghe Simionescu nr. 19, Sector 1, Bucharest ·', '· CUI 48725895 · N° RC J2023016418405 · Siège : Intr. Gheorghe Simionescu nr. 19, Sector 1, Bucarest ·', '· CIF 48725895 · N.º Reg. Mercantil J2023016418405 · Domicilio social: Intr. Gheorghe Simionescu nr. 19, Sector 1, Bucarest ·', '· CUI 48725895 · रजि. नं. J2023016418405 · पता: Intr. Gheorghe Simionescu nr. 19, Sector 1, बुखारेस्ट ·'],
    'Termeni și condiții': ['Terms and conditions', 'Conditions générales', 'Términos y condiciones', 'नियम और शर्तें'],
    'Setări cookie': ['Cookie settings', 'Paramètres des cookies', 'Configuración de cookies', 'कुकी सेटिंग्स'],
    '· București': ['· Bucharest', '· Bucarest', '· Bucarest', '· बुखारेस्ट'],

    "Simulare orientativă. Macheta finală o facem împreună.": ["Preview only. We'll design the final artwork together.", "Simulation indicative. La maquette finale, nous la faisons ensemble.", "Simulación orientativa. El diseño final lo hacemos juntos.", "सिर्फ़ झलक। फ़ाइनल डिज़ाइन हम साथ मिलकर बनाएँगे।"],
    'Vrei să vezi cum ar arăta brandul tău pe străzile orașului?': ['Want to see how your brand would look on the city streets?', 'Envie de voir votre marque dans les rues de la ville ?', '¿Quieres ver cómo quedaría tu marca en las calles de la ciudad?', 'देखना चाहेंगे कि आपका ब्रांड शहर की सड़कों पर कैसा दिखेगा?'],
    'Atașează logo-ul aici.': ['Attach your logo here.', 'Ajoutez votre logo ici.', 'Adjunta tu logo aquí.', 'अपना लोगो यहाँ जोड़ें।'],
    '(opțional)': ['(optional)', '(facultatif)', '(opcional)', '(वैकल्पिक)'],
    'șterge logo-ul': ['remove the logo', 'supprimer le logo', 'quitar el logo', 'लोगो हटाएँ'],
    'alege logo-ul · PNG, JPG, SVG sau WEBP, maximum 8 MB': ['choose your logo · PNG, JPG, SVG or WEBP, up to 8 MB', 'choisir le logo · PNG, JPG, SVG ou WEBP, 8 Mo maximum', 'elige tu logo · PNG, JPG, SVG o WEBP, hasta 8 MB', 'लोगो चुनें · PNG, JPG, SVG या WEBP, अधिकतम 8 MB'],

    "trafic|footer": ["on the road.", "sur la route.", "en la calle.", "सड़क पर।"],
    // erori formular
    'Scrie-ne, te rog, numele tău.': ['Please tell us your name.', 'Merci d’indiquer votre nom.', 'Por favor, dinos tu nombre.', 'कृपया अपना नाम लिखें।'],
    'Spune-ne numele brandului.': ['Please tell us the brand name.', 'Merci d’indiquer le nom de la marque.', 'Dinos el nombre de la marca.', 'ब्रांड का नाम बताइए।'],
    'Spune-ne numele firmei.': ['Please tell us the company name.', 'Merci d’indiquer le nom de l’entreprise.', 'Dinos el nombre de la empresa.', 'कंपनी का नाम बताइए।'],
    'Lasă-ne un număr de telefon sau o adresă de e-mail validă.': ['Please leave a valid phone number or email address.', 'Merci d’indiquer un numéro de téléphone ou une adresse e-mail valide.', 'Déjanos un teléfono o un e-mail válido.', 'कृपया सही फ़ोन नंबर या ईमेल दें।'],
    'Alege, te rog, numărul de scutere.': ['Please choose the number of scooters.', 'Merci de choisir le nombre de scooters.', 'Elige, por favor, el número de scooters.', 'कृपया स्कूटरों की संख्या चुनें।'],
    'În ce oraș?': ['Which city?', 'Dans quelle ville ?', '¿En qué ciudad?', 'किस शहर में?'],
    'Bifează, te rog, ambele acorduri ca să putem trimite cererea.': ['Please tick both consents so we can send your request.', 'Merci de cocher les deux consentements pour envoyer la demande.', 'Marca ambos consentimientos para poder enviar la solicitud.', 'अनुरोध भेजने के लिए कृपया दोनों सहमतियाँ चुनें।'],
    'Fișierul e prea mare. Alege un logo de maximum 8 MB.': ['The file is too large. Choose a logo of up to 8 MB.', 'Le fichier est trop lourd. Choisissez un logo de 8 Mo maximum.', 'El archivo es demasiado grande. Elige un logo de hasta 8 MB.', 'फ़ाइल बहुत बड़ी है। अधिकतम 8 MB का लोगो चुनें।'],
    'Acceptăm PNG, JPG, SVG sau WEBP.': ['We accept PNG, JPG, SVG or WEBP.', 'Formats acceptés : PNG, JPG, SVG ou WEBP.', 'Aceptamos PNG, JPG, SVG o WEBP.', 'हम PNG, JPG, SVG या WEBP स्वीकार करते हैं।'],
    'Nu am putut citi imaginea. Încearcă un PNG sau JPG.': ['We could not read the image. Try a PNG or JPG.', "Impossible de lire l'image. Essayez un PNG ou un JPG.", 'No hemos podido leer la imagen. Prueba con un PNG o JPG.', 'तस्वीर नहीं पढ़ी जा सकी। PNG या JPG आज़माएँ।'],
    'Nu am putut trimite formularul. Încearcă din nou sau': ['We could not send the form. Please try again or', "Impossible d'envoyer le formulaire. Réessayez ou", 'No hemos podido enviar el formulario. Inténtalo de nuevo o', 'फ़ॉर्म नहीं भेजा जा सका। फिर से कोशिश करें या'],
    'scrie-ne direct pe e-mail': ['email us directly', 'écrivez-nous directement par e-mail', 'escríbenos directamente por e-mail', 'सीधे ईमेल करें'],
    'se trimite…': ['sending…', 'envoi…', 'enviando…', 'भेजा जा रहा है…'],

    // banner cookie
    'Cookie-uri, doar cu acordul tău.': ['Cookies, only with your consent.', 'Des cookies, uniquement avec votre accord.', 'Cookies, solo con tu consentimiento.', 'कुकीज़, सिर्फ़ आपकी सहमति से।'],
    'Folosim cookie-uri de analiză și de marketing ca să vedem ce funcționează pe site și să-ți arătăm reclame relevante. Detalii în': ['We use analytics and marketing cookies to see what works on the site and to show you relevant ads. Details in the', "Nous utilisons des cookies d'analyse et de marketing pour voir ce qui fonctionne sur le site et vous montrer des publicités pertinentes. Détails dans la", 'Usamos cookies de análisis y de marketing para ver qué funciona en el sitio y mostrarte anuncios relevantes. Detalles en la', 'हम एनालिटिक्स और मार्केटिंग कुकीज़ से देखते हैं कि साइट पर क्या काम करता है और आपको काम के विज्ञापन दिखाते हैं। विवरण यहाँ:'],
    '. Poți schimba oricând alegerea din „Setări cookie”, în subsolul paginii.': ['. You can change your choice at any time from “Cookie settings” at the bottom of the page.', '. Vous pouvez changer votre choix à tout moment via « Paramètres des cookies », en bas de page.', '. Puedes cambiar tu elección en cualquier momento en «Configuración de cookies», al pie de la página.', '। आप पेज के नीचे “कुकी सेटिंग्स” से कभी भी अपनी पसंद बदल सकते हैं।'],
    'Necesare': ['Necessary', 'Nécessaires', 'Necesarias', 'ज़रूरी'],
    'Țin minte alegerea ta. Mereu active.': ['They remember your choice. Always on.', 'Ils mémorisent votre choix. Toujours actifs.', 'Recuerdan tu elección. Siempre activas.', 'आपकी पसंद याद रखती हैं। हमेशा चालू।'],
    'Analiză': ['Analytics', 'Analyse', 'Análisis', 'एनालिटिक्स'],
    'Google Analytics: câte persoane vizitează site-ul și ce pagini citesc.': ['Google Analytics: how many people visit the site and which pages they read.', 'Google Analytics : combien de personnes visitent le site et quelles pages elles lisent.', 'Google Analytics: cuántas personas visitan el sitio y qué páginas leen.', 'Google Analytics: कितने लोग साइट पर आते हैं और कौन-से पेज पढ़ते हैं।'],
    ': măsurăm reclamele și îți putem arăta reclame Motion Media pe aceste platforme.': [': we measure our ads and may show you Motion Media ads on these platforms.', ' : nous mesurons nos publicités et pouvons vous montrer des publicités Motion Media sur ces plateformes.', ': medimos los anuncios y podemos mostrarte anuncios de Motion Media en estas plataformas.', ': हम विज्ञापन मापते हैं और इन प्लेटफ़ॉर्म पर आपको Motion Media के विज्ञापन दिखा सकते हैं।'],
    'Refuz': ['Decline', 'Refuser', 'Rechazar', 'अस्वीकार'],
    'Setări': ['Settings', 'Paramètres', 'Ajustes', 'सेटिंग्स'],
    'Salvez alegerea': ['Save my choice', 'Enregistrer mon choix', 'Guardar mi elección', 'मेरी पसंद सहेजें']
  };
  var A = { // atribute (placeholder, alt, aria-label)
    'Andrei Popescu': ['John Smith', 'Jean Dupont', 'Juan García', 'राहुल शर्मा'],
    'Numele brandului': ['Brand name', 'Nom de la marque', 'Nombre de la marca', 'ब्रांड का नाम'],
    'Numele firmei': ['Company name', "Nom de l'entreprise", 'Nombre de la empresa', 'कंपनी का नाम'],
    '07xx xxx xxx sau nume@firma.ro': ['+40 7xx xxx xxx or name@company.com', '+40 7xx xxx xxx ou nom@entreprise.fr', '+40 7xx xxx xxx o nombre@empresa.es', '+40 7xx xxx xxx या name@company.com'],
    'ex.: Cluj-Napoca': ['e.g. Cluj-Napoca', 'ex. : Cluj-Napoca', 'p. ej.: Cluj-Napoca', 'जैसे: Cluj-Napoca'],
    'Scuter de livrare pe care scrie logo-ul tău aici': ['Delivery scooter with "your logo here" on it', 'Scooter de livraison portant « votre logo ici »', 'Scooter de reparto con «tu logo aquí»', 'डिलीवरी स्कूटर जिस पर लिखा है “आपका लोगो यहाँ”'],
    'Simularea cu logo-ul tău pe scuter': ['Preview of your logo on the scooter', 'Simulation de votre logo sur le scooter', 'Simulación de tu logo en el scooter', 'स्कूटर पर आपके लोगो की झलक'],
    'Simulare: logo-ul tău pe scuter': ['Preview: your logo on the scooter', 'Simulation : votre logo sur le scooter', 'Simulación: tu logo en el scooter', 'झलक: स्कूटर पर आपका लोगो'],
    'Cine ești?': ['Who are you?', 'Qui êtes-vous ?', '¿Quién eres?', 'आप कौन हैं?'],
    'Setări cookie': ['Cookie settings', 'Paramètres des cookies', 'Configuración de cookies', 'कुकी सेटिंग्स'],
    'Alege limba': ['Choose language', 'Choisir la langue', 'Elegir idioma', 'भाषा चुनें']
  };
  var IDX = { en: 0, fr: 1, es: 2, hi: 3 };
  var KEY = 'mm-lang', lang = 'ro';
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };

  function tr(s, l) {
    l = l || lang; if (l === 'ro' || !s) return s;
    var k = norm(s), v = D[k];
    if (v) return v[IDX[l]];
    var parts = k.split(/(?<=[.!?])\s+/);
    if (parts.length > 1 && parts.every(function (p) { return D[p]; })) return parts.map(function (p) { return D[p][IDX[l]]; }).join(' ');
    return null;
  }
  window.MM_tr = function (s) { var t = tr(s); return t == null ? s : t; };
  window.MM_lang = function () { return lang; };

  // fiecare nod de text își ține originalul românesc, ca să putem schimba limba de oricâte ori
  var ORIG = new WeakMap(), AORIG = new WeakMap(), busy = false;
  function doText(n) {
    var cur = n.nodeValue; if (!cur || !cur.trim()) return;
    var o = ORIG.get(n);
    if (o === undefined || (o.out !== cur)) { o = { ro: cur, out: cur }; ORIG.set(n, o); }
    var pk = n.parentElement && n.parentElement.getAttribute('data-k');
    var t = pk && D[pk] ? (lang === 'ro' ? o.ro : D[pk][IDX[lang]]) : tr(o.ro);
    var lead = o.ro.match(/^\s*/)[0], tail = o.ro.match(/\s*$/)[0];
    var next = (lang === 'ro' || t == null) ? o.ro : lead + t + tail;
    if (next !== cur) { n.nodeValue = next; }
    o.out = next;
  }
  function doAttrs(el) {
    ['placeholder', 'alt', 'aria-label'].forEach(function (a) {
      if (!el.hasAttribute || !el.hasAttribute(a)) return;
      var m = AORIG.get(el) || {}; var cur = el.getAttribute(a);
      if (m[a] === undefined || m[a].out !== cur) m[a] = { ro: cur, out: cur };
      var v = A[norm(m[a].ro)] || D[norm(m[a].ro)];
      var next = (lang === 'ro' || !v) ? m[a].ro : v[IDX[lang]];
      if (next !== cur) el.setAttribute(a, next);
      m[a].out = next; AORIG.set(el, m);
    });
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(root.tagName) || root.hasAttribute('data-noi18n')) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) return (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.tagName) || n.hasAttribute('data-noi18n')) ? 2 : 1;
        return 1;
      }
    }), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  var TITLE0 = document.title;
  function applyAll() {
    busy = true;
    document.documentElement.lang = lang;
    document.title = lang === 'ro' ? TITLE0 : (tr(TITLE0) || TITLE0);
    walk(document.body);
    busy = false;
    updateSwitch();
    try { window.dispatchEvent(new CustomEvent('mm:lang', { detail: { lang: lang } })); } catch (e) {}
    document.documentElement.classList.remove('i18n-wait');
  }
  var mo = new MutationObserver(function (list) {
    if (busy || lang === 'ro') return;
    busy = true;
    list.forEach(function (m) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    });
    busy = false;
  });

  // butonul de limbă
  var sw;
  function buildSwitch() {
    var css = '.mm-lang{position:relative;font-family:"Inter Tight",sans-serif;z-index:950}'
      + '.mm-lang>button{display:flex;align-items:center;gap:6px;background:transparent;border:1px solid rgba(237,234,230,.35);color:#EDEAE6;border-radius:999px;padding:8px 12px 8px 14px;font:500 13px/1 "Inter Tight",sans-serif;letter-spacing:.04em;cursor:pointer;min-height:36px}'
      + '.mm-lang>button svg{width:12px;height:12px;transition:transform .2s}.mm-lang.open>button svg{transform:rotate(180deg)}'
      + '@media(hover:hover){.mm-lang>button:hover{border-color:#CAD49A;color:#CAD49A}}'
      + '.mm-lang ul{list-style:none;margin:8px 0 0;padding:6px;position:absolute;right:0;top:100%;background:#0B1626;border:1px solid #2A3A52;border-radius:12px;min-width:150px;box-shadow:0 12px 30px rgba(0,0,0,.35);display:none}'
      + '.mm-lang.open ul{display:block}'
      + '.mm-lang li button{width:100%;text-align:left;background:transparent;border:0;color:#EDEAE6;font:400 14px/1.2 "Inter Tight","Noto Sans Devanagari",sans-serif;padding:10px 12px;border-radius:8px;cursor:pointer;display:flex;justify-content:space-between;gap:12px}'
      + '.mm-lang li button b{font-weight:500;color:#A9B2C0;font-size:12px;letter-spacing:.04em}'
      + '.mm-lang li button[aria-current=true]{background:#1D2C47}'
      + '@media(hover:hover){.mm-lang li button:hover{background:#CAD49A;color:#0B1626}.mm-lang li button:hover b{color:#0B1626}}'
      + '#mm-lang-top{position:absolute;top:clamp(24px,2.6vw,40px);right:clamp(16px,4vw,48px)}'
      + '.mm-bar .mm-lang>button{min-height:32px;padding:6px 10px 6px 12px}'
      + '.mm-bar .mm-r{display:flex;align-items:center;gap:10px}'
      + 'html[lang=hi] #mmck button{letter-spacing:0;text-transform:none;font-family:inherit;font-size:14px}'
      + 'html[lang=hi] body{font-family:"Inter Tight","Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    function make(id) {
      var d = document.createElement('aside'); d.className = 'mm-lang'; d.id = id; d.setAttribute('data-noi18n', '');
      d.innerHTML = '<button type="button" aria-haspopup="listbox" aria-expanded="false"><span class="cur">RO</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
        + '<ul role="listbox">' + LANGS.map(function (l) { return '<li><button type="button" role="option" data-l="' + l + '"><span lang="' + l + '">' + LABEL[l] + '</span><b>' + l.toUpperCase() + '</b></button></li>'; }).join('') + '</ul>';
      var btn = d.firstChild;
      btn.addEventListener('click', function (e) { e.stopPropagation(); var o = !d.classList.contains('open'); closeAll(); d.classList.toggle('open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      d.querySelector('ul').addEventListener('click', function (e) { var b = e.target.closest('[data-l]'); if (!b) return; setLang(b.getAttribute('data-l'), true); closeAll(); });
      return d;
    }
    var hero = document.getElementById('start');
    if (hero) hero.appendChild(make('mm-lang-top'));
    var bar = document.getElementById('mm-bar');
    if (bar) {
      var c = bar.querySelector('a.c'), wrap = document.createElement('div'); wrap.className = 'mm-r';
      c.parentNode.insertBefore(wrap, c); wrap.appendChild(make('mm-lang-bar')); wrap.appendChild(c);
    }
    if (!hero && !bar) { var h = document.querySelector('header'); if (h) { var x = make('mm-lang-head'); h.appendChild(x); } }
    document.addEventListener('click', closeAll);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAll(); });
  }
  function closeAll() { document.querySelectorAll('.mm-lang.open').forEach(function (d) { d.classList.remove('open'); d.firstChild.setAttribute('aria-expanded', 'false'); }); }
  function updateSwitch() {
    document.querySelectorAll('.mm-lang').forEach(function (d) {
      d.querySelector('.cur').textContent = lang.toUpperCase();
      d.firstChild.setAttribute('aria-label', (A['Alege limba'] && lang !== 'ro' ? A['Alege limba'][IDX[lang]] : 'Alege limba') + ': ' + LABEL[lang]);
      d.querySelectorAll('[data-l]').forEach(function (b) { b.setAttribute('aria-current', b.getAttribute('data-l') === lang ? 'true' : 'false'); });
    });
  }
  function setLang(l, save) {
    if (LANGS.indexOf(l) < 0) l = 'ro';
    lang = l;
    if (save) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    applyAll();
  }
  function detect() {
    try { var s = localStorage.getItem(KEY); if (s && LANGS.indexOf(s) >= 0) return s; } catch (e) {}
    var list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'ro']);
    for (var i = 0; i < list.length; i++) { var c = String(list[i]).toLowerCase().slice(0, 2); if (LANGS.indexOf(c) >= 0) return c; }
    return 'en';
  }
  function start() {
    buildSwitch();
    setLang(detect(), false);
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'alt', 'aria-label'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
