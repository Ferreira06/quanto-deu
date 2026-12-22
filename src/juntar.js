// ---------- juntar e fotos ----------
let jSel=new Set(),jBusca="",jOrd="par",jLim=30,jBase=null,jAviso="",orgAba="sug",sugOrd="par",sugLim=10,fotoPulos=new Set(),fotoAtual=null;
const zerarJuntar=()=>{jSel=new Set();jBusca="";jLim=30;jAviso=""};
const termos=p=>new Set([...p.origs].flatMap(o=>palavras(abreviar(o))));
const ncms=p=>new Set(p.compras.map(c=>c.it.m).filter(Boolean));
const eans=p=>[...p.ids].filter(i=>i[0]==="E").map(i=>i.slice(2));
const tamanhos=p=>new Set([...p.origs].map(o=>{const e=embalagem(o);return e?qtd(e.v)+" "+e.u:""}).filter(Boolean));
// parecença: nome, palavras em comum (inclusive abreviadas), NCM e prefixo do código de barras
function parecido(a,b){
  const A=[...termos(a)],B=[...termos(b)],iguais=A.filter(x=>B.some(y=>x.startsWith(y)||y.startsWith(x)));
  const na=[...ncms(a)],nb=[...ncms(b)],ncm=na.some(x=>nb.includes(x)),classe=na.some(x=>nb.some(y=>x.slice(0,4)===y.slice(0,4)));
  const fab=eans(a).some(x=>eans(b).some(y=>x.slice(0,9)===y.slice(0,9)&&x.startsWith("0789")));
  const v=semelhanca(a,b)+.5*iguais.length/(Math.min(A.length,B.length)||1)+(ncm?.2:classe?.1:0)+(fab?.08:0);
  const porque=[iguais.length&&"em comum: "+iguais.slice(0,3).join(", ").toLowerCase(),ncm&&"mesmo NCM",fab&&"mesmo fabricante"].filter(Boolean).join(" · ");
  return {v,porque};
}
// o que pede cuidado antes de juntar
function diferencas(l){
  const d=[];
  if(new Set(l.map(p=>p.un)).size>1)d.push("um é vendido por peso e outro por unidade");
  const t=new Set(l.flatMap(p=>[...tamanhos(p)]));if(t.size>1)d.push("tamanhos diferentes ("+[...t].join(", ")+")");
  return d;
}
function linhasJuntar(){
  const P=pCache||=produtos(notas),base=P.find(p=>p.k===jBase)||P.find(p=>p.k===[...jSel][0]),q=sa(jBusca.trim());
  let L=P.filter(p=>!p.sacola&&p.k!==jBase&&(!q||sa([p.titulo,p.det,...p.origs,...[...p.ids].map(i=>i.slice(2)),...ncms(p),...[...p.lojas.values()].map(l=>l.loja)].join(" ")).includes(q)));
  const nota=new Map(base?L.map(p=>[p.k,parecido(base,p)]):[]);
  const az=(a,b)=>a.titulo.localeCompare(b.titulo,"pt-BR")||a.det.localeCompare(b.det,"pt-BR");
  L.sort((a,b)=>(!jBase&&jSel.has(b.k))-(!jBase&&jSel.has(a.k))||(jOrd==="par"&&base?nota.get(b.k).v-nota.get(a.k).v:0)||az(a,b));
  const marcados=P.filter(p=>p.k===jBase||jSel.has(p.k)),dif=diferencas(marcados),resto=L.length-jLim;
  const barra=marcados.length>1?`<div class="msg"><b>${marcados.length} produtos marcados</b>${dif.length?`<br>⚠️ Confira: ${esc(dif.join("; "))}.`:""}<p><label>Nome do grupo <input id="jnome" value="${esc((base||marcados[0]).titulo)}"></label></p><button class="pri" data-jfazer="1">${dif.length&&jAviso?"Juntar mesmo assim":"Juntar marcados"}</button> <button data-jlimpar="1">Desmarcar</button></div>`:"";
  return barra+(L.slice(0,jLim).map(p=>{const n=nota.get(p.k);return `<label class="li toque" style="display:flex;flex-direction:row;align-items:flex-start;gap:12px;text-align:left"><input type="checkbox" style="width:22px;height:22px;flex:none;margin:2px 0 0" data-jmarca="${esc(p.k)}" ${jSel.has(p.k)?"checked":""}><span style="flex:1;min-width:0"><b>${esc(p.titulo)}</b> <span class="mut">${esc(p.det)}</span><span class="mut" style="display:block">${esc([...p.origs].join(" · "))}<br>${brl(p.medio)}/${p.un} · ${esc([...p.lojas.values()].map(l=>l.loja).join(", "))}<br>cód. ${esc([...p.ids].map(i=>i.slice(2).split("|").at(-1)).join(", "))}${n?.porque?`<br><span class="good">${esc(n.porque)}</span>`:""}</span></span></label>`}).join("")||'<p class="mut">Nenhum produto com essa busca.</p>')
    +(resto>0?`<button data-jmais="1">Ver mais (${resto} restantes)</button>`:"");
}
function escolherJuntar(base){
  if(jBase!==base){jBase=base;zerarJuntar()}
  return `<p><input id="jbusca" type="search" placeholder="Buscar por nome, código ou mercado" aria-label="Buscar para juntar" value="${esc(jBusca)}" style="width:100%"></p>
  <p class="row" style="justify-content:flex-start">${[["par","Mais parecidos"],["az","A–Z"]].map(([v,r])=>`<button data-jord="${v}" class="${jOrd===v?"pri":""}">${r}</button>`).join("")}</p>
  ${base?"":'<p class="mut">Marque um produto: os parecidos com ele sobem para o topo.</p>'}<div id="jlista">${linhasJuntar()}</div>`;
}
const atualizarJuntar=()=>{const el=$("#jlista");if(el)el.innerHTML=linhasJuntar()};
function fazerJuntar(){
  const P=produtos(notas),m=P.filter(p=>p.k===jBase||jSel.has(p.k));if(m.length<2)return;
  if(diferencas(m).length&&!jAviso){jAviso="1";const n=$("#jnome").value;atualizarJuntar();$("#jnome").value=n;return}
  const base=m.find(p=>p.k===jBase)||m.find(p=>p.k===[...jSel][0]),x=[...base.ids][0],nome=$("#jnome").value.trim();
  cfg.unir=[...(cfg.unir||[]),...m.flatMap(p=>[...p.ids]).filter(i=>i!==x).map(i=>({a:x,b:i,k:base.k,t:Date.now()}))];
  if(nome)cfg.titulos[base.k]=nome;
  for(const p of m)if(p!==base){delete cfg.titulos[p.k];if(!fotos[base.k]&&fotos[p.k])gravarFoto(base.k,fotos[p.k])}
  const naTelaDoProduto=!!jBase;zerarJuntar();jBase=null;
  if(naTelaDoProduto)sel=produtos(notas).find(p=>p.ids.has(x)).k;
  gravarCfg();
}
// ---------- fila de fotos ----------
const linkGoogle=p=>"https://www.google.com/search?tbm=isch&q="+encodeURIComponent(abreviar([...p.origs][0]).toLowerCase());
function filaFotos(){
  const F=produtos(notas).filter(p=>!p.sacola&&!fotos[p.k]).sort((a,b)=>b.vezes-a.vezes||b.gasto-a.gasto);
  let p=F.find(p=>!fotoPulos.has(p.k));if(!p&&F.length){fotoPulos.clear();p=F[0]}
  fotoAtual=p?.k||null;
  if(!p)return '<div class="panel"><p>Todos os produtos têm foto.</p></div>';
  return `<div class="panel"><h3>${F.length} produto(s) sem foto</h3>${lkProd(p,"<br>"+esc([...p.origs].join(" · ")))}
  <p><a class="btn pri" href="${esc(linkGoogle(p))}" target="_blank" rel="noopener">1. Abrir no Google Imagens</a></p>
  <p>${celular()?"2. Toque e segure a imagem, escolha <b>Baixar imagem</b>, volte aqui e toque em <b>Enviar arquivo</b>.":"2. Clique com o botão direito na imagem, escolha <b>Copiar imagem</b>, volte aqui e aperte <b>Ctrl+V</b>."}</p>
  <div class="row" style="justify-content:flex-start"><label class="btn">Enviar arquivo<input type="file" id="filafoto" accept="image/*" hidden></label><button data-pula="1">Pular</button></div><p class="mut" id="colaraviso"></p></div>`;
}
async function colarFoto(e){
  const naFila=aba()==="juntar"&&orgAba==="fotos",noProduto=aba()==="produtos"&&sel;
  const k=naFila?fotoAtual:noProduto?sel:null;if(!k)return;
  const img=[...(e.clipboardData?.items||[])].find(i=>i.type.startsWith("image/")),texto=(e.clipboardData?.getData("text")||"").trim();
  const emCampo=e.target.matches?.("input,textarea");
  if(!img&&(emCampo||!fotoOk(texto)))return;
  e.preventDefault();
  try{await gravarFoto(k,img?await reduzir(img.getAsFile()):texto);render()}
  catch(x){const el=$("#colaraviso");if(el)el.textContent="Não consegui ler essa imagem."}
}
document.addEventListener("paste",colarFoto);

