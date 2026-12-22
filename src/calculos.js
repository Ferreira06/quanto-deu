// ---------- agregações ----------
const loja=n=>cfg.lojas[n.cnpj]||n.loja;
const chaveLoja=n=>n.cnpj||n.loja;
const noPeriodo=()=>notas.filter(n=>!mes||n.data.startsWith(mes));
// Identidade do produto (Fase 0): o nome nunca une códigos de barras diferentes.
let apelidos=new Map(),chaveItem=new Map(),pendentes=[],conflitos=[];
// código de barras com dígito verificador certo, de item que não é de peso variável
function eanDe(it){
  const e=String(it.e||"");
  if(it.u==="KG"||![8,12,13,14].includes(e.length)||(e.length===13&&e[0]==="2"))return "";
  let s=0;for(let i=e.length-2,p=3;i>=0;i--,p=4-p)s+=+e[i]*p;
  return (10-s%10)%10===+e.at(-1)?e.padStart(14,"0"):"";
}
const idItem=(n,it)=>{const e=eanDe(it);return e?"E:"+e:it.c&&n.cnpj?"C:"+n.cnpj+"|"+it.c:"N:"+(n.cnpj||"")+"|"+limpo(it.n)};
function identidade(){
  const itens=notas.flatMap(n=>n.itens.map(it=>({it,o:limpo(it.n),id:idItem(n,it),e:eanDe(it),c:it.c&&n.cnpj?"C:"+n.cnpj+"|"+it.c:""})));
  // separação feita por você: a compra desse mercado deixa de se juntar pelo código de barras
  for(const x of itens)if((cfg.separar||[]).includes(x.c)){x.id=x.c;x.e=""}
  conflitos=[];
  const pai=new Map(),eans=new Map(),raiz=x=>{while(pai.has(x))x=pai.get(x);return x};
  const unir=(a,b)=>{a=raiz(a);b=raiz(b);if(a===b)return;pai.set(a,b);const s=new Set([...(eans.get(a)||[]),...(eans.get(b)||[])]);if(s.size)eans.set(b,s)};
  const porNome=new Map(),porCod=new Map();
  for(const x of itens){
    if(x.e){eans.set(x.id,new Set([x.e]));if(x.c){if(!porCod.has(x.c))porCod.set(x.c,new Set());porCod.get(x.c).add(x.e)}}
    if(!porNome.has(x.o))porNome.set(x.o,[]);porNome.get(x.o).push(x.id);
  }
  // código interno do mercado: só une se ele não aparecer com dois códigos de barras
  for(const x of itens)if(x.c&&x.c!==x.id&&!(porCod.get(x.c)?.size>1))unir(x.id,x.c);
  const raizes=o=>[...new Set((porNome.get(o)||[]).map(raiz))];
  const ambiguo=o=>raizes(o).filter(r=>eans.has(r)).length>1;
  // junções feitas por você, pelos identificadores
  const usados=new Set(itens.flatMap(x=>[x.id,x.c]));
  for(const j of cfg.unir||[])if(usados.has(j.a)&&usados.has(j.b))unir(j.a,j.b);
  // junções antigas, gravadas por nome: se o nome vale para vários produtos, não adivinha
  pendentes=[];
  for(const [o,alvo] of Object.entries(cfg.nomes)){
    if(!porNome.has(o)||!porNome.has(alvo)||o===alvo)continue;
    if(ambiguo(o)||ambiguo(alvo))pendentes.push(`junção antiga “${o}” com “${alvo}”`);
    else for(const a of porNome.get(o))unir(a,porNome.get(alvo)[0]);
  }
  // nome igual ou parecido nunca une: vira sugestão na tela Organizar
  for(const [c,e] of porCod)if(e.size>1)conflitos.push([c,itens.find(x=>x.c===c).o]);
  // chave de cada produto: um nome que só ele usa; senão o nome com o final do código
  const G=new Map(),donos=new Map();
  for(const x of itens){const g=raiz(x.id);if(!G.has(g))G.set(g,{nomes:new Set(),ids:new Set()});G.get(g).nomes.add(x.o);G.get(g).ids.add(x.id);if(!donos.has(x.o))donos.set(x.o,new Set());donos.get(x.o).add(g)}
  const alvos=new Set([...Object.values(cfg.nomes),...(cfg.unir||[]).map(j=>j.k)]),naLst=new Set(cfg.lista.map(i=>i.k));
  const peso=k=>(cfg.titulos[k]?4:0)+(cfg.cats[k]?2:0)+(fotos[k]?2:0)+(naLst.has(k)?1:0)+(alvos.has(k)?1:0);
  const chave=new Map(),tomadas=new Set();
  for(const [g,v] of [...G].sort((a,b)=>[...a[1].ids].sort()[0].localeCompare([...b[1].ids].sort()[0]))){
    const nomes=[...v.nomes].sort(),cands=nomes.filter(o=>donos.get(o).size===1);
    if(cands.length<nomes.length){const id=[...v.ids].sort().find(i=>i[0]==="E")||[...v.ids].sort()[0];let k=nomes[0]+" #"+id.slice(-4);if(tomadas.has(k))k=nomes[0]+" #"+id;cands.push(k)}
    const k=cands.sort((a,b)=>peso(b)-peso(a))[0];
    tomadas.add(k);chave.set(g,k);
  }
  chaveItem=new Map(itens.map(x=>[x.it,chave.get(raiz(x.id))]));
  apelidos=new Map([...donos].filter(([,s])=>s.size===1).map(([o,s])=>[o,chave.get([...s][0])]));
  for(const k of chave.values())apelidos.set(k,k);
  conferirDivididos();
}
// configurações que pertenciam a um produto que o app antigo unia e agora aparece separado
function conferirDivididos(){
  const pai=new Map(),raiz=x=>{while(pai.has(x))x=pai.get(x);return x};
  const unir=(a,b)=>{a=raiz(a);b=raiz(b);if(a!==b)pai.set(a,b)};
  for(const n of notas)for(const it of n.itens){const o=limpo(it.n),r=cfg.nomes[o]||o;if(it.e)unir("N:"+r,"E:"+it.e.padStart(14,"0"));if(it.c&&n.cnpj)unir("N:"+r,"C:"+n.cnpj+"|"+it.c)}
  const G=new Map();
  for(const n of notas)for(const it of n.itens){const o=limpo(it.n),r=cfg.nomes[o]||o,g=raiz("N:"+r);if(!G.has(g))G.set(g,{nomes:new Set(),novos:new Set()});G.get(g).nomes.add(r);G.get(g).novos.add(chaveItem.get(it))}
  const onde=[["nome",k=>cfg.titulos[k]],["categoria",k=>cfg.cats[k]],["foto",k=>fotos[k]],["item da lista",k=>cfg.lista.some(i=>i.k===k)]];
  for(const g of G.values())if(g.novos.size>1)for(const k of g.nomes){const t=onde.filter(([,f])=>f(k)).map(([r])=>r);if(t.length)pendentes.push(`${t.join(", ")} de “${k}”`)}
  pendentes=pendentes.filter(t=>!(cfg.vistos||{})[t]);
}
function catNCM(m){
  if(!m)return null;
  const R=[[/^392321/,"Outros"],[/^(02|03|16)/,"Carnes e frios"],[/^0407/,"Mercearia"],[/^(04|1901909)/,"Laticínios"],[/^0713/,"Mercearia"],[/^(07|08)/,"Hortifruti"],
    [/^(1704|1806|190531|190532|2105|2106905)/,"Doces e lanches"],[/^1905/,"Padaria"],[/^(22(?!09)|2009|2106901)/,"Bebidas"],[/^(09|1[0-57-9]|2)/,"Mercearia"],
    [/^(3402|3405|3808)/,"Limpeza"],[/^330749/,"Casa e utilidades"],[/^(33|3401|9619)/,"Higiene"],[/^(39|69|70|73|76|82|85|96)/,"Casa e utilidades"]];
  return (R.find(r=>r[0].test(m))||[])[1]||null;
}
const consertarNome=t=>t.replace(/Guanan[áa]/gi,"Guaraná").replace(/^Show flakes$/i,"Snow Flakes").replace(/^Salsa de Soja$/i,"Molho shoyu");
const ACENTOS={Macarrao:"Macarrão",Feijao:"Feijão",Sabao:"Sabão",Acucar:"Açúcar",Pao:"Pão",Cafe:"Café",Limao:"Limão",Maca:"Maçã",Linguica:"Linguiça",File:"Filé",Acem:"Acém",Contra:"Contra",Racao:"Ração",Algodao:"Algodão"};
const acentuar=t=>t.replace(/[A-Za-z]+/g,(w,i)=>/[À-ú]/.test(t[i-1]||"")||/[À-ú]/.test(t[i+w.length]||"")?w:ACENTOS[w]||w);
function produtos(lista){
  identidade();
  const P=new Map();
  for(const n of lista)for(const it of n.itens){
    const orig=limpo(it.n),k=chaveItem.get(it);
    let p=P.get(k);
    if(!p)P.set(k,p={k,origs:new Set(),ids:new Set(),compras:[],cat:cfg.cats[k]||(REGRAS.find(r=>r[1].test(k))||["Outros"])[0]});
    p.origs.add(orig);p.ids.add(idItem(n,it));
    if(!cfg.cats[k]&&!p.ncm&&catNCM(it.m)){p.ncm=it.m;p.cat=catNCM(it.m)}
    const kg=it.u==="KG",e=kg?null:embalagem(orig);
    p.compras.push({n,it,data:n.data,loja:loja(n),lk:chaveLoja(n),q:it.q,u:it.u,t:it.t,pu:it.t/it.q,med:kg?it.q:e?it.q*e.v:null,mu:kg?"kg":e?.u,tam:kg?"kg":e?.v,base:e?it.t/it.q/e.v:null,bu:e?.u});
  }
  for(const p of P.values()){
    p.compras.sort((a,b)=>a.data.localeCompare(b.data));
    // tamanhos diferentes no mesmo produto: compara pelo preço do kg ou do litro
    const c0=p.compras[0],porMedida=c0.med&&p.compras.every(c=>c.med&&c.mu===c0.mu)&&new Set(p.compras.map(c=>c.tam)).size>1;
    if(porMedida)for(const c of p.compras){c.q=c.med;c.pu=c.t/c.med;c.base=null}
    if(p.origs.has(p.k))p.origs=new Set([p.k,...p.origs]);
    const fix=!cfg.cats[p.k]&&CORRIGE.find(r=>[...p.origs].some(o=>r[1].test(abreviar(o))));if(fix)p.cat=fix[0];
    // várias pesagens ou linhas na mesma nota contam como uma compra só no histórico de preço
    const N=new Map();for(const c of p.compras){const a=N.get(c.n.id);if(!a)N.set(c.n.id,{...c});else{a.q+=c.q;a.t=soma([a.t,c.t],v=>v);a.pu=a.t/a.q}}
    p.porNota=[...N.values()];
    p.manual=(cfg.unir||[]).some(j=>p.ids.has(j.a)||p.ids.has(j.b))||[...p.origs].some(o=>cfg.nomes[o]);
    const nm=nomear([...p.origs][0]),ds=new Set([...p.origs].map(o=>detalhe(nomear(o))));
    const todos=[...p.ids].map(i=>i[0]==="E"&&cfg.catalogo?.[i.slice(2)]).filter(x=>x?.nome&&/[A-Za-zÀ-ú]{3}/.test(x.nome)).map(x=>({...x,nome:consertarNome(x.nome)})),cat=todos.find(x=>combina(x,p.origs));
    p.recusado=!cfg.titulos[p.k]&&!cat&&todos.length?todos[0].nome:"";p.sacola=ehSacola(p);
    p.titulo=cfg.titulos[p.k]||arrumar(acentuar(cat?.nome||nm.tipo));p.origemNome=cfg.titulos[p.k]?"você":cat?"Open Food Facts":"regras do app";p.det=ds.size>1?p.origs.size+" variações":[...ds][0];
    p.gasto=soma(p.compras,c=>c.t);p.q=sum(p.compras,c=>c.q);
    p.vezes=new Set(p.compras.map(c=>c.n.id)).size;
    p.un=porMedida?c0.mu:c0.u==="KG"?"kg":"un";
    p.misto=!porMedida&&new Set(p.compras.map(c=>c.u==="KG")).size>1;
    p.medio=p.gasto/p.q;p.ultimo=p.porNota.at(-1).pu;p.mediana=mediana(p.porNota.map(c=>c.pu));
    p.lojas=new Map();
    for(const c of p.compras){const l=p.lojas.get(c.lk)||{loja:c.loja,t:0,q:0,min:Infinity,max:0,ult:""};l.t+=c.t;l.q+=c.q;l.min=Math.min(l.min,c.pu);l.max=Math.max(l.max,c.pu);l.ult=c.data;p.lojas.set(c.lk,l)}
    p.recentes=recentes(p);
    const pc=pacote([...p.origs][0]);p.porPacote=pc&&p.un==="un"?{v:p.compras.at(-1).pu/pc.n,u:pc.u}:null;
    const b=p.compras.filter(c=>c.base);
    p.base=b.length?{v:sum(b,c=>c.base)/b.length,u:b[0].bu}:null;
  }
  // produtos que ficariam com a mesma descrição ganham o final do código
  const rot=new Map();for(const p of P.values()){const r=p.titulo+"|"+p.det;rot.set(r,[...(rot.get(r)||[]),p])}
  for(const l of rot.values())if(l.length>1)for(const p of l){const e=[...p.ids].find(i=>i[0]==="E");if(e)p.det=[p.origs.size>1?detalhe(nomear([...p.origs][0])):p.det,"cód. final "+e.slice(-4)].filter(Boolean).join(" · ")}
  return [...P.values()];
}

