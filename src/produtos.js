// ---------- produtos ----------
const limpo=s=>s.toUpperCase().replace(/\s+/g," ").trim();
// tamanho da embalagem a partir do nome: "500G", "1L", "1 5L", "6X90G"
function embalagem(nome){
  if(/SACOLA/.test(nome))return null;
  const m=nome.match(/(?:\b(\d+) ?X ?|\b)(\d+(?:[ .,]\d)?) ?(KG|G|ML|L)\b(?! ?\d)/);
  if(!m)return null;
  let v=parseFloat(m[2].replace(/[ ,]/,"."))*(m[1]?+m[1]:1);
  if(!v)return null;
  return m[3]==="G"?{v:v/1000,u:"kg"}:m[3]==="KG"?{v,u:"kg"}:m[3]==="ML"?{v:v/1000,u:"L"}:{v,u:"L"};
}
const CATS=["Mercearia","Carnes e frios","Laticínios","Bebidas","Doces e lanches","Hortifruti","Padaria","Limpeza","Higiene","Casa e utilidades","Outros"];
const REGRAS=[["Outros",/SACOLA/],["Casa e utilidades",/CANECA|TIGEL|RALADOR|PULV|ESPETO|TOALHA PAP|PAPEL TOALHA|COPO|PRATO|PANELA|FOSFORO|GUARDANAPO/],["Limpeza",/LIMP|DETERG|AMACIANTE|SABAO|SANIT|DESINF|ESPONJA|VEJA|ALVEJ/],["Higiene",/SAB NIVEA|SABONETE|DESOD|SHAMP|CONDIC|CREME DENTAL|PAPEL HIG|ABSORV|ESCOVA/],["Bebidas",/^REF |REFRI|SUCO|CERVEJA|AGUA |VINHO|CAFE|CHA /],["Carnes e frios",/CARNE|BISTECA|LINGUI|FRANGO|FILE|SASSAMI|PRESUNTO|MORTADELA|SALSICHA|BACON|PEIXE/],["Laticínios",/LEITE|QUEIJO|IOG|MANTEIGA|REQUEIJ|CREME LEITE/],["Padaria",/PAO |BOLO|CHURROS|ROTISS/],["Doces e lanches",/BISC|COOKIE|CHOC|WAFER|BALA|SORVETE|SALGAD/],["Hortifruti",/BANANA|TOMATE|CEBOLA|BATATA|ALFACE|LARANJA|MACA |ALHO|CENOURA|LIMAO/],["Mercearia",/ARROZ|FEIJAO|MAC |MACARR|VINAG|ATUM|SARDINHA|MOLHO|ERVILH|MILHO|OLEO|ACUCAR|SAL |FARINHA|KININO|TEMPERO/]];

// correções que valem antes do NCM (a escolha manual continua ganhando)
const CORRIGE=[["Limpeza",/AGUA SANIT|\bAMAC|GEL ADES|^ALCOOL/],["Higiene",/ESC DENT|AGUA OXIG/],["Mercearia",/FAROFA|FARINHA/],["Doces e lanches",/DORITOS|SALGAD|RUFFLES|\bLAYS\b/]];

