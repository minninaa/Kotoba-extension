// Cada punto: id | nivel | forma | significado | explicación | patrones (alternativas con ;) | ejemplo | traducción
// Patrón: elementos separados por espacio, uno por token de kuromoji.
//   x|y  = superficie o forma base;  =x = solo superficie;  #動詞 = categoría;  @連用 = conjugación;  & = ambas;  $ = fin de frase
//   /.../ = expresión regular sobre el texto completo
const RAW = `
desu|5|～です|es / soy / son (cortés)|Cópula cortés. Va después de un sustantivo o adjetivo.|#名詞 です;#形容詞 です|私は学生です。|Soy estudiante.
da|5|～だ|es / soy / son (informal)|Cópula informal. En femenino o lenguaje suave a menudo se omite.|#名詞 だ&=だ $;#名詞 だ&=だ #助詞|これは夢だ。|Esto es un sueño.
masu|5|～ます|presente o futuro cortés|Se une a la raíz del verbo para hablar con cortesía.|#動詞 =ます|毎日本を読みます。|Leo libros todos los días.
masen|5|～ません|negación cortés|Negativo de ～ます.|#動詞 =ませ =ん|お酒は飲みません。|No bebo alcohol.
mashita|5|～ました|pasado cortés|Pasado de ～ます.|#動詞 =まし =た|昨日映画を見ました。|Ayer vi una película.
mashou|5|～ましょう|hagamos… / vamos a…|Invitación o propuesta cortés.|=ましょ =う|一緒に行きましょう。|Vamos juntos.
masenka|5|～ませんか|¿no quieres…? (invitación)|Invitación cortés, más suave que ～ましょう.|=ませ =ん =か|お茶を飲みませんか。|¿No quieres tomar un té?
nai|5|～ない|negación informal|Convierte el verbo en negativo: 行く → 行かない.|#動詞 =ない|今日は学校に行かない。|Hoy no voy a la escuela.
janai|5|～じゃない / ではない|no es…|Negación de la cópula. En anime también se usa como «¿no es así?».|じゃ =ない;=で は =ない;=じゃあ =ない|彼は悪い人じゃない。|Él no es mala persona.
ta|5|～た|pasado informal|Pasado del verbo o adjetivo: 食べる → 食べた.|#動詞 た&=た;#動詞 =だ;#形容詞 =た|もう食べた。|Ya comí.
te-iru|5|～ている / ～てる|estar haciendo; estado resultante|Acción en curso (食べている, está comiendo) o resultado que continúa (結婚している, está casado). Al hablar se contrae en ～てる.|て|で いる;てる;でる&#動詞&@基本 $|今、本を読んでいる。|Ahora estoy leyendo un libro.
te-kudasai|5|～てください|por favor, haz…|Petición cortés.|て|で ください|くださる|ちょっと待ってください。|Espera un momento, por favor.
naide|5|～ないで|no hagas… / sin hacer…|Petición negativa. Con ください es más cortés.|=ない =で|心配しないで。|No te preocupes.
te-req|5|～て (al final)|haz… (petición informal)|La forma て al final de la frase pide algo de manera cercana.|#動詞 =て|=で $|早く来て。|Ven rápido.
te-seq|5|～て、～|y luego… / al…|Une acciones en orden o indica causa.|#動詞 =て|=で =、|家に帰って、寝ます。|Vuelvo a casa y duermo.
te-mo-ii|5|～てもいい|se puede… / ¿puedo…?|Permiso.|て|で も いい|良い|よい;て|で も よろしい|ここに座ってもいいですか。|¿Puedo sentarme aquí?
te-wa-ikenai|5|～てはいけない|no se debe… / está prohibido|Prohibición. También ～ちゃいけない y ～ちゃダメ.|て|で は いける =ない;て|で は いける =ませ;ちゃ いける;ちゃ だめ|ダメ;て|で は だめ|ダメ|ここで泳いではいけない。|No se debe nadar aquí.
tai|5|～たい|querer hacer…|Expresa deseo propio. Se conjuga como adjetivo: たくない, たかった.|#動詞 たい|海に行きたい。|Quiero ir al mar.
ga-hoshii|5|～が欲しい|querer (algo)|Deseo de tener un objeto.|が 欲しい|ほしい|新しい靴が欲しい。|Quiero zapatos nuevos.
kara|5|～から|porque / así que|La causa va antes de から.|#動詞|#助動詞|#形容詞 から&#助詞|危ないから、来ないで。|Es peligroso, así que no vengas.
kara-made|5|～から～まで|desde… hasta…|Punto de inicio y final en tiempo o espacio.|/から.{1,10}まで/|朝から晩まで働く。|Trabajo de la mañana a la noche.
kedo|5|～けど / ～が|pero / aunque|Contraste. A menudo queda al final para suavizar.|けど;けれど;けれども;けども|高いけど、買いたい。|Es caro, pero quiero comprarlo.
ga-suki|5|～が好き|gustar|Lo que gusta lleva が, no を.|が 好き;が 大好き|猫が好きです。|Me gustan los gatos.
koto-ga-dekiru|5|～ことができる|poder / saber hacer…|Capacidad o posibilidad, algo más formal que la forma potencial.|こと が できる;こと が 出来る|泳ぐことができる。|Puedo nadar.
ta-koto-ga-aru|5|～たことがある|haber hecho… alguna vez|Experiencia pasada.|=た|=だ こと が|も|は ある;=た|=だ こと が|も|は =ない|日本に行ったことがある。|He estado en Japón.
mae-ni|5|～前に|antes de…|Verbo en forma diccionario + 前に.|#動詞 前 に;の 前 に|寝る前に歯を磨く。|Me lavo los dientes antes de dormir.
ta-ato|5|～た後で|después de…|Verbo en pasado + 後.|=た|=だ 後;の 後 で|に|食べた後で、勉強する。|Estudio después de comer.
yori|5|～より|más que…|Comparación: A は B より～.|より&#助詞|弟は私より背が高い。|Mi hermano menor es más alto que yo.
hou-ga-ii|5|～ほうがいい|es mejor…|Consejo. Con pasado: たほうがいい.|ほう|方 が いい|よい|良い|早く寝たほうがいい。|Es mejor que te acuestes temprano.
deshou|5|～でしょう / ～だろう|probablemente / ¿verdad?|Suposición. だろう es informal.|=でしょ =う;=だろ =う;=でしょ $|明日は雨でしょう。|Mañana probablemente llueva.
no-q|5|～の？ / ～んですか|¿es que…?|Pide o da una explicación.|=ん|の です;=ん|の だ|どうして泣いているんですか。|¿Por qué estás llorando?
ka-q|5|～か|¿…?|Convierte la frase en pregunta.|=か $|これは何ですか。|¿Qué es esto?
ne|5|～ね|¿verdad?, ¿no?|Busca que el otro esté de acuerdo.|=ね&#助詞 $|いい天気ですね。|Hace buen tiempo, ¿no?
yo|5|～よ|(énfasis) te lo digo|Da información nueva o insiste.|=よ&#助詞 $|大丈夫ですよ。|Está bien, tranquilo.
ni-iku|5|～に行く / ～に来る|ir / venir a hacer…|Propósito del movimiento: raíz del verbo + に.|#動詞&@連用 に 行く|来る|映画を見に行く。|Voy a ver una película.
naru|5|～になる / ～くなる|volverse, llegar a ser|Cambio de estado.|に なる;#形容詞&@連用 なる|春になると暖かくなる。|Cuando llega la primavera, hace más calor.
sugiru|4|～すぎる|demasiado…|Exceso. Se une a la raíz del verbo o adjetivo.|すぎる;過ぎる&#動詞&@連用|食べすぎた。|Comí demasiado.
nagara|4|～ながら|mientras…|Dos acciones simultáneas de la misma persona.|#動詞 ながら|音楽を聞きながら歩く。|Camino mientras escucho música.
tsumori|4|～つもり|tener la intención de…|Plan o intención personal.|つもり|明日出かけるつもりだ。|Mañana tengo la intención de salir.
you-to-omou|4|～ようと思う|pienso hacer…|Forma volitiva + と思う.|う と 思う|日本へ行こうと思う。|Pienso ir a Japón.
volitional|4|～よう / ～おう|hagamos… / voy a…|Forma volitiva informal: 行く → 行こう.|#動詞&@未然ウ =う;#動詞 =よう&#助動詞|さあ、行こう！|¡Bueno, vamos!
potential|4|～られる / ～える|poder hacer… / ser hecho|Con verbos en -eru/-iru, られる puede ser potencial o pasiva.|#動詞 られる|この魚は食べられる。|Este pescado se puede comer.
passive|4|～れる (pasiva)|ser …-ado / me hicieron…|Voz pasiva. A veces indica que algo molestó al hablante.|#動詞 れる&#動詞|先生に叱られた。|El profesor me regañó.
causative|4|～せる / ～させる|hacer o dejar que alguien haga…|Causativa: obligar o permitir.|#動詞 せる;#動詞 させる;する&=さ せる|子供に野菜を食べさせる。|Hago que mi hijo coma verduras.
te-shimau|4|～てしまう / ～ちゃう|hacer por completo / lamentablemente…|Acción terminada o con arrepentimiento. Contracciones: ちゃう, じゃう.|て|で しまう;ちゃう;じゃう;ちまう|宿題を忘れてしまった。|Se me olvidó la tarea.
te-miru|4|～てみる|probar a hacer…|Hacer algo para ver qué pasa.|て|で みる|見る|この服を着てみる。|Voy a probarme esta ropa.
te-oku|4|～ておく / ～とく|dejar hecho…|Preparar algo de antemano o dejarlo así.|て|で おく;とく&#動詞|水を買っておく。|Dejo comprada el agua.
te-kureru|4|～てくれる|hacer algo por mí|Alguien me hace un favor.|て|で くれる;て|で くれ $|友達が助けてくれた。|Un amigo me ayudó.
te-ageru|4|～てあげる / ～てやる|hacer algo por alguien|Yo hago un favor. ～てやる es brusco y muy usado en anime.|て|で あげる;て|で やる|教えてあげる。|Te lo enseño.
te-morau|4|～てもらう|conseguir que alguien haga…|Recibir un favor.|て|で もらう;て|で いただく|先生に見てもらう。|Le pido al profesor que lo vea.
te-kuru|4|～てくる / ～ていく|empezar a… / ir …-ando|Cambio o movimiento hacia el hablante (くる) o alejándose (いく).|て|で くる|来る;て|で いく|行く|寒くなってきた。|Está empezando a hacer frío.
te-ta|4|～ていた|estaba haciendo…|Pasado de ～ている.|て|で =い =た;=て|=で た&=た|彼を待っていた。|Lo estaba esperando.
nakereba|4|～なければならない|tener que…|Obligación. También ～なきゃ y ～なくちゃ al hablar.|=なけれ ば;なきゃ;=なく ちゃ;/なくては(いけ|なら)/|もう帰らなければならない。|Ya tengo que irme a casa.
nakutemoii|4|～なくてもいい|no hace falta…|Ausencia de obligación.|=なく て も いい|急がなくてもいい。|No hace falta que te apures.
tara|4|～たら|si… / cuando…|Condición o momento en que algo se cumple.|=たら;=だら|雨が降ったら、行かない。|Si llueve, no voy.
ba|4|～ば|si… (condición)|Condición general: 行く → 行けば.|#動詞&@仮定 ば;#形容詞&@仮定 ば;=なら =ば|急げば間に合う。|Si te apuras, llegas a tiempo.
nara|4|～なら|si es el caso de…|Retoma lo dicho y aconseja u opina.|#名詞 =なら;#動詞&@基本 =なら|君なら、できる。|Si eres tú, puedes.
to-cond|4|～と|cuando… / si… (siempre)|Resultado automático o habitual.|#動詞&@基本 と&#接続助詞|ボタンを押すと、開く。|Si presionas el botón, se abre.
noni|4|～のに|aunque… / a pesar de que…|Contraste con sorpresa o frustración.|のに|約束したのに、来なかった。|Aunque lo prometió, no vino.
node|4|～ので|porque… / como…|Causa expresada con suavidad.|ので|熱があるので、休みます。|Como tengo fiebre, descansaré.
kamo|4|～かもしれない|puede que… / quizás…|Posibilidad. Al hablar se acorta a ～かも.|かも|彼は来ないかもしれない。|Puede que él no venga.
hazu|4|～はず|debería… / se supone que…|Expectativa basada en razones.|はず|もう着いたはずだ。|Ya debería haber llegado.
sou-look|4|～そう|parece que… (a simple vista)|Impresión visual: raíz + そう.|#動詞&@連用 =そう;#形容詞&@ガル =そう|このケーキは美味しそう。|Este pastel se ve rico.
sou-hear|4|～そうだ|dicen que…|Información oída: forma simple + そうだ.|#動詞&@基本 =そう;=た =そう;#形容詞&@基本 =そう|明日は雪が降るそうだ。|Dicen que mañana nieva.
you-da|4|～ようだ / ～みたい|parece que… / como…|Suposición o comparación. みたい es más informal.|/(?<![がを])みたい/;よう&#名詞 だ|です|に|な|夢みたいだ。|Es como un sueño.
rashii|4|～らしい|al parecer… / típico de…|Información indirecta o cualidad típica.|らしい|彼は病気らしい。|Al parecer está enfermo.
you-ni-naru|4|～ようになる|llegar a poder… / empezar a…|Cambio gradual de capacidad o hábito.|よう に なる|漢字が読めるようになった。|Llegué a poder leer kanji.
you-ni-suru|4|～ようにする|procurar…|Esfuerzo por mantener un hábito.|よう に する|早く起きるようにする。|Procuro levantarme temprano.
tame-ni|4|～ために|para… / por…|Objetivo o beneficiario.|ため に|家族のために働く。|Trabajo por mi familia.
nasai|4|～なさい|haz… (orden suave)|Orden de padres o profesores.|#動詞 なさい|なさる|早く寝なさい。|Acuéstate ya.
imperative|4|Imperativo (～ろ / ～え)|¡haz…!|Orden directa y fuerte. Muy común en peleas de anime.|#動詞&@命令|早く逃げろ！|¡Huye rápido!
na-prohib|4|～な (prohibición)|¡no hagas…!|Forma diccionario + な: prohibición brusca.|#動詞&@基本 =な $|ここに来るな！|¡No vengas aquí!
to-iu|4|～という|llamado… / que dice…|Da nombre o contenido.|と いう|言う;という|田中という人。|Una persona llamada Tanaka.
to-omou|4|～と思う|creo que…|Opinión propia.|と 思う|それは正しいと思う。|Creo que eso es correcto.
shi|4|～し|y además…|Enumera razones o características.|=し&#助詞|安いし、美味しいし、最高だ。|Es barato, rico, es lo mejor.
kadouka|4|～かどうか|si… o no|Pregunta indirecta.|/かどうか/|行くかどうか分からない。|No sé si ir o no.
yasui|4|～やすい / ～にくい|fácil / difícil de…|Se une a la raíz del verbo.|#動詞&@連用 やすい|にくい|づらい|この本は読みやすい。|Este libro es fácil de leer.
hajimeru|4|～始める / ～出す|empezar a…|Inicio de una acción.|#動詞&@連用 始める|出す|はじめる|だす|雨が降り始めた。|Empezó a llover.
owaru|4|～終わる|terminar de…|Fin de una acción.|#動詞&@連用 終わる|おわる|本を読み終わった。|Terminé de leer el libro.
dake|4|～だけ|solo…|Límite, en frases afirmativas.|だけ|一つだけください。|Deme solo uno.
shika|4|～しか～ない|nada más que…|Siempre con verbo negativo.|しか|百円しかない。|No tengo más que cien yenes.
tokoro|4|～ところ|estar a punto de / justo ahora|Con diccionario: a punto de; con ている: en medio de; con た: acabar de.|#動詞&@基本 ところ だ|です;=た ところ だ|です|今出かけるところだ。|Estoy a punto de salir.
bakari|3|～ばかり|recién… / solo hacer…|Con た: acaba de ocurrir. Con ている: solo hace eso.|ばかり;ばっかり|日本に来たばかりだ。|Acabo de llegar a Japón.
te-hoshii|3|～てほしい|quiero que (tú)…|Deseo de que otra persona haga algo.|て|で ほしい|欲しい|もう泣かないでほしい。|Quiero que ya no llores.
koto-ni-suru|3|～ことにする|decidir…|Decisión propia.|こと に する|会社を辞めることにした。|Decidí dejar la empresa.
koto-ni-naru|3|～ことになる|se decidió que… / acaba siendo…|Resultado que no depende solo del hablante.|こと に なる|来月引っ越すことになった。|Se decidió que me mudo el próximo mes.
koto-da|3|～ことはない|no hace falta…|No hay necesidad de hacerlo.|#動詞&@基本 こと は =ない|心配することはない。|No hace falta preocuparse.
wake-ga-nai|3|～わけがない|es imposible que…|Negación fuerte de una posibilidad.|わけ|訳 が|は|も =ない;わけ|訳 =ない|負けるわけがない。|Es imposible que pierda.
wake-da|3|～わけだ|con razón… / es decir…|Conclusión lógica.|わけ|訳 だ|です;わけ $|だから寒いわけだ。|Con razón hace frío.
ni-chigainai|3|～に違いない|sin duda…|Certeza por deducción.|に 違い =ない;に ちがい =ない;/に(違い|ちがい)(ない|ありません)/|彼が犯人に違いない。|Sin duda él es el culpable.
te-tamaranai|3|～てたまらない / ～てしょうがない|muchísimo / no aguantar de…|Sensación muy intensa.|て|で たまらない;/[てで]し(ょう|かた)が?ない/|暑くてたまらない。|No aguanto el calor.
toori|3|～とおり|tal como…|De acuerdo con lo dicho o visto.|とおり|通り|どおり&#名詞|私の言うとおりにして。|Haz tal como digo.
uchi-ni|3|～うちに|mientras… / antes de que…|Aprovechar un estado antes de que cambie.|うち に|熱いうちに食べて。|Cómelo mientras está caliente.
okage|3|～おかげで|gracias a…|Causa con buen resultado.|おかげ|お蔭|お陰|君のおかげで勝った。|Ganamos gracias a ti.
sei|3|～せいで|por culpa de…|Causa con mal resultado.|せい で|だ|に|俺のせいで負けた。|Perdimos por mi culpa.
ni-tsuite|3|～について|sobre…, acerca de…|Tema del que se habla.|について;に つい|つく て|日本の歴史について話す。|Hablo sobre la historia de Japón.
ni-yotte|3|～によって|según… / por medio de…|Medio, causa o variación.|によって;に よる て;により;/によ(って|り|れば|ると)/|人によって違う。|Es distinto según la persona.
toshite|3|～として|como, en calidad de…|Rol o función.|として|友達として言う。|Te lo digo como amigo.
ni-totte|3|～にとって|para… (desde su punto de vista)|Valoración desde una persona.|にとって;/にとって/|私にとって大切な人。|Una persona importante para mí.
hodo|3|～ほど|tanto que… / tanto como…|Grado o comparación.|ほど|死ぬほど疲れた。|Estoy muerto de cansancio.
sae|3|～さえ|incluso… / con tal de que…|Ejemplo extremo. Con ば: basta con.|さえ|君さえいればいい。|Basta con que estés tú.
kuse|3|～くせに|a pesar de que… (reproche)|Crítica al comportamiento.|くせ に|知っているくせに言わない。|Lo sabe, y aun así no lo dice.
teki|3|～っけ|¿era que…?|El hablante intenta recordar.|っけ|今日は何曜日だっけ。|¿Qué día era hoy?
tte|3|～って|dicen que… / eso de…|Cita o tema, informal.|=って&#助詞|彼は来ないって。|Dice que no viene.
nante|3|～なんて|algo como… (sorpresa o desprecio)|Muestra emoción ante lo dicho.|なんて;=なんか&#助詞|負けるなんて信じられない。|No puedo creer que haya perdido.
mama|3|～まま|tal como estaba…|Un estado se mantiene sin cambios.|まま|電気をつけたまま寝た。|Me dormí con la luz encendida.
zu-ni|3|～ずに|sin hacer…|Equivale a ～ないで, más formal.|#動詞 =ず に;#動詞 =ず|何も言わずに帰った。|Se fue sin decir nada.
beki|3|～べき|deber (moral)|Lo correcto según el hablante.|べき;=べき|約束は守るべきだ。|Las promesas deben cumplirse.
mono-ka|2|～ものか / ～もんか|¡jamás…!|Negación emocional fuerte.|もの|もん =か|負けるものか！|¡Jamás perderé!
mono|2|～もの / ～もん|es que… (excusa)|Da una razón con tono personal o infantil.|#助動詞|#形容詞 =もん|=もの $|だって、怖いんだもん。|Es que me da miedo.
shikanai|2|～しかない|no queda más que…|Única opción.|#動詞&@基本 しか =ない|やるしかない。|No queda más que hacerlo.
kagiri|2|～限り|mientras… / hasta donde…|Límite o condición.|限り|かぎり|生きている限り、諦めない。|Mientras viva, no me rendiré.
nuku|2|～抜く / ～きる|hacer hasta el final…|Completar algo por completo.|#動詞&@連用 抜く|切る|きる|最後まで戦い抜く。|Lucharé hasta el final.
kakeru|2|～かける|estar a medio…|Acción empezada o a punto de ocurrir.|/(死に|言い|やり|食べ|飲み|読み|壊れ|忘れ)かけ(た|て|る|の)/|死にかけた。|Casi me muero.
eru|2|～得る / ～得ない|puede / no puede ocurrir|Posibilidad en estilo formal.|#動詞&@連用 得る;/あり(得|え)(る|ない)/|そんなことはあり得ない。|Eso es imposible.
dokoroka|2|～どころか|lejos de… / ni siquiera…|La realidad es lo opuesto o peor.|どころか;どころ|休むどころか、寝る時間もない。|Lejos de descansar, ni tengo tiempo de dormir.
ni-kansuru|2|～に関する|relacionado con…|Versión formal de について.|に関する;に関して;/に関(する|して)/|事件に関する情報。|Información relacionada con el caso.
ippou|2|～一方|por un lado… / cada vez más…|Contraste o tendencia.|一方|物価は上がる一方だ。|Los precios no dejan de subir.
sue-ni|2|～末に|después de mucho…|Resultado tras un proceso largo.|末 に|悩んだ末に決めた。|Lo decidí después de pensarlo mucho.
ijou|2|～以上（は）|ya que…|Como es un hecho, corresponde actuar.|#動詞|#助動詞 以上|約束した以上、守る。|Ya que lo prometí, lo cumplo.
zaru-o-enai|2|～ざるを得ない|no tener más remedio que…|Obligación por las circunstancias.|/ざるを(得|え)/|認めざるを得ない。|No tengo más remedio que admitirlo.
mai|1|～まい|no pienso… / seguramente no…|Voluntad o suposición negativa, literario.|=まい|二度と行くまい。|No pienso ir nunca más.
ga-hayai-ka|1|～が早いか / ～や否や|apenas… / en cuanto…|Una acción sigue de inmediato a otra.|/が早いか|や否や|やいなや/|彼は帰るや否や寝た。|En cuanto llegó, se durmió.
nagara-mo|1|～ながらも|aunque…|Contraste, literario.|ながら も|狭いながらも楽しい家。|Una casa pequeña, pero alegre.
nakushite|1|～なくして|sin…|Sin A no es posible B.|/なくして/|努力なくして成功はない。|Sin esfuerzo no hay éxito.
taru-mono|1|～たる者|alguien que se precie de ser…|Posición que exige cierta conducta.|/たる(者|もの)/|騎士たる者、逃げてはならぬ。|Un caballero no debe huir.
gotoki|1|～ごとき / ～ごとく|como… / alguien como…|Comparación literaria. Despectivo sobre personas.|ごとき|如き|ごとく|如く|ごとし|貴様ごときに負けない。|No perderé contra alguien como tú.
nu|1|～ぬ|no… (arcaico)|Negación antigua. La usan samuráis y villanos.|#動詞 =ぬ|許さぬ！|¡No lo perdonaré!
kiwamarinai|1|～極まりない|extremadamente…|Grado máximo, en general negativo.|/(極|きわ)まりない/|失礼極まりない。|Es extremadamente grosero.
tokoro-de|1|～たところで|aunque…, no sirve|Hacerlo no cambiaría el resultado.|=た|=だ ところ で|ところで|今更謝ったところで遅い。|Aunque te disculpes ahora, es tarde.
de-are|1|～であれ|sea… lo que sea|Concesión formal.|=で =あれ|誰であれ、許さない。|Sea quien sea, no lo perdonaré.
`;