// as sugestões custam caro: só recalcula quando produtos ou escolhas mudam
let paresCache={chave:"",v:[]};
function paresSugeridos(){
  const P=produtos(notas),chave=JSON.stringify([P.map(p=>[p.k,p.titulo,p.ids.size,p.compras.length]),cfg.nao]);
  if(chave!==paresCache.chave)paresCache={chave,v:sugestoes(P)};
  return paresCache.v;
}
function telaJuntar(){
  const abas=`<p class="row" style="justify-content:flex-start">${[["sug","Sugestões"],["esc","Juntar escolhendo"],["fotos","Fotos que faltam"]].map(([v,r])=>`<button data-org="${v}" class="${orgAba===v?"pri":""}">${r}</button>`).join("")}</p>`;
  if(orgAba==="esc")return abas+`<div class="panel">${escolherJuntar(null)}</div>`;
  if(orgAba==="fotos")return abas+filaFotos();
  const S=paresSugeridos(),n=Object.keys(cfg.nao).length;
  const lado=p=>`<div class="prod">${thumb(p)}<div><button class="lk" data-prod="${esc(p.k)}">${esc(p.titulo)}</button><div class="mut">${esc([...p.origs].join(" · "))}<br>${brl(p.medio)}/${p.un} · ${esc([...p.lojas.values()].map(l=>l.loja).join(", "))}</div></div></div>`;
  const av=pendentes.length?`<div class="panel"><h3>Confira depois da correção</h3><p class="mut">Estas escolhas eram de um produto que o app juntava por engano. Nada foi apagado; refaça no produto certo.</p><ul>${pendentes.map(t=>`<li>${esc(t)}</li>`).join("")}</ul><button id="vistos">Já conferi</button></div>`:"";
  const fam=cfg.familias||{},V=S.filter(x=>!(fam[x.a.k]&&fam[x.a.k]===fam[x.b.k]));
  if(sugOrd==="az")V.sort((a,b)=>a.a.titulo.localeCompare(b.a.titulo,"pt-BR"));else V.sort((a,b)=>b.v-a.v||b.outro-a.outro);
  const P=produtos(notas),outros=P.filter(p=>p.cat==="Outros");
  const nm=nomeador();
  const feitas=[...new Set((cfg.unir||[]).map(j=>j.k))].map(k=>["unir",k,"Juntado: "+nm(k)]).concat(
    Object.entries(cfg.nomes).filter(([a,b])=>a!==b).map(([a,b])=>["nome",a,`Juntado: ${nm(a)} com ${nm(b)}`]),
    (cfg.separar||[]).map(c=>["sep",c,"Separado: "+nm(c)]),Object.entries(fam).map(([k,f])=>["fam",k,`Família ${f}: ${nm(k)}`]));
  const rever=P.filter(p=>!p.sacola&&p.vezes>1).map(p=>({p,m:[p.recusado&&`nome do Open Food Facts recusado (“${p.recusado}”)`,[...p.origs].some(o=>o===p.titulo.toUpperCase())&&"nome ainda como na nota",!fotos[p.k]&&"sem foto",/gstatic\.com/.test(fotos[p.k]||"")&&"foto de miniatura do Google, pode sumir"].filter(Boolean)})).concat(
    P.filter(p=>p.recusado&&p.vezes<2).map(p=>({p,m:[`nome do Open Food Facts recusado (“${p.recusado}”)`]}))).filter(x=>x.m.length&&cfg.conferido?.[x.p.k]!==x.m.join()).sort((a,b)=>!!b.p.recusado-!!a.p.recusado||b.p.vezes-a.p.vezes);
  const fila=rever.length?`<details class="panel" id="fila"><summary>Nomes e fotos a conferir: ${rever.length}</summary>${rever.slice(0,20).map(({p,m})=>`<div class="li">${lkProd(p,"<br>"+esc(m.join(" · ")))}<button data-ok-nome="${esc(JSON.stringify([p.k,m.join()]))}">Está certo</button></div>`).join("")}</details>`:"";
  const lista=V.length?`<div class="panel"><b>${V.length} par(es) para revisar</b><p class="row" style="justify-content:flex-start">${[["par","Mais parecidos"],["az","A–Z"]].map(([v,r])=>`<button data-sugord="${v}" class="${sugOrd===v?"pri":""}">${r}</button>`).join("")}</p>
  ${V.slice(0,sugLim).map((x,i)=>{const d=diferencas([x.a,x.b]),k=esc(par(x.a,x.b));return `<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px"><div class="par">${lado(x.a)}${lado(x.b)}</div>${d.length?`<p class="mut">⚠️ ${esc(d.join("; "))}</p>`:""}
  <div class="row" style="justify-content:flex-start"><label>Nome do grupo <input id="nj${i}" value="${esc(x.a.titulo)}"></label><button class="pri" data-junta="${k}" data-campo="nj${i}">É o mesmo produto</button><button data-fam="${k}">É parecido</button><button data-nao="${k}">Não</button></div></div>`}).join("")}
  ${V.length>sugLim?`<p><button data-sugmais="1">Ver mais (${V.length-sugLim} restantes)</button></p>`:""}</div>`:'<div class="panel"><p>Nenhum par para revisar agora.</p></div>';
  return abas+av+fila+lista
  +(conflitos.length?`<div class="panel"><h3>Mesmo código do mercado, códigos de barras diferentes</h3><p class="mut">Ficaram separados.</p><ul>${conflitos.map(c=>`<li>${esc(c[1])}</li>`).join("")}</ul></div>`:"")
  +(outros.length?`<div class="panel"><h3>${outros.length} produto(s) sem categoria</h3>${outros.slice(0,8).map(p=>lkProd(p)).join("")}</div>`:"")
  +(feitas.length?`<div class="panel"><h3>Suas escolhas</h3>${feitas.map(([t,v,r])=>`<p>${esc(r)} <button data-desfaz="${esc(JSON.stringify([t,v]))}">Desfazer</button></p>`).join("")}</div>`:"")
  +(n?`<button id="revernao">Rever ${n} sugestão(ões) descartada(s)</button>`:"");
}

