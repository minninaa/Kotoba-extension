import assert from 'node:assert'; import fs from 'node:fs';
import { romaji, furigana, groupTokens } from './src/lib/jp.js';
import { parseSubs, cueAt, decodeSubs, alignOffset, episodeOf, toSrt } from './src/lib/subs.js';
import { parseSong, parseTitle, videoLabel } from './src/lib/meta.js';
import { conjugate, tenses, role } from './src/lib/conj.js';
import kuromoji from '@sglkc/kuromoji';
assert.equal(romaji('がっこう'),'gakkou'); assert.equal(romaji('しゃしん'),'shashin'); assert.equal(romaji('コーヒー'),'koohii'); assert.equal(romaji('マッチ'),'matchi'); assert.equal(romaji('ファイト'),'faito');assert.equal(romaji('きょう'),'kyou');
assert.deepEqual(furigana('立ち上がる','たちあがる'),[['立','た'],['ち',''],['上','あ'],['がる','']]);
let c=parseSubs('1\r\n00:00:01,000 --> 00:00:02,500\r\n<i>こんにちは</i>\r\n\r\n2\r\n00:01:03,000 --> 00:01:04,000\r\nはい\r\n'); assert.equal(c.length,2); assert.equal(c[0].text,'こんにちは'); assert.equal(c[1].t,63); assert.equal(cueAt(c,1.5),0); assert.equal(cueAt(c,3),-1);
c=parseSubs('WEBVTT\n\n00:01.000 --> 00:02.000 line:0\nやあ'); assert.equal(c[0].t,1);
c=parseSubs('[Script Info]\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\nDialogue: 0,0:00:05.10,0:00:06.00,D,,0,0,0,,{\\an8}行こう、\\N早く'); assert.deepEqual(c[0],{t:5.1,end:6,text:'行こう、\n早く'});
assert.equal(decodeSubs(new Uint8Array([0x82,0xa0]).buffer),'あ');
const T=(s,o)=>{const r=parseTitle(s);for(const k in o)assert.equal(r[k],o[k],s+' → '+JSON.stringify(r))};
T('Frieren Temporada 1 Capítulo 3 - Magia para matar - Crunchyroll',{kind:'anime',series:'Frieren',season:1,episode:3,title:'Magia para matar'});
T('Naruto S2:E14 El rival | Netflix',{series:'Naruto',season:2,episode:14,title:'El rival'});
T('Ver Bleach Episodio 5 Sub Español Online',{series:'Bleach',episode:5}); T('葬送のフリーレン 第2期 第4話',{series:'葬送のフリーレン',season:2,episode:4});
T('(3) Un día en Tokio - YouTube',{kind:'video',title:'Un día en Tokio'});
assert.equal(videoLabel(parseTitle('Naruto S2:E14 El rival | Netflix')),'Naruto, Temporada 2, Capítulo 14, El rival');
c=parseSubs('[ar:X]\n[00:01.50]一行目\n[00:03.00]二行目\n[00:05.00]\n[00:09.00]三'); assert.equal(c.length,3); assert.equal(c[0].end,3); assert.equal(c[1].end,5); assert.equal(c[2].t,9);
const S=(a,b,ar,ti)=>assert.deepEqual(parseSong(a,b),{artist:ar,title:ti},a+JSON.stringify(parseSong(a,b)));
S('YOASOBI「アイドル」 Official Music Video','Ayase / YOASOBI','YOASOBI','アイドル'); S('米津玄師  - Lemon　Music Video','Kenshi Yonezu 米津玄師','米津玄師','Lemon'); S('Pretender','Official髭男dism - Topic','Official髭男dism','Pretender');S('夜に駆ける / YOASOBI','YOASOBI','YOASOBI','夜に駆ける');
const D=new Set(fs.readFileSync('extension/data/dict.tsv','utf8').split('\n').map(l=>l.split('\t')[0]));
const tk=await new Promise((r,j)=>kuromoji.builder({dicPath:'node_modules/@sglkc/kuromoji/dict'}).build((e,t)=>e?j(e):r(t)));
for(const s of ['お前はもう死んでいる。','昨日、友達と一緒に映画を見ました。','逃げなければならない！','気をつけて、バス停で待ってください','パンを食べたくなかった','田中さんは東京に住んでいます','本を読んだ','大丈夫だ、俺がお前を守ってやる','行かなきゃダメだよ','早く起きろ'])
  console.log(groupTokens(tk.tokenize(s),x=>D.has(x)).filter(g=>!g.punct).map(g=>`${g.s}[${g.base} ${g.romaji} ${g.pos}${g.conj.length?' {'+g.conj.join(', ')+'}':''}]`).join('  '));
