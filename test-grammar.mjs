import { GRAMMAR, findGrammar } from './src/lib/grammar.js';
import kuromoji from '@sglkc/kuromoji';
const tk = await new Promise((r,j)=>kuromoji.builder({dicPath:'node_modules/@sglkc/kuromoji/dict'}).build((e,t)=>e?j(e):r(t)));
let bad=0;
for (const g of GRAMMAR){ const t=tk.tokenize(g.ja); const f=findGrammar(t,g.ja); if(!f.some(x=>x.id===g.id)){bad++;console.log('FALLA',g.id,g.ja,t.map(x=>`${x.surface_form}/${x.pos},${x.pos_detail_1}/${x.basic_form}/${x.conjugated_form}`).join(' '))}}
console.log(GRAMMAR.length,'puntos,',bad,'fallan');
for (const s of ['これは本です。','彼は学校に行った','お前はもう死んでいる','海が見たい','みんなで頑張ろう']) console.log(s, findGrammar(tk.tokenize(s),s).map(x=>x.id).join(' '));
process.exit(bad?1:0)