const atual=k=>{const r=cfg.nomes[k]||k;return apelidos.get(r)||r};
const naLista=k=>cfg.lista.some(i=>i.k&&atual(i.k)===k&&!i.ok);
const novoItem=o=>{cfg.lista.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ok:false,...o})};
function addProduto(k){const p=produtos(notas).find(x=>x.k===k);if(!p||naLista(k))return;const q=p.q/p.compras.length;novoItem({k,nome:p.titulo,q:p.un==="un"?Math.max(1,Math.round(q)):Math.round(q*100)/100});gravarCfg()}
// frequentes, sem falar em intervalo: avisos de reposição seguem só a regra de "Para repor"
function sugeridos(P){
  return P.filter(p=>!p.sacola&&!naLista(p.k)&&!cfg.naoAvisar?.[p.k]&&!["Casa e utilidades","Outros"].includes(p.cat))
    .map(p=>{const d=new Set(p.compras.map(c=>c.data.slice(0,10))).size;return {p,d,porque:d>1?`comprado em ${d} datas`:""}})
    .sort((a,b)=>b.d-a.d||b.p.gasto-a.p.gasto).slice(0,10);
}
let modoMercado=false;
// repor: alerta só com 3 datas ou mais; com 2, apenas indicação discreta
function esquecidos(P){
  const dia=d=>Date.parse(d.slice(0,10))/864e5,hoje=Math.floor(Date.now()/864e5);
  return P.flatMap(p=>{
    const ds=[...new Set(p.compras.map(c=>dia(c.data)))];
    if(p.sacola||ds.length<2||naLista(p.k)||cfg.naoAvisar?.[p.k]||cfg.adiar?.[p.k]>Date.now())return [];
    const cada=Math.round(mediana(ds.slice(1).map((d,i)=>d-ds[i]))),passou=hoje-ds.at(-1),forte=ds.length>2;
    return passou>(forte?1.5*cada:cada)?[{p,cada,passou,forte}]:[];
  });
}
function painelRepor(P){
  const E=esquecidos(P),f=E.filter(e=>e.forte),d=E.filter(e=>!e.forte);
  return `<div class="panel"><h2>Para repor</h2>${f.map(({p,cada,passou})=>`<div class="li">${lkProd(p)}<p style="width:100%;margin:0">Você costuma comprar a cada ${cada} dias. Já se passaram ${passou}. Talvez esteja na hora de repor.</p><button data-add="${esc(p.k)}">Adicionar à lista</button><button data-depois="${esc(p.k)}">Lembrar depois</button><button data-nunca="${esc(p.k)}">Não avisar mais</button></div>`).join("")||'<p class="mut">Nenhum alerta. Alertas pedem compras em 3 datas.</p>'}
  ${d.length?`<details><summary class="mut">Indícios de baixa confiança (2 datas): ${d.length}</summary>${d.map(({p})=>`<div class="li">${lkProd(p)}<button data-add="${esc(p.k)}">Adicionar à lista</button></div>`).join("")}</details>`:""}</div>`;
}
// com permissão no item, vale o menor preço recente entre os produtos da mesma família (mesma unidade)
function efetivo(p,i,mapa){
  const f=p&&cfg.familias?.[p.k];if(!f||!i.sub)return p;
  const M=new Map();
  for(const x of mapa.values())if(cfg.familias[x.k]===f&&x.un===p.un)for(const l of x.recentes){const a=M.get(l.lk);if(!a||l.pu<a.pu)M.set(l.lk,{...l,sub:x.k===p.k?"":x.titulo})}
  return {...p,recentes:[...M.values()].sort((a,b)=>a.pu-b.pu)};
}
function custos(mapa){
  const cesta=cfg.lista.filter(i=>!i.ok).map(i=>({p:efetivo(i.k&&mapa.get(atual(i.k))||null,i,mapa),q:i.q}));
  if(!cesta.length)return "";
  const L=new Map(notas.map(n=>[chaveLoja(n),loja(n)]));
  const tot=[...L].map(([k,n])=>{const x=cesta.flatMap(c=>{const l=c.p?.recentes.find(m=>m.lk===k);return l?[{v:c.q*l.pu,d:l.data}]:[]});return {n,q:x.length,v:soma(x,y=>y.v),d:x.map(y=>y.d).sort()}}).filter(m=>m.q).sort((a,b)=>b.q-a.q);
  let melhor=null;const ks=[...L.keys()];
  ks.forEach((a,i)=>ks.slice(i+1).forEach(b=>{const r=compararCesta(cesta,a,b,true);if(!r.suficiente)return;
    const bruta=Math.min(r.ca,r.cb)-soma(r.itens,x=>x.q*Math.min(x.pa.pu,x.pb.pu));
    if(!melhor||bruta>melhor.bruta)melhor={r,bruta,a:L.get(a),b:L.get(b)}}));
  let div='<p class="mut">Dados insuficientes para sugerir dividir a compra.</p>';
  if(melhor){
    if(cfg.viagem==null||cfg.ecoMin==null)div='<p class="mut">Informe o custo da 2ª viagem e a economia mínima.</p>';
    else{const liq=melhor.bruta-cfg.viagem,r=melhor.r;div=liq>0&&liq>=cfg.ecoMin?`<p><b>Dividir entre ${esc(melhor.a)} e ${esc(melhor.b)} economiza ${brl(liq)}</b></p><p class="mut">Já descontada a viagem. Base: ${r.itens.length} de ${r.total} itens (${r.cobertura.toFixed(0)}%), preços de ${dt(r.de)} a ${dt(r.ate)}.</p>`:'<p class="mut">Dividir a compra não atinge a sua economia mínima.</p>'}
  }
  return `<div class="panel"><h2>Custo por mercado</h2>${tot.map(m=>{const cob=m.q/cesta.length*100;return `<p><b>${esc(m.n)}: ${brl(m.v)}</b>${cob<minCob()||m.q<minComum()?" (dados insuficientes)":""}<br><span class="mut">${m.q} de ${cesta.length} itens (${cob.toFixed(0)}%), preços de ${dt(m.d[0])} a ${dt(m.d.at(-1))}</span></p>`}).join("")||'<p class="mut">Sem preços recentes para a lista.</p>'}
  <h3>Dividir a compra</h3>${div}<p><label>Custo da 2ª viagem R$ <input id="viagem" type="number" min="0" value="${cfg.viagem??""}"></label></p><p><label>Economia mínima R$ <input id="ecoMin" type="number" min="0" value="${cfg.ecoMin??""}"></label></p></div>`;
}
function telaLista(){
  if(modoMercado){
    const m=new Map(produtos(notas).map(p=>[p.k,p])),G=new Map(),feitos=cfg.lista.filter(i=>i.ok).length;
    for(const i of [...cfg.lista].sort((a,b)=>a.ok-b.ok)){const p=m.get(atual(i.k)),c=p?.cat||"Outros";if(!G.has(c))G.set(c,[]);G.get(c).push({i,p})}
    return `<div class="panel mercado"><button id="modo">Sair do modo mercado</button><h2>${feitos} de ${cfg.lista.length}</h2>${[...G].sort((a,b)=>a[1].every(x=>x.i.ok)-b[1].every(x=>x.i.ok)||CATS.indexOf(a[0])-CATS.indexOf(b[0])).map(([c,l])=>`<h3>${c}</h3>${l.map(({i,p})=>`<label class="li ${i.ok?"ok":""}"><input type="checkbox" data-ok="${esc(i.id)}" ${i.ok?"checked":""}><span>${esc(p?.titulo||i.nome)} · ${qtd(i.q)} ${p?p.un:"un"}</span></label>`).join("")}`).join("")||"<p>A lista está vazia.</p>"}</div>`}
  const P=produtos(notas),mapa=new Map(P.map(p=>[p.k,p])),G=new Map();let total=0,com=0,sem=0,de="",ate="";
  for(const i of cfg.lista){
    const p=efetivo(i.k&&mapa.get(atual(i.k)),i,mapa),l=p&&p.recentes[0],g=l?l.loja:"Sem preço recente",v=l?l.pu*i.q:0;
    if(!i.ok){total=soma([total,v],y=>y);if(l){com++;if(!de||l.data<de)de=l.data;if(l.data>ate)ate=l.data}else sem++}
    if(!G.has(g))G.set(g,[]);G.get(g).push({i,p,v});
  }
  return `<p><button class="pri" id="modo">Modo mercado</button></p><div class="panel"><div class="row"><h2>Lista de compras</h2><span>Estimativa <b>${brl(total)}</b></span></div>
  ${com+sem?`<p class="mut">Menor preço recente de cada item. Base: ${com} de ${com+sem} item(ns), cobertura ${(com/(com+sem)*100).toFixed(0)}%${de?`, preços de ${dt(de)} a ${dt(ate)}`:""}.</p>`:""}
  <p class="row" style="justify-content:flex-start"><input id="novo" list="dlprod" autocomplete="off" placeholder="Escreva um item" aria-label="Novo item"><button class="pri" id="addlivre">Adicionar</button></p><datalist id="dlprod">${P.filter(p=>!p.sacola).map(p=>`<option value="${esc(p.titulo)}">`).join("")}</datalist>
  ${[...G].map(([g,l])=>`<h3 style="margin-top:14px">${l[0].p?.recentes[0]?ponto(l[0].p.recentes[0].lk):""}${esc(g)}</h3>${l.map(({i,p,v})=>`<div class="li item ${i.ok?"ok":""}"><label class="toque"><input type="checkbox" data-ok="${esc(i.id)}" id="ok-${esc(i.id)}" ${i.ok?"checked":""} aria-label="Comprado"></label>
  <div class="prod">${p?thumb(p):""}<div>${esc(p?p.titulo:i.nome)}<div class="mut">${p?esc(p.det):""}${p?.recentes[0]?" · preço de "+dt(p.recentes[0].data):""}${p?.recentes[0]?.sub?" · substituto: "+esc(p.recentes[0].sub):""}</div>${p&&cfg.familias?.[p.k]?`<label class="mut"><input type="checkbox" data-sub="${esc(i.id)}" ${i.sub?"checked":""}> aceito substitutos (${esc(cfg.familias[p.k])})</label>`:""}</div></div>
  <label class="qt"><input type="number" min="0" step="any" data-qt="${esc(i.id)}" id="qt-${esc(i.id)}" value="${+i.q||0}"> ${p?p.un:"un"}</label><span>${v?brl(v):""}</span><button data-tira="${esc(i.id)}" aria-label="Remover">✕</button></div>`).join("")}`).join("")||'<p class="mut">A lista está vazia. Adicione um item ou use as sugestões abaixo.</p>'}
  ${cfg.lista.length?'<p class="row" style="justify-content:flex-start"><button id="copiar">Copiar lista</button><button id="limpar">Tirar os comprados</button><span class="mut" id="copiado"></span></p>':""}</div>
  ${custos(mapa)}${painelRepor(P)}<div class="panel"><h2>Sugestões</h2>${sugeridos(P).map(({p,porque})=>`<div class="li">${lkProd(p,porque?"<br>"+porque:"")}<span>${p.recentes[0]?`${brl(p.recentes[0].pu)}/${p.un}<div class="mut">${esc(p.recentes[0].loja)} · ${dt(p.recentes[0].data)}<br>${p.recentes.length} mercado(s)</div>`:'<span class="mut">sem preço recente</span>'}</span><button data-add="${esc(p.k)}">Adicionar</button></div>`).join("")||'<p class="mut">Sem sugestões por enquanto.</p>'}</div>`;
}
function textoLista(){const m=new Map(produtos(notas).map(p=>[p.k,p]));return cfg.lista.filter(i=>!i.ok).map(i=>{const p=i.k&&m.get(atual(i.k));return `- ${p?p.titulo+(p.det?" ("+p.det+")":""):i.nome}: ${qtd(i.q)} ${p?p.un:"un"}${p?.recentes[0]?" · "+p.recentes[0].loja+" em "+dt(p.recentes[0].data):""}`}).join("\n")}