// "て|で いる" contiene el separador de campos, por eso los patrones se delimitan contando desde ambos extremos.
export const GRAMMAR = RAW.trim().split('\n').map(line => {
  const f = line.split('|');
  const [id, level, form, meaning, note] = f;
  const es = f.pop(), ja = f.pop();
  const pat = f.slice(5).join('|');
  return { id, level: +level, form, meaning, note, ja, es, alts: splitAlts(pat) };
});

function splitAlts(p) {
  return p.split(/;(?![^/]*\/(?:;|$))/).map(a => a.startsWith('/')
    ? new RegExp(a.slice(1, -1))
    : a.trim().split(' ').map(el => el.split('|').map(x => x.split('&'))));
}

const isEnd = t => !t || t.pos === '記号';
function matchAtom(x, t) {
  if (x === '$') return isEnd(t);
  if (!t) return false;
  if (x[0] === '=') return t.surface_form === x.slice(1);
  if (x[0] === '#') { const p = x.slice(1); return t.pos === p || t.pos_detail_1 === p; }
  if (x[0] === '@') return (t.conjugated_form || '').includes(x.slice(1));
  return t.surface_form === x || t.basic_form === x;
}
const matchEl = (el, t) => el.some(all => all.every(x => matchAtom(x, t)));

/** Devuelve [{id, from, to}] con posiciones de carácter. */
export function findGrammar(tokens, text) {
  const pos = []; let c = 0;
  for (const t of tokens) { pos.push(c); c += t.surface_form.length; }
  pos.push(c);
  const out = [];
  for (const g of GRAMMAR) {
    let hit = null;
    for (const alt of g.alts) {
      if (alt instanceof RegExp) { const m = alt.exec(text); if (m) hit = { from: m.index, to: m.index + m[0].length }; }
      else for (let i = 0; i < tokens.length && !hit; i++)
        if (alt.every((el, k) => matchEl(el, tokens[i + k])))
          hit = { from: pos[i], to: pos[Math.min(i + alt.length, tokens.length)] };
      if (hit) break;
    }
    if (hit) out.push({ id: g.id, ...hit });
  }
  return out;
}
