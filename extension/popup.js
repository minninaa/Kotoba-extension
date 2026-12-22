// src/lib/html.js
var E = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => E[c]);
var Raw = class {
  constructor(s) {
    this.s = s;
  }
  toString() {
    return this.s;
  }
};
var raw = (s) => new Raw(s);
var out = (v) => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(out).join("") : v === false || v == null ? "" : esc(v);
var h = (st2, ...v) => raw(st2.reduce((a, s, i) => a + out(v[i - 1]) + s));

// src/lib/grammar.js
var RAW = `
desu|5|\uFF5E\u3067\u3059|es / soy / son (cort\xE9s)|C\xF3pula cort\xE9s. Va despu\xE9s de un sustantivo o adjetivo.|#\u540D\u8A5E \u3067\u3059;#\u5F62\u5BB9\u8A5E \u3067\u3059|\u79C1\u306F\u5B66\u751F\u3067\u3059\u3002|Soy estudiante.
da|5|\uFF5E\u3060|es / soy / son (informal)|C\xF3pula informal. En femenino o lenguaje suave a menudo se omite.|#\u540D\u8A5E \u3060&=\u3060 $;#\u540D\u8A5E \u3060&=\u3060 #\u52A9\u8A5E|\u3053\u308C\u306F\u5922\u3060\u3002|Esto es un sue\xF1o.
masu|5|\uFF5E\u307E\u3059|presente o futuro cort\xE9s|Se une a la ra\xEDz del verbo para hablar con cortes\xEDa.|#\u52D5\u8A5E =\u307E\u3059|\u6BCE\u65E5\u672C\u3092\u8AAD\u307F\u307E\u3059\u3002|Leo libros todos los d\xEDas.
masen|5|\uFF5E\u307E\u305B\u3093|negaci\xF3n cort\xE9s|Negativo de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u305B =\u3093|\u304A\u9152\u306F\u98F2\u307F\u307E\u305B\u3093\u3002|No bebo alcohol.
mashita|5|\uFF5E\u307E\u3057\u305F|pasado cort\xE9s|Pasado de \uFF5E\u307E\u3059.|#\u52D5\u8A5E =\u307E\u3057 =\u305F|\u6628\u65E5\u6620\u753B\u3092\u898B\u307E\u3057\u305F\u3002|Ayer vi una pel\xEDcula.
mashou|5|\uFF5E\u307E\u3057\u3087\u3046|hagamos\u2026 / vamos a\u2026|Invitaci\xF3n o propuesta cort\xE9s.|=\u307E\u3057\u3087 =\u3046|\u4E00\u7DD2\u306B\u884C\u304D\u307E\u3057\u3087\u3046\u3002|Vamos juntos.
masenka|5|\uFF5E\u307E\u305B\u3093\u304B|\xBFno quieres\u2026? (invitaci\xF3n)|Invitaci\xF3n cort\xE9s, m\xE1s suave que \uFF5E\u307E\u3057\u3087\u3046.|=\u307E\u305B =\u3093 =\u304B|\u304A\u8336\u3092\u98F2\u307F\u307E\u305B\u3093\u304B\u3002|\xBFNo quieres tomar un t\xE9?
nai|5|\uFF5E\u306A\u3044|negaci\xF3n informal|Convierte el verbo en negativo: \u884C\u304F \u2192 \u884C\u304B\u306A\u3044.|#\u52D5\u8A5E =\u306A\u3044|\u4ECA\u65E5\u306F\u5B66\u6821\u306B\u884C\u304B\u306A\u3044\u3002|Hoy no voy a la escuela.
janai|5|\uFF5E\u3058\u3083\u306A\u3044 / \u3067\u306F\u306A\u3044|no es\u2026|Negaci\xF3n de la c\xF3pula. En anime tambi\xE9n se usa como \xAB\xBFno es as\xED?\xBB.|\u3058\u3083 =\u306A\u3044;=\u3067 \u306F =\u306A\u3044;=\u3058\u3083\u3042 =\u306A\u3044|\u5F7C\u306F\u60AA\u3044\u4EBA\u3058\u3083\u306A\u3044\u3002|\xC9l no es mala persona.
ta|5|\uFF5E\u305F|pasado informal|Pasado del verbo o adjetivo: \u98DF\u3079\u308B \u2192 \u98DF\u3079\u305F.|#\u52D5\u8A5E \u305F&=\u305F;#\u52D5\u8A5E =\u3060;#\u5F62\u5BB9\u8A5E =\u305F|\u3082\u3046\u98DF\u3079\u305F\u3002|Ya com\xED.
te-iru|5|\uFF5E\u3066\u3044\u308B / \uFF5E\u3066\u308B|estar haciendo; estado resultante|Acci\xF3n en curso (\u98DF\u3079\u3066\u3044\u308B, est\xE1 comiendo) o resultado que contin\xFAa (\u7D50\u5A5A\u3057\u3066\u3044\u308B, est\xE1 casado). Al hablar se contrae en \uFF5E\u3066\u308B.|\u3066|\u3067 \u3044\u308B;\u3066\u308B;\u3067\u308B&#\u52D5\u8A5E&@\u57FA\u672C $|\u4ECA\u3001\u672C\u3092\u8AAD\u3093\u3067\u3044\u308B\u3002|Ahora estoy leyendo un libro.
te-kudasai|5|\uFF5E\u3066\u304F\u3060\u3055\u3044|por favor, haz\u2026|Petici\xF3n cort\xE9s.|\u3066|\u3067 \u304F\u3060\u3055\u3044|\u304F\u3060\u3055\u308B|\u3061\u3087\u3063\u3068\u5F85\u3063\u3066\u304F\u3060\u3055\u3044\u3002|Espera un momento, por favor.
naide|5|\uFF5E\u306A\u3044\u3067|no hagas\u2026 / sin hacer\u2026|Petici\xF3n negativa. Con \u304F\u3060\u3055\u3044 es m\xE1s cort\xE9s.|=\u306A\u3044 =\u3067|\u5FC3\u914D\u3057\u306A\u3044\u3067\u3002|No te preocupes.
te-req|5|\uFF5E\u3066 (al final)|haz\u2026 (petici\xF3n informal)|La forma \u3066 al final de la frase pide algo de manera cercana.|#\u52D5\u8A5E =\u3066|=\u3067 $|\u65E9\u304F\u6765\u3066\u3002|Ven r\xE1pido.
te-seq|5|\uFF5E\u3066\u3001\uFF5E|y luego\u2026 / al\u2026|Une acciones en orden o indica causa.|#\u52D5\u8A5E =\u3066|=\u3067 =\u3001|\u5BB6\u306B\u5E30\u3063\u3066\u3001\u5BDD\u307E\u3059\u3002|Vuelvo a casa y duermo.
te-mo-ii|5|\uFF5E\u3066\u3082\u3044\u3044|se puede\u2026 / \xBFpuedo\u2026?|Permiso.|\u3066|\u3067 \u3082 \u3044\u3044|\u826F\u3044|\u3088\u3044;\u3066|\u3067 \u3082 \u3088\u308D\u3057\u3044|\u3053\u3053\u306B\u5EA7\u3063\u3066\u3082\u3044\u3044\u3067\u3059\u304B\u3002|\xBFPuedo sentarme aqu\xED?
te-wa-ikenai|5|\uFF5E\u3066\u306F\u3044\u3051\u306A\u3044|no se debe\u2026 / est\xE1 prohibido|Prohibici\xF3n. Tambi\xE9n \uFF5E\u3061\u3083\u3044\u3051\u306A\u3044 y \uFF5E\u3061\u3083\u30C0\u30E1.|\u3066|\u3067 \u306F \u3044\u3051\u308B =\u306A\u3044;\u3066|\u3067 \u306F \u3044\u3051\u308B =\u307E\u305B;\u3061\u3083 \u3044\u3051\u308B;\u3061\u3083 \u3060\u3081|\u30C0\u30E1;\u3066|\u3067 \u306F \u3060\u3081|\u30C0\u30E1|\u3053\u3053\u3067\u6CF3\u3044\u3067\u306F\u3044\u3051\u306A\u3044\u3002|No se debe nadar aqu\xED.
tai|5|\uFF5E\u305F\u3044|querer hacer\u2026|Expresa deseo propio. Se conjuga como adjetivo: \u305F\u304F\u306A\u3044, \u305F\u304B\u3063\u305F.|#\u52D5\u8A5E \u305F\u3044|\u6D77\u306B\u884C\u304D\u305F\u3044\u3002|Quiero ir al mar.
ga-hoshii|5|\uFF5E\u304C\u6B32\u3057\u3044|querer (algo)|Deseo de tener un objeto.|\u304C \u6B32\u3057\u3044|\u307B\u3057\u3044|\u65B0\u3057\u3044\u9774\u304C\u6B32\u3057\u3044\u3002|Quiero zapatos nuevos.
kara|5|\uFF5E\u304B\u3089|porque / as\xED que|La causa va antes de \u304B\u3089.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E \u304B\u3089&#\u52A9\u8A5E|\u5371\u306A\u3044\u304B\u3089\u3001\u6765\u306A\u3044\u3067\u3002|Es peligroso, as\xED que no vengas.
kara-made|5|\uFF5E\u304B\u3089\uFF5E\u307E\u3067|desde\u2026 hasta\u2026|Punto de inicio y final en tiempo o espacio.|/\u304B\u3089.{1,10}\u307E\u3067/|\u671D\u304B\u3089\u6669\u307E\u3067\u50CD\u304F\u3002|Trabajo de la ma\xF1ana a la noche.
kedo|5|\uFF5E\u3051\u3069 / \uFF5E\u304C|pero / aunque|Contraste. A menudo queda al final para suavizar.|\u3051\u3069;\u3051\u308C\u3069;\u3051\u308C\u3069\u3082;\u3051\u3069\u3082|\u9AD8\u3044\u3051\u3069\u3001\u8CB7\u3044\u305F\u3044\u3002|Es caro, pero quiero comprarlo.
ga-suki|5|\uFF5E\u304C\u597D\u304D|gustar|Lo que gusta lleva \u304C, no \u3092.|\u304C \u597D\u304D;\u304C \u5927\u597D\u304D|\u732B\u304C\u597D\u304D\u3067\u3059\u3002|Me gustan los gatos.
koto-ga-dekiru|5|\uFF5E\u3053\u3068\u304C\u3067\u304D\u308B|poder / saber hacer\u2026|Capacidad o posibilidad, algo m\xE1s formal que la forma potencial.|\u3053\u3068 \u304C \u3067\u304D\u308B;\u3053\u3068 \u304C \u51FA\u6765\u308B|\u6CF3\u3050\u3053\u3068\u304C\u3067\u304D\u308B\u3002|Puedo nadar.
ta-koto-ga-aru|5|\uFF5E\u305F\u3053\u3068\u304C\u3042\u308B|haber hecho\u2026 alguna vez|Experiencia pasada.|=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F \u3042\u308B;=\u305F|=\u3060 \u3053\u3068 \u304C|\u3082|\u306F =\u306A\u3044|\u65E5\u672C\u306B\u884C\u3063\u305F\u3053\u3068\u304C\u3042\u308B\u3002|He estado en Jap\xF3n.
mae-ni|5|\uFF5E\u524D\u306B|antes de\u2026|Verbo en forma diccionario + \u524D\u306B.|#\u52D5\u8A5E \u524D \u306B;\u306E \u524D \u306B|\u5BDD\u308B\u524D\u306B\u6B6F\u3092\u78E8\u304F\u3002|Me lavo los dientes antes de dormir.
ta-ato|5|\uFF5E\u305F\u5F8C\u3067|despu\xE9s de\u2026|Verbo en pasado + \u5F8C.|=\u305F|=\u3060 \u5F8C;\u306E \u5F8C \u3067|\u306B|\u98DF\u3079\u305F\u5F8C\u3067\u3001\u52C9\u5F37\u3059\u308B\u3002|Estudio despu\xE9s de comer.
yori|5|\uFF5E\u3088\u308A|m\xE1s que\u2026|Comparaci\xF3n: A \u306F B \u3088\u308A\uFF5E.|\u3088\u308A&#\u52A9\u8A5E|\u5F1F\u306F\u79C1\u3088\u308A\u80CC\u304C\u9AD8\u3044\u3002|Mi hermano menor es m\xE1s alto que yo.
hou-ga-ii|5|\uFF5E\u307B\u3046\u304C\u3044\u3044|es mejor\u2026|Consejo. Con pasado: \u305F\u307B\u3046\u304C\u3044\u3044.|\u307B\u3046|\u65B9 \u304C \u3044\u3044|\u3088\u3044|\u826F\u3044|\u65E9\u304F\u5BDD\u305F\u307B\u3046\u304C\u3044\u3044\u3002|Es mejor que te acuestes temprano.
deshou|5|\uFF5E\u3067\u3057\u3087\u3046 / \uFF5E\u3060\u308D\u3046|probablemente / \xBFverdad?|Suposici\xF3n. \u3060\u308D\u3046 es informal.|=\u3067\u3057\u3087 =\u3046;=\u3060\u308D =\u3046;=\u3067\u3057\u3087 $|\u660E\u65E5\u306F\u96E8\u3067\u3057\u3087\u3046\u3002|Ma\xF1ana probablemente llueva.
no-q|5|\uFF5E\u306E\uFF1F / \uFF5E\u3093\u3067\u3059\u304B|\xBFes que\u2026?|Pide o da una explicaci\xF3n.|=\u3093|\u306E \u3067\u3059;=\u3093|\u306E \u3060|\u3069\u3046\u3057\u3066\u6CE3\u3044\u3066\u3044\u308B\u3093\u3067\u3059\u304B\u3002|\xBFPor qu\xE9 est\xE1s llorando?
ka-q|5|\uFF5E\u304B|\xBF\u2026?|Convierte la frase en pregunta.|=\u304B $|\u3053\u308C\u306F\u4F55\u3067\u3059\u304B\u3002|\xBFQu\xE9 es esto?
ne|5|\uFF5E\u306D|\xBFverdad?, \xBFno?|Busca que el otro est\xE9 de acuerdo.|=\u306D&#\u52A9\u8A5E $|\u3044\u3044\u5929\u6C17\u3067\u3059\u306D\u3002|Hace buen tiempo, \xBFno?
yo|5|\uFF5E\u3088|(\xE9nfasis) te lo digo|Da informaci\xF3n nueva o insiste.|=\u3088&#\u52A9\u8A5E $|\u5927\u4E08\u592B\u3067\u3059\u3088\u3002|Est\xE1 bien, tranquilo.
ni-iku|5|\uFF5E\u306B\u884C\u304F / \uFF5E\u306B\u6765\u308B|ir / venir a hacer\u2026|Prop\xF3sito del movimiento: ra\xEDz del verbo + \u306B.|#\u52D5\u8A5E&@\u9023\u7528 \u306B \u884C\u304F|\u6765\u308B|\u6620\u753B\u3092\u898B\u306B\u884C\u304F\u3002|Voy a ver una pel\xEDcula.
naru|5|\uFF5E\u306B\u306A\u308B / \uFF5E\u304F\u306A\u308B|volverse, llegar a ser|Cambio de estado.|\u306B \u306A\u308B;#\u5F62\u5BB9\u8A5E&@\u9023\u7528 \u306A\u308B|\u6625\u306B\u306A\u308B\u3068\u6696\u304B\u304F\u306A\u308B\u3002|Cuando llega la primavera, hace m\xE1s calor.
sugiru|4|\uFF5E\u3059\u304E\u308B|demasiado\u2026|Exceso. Se une a la ra\xEDz del verbo o adjetivo.|\u3059\u304E\u308B;\u904E\u304E\u308B&#\u52D5\u8A5E&@\u9023\u7528|\u98DF\u3079\u3059\u304E\u305F\u3002|Com\xED demasiado.
nagara|4|\uFF5E\u306A\u304C\u3089|mientras\u2026|Dos acciones simult\xE1neas de la misma persona.|#\u52D5\u8A5E \u306A\u304C\u3089|\u97F3\u697D\u3092\u805E\u304D\u306A\u304C\u3089\u6B69\u304F\u3002|Camino mientras escucho m\xFAsica.
tsumori|4|\uFF5E\u3064\u3082\u308A|tener la intenci\xF3n de\u2026|Plan o intenci\xF3n personal.|\u3064\u3082\u308A|\u660E\u65E5\u51FA\u304B\u3051\u308B\u3064\u3082\u308A\u3060\u3002|Ma\xF1ana tengo la intenci\xF3n de salir.
you-to-omou|4|\uFF5E\u3088\u3046\u3068\u601D\u3046|pienso hacer\u2026|Forma volitiva + \u3068\u601D\u3046.|\u3046 \u3068 \u601D\u3046|\u65E5\u672C\u3078\u884C\u3053\u3046\u3068\u601D\u3046\u3002|Pienso ir a Jap\xF3n.
volitional|4|\uFF5E\u3088\u3046 / \uFF5E\u304A\u3046|hagamos\u2026 / voy a\u2026|Forma volitiva informal: \u884C\u304F \u2192 \u884C\u3053\u3046.|#\u52D5\u8A5E&@\u672A\u7136\u30A6 =\u3046;#\u52D5\u8A5E =\u3088\u3046&#\u52A9\u52D5\u8A5E|\u3055\u3042\u3001\u884C\u3053\u3046\uFF01|\xA1Bueno, vamos!
potential|4|\uFF5E\u3089\u308C\u308B / \uFF5E\u3048\u308B|poder hacer\u2026 / ser hecho|Con verbos en -eru/-iru, \u3089\u308C\u308B puede ser potencial o pasiva.|#\u52D5\u8A5E \u3089\u308C\u308B|\u3053\u306E\u9B5A\u306F\u98DF\u3079\u3089\u308C\u308B\u3002|Este pescado se puede comer.
passive|4|\uFF5E\u308C\u308B (pasiva)|ser \u2026-ado / me hicieron\u2026|Voz pasiva. A veces indica que algo molest\xF3 al hablante.|#\u52D5\u8A5E \u308C\u308B&#\u52D5\u8A5E|\u5148\u751F\u306B\u53F1\u3089\u308C\u305F\u3002|El profesor me rega\xF1\xF3.
causative|4|\uFF5E\u305B\u308B / \uFF5E\u3055\u305B\u308B|hacer o dejar que alguien haga\u2026|Causativa: obligar o permitir.|#\u52D5\u8A5E \u305B\u308B;#\u52D5\u8A5E \u3055\u305B\u308B;\u3059\u308B&=\u3055 \u305B\u308B|\u5B50\u4F9B\u306B\u91CE\u83DC\u3092\u98DF\u3079\u3055\u305B\u308B\u3002|Hago que mi hijo coma verduras.
te-shimau|4|\uFF5E\u3066\u3057\u307E\u3046 / \uFF5E\u3061\u3083\u3046|hacer por completo / lamentablemente\u2026|Acci\xF3n terminada o con arrepentimiento. Contracciones: \u3061\u3083\u3046, \u3058\u3083\u3046.|\u3066|\u3067 \u3057\u307E\u3046;\u3061\u3083\u3046;\u3058\u3083\u3046;\u3061\u307E\u3046|\u5BBF\u984C\u3092\u5FD8\u308C\u3066\u3057\u307E\u3063\u305F\u3002|Se me olvid\xF3 la tarea.
te-miru|4|\uFF5E\u3066\u307F\u308B|probar a hacer\u2026|Hacer algo para ver qu\xE9 pasa.|\u3066|\u3067 \u307F\u308B|\u898B\u308B|\u3053\u306E\u670D\u3092\u7740\u3066\u307F\u308B\u3002|Voy a probarme esta ropa.
te-oku|4|\uFF5E\u3066\u304A\u304F / \uFF5E\u3068\u304F|dejar hecho\u2026|Preparar algo de antemano o dejarlo as\xED.|\u3066|\u3067 \u304A\u304F;\u3068\u304F&#\u52D5\u8A5E|\u6C34\u3092\u8CB7\u3063\u3066\u304A\u304F\u3002|Dejo comprada el agua.
te-kureru|4|\uFF5E\u3066\u304F\u308C\u308B|hacer algo por m\xED|Alguien me hace un favor.|\u3066|\u3067 \u304F\u308C\u308B;\u3066|\u3067 \u304F\u308C $|\u53CB\u9054\u304C\u52A9\u3051\u3066\u304F\u308C\u305F\u3002|Un amigo me ayud\xF3.
te-ageru|4|\uFF5E\u3066\u3042\u3052\u308B / \uFF5E\u3066\u3084\u308B|hacer algo por alguien|Yo hago un favor. \uFF5E\u3066\u3084\u308B es brusco y muy usado en anime.|\u3066|\u3067 \u3042\u3052\u308B;\u3066|\u3067 \u3084\u308B|\u6559\u3048\u3066\u3042\u3052\u308B\u3002|Te lo ense\xF1o.
te-morau|4|\uFF5E\u3066\u3082\u3089\u3046|conseguir que alguien haga\u2026|Recibir un favor.|\u3066|\u3067 \u3082\u3089\u3046;\u3066|\u3067 \u3044\u305F\u3060\u304F|\u5148\u751F\u306B\u898B\u3066\u3082\u3089\u3046\u3002|Le pido al profesor que lo vea.
te-kuru|4|\uFF5E\u3066\u304F\u308B / \uFF5E\u3066\u3044\u304F|empezar a\u2026 / ir \u2026-ando|Cambio o movimiento hacia el hablante (\u304F\u308B) o alej\xE1ndose (\u3044\u304F).|\u3066|\u3067 \u304F\u308B|\u6765\u308B;\u3066|\u3067 \u3044\u304F|\u884C\u304F|\u5BD2\u304F\u306A\u3063\u3066\u304D\u305F\u3002|Est\xE1 empezando a hacer fr\xEDo.
te-ta|4|\uFF5E\u3066\u3044\u305F|estaba haciendo\u2026|Pasado de \uFF5E\u3066\u3044\u308B.|\u3066|\u3067 =\u3044 =\u305F;=\u3066|=\u3067 \u305F&=\u305F|\u5F7C\u3092\u5F85\u3063\u3066\u3044\u305F\u3002|Lo estaba esperando.
nakereba|4|\uFF5E\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044|tener que\u2026|Obligaci\xF3n. Tambi\xE9n \uFF5E\u306A\u304D\u3083 y \uFF5E\u306A\u304F\u3061\u3083 al hablar.|=\u306A\u3051\u308C \u3070;\u306A\u304D\u3083;=\u306A\u304F \u3061\u3083;/\u306A\u304F\u3066\u306F(\u3044\u3051|\u306A\u3089)/|\u3082\u3046\u5E30\u3089\u306A\u3051\u308C\u3070\u306A\u3089\u306A\u3044\u3002|Ya tengo que irme a casa.
nakutemoii|4|\uFF5E\u306A\u304F\u3066\u3082\u3044\u3044|no hace falta\u2026|Ausencia de obligaci\xF3n.|=\u306A\u304F \u3066 \u3082 \u3044\u3044|\u6025\u304C\u306A\u304F\u3066\u3082\u3044\u3044\u3002|No hace falta que te apures.
tara|4|\uFF5E\u305F\u3089|si\u2026 / cuando\u2026|Condici\xF3n o momento en que algo se cumple.|=\u305F\u3089;=\u3060\u3089|\u96E8\u304C\u964D\u3063\u305F\u3089\u3001\u884C\u304B\u306A\u3044\u3002|Si llueve, no voy.
ba|4|\uFF5E\u3070|si\u2026 (condici\xF3n)|Condici\xF3n general: \u884C\u304F \u2192 \u884C\u3051\u3070.|#\u52D5\u8A5E&@\u4EEE\u5B9A \u3070;#\u5F62\u5BB9\u8A5E&@\u4EEE\u5B9A \u3070;=\u306A\u3089 =\u3070|\u6025\u3052\u3070\u9593\u306B\u5408\u3046\u3002|Si te apuras, llegas a tiempo.
nara|4|\uFF5E\u306A\u3089|si es el caso de\u2026|Retoma lo dicho y aconseja u opina.|#\u540D\u8A5E =\u306A\u3089;#\u52D5\u8A5E&@\u57FA\u672C =\u306A\u3089|\u541B\u306A\u3089\u3001\u3067\u304D\u308B\u3002|Si eres t\xFA, puedes.
to-cond|4|\uFF5E\u3068|cuando\u2026 / si\u2026 (siempre)|Resultado autom\xE1tico o habitual.|#\u52D5\u8A5E&@\u57FA\u672C \u3068&#\u63A5\u7D9A\u52A9\u8A5E|\u30DC\u30BF\u30F3\u3092\u62BC\u3059\u3068\u3001\u958B\u304F\u3002|Si presionas el bot\xF3n, se abre.
noni|4|\uFF5E\u306E\u306B|aunque\u2026 / a pesar de que\u2026|Contraste con sorpresa o frustraci\xF3n.|\u306E\u306B|\u7D04\u675F\u3057\u305F\u306E\u306B\u3001\u6765\u306A\u304B\u3063\u305F\u3002|Aunque lo prometi\xF3, no vino.
node|4|\uFF5E\u306E\u3067|porque\u2026 / como\u2026|Causa expresada con suavidad.|\u306E\u3067|\u71B1\u304C\u3042\u308B\u306E\u3067\u3001\u4F11\u307F\u307E\u3059\u3002|Como tengo fiebre, descansar\xE9.
kamo|4|\uFF5E\u304B\u3082\u3057\u308C\u306A\u3044|puede que\u2026 / quiz\xE1s\u2026|Posibilidad. Al hablar se acorta a \uFF5E\u304B\u3082.|\u304B\u3082|\u5F7C\u306F\u6765\u306A\u3044\u304B\u3082\u3057\u308C\u306A\u3044\u3002|Puede que \xE9l no venga.
hazu|4|\uFF5E\u306F\u305A|deber\xEDa\u2026 / se supone que\u2026|Expectativa basada en razones.|\u306F\u305A|\u3082\u3046\u7740\u3044\u305F\u306F\u305A\u3060\u3002|Ya deber\xEDa haber llegado.
sou-look|4|\uFF5E\u305D\u3046|parece que\u2026 (a simple vista)|Impresi\xF3n visual: ra\xEDz + \u305D\u3046.|#\u52D5\u8A5E&@\u9023\u7528 =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u30AC\u30EB =\u305D\u3046|\u3053\u306E\u30B1\u30FC\u30AD\u306F\u7F8E\u5473\u3057\u305D\u3046\u3002|Este pastel se ve rico.
sou-hear|4|\uFF5E\u305D\u3046\u3060|dicen que\u2026|Informaci\xF3n o\xEDda: forma simple + \u305D\u3046\u3060.|#\u52D5\u8A5E&@\u57FA\u672C =\u305D\u3046;=\u305F =\u305D\u3046;#\u5F62\u5BB9\u8A5E&@\u57FA\u672C =\u305D\u3046|\u660E\u65E5\u306F\u96EA\u304C\u964D\u308B\u305D\u3046\u3060\u3002|Dicen que ma\xF1ana nieva.
you-da|4|\uFF5E\u3088\u3046\u3060 / \uFF5E\u307F\u305F\u3044|parece que\u2026 / como\u2026|Suposici\xF3n o comparaci\xF3n. \u307F\u305F\u3044 es m\xE1s informal.|/(?<![\u304C\u3092])\u307F\u305F\u3044/;\u3088\u3046&#\u540D\u8A5E \u3060|\u3067\u3059|\u306B|\u306A|\u5922\u307F\u305F\u3044\u3060\u3002|Es como un sue\xF1o.
rashii|4|\uFF5E\u3089\u3057\u3044|al parecer\u2026 / t\xEDpico de\u2026|Informaci\xF3n indirecta o cualidad t\xEDpica.|\u3089\u3057\u3044|\u5F7C\u306F\u75C5\u6C17\u3089\u3057\u3044\u3002|Al parecer est\xE1 enfermo.
you-ni-naru|4|\uFF5E\u3088\u3046\u306B\u306A\u308B|llegar a poder\u2026 / empezar a\u2026|Cambio gradual de capacidad o h\xE1bito.|\u3088\u3046 \u306B \u306A\u308B|\u6F22\u5B57\u304C\u8AAD\u3081\u308B\u3088\u3046\u306B\u306A\u3063\u305F\u3002|Llegu\xE9 a poder leer kanji.
you-ni-suru|4|\uFF5E\u3088\u3046\u306B\u3059\u308B|procurar\u2026|Esfuerzo por mantener un h\xE1bito.|\u3088\u3046 \u306B \u3059\u308B|\u65E9\u304F\u8D77\u304D\u308B\u3088\u3046\u306B\u3059\u308B\u3002|Procuro levantarme temprano.
tame-ni|4|\uFF5E\u305F\u3081\u306B|para\u2026 / por\u2026|Objetivo o beneficiario.|\u305F\u3081 \u306B|\u5BB6\u65CF\u306E\u305F\u3081\u306B\u50CD\u304F\u3002|Trabajo por mi familia.
nasai|4|\uFF5E\u306A\u3055\u3044|haz\u2026 (orden suave)|Orden de padres o profesores.|#\u52D5\u8A5E \u306A\u3055\u3044|\u306A\u3055\u308B|\u65E9\u304F\u5BDD\u306A\u3055\u3044\u3002|Acu\xE9state ya.
imperative|4|Imperativo (\uFF5E\u308D / \uFF5E\u3048)|\xA1haz\u2026!|Orden directa y fuerte. Muy com\xFAn en peleas de anime.|#\u52D5\u8A5E&@\u547D\u4EE4|\u65E9\u304F\u9003\u3052\u308D\uFF01|\xA1Huye r\xE1pido!
na-prohib|4|\uFF5E\u306A (prohibici\xF3n)|\xA1no hagas\u2026!|Forma diccionario + \u306A: prohibici\xF3n brusca.|#\u52D5\u8A5E&@\u57FA\u672C =\u306A $|\u3053\u3053\u306B\u6765\u308B\u306A\uFF01|\xA1No vengas aqu\xED!
to-iu|4|\uFF5E\u3068\u3044\u3046|llamado\u2026 / que dice\u2026|Da nombre o contenido.|\u3068 \u3044\u3046|\u8A00\u3046;\u3068\u3044\u3046|\u7530\u4E2D\u3068\u3044\u3046\u4EBA\u3002|Una persona llamada Tanaka.
to-omou|4|\uFF5E\u3068\u601D\u3046|creo que\u2026|Opini\xF3n propia.|\u3068 \u601D\u3046|\u305D\u308C\u306F\u6B63\u3057\u3044\u3068\u601D\u3046\u3002|Creo que eso es correcto.
shi|4|\uFF5E\u3057|y adem\xE1s\u2026|Enumera razones o caracter\xEDsticas.|=\u3057&#\u52A9\u8A5E|\u5B89\u3044\u3057\u3001\u7F8E\u5473\u3057\u3044\u3057\u3001\u6700\u9AD8\u3060\u3002|Es barato, rico, es lo mejor.
kadouka|4|\uFF5E\u304B\u3069\u3046\u304B|si\u2026 o no|Pregunta indirecta.|/\u304B\u3069\u3046\u304B/|\u884C\u304F\u304B\u3069\u3046\u304B\u5206\u304B\u3089\u306A\u3044\u3002|No s\xE9 si ir o no.
yasui|4|\uFF5E\u3084\u3059\u3044 / \uFF5E\u306B\u304F\u3044|f\xE1cil / dif\xEDcil de\u2026|Se une a la ra\xEDz del verbo.|#\u52D5\u8A5E&@\u9023\u7528 \u3084\u3059\u3044|\u306B\u304F\u3044|\u3065\u3089\u3044|\u3053\u306E\u672C\u306F\u8AAD\u307F\u3084\u3059\u3044\u3002|Este libro es f\xE1cil de leer.
hajimeru|4|\uFF5E\u59CB\u3081\u308B / \uFF5E\u51FA\u3059|empezar a\u2026|Inicio de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u59CB\u3081\u308B|\u51FA\u3059|\u306F\u3058\u3081\u308B|\u3060\u3059|\u96E8\u304C\u964D\u308A\u59CB\u3081\u305F\u3002|Empez\xF3 a llover.
owaru|4|\uFF5E\u7D42\u308F\u308B|terminar de\u2026|Fin de una acci\xF3n.|#\u52D5\u8A5E&@\u9023\u7528 \u7D42\u308F\u308B|\u304A\u308F\u308B|\u672C\u3092\u8AAD\u307F\u7D42\u308F\u3063\u305F\u3002|Termin\xE9 de leer el libro.
dake|4|\uFF5E\u3060\u3051|solo\u2026|L\xEDmite, en frases afirmativas.|\u3060\u3051|\u4E00\u3064\u3060\u3051\u304F\u3060\u3055\u3044\u3002|Deme solo uno.
shika|4|\uFF5E\u3057\u304B\uFF5E\u306A\u3044|nada m\xE1s que\u2026|Siempre con verbo negativo.|\u3057\u304B|\u767E\u5186\u3057\u304B\u306A\u3044\u3002|No tengo m\xE1s que cien yenes.
tokoro|4|\uFF5E\u3068\u3053\u308D|estar a punto de / justo ahora|Con diccionario: a punto de; con \u3066\u3044\u308B: en medio de; con \u305F: acabar de.|#\u52D5\u8A5E&@\u57FA\u672C \u3068\u3053\u308D \u3060|\u3067\u3059;=\u305F \u3068\u3053\u308D \u3060|\u3067\u3059|\u4ECA\u51FA\u304B\u3051\u308B\u3068\u3053\u308D\u3060\u3002|Estoy a punto de salir.
bakari|3|\uFF5E\u3070\u304B\u308A|reci\xE9n\u2026 / solo hacer\u2026|Con \u305F: acaba de ocurrir. Con \u3066\u3044\u308B: solo hace eso.|\u3070\u304B\u308A;\u3070\u3063\u304B\u308A|\u65E5\u672C\u306B\u6765\u305F\u3070\u304B\u308A\u3060\u3002|Acabo de llegar a Jap\xF3n.
te-hoshii|3|\uFF5E\u3066\u307B\u3057\u3044|quiero que (t\xFA)\u2026|Deseo de que otra persona haga algo.|\u3066|\u3067 \u307B\u3057\u3044|\u6B32\u3057\u3044|\u3082\u3046\u6CE3\u304B\u306A\u3044\u3067\u307B\u3057\u3044\u3002|Quiero que ya no llores.
koto-ni-suru|3|\uFF5E\u3053\u3068\u306B\u3059\u308B|decidir\u2026|Decisi\xF3n propia.|\u3053\u3068 \u306B \u3059\u308B|\u4F1A\u793E\u3092\u8F9E\u3081\u308B\u3053\u3068\u306B\u3057\u305F\u3002|Decid\xED dejar la empresa.
koto-ni-naru|3|\uFF5E\u3053\u3068\u306B\u306A\u308B|se decidi\xF3 que\u2026 / acaba siendo\u2026|Resultado que no depende solo del hablante.|\u3053\u3068 \u306B \u306A\u308B|\u6765\u6708\u5F15\u3063\u8D8A\u3059\u3053\u3068\u306B\u306A\u3063\u305F\u3002|Se decidi\xF3 que me mudo el pr\xF3ximo mes.
koto-da|3|\uFF5E\u3053\u3068\u306F\u306A\u3044|no hace falta\u2026|No hay necesidad de hacerlo.|#\u52D5\u8A5E&@\u57FA\u672C \u3053\u3068 \u306F =\u306A\u3044|\u5FC3\u914D\u3059\u308B\u3053\u3068\u306F\u306A\u3044\u3002|No hace falta preocuparse.
wake-ga-nai|3|\uFF5E\u308F\u3051\u304C\u306A\u3044|es imposible que\u2026|Negaci\xF3n fuerte de una posibilidad.|\u308F\u3051|\u8A33 \u304C|\u306F|\u3082 =\u306A\u3044;\u308F\u3051|\u8A33 =\u306A\u3044|\u8CA0\u3051\u308B\u308F\u3051\u304C\u306A\u3044\u3002|Es imposible que pierda.
wake-da|3|\uFF5E\u308F\u3051\u3060|con raz\xF3n\u2026 / es decir\u2026|Conclusi\xF3n l\xF3gica.|\u308F\u3051|\u8A33 \u3060|\u3067\u3059;\u308F\u3051 $|\u3060\u304B\u3089\u5BD2\u3044\u308F\u3051\u3060\u3002|Con raz\xF3n hace fr\xEDo.
ni-chigainai|3|\uFF5E\u306B\u9055\u3044\u306A\u3044|sin duda\u2026|Certeza por deducci\xF3n.|\u306B \u9055\u3044 =\u306A\u3044;\u306B \u3061\u304C\u3044 =\u306A\u3044;/\u306B(\u9055\u3044|\u3061\u304C\u3044)(\u306A\u3044|\u3042\u308A\u307E\u305B\u3093)/|\u5F7C\u304C\u72AF\u4EBA\u306B\u9055\u3044\u306A\u3044\u3002|Sin duda \xE9l es el culpable.
te-tamaranai|3|\uFF5E\u3066\u305F\u307E\u3089\u306A\u3044 / \uFF5E\u3066\u3057\u3087\u3046\u304C\u306A\u3044|much\xEDsimo / no aguantar de\u2026|Sensaci\xF3n muy intensa.|\u3066|\u3067 \u305F\u307E\u3089\u306A\u3044;/[\u3066\u3067]\u3057(\u3087\u3046|\u304B\u305F)\u304C?\u306A\u3044/|\u6691\u304F\u3066\u305F\u307E\u3089\u306A\u3044\u3002|No aguanto el calor.
toori|3|\uFF5E\u3068\u304A\u308A|tal como\u2026|De acuerdo con lo dicho o visto.|\u3068\u304A\u308A|\u901A\u308A|\u3069\u304A\u308A&#\u540D\u8A5E|\u79C1\u306E\u8A00\u3046\u3068\u304A\u308A\u306B\u3057\u3066\u3002|Haz tal como digo.
uchi-ni|3|\uFF5E\u3046\u3061\u306B|mientras\u2026 / antes de que\u2026|Aprovechar un estado antes de que cambie.|\u3046\u3061 \u306B|\u71B1\u3044\u3046\u3061\u306B\u98DF\u3079\u3066\u3002|C\xF3melo mientras est\xE1 caliente.
okage|3|\uFF5E\u304A\u304B\u3052\u3067|gracias a\u2026|Causa con buen resultado.|\u304A\u304B\u3052|\u304A\u852D|\u304A\u9670|\u541B\u306E\u304A\u304B\u3052\u3067\u52DD\u3063\u305F\u3002|Ganamos gracias a ti.
sei|3|\uFF5E\u305B\u3044\u3067|por culpa de\u2026|Causa con mal resultado.|\u305B\u3044 \u3067|\u3060|\u306B|\u4FFA\u306E\u305B\u3044\u3067\u8CA0\u3051\u305F\u3002|Perdimos por mi culpa.
ni-tsuite|3|\uFF5E\u306B\u3064\u3044\u3066|sobre\u2026, acerca de\u2026|Tema del que se habla.|\u306B\u3064\u3044\u3066;\u306B \u3064\u3044|\u3064\u304F \u3066|\u65E5\u672C\u306E\u6B74\u53F2\u306B\u3064\u3044\u3066\u8A71\u3059\u3002|Hablo sobre la historia de Jap\xF3n.
ni-yotte|3|\uFF5E\u306B\u3088\u3063\u3066|seg\xFAn\u2026 / por medio de\u2026|Medio, causa o variaci\xF3n.|\u306B\u3088\u3063\u3066;\u306B \u3088\u308B \u3066;\u306B\u3088\u308A;/\u306B\u3088(\u3063\u3066|\u308A|\u308C\u3070|\u308B\u3068)/|\u4EBA\u306B\u3088\u3063\u3066\u9055\u3046\u3002|Es distinto seg\xFAn la persona.
toshite|3|\uFF5E\u3068\u3057\u3066|como, en calidad de\u2026|Rol o funci\xF3n.|\u3068\u3057\u3066|\u53CB\u9054\u3068\u3057\u3066\u8A00\u3046\u3002|Te lo digo como amigo.
ni-totte|3|\uFF5E\u306B\u3068\u3063\u3066|para\u2026 (desde su punto de vista)|Valoraci\xF3n desde una persona.|\u306B\u3068\u3063\u3066;/\u306B\u3068\u3063\u3066/|\u79C1\u306B\u3068\u3063\u3066\u5927\u5207\u306A\u4EBA\u3002|Una persona importante para m\xED.
hodo|3|\uFF5E\u307B\u3069|tanto que\u2026 / tanto como\u2026|Grado o comparaci\xF3n.|\u307B\u3069|\u6B7B\u306C\u307B\u3069\u75B2\u308C\u305F\u3002|Estoy muerto de cansancio.
sae|3|\uFF5E\u3055\u3048|incluso\u2026 / con tal de que\u2026|Ejemplo extremo. Con \u3070: basta con.|\u3055\u3048|\u541B\u3055\u3048\u3044\u308C\u3070\u3044\u3044\u3002|Basta con que est\xE9s t\xFA.
kuse|3|\uFF5E\u304F\u305B\u306B|a pesar de que\u2026 (reproche)|Cr\xEDtica al comportamiento.|\u304F\u305B \u306B|\u77E5\u3063\u3066\u3044\u308B\u304F\u305B\u306B\u8A00\u308F\u306A\u3044\u3002|Lo sabe, y aun as\xED no lo dice.
teki|3|\uFF5E\u3063\u3051|\xBFera que\u2026?|El hablante intenta recordar.|\u3063\u3051|\u4ECA\u65E5\u306F\u4F55\u66DC\u65E5\u3060\u3063\u3051\u3002|\xBFQu\xE9 d\xEDa era hoy?
tte|3|\uFF5E\u3063\u3066|dicen que\u2026 / eso de\u2026|Cita o tema, informal.|=\u3063\u3066&#\u52A9\u8A5E|\u5F7C\u306F\u6765\u306A\u3044\u3063\u3066\u3002|Dice que no viene.
nante|3|\uFF5E\u306A\u3093\u3066|algo como\u2026 (sorpresa o desprecio)|Muestra emoci\xF3n ante lo dicho.|\u306A\u3093\u3066;=\u306A\u3093\u304B&#\u52A9\u8A5E|\u8CA0\u3051\u308B\u306A\u3093\u3066\u4FE1\u3058\u3089\u308C\u306A\u3044\u3002|No puedo creer que haya perdido.
mama|3|\uFF5E\u307E\u307E|tal como estaba\u2026|Un estado se mantiene sin cambios.|\u307E\u307E|\u96FB\u6C17\u3092\u3064\u3051\u305F\u307E\u307E\u5BDD\u305F\u3002|Me dorm\xED con la luz encendida.
zu-ni|3|\uFF5E\u305A\u306B|sin hacer\u2026|Equivale a \uFF5E\u306A\u3044\u3067, m\xE1s formal.|#\u52D5\u8A5E =\u305A \u306B;#\u52D5\u8A5E =\u305A|\u4F55\u3082\u8A00\u308F\u305A\u306B\u5E30\u3063\u305F\u3002|Se fue sin decir nada.
beki|3|\uFF5E\u3079\u304D|deber (moral)|Lo correcto seg\xFAn el hablante.|\u3079\u304D;=\u3079\u304D|\u7D04\u675F\u306F\u5B88\u308B\u3079\u304D\u3060\u3002|Las promesas deben cumplirse.
mono-ka|2|\uFF5E\u3082\u306E\u304B / \uFF5E\u3082\u3093\u304B|\xA1jam\xE1s\u2026!|Negaci\xF3n emocional fuerte.|\u3082\u306E|\u3082\u3093 =\u304B|\u8CA0\u3051\u308B\u3082\u306E\u304B\uFF01|\xA1Jam\xE1s perder\xE9!
mono|2|\uFF5E\u3082\u306E / \uFF5E\u3082\u3093|es que\u2026 (excusa)|Da una raz\xF3n con tono personal o infantil.|#\u52A9\u52D5\u8A5E|#\u5F62\u5BB9\u8A5E =\u3082\u3093|=\u3082\u306E $|\u3060\u3063\u3066\u3001\u6016\u3044\u3093\u3060\u3082\u3093\u3002|Es que me da miedo.
shikanai|2|\uFF5E\u3057\u304B\u306A\u3044|no queda m\xE1s que\u2026|\xDAnica opci\xF3n.|#\u52D5\u8A5E&@\u57FA\u672C \u3057\u304B =\u306A\u3044|\u3084\u308B\u3057\u304B\u306A\u3044\u3002|No queda m\xE1s que hacerlo.
kagiri|2|\uFF5E\u9650\u308A|mientras\u2026 / hasta donde\u2026|L\xEDmite o condici\xF3n.|\u9650\u308A|\u304B\u304E\u308A|\u751F\u304D\u3066\u3044\u308B\u9650\u308A\u3001\u8AE6\u3081\u306A\u3044\u3002|Mientras viva, no me rendir\xE9.
nuku|2|\uFF5E\u629C\u304F / \uFF5E\u304D\u308B|hacer hasta el final\u2026|Completar algo por completo.|#\u52D5\u8A5E&@\u9023\u7528 \u629C\u304F|\u5207\u308B|\u304D\u308B|\u6700\u5F8C\u307E\u3067\u6226\u3044\u629C\u304F\u3002|Luchar\xE9 hasta el final.
kakeru|2|\uFF5E\u304B\u3051\u308B|estar a medio\u2026|Acci\xF3n empezada o a punto de ocurrir.|/(\u6B7B\u306B|\u8A00\u3044|\u3084\u308A|\u98DF\u3079|\u98F2\u307F|\u8AAD\u307F|\u58CA\u308C|\u5FD8\u308C)\u304B\u3051(\u305F|\u3066|\u308B|\u306E)/|\u6B7B\u306B\u304B\u3051\u305F\u3002|Casi me muero.
eru|2|\uFF5E\u5F97\u308B / \uFF5E\u5F97\u306A\u3044|puede / no puede ocurrir|Posibilidad en estilo formal.|#\u52D5\u8A5E&@\u9023\u7528 \u5F97\u308B;/\u3042\u308A(\u5F97|\u3048)(\u308B|\u306A\u3044)/|\u305D\u3093\u306A\u3053\u3068\u306F\u3042\u308A\u5F97\u306A\u3044\u3002|Eso es imposible.
dokoroka|2|\uFF5E\u3069\u3053\u308D\u304B|lejos de\u2026 / ni siquiera\u2026|La realidad es lo opuesto o peor.|\u3069\u3053\u308D\u304B;\u3069\u3053\u308D|\u4F11\u3080\u3069\u3053\u308D\u304B\u3001\u5BDD\u308B\u6642\u9593\u3082\u306A\u3044\u3002|Lejos de descansar, ni tengo tiempo de dormir.
ni-kansuru|2|\uFF5E\u306B\u95A2\u3059\u308B|relacionado con\u2026|Versi\xF3n formal de \u306B\u3064\u3044\u3066.|\u306B\u95A2\u3059\u308B;\u306B\u95A2\u3057\u3066;/\u306B\u95A2(\u3059\u308B|\u3057\u3066)/|\u4E8B\u4EF6\u306B\u95A2\u3059\u308B\u60C5\u5831\u3002|Informaci\xF3n relacionada con el caso.
ippou|2|\uFF5E\u4E00\u65B9|por un lado\u2026 / cada vez m\xE1s\u2026|Contraste o tendencia.|\u4E00\u65B9|\u7269\u4FA1\u306F\u4E0A\u304C\u308B\u4E00\u65B9\u3060\u3002|Los precios no dejan de subir.
sue-ni|2|\uFF5E\u672B\u306B|despu\xE9s de mucho\u2026|Resultado tras un proceso largo.|\u672B \u306B|\u60A9\u3093\u3060\u672B\u306B\u6C7A\u3081\u305F\u3002|Lo decid\xED despu\xE9s de pensarlo mucho.
ijou|2|\uFF5E\u4EE5\u4E0A\uFF08\u306F\uFF09|ya que\u2026|Como es un hecho, corresponde actuar.|#\u52D5\u8A5E|#\u52A9\u52D5\u8A5E \u4EE5\u4E0A|\u7D04\u675F\u3057\u305F\u4EE5\u4E0A\u3001\u5B88\u308B\u3002|Ya que lo promet\xED, lo cumplo.
zaru-o-enai|2|\uFF5E\u3056\u308B\u3092\u5F97\u306A\u3044|no tener m\xE1s remedio que\u2026|Obligaci\xF3n por las circunstancias.|/\u3056\u308B\u3092(\u5F97|\u3048)/|\u8A8D\u3081\u3056\u308B\u3092\u5F97\u306A\u3044\u3002|No tengo m\xE1s remedio que admitirlo.
mai|1|\uFF5E\u307E\u3044|no pienso\u2026 / seguramente no\u2026|Voluntad o suposici\xF3n negativa, literario.|=\u307E\u3044|\u4E8C\u5EA6\u3068\u884C\u304F\u307E\u3044\u3002|No pienso ir nunca m\xE1s.
ga-hayai-ka|1|\uFF5E\u304C\u65E9\u3044\u304B / \uFF5E\u3084\u5426\u3084|apenas\u2026 / en cuanto\u2026|Una acci\xF3n sigue de inmediato a otra.|/\u304C\u65E9\u3044\u304B|\u3084\u5426\u3084|\u3084\u3044\u306A\u3084/|\u5F7C\u306F\u5E30\u308B\u3084\u5426\u3084\u5BDD\u305F\u3002|En cuanto lleg\xF3, se durmi\xF3.
nagara-mo|1|\uFF5E\u306A\u304C\u3089\u3082|aunque\u2026|Contraste, literario.|\u306A\u304C\u3089 \u3082|\u72ED\u3044\u306A\u304C\u3089\u3082\u697D\u3057\u3044\u5BB6\u3002|Una casa peque\xF1a, pero alegre.
nakushite|1|\uFF5E\u306A\u304F\u3057\u3066|sin\u2026|Sin A no es posible B.|/\u306A\u304F\u3057\u3066/|\u52AA\u529B\u306A\u304F\u3057\u3066\u6210\u529F\u306F\u306A\u3044\u3002|Sin esfuerzo no hay \xE9xito.
taru-mono|1|\uFF5E\u305F\u308B\u8005|alguien que se precie de ser\u2026|Posici\xF3n que exige cierta conducta.|/\u305F\u308B(\u8005|\u3082\u306E)/|\u9A0E\u58EB\u305F\u308B\u8005\u3001\u9003\u3052\u3066\u306F\u306A\u3089\u306C\u3002|Un caballero no debe huir.
gotoki|1|\uFF5E\u3054\u3068\u304D / \uFF5E\u3054\u3068\u304F|como\u2026 / alguien como\u2026|Comparaci\xF3n literaria. Despectivo sobre personas.|\u3054\u3068\u304D|\u5982\u304D|\u3054\u3068\u304F|\u5982\u304F|\u3054\u3068\u3057|\u8CB4\u69D8\u3054\u3068\u304D\u306B\u8CA0\u3051\u306A\u3044\u3002|No perder\xE9 contra alguien como t\xFA.
nu|1|\uFF5E\u306C|no\u2026 (arcaico)|Negaci\xF3n antigua. La usan samur\xE1is y villanos.|#\u52D5\u8A5E =\u306C|\u8A31\u3055\u306C\uFF01|\xA1No lo perdonar\xE9!
kiwamarinai|1|\uFF5E\u6975\u307E\u308A\u306A\u3044|extremadamente\u2026|Grado m\xE1ximo, en general negativo.|/(\u6975|\u304D\u308F)\u307E\u308A\u306A\u3044/|\u5931\u793C\u6975\u307E\u308A\u306A\u3044\u3002|Es extremadamente grosero.
tokoro-de|1|\uFF5E\u305F\u3068\u3053\u308D\u3067|aunque\u2026, no sirve|Hacerlo no cambiar\xEDa el resultado.|=\u305F|=\u3060 \u3068\u3053\u308D \u3067|\u3068\u3053\u308D\u3067|\u4ECA\u66F4\u8B1D\u3063\u305F\u3068\u3053\u308D\u3067\u9045\u3044\u3002|Aunque te disculpes ahora, es tarde.
de-are|1|\uFF5E\u3067\u3042\u308C|sea\u2026 lo que sea|Concesi\xF3n formal.|=\u3067 =\u3042\u308C|\u8AB0\u3067\u3042\u308C\u3001\u8A31\u3055\u306A\u3044\u3002|Sea quien sea, no lo perdonar\xE9.
`;
var GRAMMAR = RAW.trim().split("\n").map((line) => {
  const f = line.split("|");
  const [id, level, form, meaning, note] = f;
  const es = f.pop(), ja = f.pop();
  const pat = f.slice(5).join("|");
  return { id, level: +level, form, meaning, note, ja, es, alts: splitAlts(pat) };
});
function splitAlts(p) {
  return p.split(/;(?![^/]*\/(?:;|$))/).map((a) => a.startsWith("/") ? new RegExp(a.slice(1, -1)) : a.trim().split(" ").map((el) => el.split("|").map((x) => x.split("&"))));
}