// resumo da importação: um cartão com os totais e uma linha por nota, sem nome de arquivo
function resultadoImport(){
  if(!logs.length)return "";
  const ok=logs.filter(l=>l.nota),erros=logs.filter(l=>l.err),outros=logs.filter(l=>!l.nota&&!l.err&&!l.total);
  const novas=ok.filter(l=>!l.ja).length;
  return `<div class="panel" id="logs">${ok.length?`<h2>✓ ${ok.length} nota(s) importada(s)</h2><p class="mut">${novas} nova(s) · ${ok.length-novas} atualizada(s) · ${erros.length} para conferir</p>`:""}
  ${erros.map(l=>`<div class="msg">⚠️ ${esc(l.t)}</div>`).join("")}${outros.map(l=>`<p>${esc(l.t)}</p>`).join("")}
  ${novas?`<p><button class="pri" data-revisar="${esc(JSON.stringify(ok.filter(l=>!l.ja).map(l=>l.nota.id)))}">Revisar os produtos novos</button></p>`:""}
  ${ok.length?`<details ${ok.length<4?"open":""}><summary>Ver notas</summary>${ok.map(({nota:n,ja})=>`<a class="linha" href="#notas" data-nota="${esc(n.id)}"><span><b>${esc(loja(n))}</b><small>${dt(n.data)} · ${n.itens.length} itens · ${ja?"atualizada":"nova"}</small></span><b>${brl(n.total)}</b></a>`).join("")}</details>`:""}</div>`;
}
function telaAdicionar(){
  const acao=(id,t,s)=>`<button class="acao" id="${id}"><b>${t}</b><small>${s}</small></button>`;
  const arquivo=(id,t,s,attr)=>`<label class="btn acao"><b>${t}</b><small>${s}</small><input type="file" id="${id}" ${attr} hidden></label>`;
  return `${resultadoImport()}
  ${telaFila()}
  <label class="drop panel hero" id="drop"><div class="mais">＋</div><h2>Adicionar notas</h2><p>Toque para escolher ou solte os arquivos aqui<br>PDF, HTML, XML ou TXT</p><input type="file" id="arq" multiple accept=".pdf,.html,.htm,.xml,.txt" hidden></label>
  <h3>Seus dados</h3><div class="acoes">${dl||!ONLINE?acao("bkp2","💾 Baixar backup","Cópia de segurança")+acao("csv","📊 Planilha","Itens em CSV"):""}${arquivo("rest","♻️ Restaurar","A partir de um backup",'accept=".json"')}</div>`;
}