// ---------- nomes gerais e semelhança ----------
const TIPOS=[["AGUA SANIT\\w*","Água sanitária"],["AGUA OXIG\\w*","Água oxigenada"],["AMIDO( DE MILHO)?","Amido de milho"],["DOCE? (DE )?LEITE","Doce de leite"],["DESODORIZ\\w*|PURIF AERO","Aromatizador"],["GEL ADES\\w*","Gel sanitário"],["ALCOOL","Álcool"],["FARINHA( DE)? ROSCA","Farinha de rosca"],["FAROFA","Farofa"],["ROTISS CHURROS|CHURROS","Churros"],["MOLHO|MLH","Molho"],["EXT(RATO)?( DE)? TOM","Extrato de tomate"],["MAC|MACARR\\w*","Macarrão"],["BISC|BOLACHA","Biscoito"],["TOALHA PAP\\w*|PAPEL TOALHA","Papel toalha"],["PAPEL HIG\\w*|P HIG","Papel higiênico"],["VINAG\\w*","Vinagre"],["ATUM","Atum"],["SARDINHA","Sardinha"],["SACOLA","Sacola"],["CREME DE LEITE|CR LEITE|CREME LEITE","Creme de leite"],["LEITE COND\\w*","Leite condensado"],["LEITE","Leite"],["PRESUNTO","Presunto"],["MORTADELA","Mortadela"],["MUSSARELA|MUCARELA","Queijo mussarela"],["QUEIJO","Queijo"],["COOKIES?","Cookies"],["CHOC\\w*","Chocolate"],["WAFER","Wafer"],["CARNE MOIDA","Carne moída"],["BISTECA( SUINA)?","Bisteca"],["LINGUICA","Linguiça"],["SASSAMI|FILE.*SASSAMI","Sassami de frango"],["FRANGO|FGO","Frango"],["REF|REFRI\\w*","Refrigerante"],["ESPETO","Espeto"],["ERVILH\\w*","Ervilha"],["MILHO","Milho"],["KIT SAB\\w*|SAB(ONETE)? (NIVEA|LUX|DOVE|PALMOLIVE)|SABONETE","Sabonete"],["SABAO|LAVA ROUPAS?","Sabão"],["DESOD\\w*","Desodorante"],["SHAMP\\w*","Shampoo"],["COND(ICIONADOR)?","Condicionador"],["CREME DENTAL|CR DENTAL","Creme dental"],["DETERG\\w*","Detergente"],["AMAC\\w*","Amaciante"],["PULV\\w*","Pulverizador"],["TORRADA","Torrada"],["CANECA","Caneca"],["TIGELA?","Tigela"],["RALADOR","Ralador"],["LIMP(ADOR)?","Limpador"],["ARROZ","Arroz"],["FEIJAO","Feijão"],["CAFE","Café"],["ACUCAR","Açúcar"],["OLEO","Óleo"],["SAL","Sal"],["FARINHA","Farinha"],["MAIONESE","Maionese"],["KETCHUP","Ketchup"],["IOG\\w*","Iogurte"],["MANTEIGA","Manteiga"],["MARGARINA","Margarina"],["REQUEIJ\\w*","Requeijão"],["PAO","Pão"],["CERVEJA|CERV","Cerveja"],["SUCO","Suco"],["AGUA","Água"],["BANANA","Banana"],["TOMATE","Tomate"],["CEBOLA","Cebola"],["BATATA","Batata"],["ALHO","Alho"],["MACA","Maçã"],["LARANJA","Laranja"],["OVOS?","Ovos"]].map(([r,n])=>[new RegExp("\\b(?:"+r+")\\b"),n]);
const RUIDO=new Set("UN UND KG G ML L LT TP PCT PC CX PAR LC PRAT CSA LEI SP LAR KIT DE DA DO COM C".split(" "));
const titulo=t=>t.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase());
// o nome de fora só vale se tiver ao menos uma palavra (ou abreviação) em comum com a nota
const palavras=t=>sa(String(t)).split(/[^A-Z0-9]+/).filter(w=>w.length>2&&!RUIDO.has(w)&&!/^\d/.test(w));
function combina(cat,origs){
  const a=palavras(cat.nome+" "+(cat.marca||"")),b=[...origs].flatMap(o=>palavras(abreviar(o)));
  return a.some(x=>b.some(y=>x.startsWith(y)||y.startsWith(x)));
}
// nome em caixa alta ou todo minúsculo é reescrito
const arrumar=t=>{t=String(t).trim();if(t===t.toUpperCase())t=titulo(t).replace(/(\d)l\b/g,"$1L");return t.charAt(0).toUpperCase()+t.slice(1)};
const ehSacola=p=>/\bSACOLA\b|\bSAC\b.*\bREUTIL/.test([...p.origs].join(" "));
const abreviar=s=>s.toUpperCase().replace(/^\s*(\*K\*|APP\d+)\s+/,"").replace(/\bTORR\b/g,"TORRADA").replace(/\bREFR\b/g,"REFRI").replace(/\bORIGIGINAL\b/g,"ORIGINAL").replace(/\bSPRI\b/g,"SPRITE").replace(/\bTRA\b/g,"TRADICIONAL").replace(/\b(QJO|QUEIJO)\s+MUSS(ARELA)?\b/g,"MUSSARELA").replace(/\bLTE\b/g,"LEITE").replace(/\bQJO\b/g,"QUEIJO").replace(/\bMUSS\b/g,"MUSSARELA").replace(/\bCR (DE )?LEITE\b/g,"CREME DE LEITE");
function nomear(raw){
  raw=abreviar(raw);
  const sem=raw.replace(/\bSACOLA.*$/,"SACOLA").replace(/(\b\d+ ?X ?|\b)\d+([ .,]\d)? ?(KG|G|ML|L|UN)\b/g," ");
  // vence a regra que aparece primeiro no nome (o tipo costuma vir antes da marca)
  let tipo="",m=null;
  for(const [re,n] of TIPOS){const x=sem.match(re);if(x&&(!m||x.index<m.index)){m=x;tipo=n}}
  const marca=(m?sem.replace(m[0]," "):sem).split(/\s+/).filter(w=>w.length>1&&!RUIDO.has(w)&&!/^\d+$/.test(w));
  const e=embalagem(raw);
  const tam=e?(e.v<1?qtd(e.v*1000)+(e.u==="kg"?" g":" ml"):qtd(e.v)+" "+e.u):"";
  if(!tipo)return {tipo:titulo(marca.join(" ")||raw),marca:[],tam};
  return {tipo,marca,tam};
}
const detalhe=n=>[titulo(n.marca.join(" ")),n.tam].filter(Boolean).join(" · ");
const bigramas=t=>{const r=new Set();t=t.replace(/\W/g,"");for(let i=0;i<t.length-1;i++)r.add(t.slice(i,i+2));return r};
const inter=(a,b)=>[...a].filter(x=>b.has(x)).length;
function semelhanca(a,b){
  let melhor=0;
  for(const x of a.origs)for(const y of b.origs){
    const A=nomear(x),B=nomear(y),ea=embalagem(x),eb=embalagem(y);
    const ma=new Set(A.marca),mb=new Set(B.marca),uni=new Set([...ma,...mb]).size;
    const bx=bigramas(x),by=bigramas(y),dice=2*inter(bx,by)/(bx.size+by.size||1);
    let v=A.tipo===B.tipo?.55+.35*(uni?inter(ma,mb)/uni:1)+(A.tam===B.tam?.1:0):dice*.75;
    if(ea&&eb&&ea.u!==eb.u)v-=.2;
    melhor=Math.max(melhor,v);
  }
  return melhor;
}
const par=(a,b)=>[a.k,b.k].sort().join(" | ");
function sugestoes(P){
  const r=[];
  const tam=p=>new Set([...p.origs].map(o=>{const e=embalagem(o);return e?e.v+e.u:""}).filter(Boolean));
  const Q=P.filter(p=>!p.sacola).map(p=>({p,t:tam(p)}));
  for(let i=0;i<Q.length;i++)for(let j=i+1;j<Q.length;j++){
    const a=Q[i].p,b=Q[j].p;
    // fora: unidades diferentes, tamanhos diferentes ou preço mais que o dobro
    if(a.un!==b.un||Math.max(a.medio,b.medio)>2*Math.min(a.medio,b.medio))continue;
    if(Q[i].t.size&&Q[j].t.size&&![...Q[i].t].some(x=>Q[j].t.has(x)))continue;
    const v=semelhanca(a,b);
    if(v>=.75&&!cfg.nao[par(a,b)])r.push({a,b,v,outro:[...b.lojas.keys()].some(k=>!a.lojas.has(k))||[...a.lojas.keys()].some(k=>!b.lojas.has(k))});
  }
  // primeiro os que ajudam a comparar mercados
  return r.sort((x,y)=>y.outro-x.outro||y.v-x.v);
}