// src/lib/jp.js
var R = {};
"\u3042a \u3044i \u3046u \u3048e \u304Ao \u304Bka \u304Dki \u304Fku \u3051ke \u3053ko \u3055sa \u3057shi \u3059su \u305Bse \u305Dso \u305Fta \u3061chi \u3064tsu \u3066te \u3068to \u306Ana \u306Bni \u306Cnu \u306Dne \u306Eno \u306Fha \u3072hi \u3075fu \u3078he \u307Bho \u307Ema \u307Fmi \u3080mu \u3081me \u3082mo \u3084ya \u3086yu \u3088yo \u3089ra \u308Ari \u308Bru \u308Cre \u308Dro \u308Fwa \u3092o \u3093n \u304Cga \u304Egi \u3050gu \u3052ge \u3054go \u3056za \u3058ji \u305Azu \u305Cze \u305Ezo \u3060da \u3062ji \u3065zu \u3067de \u3069do \u3070ba \u3073bi \u3076bu \u3079be \u307Cbo \u3071pa \u3074pi \u3077pu \u307Ape \u307Dpo \u3094vu \u3041a \u3043i \u3045u \u3047e \u3049o \u3083ya \u3085yu \u3087yo".split(" ").forEach((x) => {
  R[x[0]] = x.slice(1);
});