function juntar(a,b,nome){
  const x=[...a.ids][0];cfg.unir=[...(cfg.unir||[]),...[...a.ids,...b.ids].filter(i=>i!==x).map(i=>({a:x,b:i,k:a.k,t:Date.now()}))];
  if(nome)cfg.titulos[a.k]=nome;delete cfg.titulos[b.k];
  if(!fotos[a.k]&&fotos[b.k])gravarFoto(a.k,fotos[b.k]);
  gravarCfg();
}

async function restaurar(arquivo){
  const b=lerBackup(arquivo);
  const boas=b.notas.filter(n=>/^[\w-]{1,100}$/.test(n.id)&&n.id!=="config"&&Array.isArray(n.itens)&&typeof n.data==="string");
  let feitas=0;
  for(const n of boas){if(notas.find(x=>x.id===n.id)?.completa&&!n.completa)continue;await gravarNota(n);feitas++}
  // o que já existe e não está no backup continua; no conflito vale o backup
  const novo={...cfg,...b.cfg};
  for(const k of ["nomes","cats","lojas","titulos","nao","vistos","formas","familias","catalogo","adiar","naoAvisar","conferido"])novo[k]={...cfg[k],...b.cfg[k]};
  const juntos=(a=[],c=[],id)=>[...new Map([...a,...c].map(x=>[id(x),x])).values()];
  novo.lista=juntos(cfg.lista,b.cfg.lista,x=>x.id);
  novo.unir=juntos(cfg.unir,b.cfg.unir,x=>x.a+"\n"+x.b);
  novo.separar=[...new Set([...(cfg.separar||[]),...(b.cfg.separar||[])])];
  novo.orc=+(b.cfg.orc||cfg.orc)||0;
  cfg=novo;
  for(const [k,v] of Object.entries(b.fotos))if(fotoOk(v))await gravarFoto(k,v);
  logs=[{t:feitas+" nota(s) restaurada(s)."+(feitas<boas.length?` ${boas.length-feitas} ignorada(s): já existe versão completa.`:"")}];
  await gravarCfg();
}
async function importar(fontes){
  logs=[];
  for(const [nome,ler] of fontes){
    try{
      const n=await ler(),velha=notas.find(x=>x.id===n.id),ja=!!velha;
      if(velha?.completa&&!n.completa){logs.push({t:`${nome}: ignorada, já existe a versão completa desta nota.`});continue}
      n.imp=new Date().toISOString();
      await gravarNota(n);
      const a=conferir(n);
      logs.push({err:!!a,nota:n,ja,t:`${nome}: ${ja?"nota já existia e foi atualizada":"importada"}. ${loja(n)}, ${dt(n.data)}, ${n.itens.length} itens, ${brl(n.total)}.${a?" Confira: "+a+".":""}`});
    }catch(e){logs.push({err:1,t:`${nome}: ${e.code?"não foi possível salvar. Tente de novo.":e.message}`})}
    render();
  }
  const falhas=logs.filter(l=>l.err).length;
  logs.unshift({total:1,t:`${fontes.length} arquivo(s) processado(s), ${falhas} para conferir.`});render();
}
async function salvar(filename,data){
  if(!ONLINE){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true}
  try{await dl.save({filename,data});return true}catch(e){if(e.code!=="declined"){logs=[{err:1,t:"Não foi possível baixar o arquivo aqui."}];render()}}}