// ---------- preço recente e comparação de cestas ----------
const janela=()=>+cfg.janela>0?+cfg.janela:90;
const minComum=()=>+cfg.minComum>0?+cfg.minComum:5;
const minCob=()=>cfg.minCob>=0&&cfg.minCob!==""&&cfg.minCob!=null?+cfg.minCob:50;
// dias de calendário entre a data da nota e hoje
const idade=(data,hoje=new Date())=>Math.max(0,Math.round((Date.UTC(hoje.getFullYear(),hoje.getMonth(),hoje.getDate())-Date.parse(data.slice(0,10)))/864e5));
const rotuloIdade=d=>d<=30?"recente":d<=janela()?`há ${d} dias`:"desatualizado";
const mediana=v=>{const s=[...v].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
// contagem no pacote pelo nome: "20un", "LV12PG11", "L12P11"
function pacote(nome){
  if(embalagem(nome))return null;
  const m=nome.match(/\bLV? ?(\d+) ?PG? ?\d+(?!\d| ?(?:G|ML|KG|L)\b)/)||nome.match(/\b(\d+) ?(?:UN|RL|ROLOS?)\b/);
  return m&&+m[1]>1?{n:+m[1],u:/PAPEL (HIG|TOALHA)|TOALHA PAP|P HIG/.test(nome)?"rolo":"unidade"}:null;
}
// último preço de cada mercado dentro da janela, do menor para o maior
function recentes(p,hoje){
  if(p.misto)return [];
  const M=new Map();
  for(const c of p.compras){ // compras já vêm em ordem de data
    const dia=c.data.slice(0,10),l=M.get(c.lk);
    if(!l||dia>l.dia)M.set(c.lk,{lk:c.lk,loja:c.loja,dia,data:c.data,t:c.t,q:c.q});
    else{l.t=soma([l.t,c.t],v=>v);l.q+=c.q;l.data=c.data}
  }
  return [...M.values()].map(l=>({...l,pu:l.t/l.q,dias:idade(l.data,hoje)})).filter(l=>l.dias<=janela()).sort((a,b)=>a.pu-b.pu||a.dias-b.dias);
}
const habitual=p=>{const q=p.q/new Set(p.compras.map(c=>c.data.slice(0,10))).size;return p.un==="un"?Math.max(1,Math.round(q)):Math.round(q*1000)/1000};
// cesta: [{p,q}] (p nulo = item escrito à mão, sem preço). Só entra o que os dois mercados têm.
function compararCesta(cesta,a,b,porLista,hoje){
  const r={a,b,itens:[],faltaA:[],faltaB:[],semPreco:[],ca:0,cb:0,total:cesta.length,de:null,ate:null};
  for(const x of cesta){
    const l=x.p?x.p.recentes||recentes(x.p,hoje):[],pa=l.find(m=>m.lk===a),pb=l.find(m=>m.lk===b);
    if(pa&&pb){
      r.itens.push({...x,pa,pb});r.ca=(cent(r.ca)+cent(x.q*pa.pu))/100;r.cb=(cent(r.cb)+cent(x.q*pb.pu))/100;
      for(const d of [pa.data,pb.data]){if(!r.de||d<r.de)r.de=d;if(!r.ate||d>r.ate)r.ate=d}
    }else if(pa)r.faltaB.push(x);else if(pb)r.faltaA.push(x);else r.semPreco.push(x);
  }
  r.cobertura=r.total?r.itens.length/r.total*100:0;
  r.suficiente=r.itens.length>=minComum()&&(!porLista||r.cobertura>=minCob());
  return r;
}

// ---------- modelo v2 (o armazenamento continua em v1 nesta fase) ----------
const centavos=v=>v==null?null:Math.round(v*100),reais=v=>v==null?0:v/100;
function notaV2(n){
  const completa=!!n.completa,soma=sum(n.itens,i=>centavos(i.t)),total=centavos(n.total),descN=centavos(n.desc||0),alertas=[];
  // nota incompleta: descobre se o valor do item já veio com o desconto
  let tipo="liquido";
  if(!completa&&!n.itens.some(i=>i.d)){
    if(Math.abs(soma-total)<=5)tipo=descN?"liquido_sem_detalhe":"liquido";
    else if(descN&&Math.abs(soma-descN-total)<=5)tipo="bruto";
    else tipo="indefinido";
    if(tipo!=="liquido")alertas.push("Não dá para saber o desconto de cada item desta nota.");
  }
  return {id:n.id,chave:n.chave||null,cnpj:n.cnpj||null,loja:n.loja,end:n.end||null,data:n.data,total,desconto:descN,
    trib:n.trib?centavos(n.trib):null,declarados:n.declarados||null,origem:completa?"consulta_html":"desconhecida",completa,
    versaoParser:n.vp||1,importadaEm:n.imp||null,situacao:n.sit||null,alertas,
    pag:(n.pag||[]).map(p=>({forma:p.f,bandeira:p.b||null,operadora:p.o||null,valor:centavos(p.v)})),
    itens:n.itens.map(i=>{const v=centavos(i.t),d=centavos(i.d||0);
      const [bruto,desc,liq]=tipo==="liquido"?[v+d,d,v]:tipo==="bruto"?[v,null,null]:tipo==="liquido_sem_detalhe"?[null,null,v]:[null,null,null];
      const r={nomeOriginal:i.n,codigoInterno:i.c||null,ean:i.e||null,ncm:i.m||null,quantidade:i.q,unidade:i.u,valorBruto:bruto,desconto:desc,valorLiquido:liq};
      if(liq===null||(!completa&&tipo!=="liquido"))r.valorLido=v;
      return r})};
}
function notaV1(n){
  const o={itens:n.itens.map(i=>{const r={n:i.nomeOriginal,c:i.codigoInterno||"",q:i.quantidade,u:i.unidade,t:reais(i.valorLido??i.valorLiquido),m:i.ncm||""};if(i.ean)r.e=i.ean;if(i.desconto)r.d=reais(i.desconto);return r}),
    cnpj:n.cnpj||"",chave:n.chave||"",loja:n.loja,end:n.end||"",data:n.data,total:reais(n.total),desc:reais(n.desconto),trib:reais(n.trib),declarados:n.declarados||0,
    pag:n.pag.map(p=>{const r={f:p.forma,v:reais(p.valor)};if(p.bandeira)r.b=p.bandeira;if(p.operadora)r.o=p.operadora;return r}),id:n.id};
  if(n.completa)o.completa=1;
  if(n.versaoParser>1)o.vp=n.versaoParser;
  if(n.importadaEm)o.imp=n.importadaEm;
  if(n.situacao)o.sit=n.situacao;
  return o;
}
// roda a identidade sobre outro estado sem mexer no que está aberto
function comEstado(e,f){
  const antes=[notas,cfg,fotos];notas=e.notas;cfg=e.cfg;fotos=e.fotos;
  try{identidade();return f()}finally{[notas,cfg,fotos]=antes;identidade()}
}
const CFG_BASE=()=>({nomes:{},cats:{},lojas:{},orc:0,titulos:{},nao:{},lista:[],unir:[]});
function paraV2(estado){
  const e={notas:estado.notas,cfg:{...CFG_BASE(),...estado.cfg},fotos:estado.fotos||{}};
  return comEstado(e,()=>{
    const porChave=new Map(),porNome=new Map();
    for(const n of notas)for(const it of n.itens){const k=chaveItem.get(it),id=idItem(n,it),o=limpo(it.n);
      if(!porChave.has(k))porChave.set(k,new Set());porChave.get(k).add(id);if(!porNome.has(o))porNome.set(o,new Set());porNome.get(o).add(id)}
    const rep=k=>{const s=porChave.get(apelidos.get(k));if(!s)return null;const l=[...s].sort();return l.find(i=>i[0]==="E")||l[0]};
    const catalogo={},fotosV2={},pendentes=[],usados={};
    const por=(tipo,mapa,grava)=>{for(const [k,v] of Object.entries(mapa)){const id=rep(k),dono=id&&(usados[id]??=k);
      if(!id||dono!==k){pendentes.push({tipo,chave:k,valor:v});continue}
      catalogo[id]??={chaveV1:k};grava(id,v)}};
    por("titulos",cfg.titulos,(id,v)=>catalogo[id].nome=v);
    por("cats",cfg.cats,(id,v)=>catalogo[id].categoria=v);
    por("fotos",fotos,(id,v)=>fotosV2[id]=v);
    const juntar=[...cfg.unir];
    for(const [o,alvo] of Object.entries(cfg.nomes)){
      if(o===alvo)continue;
      if(apelidos.has(o)&&apelidos.has(alvo)&&porNome.has(o)&&porNome.has(alvo)){const a=[...porNome.get(alvo)][0];for(const b of porNome.get(o))juntar.push({a,b,k:alvo})}
      else pendentes.push({tipo:"nomes",chave:o,valor:alvo});
    }
    const {nomes,cats,titulos,nao,lista,unir,vistos,...resto}=cfg;
    return {versao:2,notas:notas.map(notaV2),catalogo,vinculos:{juntar,separar:cfg.separar||[]},familias:cfg.familias||{},avisos:{...vistos},
      prefs:{janelaDias:cfg.janela||90,economiaMinima:cfg.ecoMin??null,custoSegundaViagem:cfg.viagem??null},cfg:resto,fotos:fotosV2,
      lista:lista.map(({k,...i})=>({...i,produto:k?rep(k):null,chaveV1:k??null})),
      naoSaoIguais:Object.keys(nao),pendentes};
  });
}
function deV2(b){
  const c={...CFG_BASE(),...b.cfg,unir:[...(b.vinculos?.juntar||[])]},f={},semChave=[];
  if(b.prefs?.janelaDias&&b.prefs.janelaDias!==90)c.janela??=b.prefs.janelaDias;
  if(b.vinculos?.separar?.length)c.separar??=b.vinculos.separar;
  if(Object.keys(b.familias||{}).length)c.familias??=b.familias;
  if(Object.keys(b.avisos||{}).length)c.vistos={...b.avisos};
  for(const k of b.naoSaoIguais||[])c.nao[k]=1;
  for(const [id,p] of Object.entries(b.catalogo||{})){
    if(!p.chaveV1){semChave.push([id,p]);continue}
    if(p.nome)c.titulos[p.chaveV1]=p.nome;if(p.categoria)c.cats[p.chaveV1]=p.categoria;if(b.fotos?.[id])f[p.chaveV1]=b.fotos[id];
  }
  c.lista=(b.lista||[]).map(({produto,chaveV1,...i})=>({...i,k:chaveV1??null,_id:produto}));
  for(const x of b.pendentes||[]){if(x.tipo==="fotos")f[x.chave]=x.valor;else c[x.tipo][x.chave]=x.valor}
  const e={notas:b.notas.map(notaV1),cfg:c,fotos:f};
  // entradas sem a chave antiga: localiza o produto pelo identificador
  return comEstado(e,()=>{
    const chave=new Map();for(const n of notas)for(const it of n.itens)chave.set(idItem(n,it),chaveItem.get(it));
    for(const [id,p] of semChave){const k=chave.get(id);if(!k)continue;if(p.nome)c.titulos[k]=p.nome;if(p.categoria)c.cats[k]=p.categoria;if(b.fotos?.[id])f[k]=b.fotos[id]}
    c.lista=c.lista.map(({_id,...i})=>({...i,k:i.k??chave.get(_id)??null}));
    return e;
  });
}
// aceita backup v1 ou v2 e devolve no formato que o app usa hoje
function lerBackup(b){
  if(b?.versao===2)return deV2(b);
  if(b?.versao||!Array.isArray(b?.notas))throw Error("backup");
  return {notas:b.notas,cfg:b.cfg||{},fotos:b.fotos||{}};
}