// src/lib/ui.js
var BROWSER = globalThis.navigator?.brave ? "Brave" : /OPR\//.test(navigator.userAgent) ? "Opera" : /Edg\//.test(navigator.userAgent) ? "Edge" : /Vivaldi/.test(navigator.userAgent) ? "Vivaldi" : "Chrome";
var PAGES = { Brave: "brave", Opera: "opera", Edge: "edge", Vivaldi: "vivaldi", Chrome: "chrome" }[BROWSER];
var G = new Map(GRAMMAR.map((g) => [g.id, g]));
async function call(op, m = {}) {
  let r;
  try {
    r = await chrome.runtime.sendMessage({ to: "bg", op, ...m });
  } catch (e) {
    throw new Error(/context invalidated/i.test(e.message) ? "La extensi\xF3n se actualiz\xF3. Recarga la p\xE1gina." : e.message);
  }
  if (!r) throw new Error("Sin respuesta de la extensi\xF3n");
  if (r.err) throw new Error(r.err);
  return r.ok;
}
var DEFAULTS = { enabled: true, autoUpdate: true, on: true, mode: "replace", showEs: true, furigana: true, romaji: false, colors: true, size: 100, sizeEs: 100, pos: 8, bg: 45, autoSigns: false, posTop: 78, theme: "dark", liveSigns: true, autoListen: true, bgRate: "1", jimakuKey: "", hoverPause: true, model: "onnx-community/whisper-small" };
var getSettings = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get("settings")).settings });
var setSettings = async (p) => {
  const s = { ...await getSettings(), ...p };
  await chrome.storage.local.set({ settings: s });
  return s;
};
var isDark = (s) => s.theme === "dark" || s.theme === "auto" && matchMedia("(prefers-color-scheme:dark)").matches;
var MODELS = [["onnx-community/whisper-base", "R\xE1pido (base)"], ["onnx-community/whisper-small", "Equilibrado (small)"], ["onnx-community/whisper-large-v3-turbo", "Preciso (large v3 turbo, pide buena GPU)"]];
var GROUPS = [
  ["Apariencia", [
    ["theme", "Tema de Kotoba", [["dark", "Oscuro"], ["light", "Claro"], ["auto", "Igual que el sistema"]]],
    ["size", "Tama\xF1o del japon\xE9s", [50, 250, 5, "%"]],
    ["sizeEs", "Tama\xF1o del espa\xF1ol", [50, 250, 5, "%"]],
    ["pos", "Altura en pantalla", [0, 88, 1, "%"], "Tambi\xE9n puedes arrastrar los subt\xEDtulos."],
    ["bg", "Fondo oscuro detr\xE1s del texto", [0, 100, 5, "%"]]
  ]],
  ["Subt\xEDtulos", [
    ["mode", "D\xF3nde va el japon\xE9s", [["replace", "Japon\xE9s arriba, espa\xF1ol abajo"], ["above", "Encima del subt\xEDtulo del sitio"]], "La primera opci\xF3n oculta sola la traducci\xF3n del sitio cuando el reproductor lo permite."],
    ["showEs", "Mostrar espa\xF1ol"],
    ["furigana", "Mostrar furigana"],
    ["romaji", "Mostrar romaji"],
    ["colors", "Subrayar por nivel JLPT"],
    ["hoverPause", "Pausar al pasar el mouse por una palabra"]
  ]],
  ["Audio y voz", [
    ["autoListen", "Escuchar el audio autom\xE1ticamente", void 0, "Si el video no trae subt\xEDtulos en japon\xE9s, lo transcribe solo: entero de antemano si el sitio lo permite, o mientras lo ves."],
    ["model", "Modelo de voz", MODELS, "Se descarga una vez y funciona en tu equipo."],
    ["bgRate", "Velocidad al transcribir sin mirar", [["1", "Normal (m\xE1s preciso)"], ["1.25", "1,25\xD7"], ["1.5", "1,5\xD7 (m\xE1s r\xE1pido, algo menos preciso)"]]]
  ]],
  ["Carteles", [
    ["liveSigns", "Traducir carteles en vivo", void 0, "Lee la imagen cada uno o dos segundos mientras se reproduce. Desact\xEDvalo si el video va lento."],
    ["autoSigns", "Leer carteles al pausar"]
  ]],
  ["Actualizaciones", [
    ["autoUpdate", "Actualizar autom\xE1ticamente desde GitHub", void 0, "Solo si ya elegiste la carpeta de Kotoba con permiso permanente. Se actualiza cuando no est\xE1s escuchando nada."]
  ]],
  ["Jimaku", [
    ["jimakuKey", "Clave de Jimaku", "text", "Opcional. Crea una cuenta gratis en jimaku.cc y copia tu clave de API: los cap\xEDtulos de anime traen el japon\xE9s completo desde el inicio, tambi\xE9n en Crunchyroll."]
  ]]
];
var control = (s, [k, label, kind, help]) => h`<label class="${kind === "text" || kind && typeof kind[0][0] === "string" ? "wide" : ""}"><span>${label}</span>${kind === "text" ? h`<input type="text" data-k="${k}" value="${s[k]}" autocomplete="off" spellcheck="false">` : !kind ? h`<input type="checkbox" data-k="${k}" ${raw(s[k] ? "checked" : "")}>` : typeof kind[0] === "number" ? h`<output>${s[k]}${kind[3]}</output><input type="range" data-k="${k}" min="${kind[0]}" max="${kind[1]}" step="${kind[2]}" value="${s[k]}">` : h`<select data-k="${k}">${kind.map(([v, t]) => h`<option value="${v}" ${raw(s[k] === v ? "selected" : "")}>${t}</option>`)}</select>`}${help ? h`<small>${help}</small>` : ""}</label>`;
async function settingsPanel(root, only) {
  const s = await getSettings();
  root.innerHTML = h`${GROUPS.filter(([g]) => !only || g === only).map(([g, items]) => h`<section class="set">${only ? "" : h`<h5 class="grp">${g}</h5>`}${items.map((c) => control(s, c))}</section>`)}`;
  root.oninput = (e) => {
    const el = e.target, k = el.dataset.k;
    if (!k) return;
    const v = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value;
    if (el.type === "range") el.previousElementSibling.textContent = v + "%";
    setSettings({ [k]: v });
  };
}
var KEYS = [
  ["Alt + J", "Mostrar u ocultar los subt\xEDtulos"],
  ["Alt + C", "Leer los carteles de la pantalla"],
  ["Alt + A", "Escuchar el audio en japon\xE9s"],
  ["Alt + R", "Modo lectura en p\xE1ginas web: clic en palabras"],
  ["Alt + clic", "Consultar una palabra en cualquier p\xE1gina, tambi\xE9n dentro de un enlace"],
  ["Esc", "Cerrar el panel de Kotoba"]
];
var MOUSE = [
  ["Pasar el mouse por una palabra", "Ver su significado (el video se pausa; se puede apagar en los ajustes)"],
  ["Clic en una palabra", "Ficha completa: lectura, kanji, conjugaci\xF3n y sonido"],
  ["Clic en el fondo del subt\xEDtulo", "Desglose de la frase parte por parte"],
  ["Arrastrar el subt\xEDtulo", "Subirlo o bajarlo en la pantalla"],
  ["Seleccionar texto japon\xE9s", "Bot\xF3n \xABAnalizar selecci\xF3n\xBB"],
  ["Arrastrar un archivo .srt, .ass, .vtt o .lrc al video", "Cargar esos subt\xEDtulos o esa letra"],
  ["Bot\xF3n \u3042 sobre el video", "Panel con sincron\xEDa, carteles, Jimaku y ajustes"]
];
var shortcutsHelp = () => h`<div class="keys"><h3>Teclado</h3><table class="cj">${KEYS.map(([k, t]) => h`<tr><th scope="row"><kbd>${k}</kbd></th><td>${t}</td></tr>`)}</table>
  <p class="bd-ro">En Mac, Alt es la tecla ⌥ Option. Puedes cambiar los atajos en ${PAGES}://extensions/shortcuts.</p>
  <h3>Mouse</h3><table class="cj">${MOUSE.map(([k, t]) => h`<tr><th scope="row">${k}</th><td>${t}</td></tr>`)}</table></div>`;