const ABAS=[["resumo","Início"],["mercados","Comparar"],["produtos","Produtos"],["lista","Lista"],["mais","Mais"]];
const ICO={resumo:"M3 11l9-8 9 8v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",mercados:"M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7",produtos:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",lista:"M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",mais:"M5 12h.01M12 12h.01M19 12h.01"};
const ajustes=()=>`<div class="panel"><h2>Ajustes</h2><p class="mut">${window.sair?`Seus dados são sincronizados com a sua conta. <button onclick="sair()">Sair da conta</button>`:"Seus dados ficam neste navegador."} Baixe um backup de vez em quando.</p><p><label>Orçamento mensal R$<input id="orc" type="number" min="0" value="${cfg.orc||""}"></label></p><p><label>Janela de preço (dias)<input id="janela" type="number" min="1" value="${janela()}"></label></p><p><label>Mínimo de produtos em comum<input id="minComum" type="number" min="1" value="${minComum()}"></label></p><p><label>Cobertura mínima na comparação da minha lista (%)<input id="minCob" type="number" min="0" max="100" value="${minCob()}"></label></p></div>`;
const CORES=[["Azul","#2743D3"],["Roxo","#6B3FA0"],["Terracota","#A8482A"],["Rosa","#A8326B"],["Petróleo","#0F5E6E"],["Grafite","#3A4048"],["Verde","#24533A"]];
function tema(){const c=/^#[0-9a-f]{6}$/i.test(cfg.cor||"")?cfg.cor:CORES[0][1],[r,g,b]=[1,3,5].map(i=>parseInt(c.substr(i,2),16)),s=document.documentElement.style;s.setProperty("--base",c);const m=$('meta[name="theme-color"]');if(m)m.content=c;const f=$("#favicon");if(f)f.href="data:image/svg+xml,"+encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='14' fill='@'/><path d='M17 12h30v40l-5-3.5-5 3.5-5-3.5-5 3.5-5-3.5-5 3.5z' fill='#fff'/><path d='M24 24h16M24 32h9' stroke='@' stroke-width='4' stroke-linecap='round'/><circle cx='39' cy='36' r='10' fill='#FFD23F'/><path d='M34.5 36l3 3 6-6' fill='none' stroke='#1B1C22' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/></svg>".replace(/@/g,c));s.setProperty("--onbase",r*.299+g*.587+b*.114>150?"#111216":"#fff")}
const aparencia=()=>`<details class="panel"><summary>🎨 Aparência</summary><div class="cores">${CORES.map(([n,c])=>`<button data-cor="${c}" style="background:${c}" aria-label="${n}" title="${n}" aria-pressed="${(cfg.cor||CORES[0][1])===c}"></button>`).join("")}<label>Outra <input type="color" id="cor" value="${esc(cfg.cor||CORES[0][1])}"></label></div></details>`;
const SUB=["juntar","notas","adicionar"];
const aba=()=>{const h=location.hash.slice(1);return SUB.includes(h)||ABAS.some(a=>a[0]===h)?h:"resumo"};
function nomeador(){
  const P=produtos(notas);
  return k=>{const p=P.find(p=>p.k===k||p.ids.has(k)||p.compras.some(c=>"C:"+c.n.cnpj+"|"+c.it.c===k));return p?p.titulo:String(k).replace(/^\w:/,"")};
}
const descartados=()=>{const nm=nomeador(),l=[...Object.keys(cfg.naoAvisar||{}).map(k=>["naoAvisar",k,"Não avisar: "+nm(k)]),...Object.entries(cfg.adiar||{}).filter(([,d])=>d>Date.now()).map(([k])=>["adiar",k,"Lembrar depois: "+nm(k)]),...Object.keys(cfg.vistos||{}).map(k=>["vistos",k,"Conferido: "+nm(k)]),...Object.keys(cfg.conferido||{}).map(k=>["conferido",k,"Nome e foto conferidos: "+nm(k)])];
  return `<div class="panel"><h2>Avisos descartados</h2>${l.map(([t,k,r])=>`<div class="li"><span style="flex:1">${esc(r)}</span><button data-volta="${esc(JSON.stringify([t,k]))}">Voltar a avisar</button></div>`).join("")||'<p class="mut">Nenhum.</p>'}</div>`};
const telaMais=()=>`<div class="panel"><h2>Mais</h2>${[["adicionar","Adicionar nota, backup e restauração"],["juntar","Organizar produtos"],["notas","Histórico de notas"]].map(([k,r])=>`<p><a class="btn" style="display:block" href="#${k}">${r}</a></p>`).join("")}</div>`+ajustes()+aparencia()+descartados();
let pCache=null,tBusca=0,trava=null;
async function manterTela(){
  try{
    if(modoMercado&&aba()==="lista"){if(!trava){trava=await navigator.wakeLock?.request("screen");trava?.addEventListener("release",()=>trava=null)}}
    else await trava?.release();
  }catch(e){}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)manterTela()});