const cj=(w,c,n)=>Object.fromEntries(conjugate(w,c))[n];
for (const [w,c,n,x] of [['食べる','v1','Pasado','食べた'],['行く','v5k-s','Pasado','行った'],['書く','v5k','Conexión -te (y…)','書いて'],['泳ぐ','v5g','Pasado','泳いだ'],['買う','v5u','Negativo','買わない'],['飲む','v5m','Pasado','飲んだ'],['する','vs-i','Pasado','した'],['する','vs-i','Pasiva (ser …-ado)','される'],['来る','vk','Negativo','来ない'],['くる','vk','Negativo','こない'],['くる','vk','Condicional (si…)','くれば'],['ある','v5r-i','Negativo','ない'],['ある','v5r-i','Pasado negativo','なかった'],['いい','adj-ix','Pasado','よかった'],['高い','adj-i','Negativo','高くない'],['話す','v5s','Propuesta (hagamos…)','話そう'],['くださる','v5aru','Presente o futuro cortés','くださいます'],['帰る','v5r','Pasado','帰った']]) assert.equal(cj(w,c,n),x,w+n);
for (const [s,x] of [['昨日映画を見ました','Pasado'],['明日学校に行く','Futuro'],['今、本を読んでいる','Presente en curso'],['彼を待っていた','Pasado en curso'],['一緒に行こう','Futuro como intención'],['お酒は飲まなかった','Pasado negativo'],['毎日パンを食べる','Presente habitual'],['水を飲む','Presente o futuro'],['本を読んだ','Pasado'],['行かなければならない','Obligación'],['逃げろ','Orden'],['高かった','Pasado'],['お酒は飲みません','Presente o futuro negativo'],['彼は学生でした','Pasado']]) { const g=groupTokens(tk.tokenize(s),x=>D.has(x)); assert.equal(tenses(g).at(-1)?.label,x,s+JSON.stringify(g.at(-1))); }
{ const g=groupTokens(tk.tokenize('高いけど、買いたいから行く'),x=>D.has(x)); assert.deepEqual(g.map((w,k)=>w.punct?'':role(g,k).type).filter(x=>x==='conector').length,2); }
{ const es=[3,7.5,12,20,26,31,40].map(t=>({t,end:t+2})), ja=es.map(c=>({t:c.t-2.4+(c.t%3)*0.05,end:c.end-2.4})); assert.ok(Math.abs(alignOffset(ja,es)-2.4)<=0.15); assert.equal(alignOffset([{t:1},{t:50}],[{t:13.3},{t:90}]),null); }
for (const [n,e] of [['[SubsPlease] Ojisan wa Kawaii Mono ga Osuki - 01 (1080p) [ABCD1234].ass',1],['Ojisan.wa.Kawaii.Mono.ga.Osuki.S01E03.1080p.WEB.srt',3],['おじさんはかわいいものがお好き。 第12話.srt',12],['Frieren_07.ass',7],['Show - 11v2.srt',11],['Series 2 - 04.srt',4]]) assert.equal(episodeOf(n),e,n);
{ const s=toSrt([{t:1.5,end:3,ja:'行こう',es:'Vamos'},{t:3725.25,end:3725.5,ja:'うん',es:''}],true); assert.equal(s,'1\n00:00:01,500 --> 00:00:03,000\n行こう\nVamos\n\n2\n01:02:05,250 --> 01:02:06,250\nうん\n'); assert.equal(parseSubs(s).length,2); }
console.log('ok');
import { cmp } from './src/lib/update.js';
assert.equal(cmp('1.2.0','1.10.0'),-1); assert.equal(cmp('2.0','1.9.9'),1); assert.equal(cmp('1.1.0','1.1'),0); console.log('ok update');