// src/lib/update.js
var REPO = "minninaa/Kotoba-extension";
var RAW2 = `https://raw.githubusercontent.com/${REPO}/main/extension/manifest.json`;
var ZIP = `https://github.com/${REPO}/archive/refs/heads/main.zip`;
var cmp = (a, b) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0) ? -1 : 1;
  return 0;
};
async function latest() {
  const r = await fetch(RAW2 + "?t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error(`GitHub respondi\xF3 con error ${r.status}.`);
  return (await r.json()).version;
}

// src/popup.js
var $ = (s) => document.querySelector(s);
document.body.classList.toggle("dark", isDark(await getSettings()));
chrome.storage.onChanged.addListener((c) => {
  if (c.settings) document.body.classList.toggle("dark", isDark({ theme: "dark", ...c.settings.newValue }));
});
var [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
settingsPanel($("#set"));
var mine = chrome.runtime.getManifest().version;
var vt = $("#vtxt");
async function showVer(note) {
  const { upd } = await chrome.storage.local.get("upd"), fresh = upd?.latest && cmp(upd.latest, mine) > 0;
  vt.innerHTML = `Versi\xF3n <b>${mine}</b> \xB7 ${!upd?.latest ? "a\xFAn sin revisar" : fresh ? `<b style="color:var(--signal)">hay una nueva: ${upd.latest}</b>` : "actualizada"}${note ? `<br>${note}` : ""}`;
  $("#vgo").classList.toggle("main", !!fresh);
}
$("#vchk").onclick = async () => {
  vt.textContent = "Buscando en GitHub\u2026";
  try {
    const v = await latest();
    await chrome.storage.local.set({ upd: { latest: v, at: Date.now() } });
    showVer();
  } catch (e) {
    showVer("No se pudo revisar: " + e.message);
  }
};
$("#vgo").onclick = async () => {
  vt.textContent = "Actualizando desde GitHub\u2026";
  try {
    if (await call("autoUpdate") === "ok") return chrome.runtime.reload();
  } catch (e) {
    return showVer("No se pudo actualizar: " + e.message);
  }
  call("library", { hash: "#ayuda/act" });
  close();
};
showVer();
var pw = $("#power");
var S0 = await getSettings();
var showPower = (on2) => {
  pw.checked = on2;
  document.body.classList.toggle("off", !on2);
  $(".power span").textContent = on2 ? "Kotoba encendido" : "Kotoba apagado";
};
showPower(S0.enabled !== false);
pw.onchange = async () => {
  const s = await getSettings();
  await chrome.storage.local.set({ settings: { ...s, enabled: pw.checked } });
  showPower(pw.checked);
  if (!pw.checked) $("#s").textContent = "Kotoba est\xE1 apagado en todas las p\xE1ginas. Enci\xE9ndelo aqu\xED cuando quieras.";
};
$("#keys").innerHTML = shortcutsHelp();
$("#help").onclick = () => {
  const k = $("#keys");
  k.hidden = !k.hidden;
  $("#help").setAttribute("aria-expanded", !k.hidden);
};
var st = await chrome.tabs.sendMessage(tab.id, { op: "status" }).catch(() => null);
$("#t").textContent = st?.label || "Kotoba";
if ((await getSettings()).enabled === false) setTimeout(() => {
  $("#s").textContent = "Kotoba est\xE1 apagado en todas las p\xE1ginas. Enci\xE9ndelo aqu\xED cuando quieras.";
});
if (st?.prog) setTimeout(() => {
  $("#s").textContent = st.prog;
});
$("#s").textContent = st?.label ? st.src || "Sin texto en japon\xE9s todav\xEDa. Escucha el audio o carga un archivo desde el bot\xF3n \u3042 del reproductor." : "Abre un video o una canci\xF3n. Si la p\xE1gina ya estaba abierta al instalar, rec\xE1rgala. \xABLeer carteles\xBB sirve en cualquier p\xE1gina.";
document.querySelector("[data-a=read]").textContent = st?.read ? "Salir del modo lectura" : "Modo lectura: clic en palabras";
var site = await chrome.tabs.sendMessage(tab.id, { op: "site" }, { frameId: 0 }).catch(() => null);
var sb = $("#site");
if (site) {
  sb.hidden = false;
  sb.textContent = `${site.off ? "Activar" : "Desactivar"} Kotoba en ${site.host.replace(/^www\./, "")}`;
  if (site.off) {
    $("#s").textContent = "Kotoba est\xE1 desactivado en este sitio.";
    document.querySelectorAll(".a .btn:not(#site):not([data-a=lib])").forEach((b) => {
      b.disabled = true;
    });
  }
}
sb.onclick = async () => {
  const { off = [] } = await chrome.storage.local.get("off");
  await chrome.storage.local.set({ off: site.off ? off.filter((x) => x !== site.host) : [.../* @__PURE__ */ new Set([...off, site.host])] });
  if (site.off) chrome.tabs.reload(tab.id);
  close();
};
var on = !!st?.asr;
var lab = () => {
  $("[data-a=listen]").textContent = on ? "Dejar de escuchar" : "Escuchar el audio";
};
lab();
document.querySelectorAll(".a").forEach((x) => {
  x.onclick = (e) => act(e);
});
async function act(e) {
  const a = e.target.dataset.a;
  if (!a) return;
  try {
    if ((a === "listen" || a === "bgrun") && st?.black && !on) {
      await call("sysListen", { tabId: tab.id });
      return close();
    }
    if (a === "listen") {
      if (on) {
        await call("asrStop");
        chrome.tabs.sendMessage(tab.id, { op: "asr", state: "off" }).catch(() => {
        });
      } else await call("listen", { tabId: tab.id });
      on = !on;
      lab();
      if (on) close();
    } else if (a === "bgrun") {
      if (!st?.label) throw new Error("Abre primero un cap\xEDtulo con video en esta pesta\xF1a.");
      await call("bgrun", { tabId: tab.id });
      close();
    } else if (a === "lib") await call("library", { hash: st?.id ? "#ver/" + encodeURIComponent(st.id) : "" });
    else {
      await chrome.tabs.sendMessage(tab.id, { op: "command", cmd: a });
      if (["signs", "read", "region"].includes(a)) close();
    }
  } catch (x) {
    $("#s").textContent = /establish connection|Receiving end/.test(x.message) ? "Recarga esta p\xE1gina para que Kotoba pueda trabajar en ella." : x.message;
  }
}