function render(){
  pCache=null;
  const f=document.activeElement,fid=f&&$("#view").contains(f)?f.id:"",ini=f?.selectionStart,fim=f?.selectionEnd;
  desenhar();
  if(history.state?.s)history.replaceState({...history.state,sel,nota:notaSel,conf:confAberto},"");
  manterTela();
  const n=fid&&document.getElementById(fid);
  if(n){n.focus({preventScroll:true});try{if(ini!=null)n.setSelectionRange(ini,fim)}catch(e){}}
}
function confirmar(b){
  if(b.dataset.ok)return true;
  const txt=b.textContent;b.dataset.ok=1;b.textContent="Toque de novo para confirmar";
  setTimeout(()=>{delete b.dataset.ok;b.textContent=txt},4000);return false;
}
function oferecerDesfazer(msg,antes){
  $("#desfazer")?.remove();
  const d=document.createElement("div");d.id="desfazer";d.setAttribute("role","status");d.textContent=msg+" ";
  const b=document.createElement("button");b.textContent="Desfazer";
  b.onclick=e=>{e.stopPropagation();const v=JSON.parse(antes);for(const k in cfg)delete cfg[k];Object.assign(cfg,v);d.remove();gravarCfg()};
  d.append(b);document.body.append(d);setTimeout(()=>d.remove(),10000);
}
function desenhar(){
  tema();
  const a=aba();
  $("#nav").innerHTML=ABAS.map(([k,r])=>`<a href="#${k}" ${k===a||(k==="mais"&&SUB.includes(a))?'aria-current="page"':""}><svg viewBox="0 0 24 24"><path d="${ICO[k]}"/></svg>${r}</a>`).join("");
  $("#mes").parentElement.hidden=!["resumo","produtos","notas"].includes(a);
  const meses=[...new Set(notas.map(n=>n.data.slice(0,7)))].sort().reverse();
  if(mes&&!meses.includes(mes))mes="";
  $("#mes").innerHTML='<option value="">Tudo</option>'+meses.map(m=>`<option value="${m}" ${m===mes?"selected":""}>${nomeMes(m)}</option>`).join("");
  $("#view").innerHTML=a==="adicionar"?telaAdicionar():!notas.length&&a!=="lista"&&a!=="mais"?vazio():{mais:telaMais,juntar:telaJuntar,lista:telaLista,resumo:telaResumo,produtos:telaProdutos,mercados:telaMercados,notas:telaNotas}[a]();
  rolarGrafico();
}
addEventListener("hashchange",()=>{confirma=null;render();scrollTo(0,0)});

