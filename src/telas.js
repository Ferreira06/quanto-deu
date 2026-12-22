// ---------- telas ----------
const barras=(arr,fmt=brl)=>{const M=Math.max(...arr.map(a=>a[1]),.01);return arr.map(([r,v])=>`<div class="bar"><span>${r}</span><b>${fmt(v)}</b><i><b style="width:${Math.max(v/M*100,1)}%"></b></i></div>`).join("")};
const lkProd=(p,extra="")=>`<div class="prod">${thumb(p)}<div><button class="lk" data-prod="${esc(p.k)}">${esc(p.titulo)}</button><div class="mut">${esc(p.det)}${extra}</div></div></div>`;
const formaAuto=p=>/alelo/i.test(p.b||"")&&/d[ée]bito/i.test(p.f)?"Vale-refeição":p.f;
const formaPag=(p,n,i)=>cfg.formas?.[n.id+"#"+i]||formaAuto(p);
const FORMAS=["Vale-refeição","Vale Alimentação","Cartão de Débito","Cartão de Crédito"];
const porForma=L=>{const m=new Map();L.forEach(n=>(n.pag||[]).forEach((p,i)=>{const f=formaPag(p,n,i);m.set(f,soma([m.get(f),p.v],v=>v))}));return [...m].sort((a,b)=>b[1]-a[1]).map(([f,v])=>[esc(f),v])};
const vazio=()=>`<div class="panel"><h2>Nenhuma nota ainda</h2><p>Envie o PDF de uma NFC-e para ver seus gastos, preços médios e a comparação entre mercados.</p><a class="btn pri" href="#adicionar">Adicionar nota</a></div>`;

function lembreteBackup(){
  const u=cfg.ultimoBkp,d=u?idade(u):null,novas=notas.filter(n=>!u||(n.imp||"")>u).length;
  if(u&&(!novas||d<30)&&novas<3)return "";
  return `<div class="msg" id="lembrete">💾 ${u?`Último backup há ${d} dia(s), com ${novas} nota(s) nova(s) depois.`:"Você ainda não marcou nenhum backup neste app."} ${dl||!ONLINE?'<button id="bkp2">Baixar agora</button>':'<a href="#adicionar">Fazer backup</a>'}</div>`;
}
function telaResumo(){
  const L=noPeriodo(),P=produtos(L),total=soma(L,n=>n.total),itens=sum(L,n=>n.itens.length);
  const meses=[...new Set(notas.map(n=>n.data.slice(0,7)))].sort();
  const porMes=meses.map(m=>[nomeMes(m),soma(notas.filter(n=>n.data.startsWith(m)),n=>n.total),m]);
  let comp="";
  if(mes){const i=meses.indexOf(mes);if(i>0){const d=total-porMes[i-1][1];comp=`<small class="${d>0?"bad":"good"}">${d>0?"+":"−"}${brl(Math.abs(d))} vs ${porMes[i-1][0]}</small>`}}
  const cats=new Map();P.forEach(p=>cats.set(p.cat,soma([cats.get(p.cat),p.gasto],v=>v)));
  const mAtual=mes||meses.at(-1),gm=soma(notas.filter(n=>n.data.startsWith(mAtual)),n=>n.total),r=cfg.orc-gm;
  const T=produtos(notas),mud=T.filter(p=>!p.sacola&&!p.misto&&new Set(p.compras.map(c=>c.data.slice(0,10))).size>1).map(p=>({p,a:p.porNota.at(-2),b:p.porNota.at(-1)})).filter(x=>idade(x.b.data)<=janela()&&x.a.data.slice(0,10)!==x.b.data.slice(0,10)&&Math.abs(x.b.pu-x.a.pu)>.005).sort((x,y)=>y.b.data.localeCompare(x.b.data)).slice(0,3);
  return lembreteBackup()+`<div class="topo"><div class="panel hero"><div>Gasto em ${nomeMes(mAtual)}</div><div class="big">${brl(gm)}</div><div>${(()=>{const i=meses.indexOf(mAtual);return i>0?`${nomeMes(meses[i-1])}: ${brl(porMes[i-1][1])}`:"Sem mês anterior"})()}${cfg.orc?` · ${r<0?"passou "+brl(-r):"restam "+brl(r)}`:""}</div>${cfg.orc?`<i><b style="width:${Math.min(gm/cfg.orc*100,100)}%"></b></i>`:""}<p><a class="btn" style="background:var(--tag);color:var(--tagink)" href="#adicionar">+ Nota${naFila().length?` (${naFila().length} pendente${naFila().length>1?"s":""})`:""}</a></p></div><div class="panel"><h2>Destaques</h2>${mud.map(({p,a,b})=>`<div class="li">${lkProd(p)}<span class="${b.pu>a.pu?"bad":"good"}">${b.pu>a.pu?"▲":"▼"} ${brl(a.pu)} → ${brl(b.pu)}<div class="mut">${dt(a.data)} → ${dt(b.data)}</div></span></div>`).join("")}
  <p><a href="#lista">${esquecidos(T).filter(e=>e.forte).length} item(ns) para repor</a> · <a href="#juntar">Organizar produtos</a></p></div></div><div class="kpis">
  <div class="kpi"><small>Total gasto</small><b>${brl(total)}</b>${comp}</div>
  <div class="kpi"><small>Compras</small><b>${L.length}</b><small>${itens} itens</small></div>
  <div class="kpi"><small>Média por compra</small><b>${brl(total/(L.length||1))}</b></div>
  <div class="kpi"><small>Você economizou</small><b>${brl(soma(L,n=>soma(n.itens,i=>i.d)))}</b><small>descontos nos itens</small></div>
  <div class="kpi"><small>Tributos informados</small><b>${L.some(n=>n.trib)?brl(soma(L,n=>n.trib)):"não informado"}</b><small>em ${L.filter(n=>n.trib).length} de ${L.length} nota(s)</small></div></div>
  <div class="grid">
  <div class="panel"><h2>Por categoria</h2>${barras([...cats].sort((a,b)=>b[1]-a[1]).map(([a,b])=>[esc(a),b]))}</div>
  <div class="panel"><h2>Gasto por mês</h2>${barras(porMes.slice(-12).map(a=>[a[0],a[1]]))}${meses.length<2?'<p class="mut">A comparação aparece quando houver notas de outro mês.</p>':""}</div>
  <div class="panel"><h2>Por forma de pagamento</h2>${barras(porForma(L))}</div>
  <div class="panel"><h2>Mais comprados</h2><p class="mut">Pelo número de notas em que aparecem.</p><table>${P.filter(p=>!p.sacola).sort((a,b)=>b.vezes-a.vezes||b.q-a.q).slice(0,8).map(p=>`<tr><td>${lkProd(p)}</td><td class="n">${p.vezes}× · ${qtd(p.q)} ${p.un}</td></tr>`).join("")}</table></div>
  <div class="panel"><h2>Onde foi mais dinheiro</h2><table>${P.filter(p=>!p.sacola).sort((a,b)=>b.gasto-a.gasto).slice(0,8).map(p=>`<tr><td>${lkProd(p)}</td><td class="n">${brl(p.gasto)}</td></tr>`).join("")}</table></div></div>`;
}

let limite=30;
let semNome=false,novas=null,ordemNav=[];
function listaFiltrada(){
  const P=produtos(novas?notas:noPeriodo()).filter(p=>(!busca||sa([p.titulo,p.det,...p.origs].join(" ")).includes(sa(busca)))&&(!catSel||p.cat===catSel)&&(!semNome||(!p.sacola&&!cfg.titulos[p.k]))&&(!novas||p.compras.every(c=>novas.has(c.n.id))));
  const v=p=>Math.abs(p.ultimo/p.mediana-1),f={vezes:(a,b)=>b.vezes-a.vezes||b.gasto-a.gasto,gasto:(a,b)=>b.gasto-a.gasto,nome:(a,b)=>a.titulo.localeCompare(b.titulo),preco:(a,b)=>b.medio-a.medio,data:(a,b)=>b.compras.at(-1).data.localeCompare(a.compras.at(-1).data),var:(a,b)=>v(b)-v(a)};
  return P.sort(f[ord]);
}
function linhasProdutos(){
  const P=listaFiltrada(),resto=P.length-limite;
  return `<tr class="contagem"><td colspan="4" class="mut">${P.length} produto(s)</td></tr>`+(P.slice(0,limite).map(p=>`<tr><td>${lkProd(p,`<br>${esc(p.cat)} · ${p.vezes}× · ${qtd(p.q)} ${p.un}`)}</td>
  <td class="n" data-r="Último">${brl(p.ultimo)}<div class="mut">${dt(p.compras.at(-1).data)}</div></td>
  <td class="n" data-r="Mediana">${brl(p.mediana)}</td><td data-r="Menor recente">${p.recentes[0]?`<span class="tagp">${brl(p.recentes[0].pu)}/${p.un}</span><div class="mut">${esc(p.recentes[0].loja)}<br>${dt(p.recentes[0].data)} · ${rotuloIdade(p.recentes[0].dias)}<br>${p.recentes.length} de ${p.lojas.size} mercado(s)</div>`:'<span class="mut">sem preço recente</span>'}</td></tr>`).join("")+(resto>0?`<tr><td colspan="4"><button id="vermais">Ver mais (${resto} restantes)</button></td></tr>`:"")||'<tr><td colspan="4">Nenhum produto com esse filtro.</td></tr>');
}
function telaProdutos(){
  if(sel)return telaProduto();
  return `<div class="lista-prod"><div class="panel filtros">
  <input id="busca" type="search" placeholder="Buscar produto" aria-label="Buscar produto" value="${esc(busca)}">
  <select id="cat" aria-label="Categoria"><option value="">Todas as categorias</option>${CATS.map(c=>`<option ${c===catSel?"selected":""}>${c}</option>`).join("")}</select>
  <select id="ord" aria-label="Ordenar">${[["vezes","Mais comprados"],["gasto","Maior gasto"],["preco","Maior preço"],["nome","Nome"],["data","Mais recentes"],["var","Maior variação"]].map(([v,r])=>`<option value="${v}" ${v===ord?"selected":""}>${r}</option>`).join("")}</select>
  <label style="grid-column:1/-1"><input type="checkbox" id="semnome" style="width:auto" ${semNome?"checked":""}> Só nomes que não revisei</label>
  ${novas?'<p><button id="tirarnovas">Mostrando só os produtos novos ✕</button></p>':""}
  ${ONLINE?"":`<p><button id="fotos">${buscando?"Parar busca de fotos":"Buscar fotos que faltam"}</button> <span class="mut" id="prog">${esc(buscando||"Usa o Open Food Facts e envia só o código de barras.")}</span></p>`}</div>
  <div class="scroll"><table class="cartoes"><thead><tr><th>Produto</th><th class="n">Último</th><th class="n">Mediana</th><th>Menor recente</th></tr></thead><tbody id="tb">${linhasProdutos()}</tbody></table></div></div>`;
}
let perGraf=0;
// cor fixa: segue a ordem da primeira compra, então um mercado novo não muda as dos outros
const CORES_LOJA=["#2743D3","#D9480F","#0F7552","#9C36B5","#0B7285","#A61E4D","#8A6D00","#5C677D"];
function corLoja(k){
  const i=[...new Set([...notas].sort((a,b)=>a.data.localeCompare(b.data)||a.id.localeCompare(b.id)).map(chaveLoja))].indexOf(k);
  return CORES_LOJA[i]||`hsl(${Math.round(i*137.508)%360} 60% 45%)`;
}
const ponto=k=>`<span class="ponto" style="background:${corLoja(k)}" aria-hidden="true"></span>`;
// uma coluna por compra, em pixels reais (o texto não aumenta junto com a tela)
// qual produto foi cada compra: nome na nota, tamanho da embalagem e preço pago
const medida=(v,u)=>v<1&&/^(kg|l)$/i.test(u)?`${qtd(v*1000)} ${u.toLowerCase()==="kg"?"g":"ml"}`:`${qtd(v)} ${u}`;
function detalheCompra(c){
  const it=c.it,cada=it.t/it.q;
  if(it.u==="KG")return {nome:it.n,info:`${qtd(it.q)} kg a ${brl(cada)}/kg = ${brl(it.t)}`};
  const e=embalagem(limpo(it.n));
  return {nome:it.n,info:[e?`Embalagem de ${medida(e.v,e.u)}`:"Tamanho não informado na nota",`${qtd(it.q)} × ${brl(cada)}`,e?`${brl(cada/e.v)}/${e.u}`:""].filter(Boolean).join(" · ")};
}
const linhaDet=c=>{const d=detalheCompra(c);return `<div class="item-det"><b>${esc(d.nome)}</b><span class="mut">${esc(d.info)}</span></div>`};
let pontos=[];
function verPonto(g){
  const alvo=$("#pontodet");if(!g||!alvo)return;
  alvo.innerHTML=pontos[g.dataset.i]||"";
  g.parentNode.querySelectorAll("g.sel").forEach(x=>x.classList.remove("sel"));g.classList.add("sel");
}
for(const ev of ["mouseover","focusin","click"])document.addEventListener(ev,e=>verPonto(e.target.closest?.(".graf g[data-i]")));
function grafico(todas,compras){
  const c=todas.filter(x=>!perGraf||idade(x.data)<=perGraf);
  const botoes=`<p class="row" style="justify-content:flex-start">${[[90,"90 dias"],[365,"1 ano"],[0,"Tudo"]].map(([v,r])=>`<button data-per="${v}" class="${v===perGraf?"pri":""}">${r}</button>`).join("")}</p>`;
  if(!c.length)return botoes+'<p class="mut">Sem compras neste período.</p>';
  const v=c.map(x=>x.pu),mi=Math.min(...v),ma=Math.max(...v),md=mediana(v),folga=(ma-mi)||ma*.2||1;
  const larg=Math.max(Math.min(innerWidth,1120)-66,260),W=Math.max(larg,c.length*78),H=250,passo=W/c.length;
  const X=i=>passo*(i+.5),Y=y=>ma===mi?105:38+(ma-y)/folga*130;
  const pts=c.map((x,i)=>`${X(i)},${Y(x.pu)}`).join(" "),menor=c[v.indexOf(mi)],ult=c.at(-1),ant=c.at(-2);
  let resumo="Só uma compra neste período.";
  if(ant){const d=ult.pu/ant.pu-1;resumo=Math.abs(ult.pu-ant.pu)<.005?"Mesmo preço da compra anterior.":`<span class="${d>0?"bad":"good"}">${d>0?"▲ Subiu":"▼ Caiu"} ${brl(Math.abs(ult.pu-ant.pu))} (${Math.abs(d*100).toFixed(0)}%)</span> desde a compra anterior.`}
  pontos=c.map(x=>`<p><b>${dt(x.data)} · ${esc(x.loja)}</b> <span class="mut">no gráfico: ${brl(x.pu)}</span></p>${compras.filter(y=>y.n.id===x.n.id).map(linhaDet).join("")}`);
  const curto=n=>n.length>11?n.slice(0,10)+"…":n;
  return botoes+`<p>${resumo}<br><span class="mut">Menor preço: ${brl(mi)} em ${esc(menor.loja)}, ${dt(menor.data)}.</span></p>
  <div class="graf"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Histórico de preço">
  <line class="mediana" x1="0" x2="${W}" y1="${Y(md)}" y2="${Y(md)}"/>
  <polyline points="${pts}"/>
  ${c.map((x,i)=>`<g data-i="${i}" tabindex="0" class="${i===c.length-1?"sel":""}" aria-label="${dt(x.data)}, ${esc(x.loja)}, ${brl(x.pu)}">
  <rect x="${X(i)-passo/2}" y="0" width="${passo}" height="${H}" fill="transparent"/>
  <line class="guia" x1="${X(i)}" x2="${X(i)}" y1="${Y(x.pu)}" y2="200"/>
  <circle cx="${X(i)}" cy="${Y(x.pu)}" r="7" fill="${corLoja(x.lk)}"/>
  <text class="preco ${x.pu===mi&&ma>mi?"min":""}" x="${X(i)}" y="${Y(x.pu)-15}">${brl(x.pu)}</text>
  <text x="${X(i)}" y="219">${dt(x.data).slice(0,5)}/${x.data.slice(2,4)}</text>
  <text x="${X(i)}" y="237">${esc(curto(x.loja))}</text></g>`).join("")}</svg></div>
  <p class="mut">Linha tracejada: mediana (${brl(md)}). Passe o mouse ou toque em um ponto para ver o produto.</p>
  <div id="pontodet" aria-live="polite">${pontos.at(-1)}</div>`;
}
// com muitas compras o gráfico rola de lado e começa nas mais recentes
const rolarGrafico=()=>{const g=$(".graf");if(g)g.scrollLeft=g.scrollWidth};
function telaProduto(){
  const todos=produtos(notas),p=todos.find(x=>x.k===sel);
  if(!p){sel=null;return telaProdutos()}
  const v=p.porNota.map(c=>c.pu),pts=todos.filter(x=>x.k!==p.k).map(x=>({x,v:semelhanca(p,x)})).sort((a,b)=>b.v-a.v||a.x.titulo.localeCompare(b.x.titulo));
  const op=o=>`<option value="${esc(o.x.k)}">${esc(o.x.titulo)} (${esc(o.x.k)})</option>`,prov=pts.filter(o=>o.v>=.45).slice(0,8);
  const i=ordemNav.indexOf(p.k),viz=(d,r)=>`<button data-viz="${d}" ${i<0||!ordemNav[i+d]?"disabled":""}>${r}</button>`;
  return `<p class="row" style="justify-content:flex-start"><button id="voltar">← Voltar</button>${viz(-1,"‹ Anterior")}${viz(1,"Próximo ›")}${i<0?"":`<span class="mut">${i+1} de ${ordemNav.length}</span>`}</p><div class="prod">${thumb(p,"g")}<div><h2>${esc(p.titulo)}</h2><p class="mut">${esc(p.det)}<br>Histórico completo, de todos os meses</p><button class="pri" data-add="${esc(p.k)}">${naLista(p.k)?"Já está na lista":"Adicionar à lista"}</button></div></div><br>
  <p class="row abas" style="justify-content:flex-start">${[["Preços",0],["Configurar item",1]].map(([r,v])=>`<button data-abaitem="${v}" class="${+confAberto===v?"pri":""}" aria-pressed="${+confAberto===v}">${r}</button>`).join("")}</p>
  <div ${confAberto?"hidden":""}><div class="kpis"><div class="kpi"><small>Último preço</small><b>${brl(p.ultimo)}</b><small>por ${p.un} · ${dt(p.compras.at(-1).data)}${p.base?` · ${brl(p.base.v)}/${p.base.u}`:""}${p.porPacote?` · ${brl(p.porPacote.v)}/${p.porPacote.u}`:""}</small></div>
  <div class="kpi"><small>Mediana histórica</small><b>${brl(p.mediana)}</b><small>por ${p.un}</small></div>
  <div class="kpi"><small>Menor / maior</small><b>${brl(Math.min(...v))}</b><small>até ${brl(Math.max(...v))}</small></div>
  <div class="kpi"><small>Comprado</small><b>${qtd(p.q)} ${p.un}</b><small>${p.vezes} nota(s) · ${brl(p.gasto)}</small></div></div>
  <div class="panel"><h3>Preço ao longo do tempo</h3>${grafico(p.porNota,p.compras)}</div>
  <div class="panel"><h3>Preço recente por mercado</h3><p class="mut">Base: ${p.recentes.length} de ${p.lojas.size} mercado(s) com preço nos últimos ${janela()} dias (${(p.recentes.length/p.lojas.size*100).toFixed(0)}%).${p.misto?" Este produto mistura compras por peso e por unidade; separe-as para comparar.":""}</p>
  ${p.recentes.map((l,i)=>`<div class="li"><div class="prod">${ponto(l.lk)}${esc(l.loja)}</div>${i===0&&p.recentes[1]?.pu>l.pu+0.005?'<span class="tagp">menor</span>':""}<span>${brl(l.pu)}/${p.un}<div class="mut">${situa(l)}</div></span></div>`).join("")}
  ${[...p.lojas].filter(([k])=>!p.recentes.some(l=>l.lk===k)).map(([,l])=>`<p class="mut">${esc(l.loja)}: ${p.misto?"não comparado":"desatualizado"}, última compra em ${dt(l.ult)}</p>`).join("")}</div>
  <div class="panel"><h3>Compras</h3><table>${[...p.compras].reverse().map(c=>`<tr><td><a href="#notas" data-nota="${esc(c.n.id)}">${dt(c.data)}</a> · ${ponto(c.lk)}${esc(c.loja)}${linhaDet(c)}</td><td class="n">${qtd(c.q)} × ${brl(c.pu)}${c.it.d?`<div class="mut">sem desconto ${brl((c.t+c.it.d)/c.q)}</div>`:""}</td><td class="n">${brl(c.t)}</td></tr>`).join("")}</table></div></div>
  <div id="conf" ${confAberto?"":"hidden"}>
  <section class="panel"><h3>Dados do produto</h3>
  <label class="campo">Nome<input id="pnome" value="${esc(p.titulo)}"></label>
  <p class="mut dica">Nome vindo de: ${p.origemNome}${p.recusado?`. Recusado por não combinar com a nota: “${esc(p.recusado)}”`:""}</p>
  ${cfg.titulos[p.k]?"":'<p><button id="nomeok">O nome está certo</button></p>'}
  <div class="duas"><label class="campo">Categoria<select id="pcat">${CATS.map(c=>`<option ${c===p.cat?"selected":""}>${c}</option>`).join("")}</select></label>
  <label class="campo">Família (substitutos)<input id="pfam" value="${esc(cfg.familias?.[p.k]||"")}" placeholder="Opcional"></label></div></section>
  <section class="panel"><h3>Foto</h3>
  <div class="row" style="justify-content:flex-start">${ONLINE?"":'<button id="procurar">Procurar na internet</button>'}<label class="btn">Enviar minha foto<input type="file" id="minhafoto" accept="image/*" hidden></label>${fotos[p.k]?'<button id="semfoto">Remover foto</button>':""}</div>
  <p class="mut">${ONLINE?"":`<a href="${esc(linkGoogle(p))}" target="_blank" rel="noopener">Abrir no Google Imagens</a> · copie a imagem e aperte Ctrl+V nesta página.`}</p><details class="sub" data-abre="url" ${abertos.url?"open":""}><summary>Usar o endereço de uma imagem</summary><div class="campo-url"><input id="url" type="url" placeholder="Endereço da imagem (https://…)" aria-label="Endereço da imagem"> <button id="urlfoto">Usar endereço</button></div></details>${fotos[p.k]?`<p class="mut" id="origem">${origemFoto(fotos[p.k])}</p>`:""}${cands?.k===p.k?(cands.msg?`<p class="mut">${esc(cands.msg)}</p>`:`<div class="cands">${cands.l.map((c,i)=>`<button data-cand="${i}"><img src="${esc(c.src)}" alt="">${esc(c.nome)}</button>`).join("")}</div>`):""}</section>
  <details class="panel dobra" id="juntarsec" data-abre="juntar" ${abertos.juntar?"open":""}><summary><b>Juntar com outro produto</b><span class="mut">Para comparar o mesmo item escrito de outro jeito</span></summary>
  ${confAberto?escolherJuntar(p.k):""}</details>
  <details class="panel dobra" data-abre="info" ${abertos.info?"open":""}><summary><b>Nomes nas notas e separação</b><span class="mut">${p.origs.size} nome(s), ${p.vezes} nota(s)</span></summary>
  <ul class="nomes">${[...p.origs].map(o=>`<li>${esc(o)}</li>`).join("")}</ul>
  <p class="mut">Códigos: ${[...p.ids].map(i=>esc(i.slice(2))).join(", ")}</p>
  ${p.lojas.size>1?`<p>Separar as compras de um mercado:</p><div class="chips">${[...p.lojas].map(([lk,l])=>`<button data-separa="${esc(lk)}">${esc(l.loja)}</button>`).join("")}</div>`:""}
  ${p.manual?'<p><button id="separar">Separar o que você juntou</button></p>':""}</details></div>`;
}
const abertos={pares:false,lojas:false,juntar:false,info:false,url:false};
document.addEventListener("toggle",e=>{const k=e.target.dataset?.abre;if(k)abertos[k]=e.target.open},true);
let confAberto=false;
const origemFoto=u=>/openfoodfacts/.test(u)?"Imagem: Open Food Facts, licença CC BY-SA.":/^data:/.test(u)?"Imagem: foto enviada por você.":"Imagem: endereço informado ("+esc(u.split("/")[2]||"")+").";

let ladoA=null,ladoB=null,cestaModo="hab";
const situa=l=>`${dt(l.data)} · ${rotuloIdade(l.dias)}`;
// poucos produtos em comum: mostra a conta, mas não diz qual mercado é mais barato
const pequena=r=>cestaModo==="lista"&&r.cobertura<minCob();
function resultado(r,na,nb){
  const base=`${r.itens.length} de ${r.total} produto(s) · cobertura ${r.cobertura.toFixed(0)}%${r.de?` · preços de ${dt(r.de)} a ${dt(r.ate)}`:""}`;
  if(!r.suficiente)return `<p><b>Dados insuficientes</b></p><p class="mut">${base}</p>`;
  const d=r.ca-r.cb,v=Math.abs(d)<0.005?"Mesmo total nos dois":`${esc(d<0?na:nb)} sai ${brl(Math.abs(d))} mais barato`;
  if(pequena(r))return `<p><b>Amostra pequena: não dá para dizer qual é mais barato</b></p><p>Só nos produtos em comum:<br>${esc(na)}: ${brl(r.ca)}<br>${esc(nb)}: ${brl(r.cb)}</p><p class="mut">${base}</p>`;
  return `<p><b>${v}</b></p><p class="mut">Vale só para os ${r.itens.length} produtos em comum.</p><p>${esc(na)}: ${brl(r.ca)}<br>${esc(nb)}: ${brl(r.cb)}</p><p class="mut">${base}</p>`;
}
function telaMercados(){
  const M=new Map();
  for(const n of notas){const k=chaveLoja(n),m=M.get(k)||{k,nome:loja(n),end:n.end,cnpj:n.cnpj,t:0,q:0,ult:""};m.t=soma([m.t,n.total],v=>v);m.q++;if(n.data>m.ult)m.ult=n.data;M.set(k,m)}
  const P=produtos(notas),mapa=new Map(P.map(p=>[p.k,p])),L=[...M.values()].sort((a,b)=>b.t-a.t),nome=k=>M.get(k).nome;
  const lista=cfg.lista.filter(i=>!i.ok),porLista=cestaModo==="lista";
  const cesta=porLista?lista.map(i=>{const p=i.k&&mapa.get(atual(i.k));return {p:p||null,q:i.q,nome:p?p.titulo:i.nome}}):P.filter(p=>p.recentes.length&&!p.sacola).map(p=>({p,q:habitual(p),nome:p.titulo}));
  // na cesta habitual, a base de cada par é o que ao menos um dos dois vende
  const cmp=(a,b,c=cesta)=>compararCesta(porLista?c:c.filter(x=>x.p.recentes.some(l=>l.lk===a||l.lk===b)),a,b,porLista);
  const pares=L.flatMap((a,i)=>L.slice(i+1).map(b=>cmp(a.k,b.k))).sort((x,y)=>y.suficiente-x.suficiente||y.itens.length-x.itens.length);
  if(!M.has(ladoA))ladoA=pares[0]?.a||L[0]?.k;
  if(!M.has(ladoB)||ladoB===ladoA){const r=pares.find(r=>r.a===ladoA||r.b===ladoA);ladoB=r?(r.a===ladoA?r.b:r.a):null}
  const sel_=(id,v)=>`<select id="${id}" aria-label="Mercado">${L.map(m=>`<option value="${esc(m.k)}" ${m.k===v?"selected":""}>${esc(m.nome)}</option>`).join("")}</select>`;
  let comp='<p class="mut">A comparação aparece quando houver notas de dois mercados.</p>';
  if(ladoB){
    const r=cmp(ladoA,ladoB),na=nome(ladoA),nb=nome(ladoB);
    const cats=CATS.map(c=>[c,cmp(ladoA,ladoB,cesta.filter(x=>x.p?.cat===c))]).filter(([,x])=>x.total);
    const falta=(t,l)=>l.length?`<details><summary>${t}: ${l.length}</summary><p class="mut">${l.map(x=>esc(x.nome)).join(" · ")}</p></details>`:"";
    comp=`<p class="row" style="justify-content:flex-start">${sel_("ladoA",ladoA)} <span>com</span> ${sel_("ladoB",ladoB)}
    <select id="cesta" aria-label="Cesta"><option value="hab">Quantidades habituais</option><option value="lista" ${porLista?"selected":""}>Minha lista</option></select></p>
    ${resultado(r,na,nb)}
    ${r.itens.map(x=>`<div class="li">${lkProd(x.p,`<br>${qtd(x.q)} ${x.p.un}`)}<div class="par" style="grid-template-columns:1fr 1fr;width:100%;margin:0">${[[na,x.pa,x.pb],[nb,x.pb,x.pa]].map(([m,l,o])=>`<div><div class="mut">${ponto(l.lk)}${esc(m)}</div><span class="${l.pu<o.pu-0.005?"good":""}">${brl(l.pu)}/${x.p.un}</span><div class="mut">${dt(l.data)}<br>${rotuloIdade(l.dias)}</div></div>`).join("")}</div></div>`).join("")}
    ${falta("Sem preço recente em "+esc(na),r.faltaA)}${falta("Sem preço recente em "+esc(nb),r.faltaB)}${falta("Sem preço nos dois",r.semPreco)}
    <h3 style="margin-top:14px">Por categoria</h3>${cats.map(([c,x])=>`<h4>${c}</h4>${resultado(x,na,nb)}`).join("")||'<p class="mut">Nenhum produto nesta cesta.</p>'}`;
  }
  const bons=pares.filter(r=>r.suficiente&&!pequena(r)),v=new Map();
  for(const r of bons)if(Math.abs(r.ca-r.cb)>.005){const k=r.ca<r.cb?r.a:r.b;v.set(k,(v.get(k)||0)+1)}
  const top=[...v].sort((a,b)=>b[1]-a[1]),lider=bons.length>1&&top[0]&&top[0][1]>(top[1]?.[1]||0)?top[0]:null;
  const geral=`<div class="panel hero"><h2>Melhor mercado geral</h2>${lider?`<div class="big">${esc(nome(lider[0]))}</div><p>Mais barato em ${lider[1]} de ${bons.length} comparação(ões) com dados suficientes, entre ${L.length} mercados. Cada uma vale só para os produtos em comum.</p>${bons.map(r=>`<p>${esc(nome(r.a))} × ${esc(nome(r.b))}: ${r.itens.length} de ${r.total} produtos (${r.cobertura.toFixed(0)}%), ${dt(r.de)} a ${dt(r.ate)}</p>`).join("")}`:`<p>Dados insuficientes: ${bons.length} comparação(ões) com amostra suficiente (produtos em comum), entre ${L.length} mercados. São precisas pelo menos 2.</p>`}</div>`;
  return geral+`<div class="panel"><h2>Comparar cestas</h2><p class="mut">Último preço de cada mercado nos últimos ${janela()} dias. O filtro de período não vale aqui.</p>${comp}
  <p><a href="#mais">Ajustar limites</a></p></div>
  ${pares.length?`<details class="panel" data-abre="pares" ${abertos.pares?"open":""}><summary><b>Todos os pares (${pares.length})</b></summary>${pares.map(r=>`<h3 style="margin-top:12px">${esc(nome(r.a))} × ${esc(nome(r.b))}</h3>${resultado(r,nome(r.a),nome(r.b))}`).join("")}</details>`:""}
  <details class="panel" data-abre="lojas" ${abertos.lojas?"open":""}><summary><b>Mercados e apelidos (${L.length})</b></summary><div class="grid">${L.map(m=>`<div class="panel"><h3>${ponto(m.k)}${esc(m.nome)}</h3><p class="mut">${esc(m.end)}<br>${m.cnpj?"CNPJ "+esc(m.cnpj):""}</p>
  <p><b>${brl(m.t)}</b> em ${m.q} compra(s) · média ${brl(m.t/m.q)}<br>Última: ${dt(m.ult)}</p>
  ${m.cnpj?`<label class="mut">Apelido <input data-loja="${esc(m.cnpj)}" id="ap-${esc(m.cnpj.replace(/\D/g,""))}" value="${esc(cfg.lojas[m.cnpj]||"")}" placeholder="Ex.: Muffato Centro"></label>`:""}</div>`).join("")}</div></details>`;
}

let notaSel=null,confirma=null,filtroLoja="";
function telaNotas(){
  const n=notas.find(x=>x.id===notaSel);
  if(!n){
    const lojas=new Map(notas.map(x=>[chaveLoja(x),loja(x)]));
    const L=noPeriodo().filter(x=>!filtroLoja||chaveLoja(x)===filtroLoja).sort((a,b)=>b.data.localeCompare(a.data));
    return `<div class="panel"><p><select id="fmerc" aria-label="Mercado"><option value="">Todos os mercados</option>${[...lojas].map(([k,v])=>`<option value="${esc(k)}" ${k===filtroLoja?"selected":""}>${esc(v)}</option>`).join("")}</select></p>${[...new Set(L.map(x=>x.data.slice(0,7)))].map(m=>{const l=L.filter(x=>x.data.startsWith(m));return `<h3>${nomeMes(m)} · ${brl(soma(l,x=>x.total))}</h3><div class="scroll"><table>${l.map(n=>`<tr><td><button class="lk" data-nota="${esc(n.id)}">${dt(n.data)}</button></td><td>${ponto(chaveLoja(n))}${esc(loja(n))}</td><td class="n">${n.itens.length} itens</td><td class="n">${brl(n.total)}</td></tr>`).join("")}</table></div>`}).join("")||'<p class="mut">Nenhuma nota.</p>'}</div>`;
  }
  const P=produtos(notas),mapa=new Map();P.forEach(p=>p.compras.forEach(c=>mapa.set(c.it,p)));
  const cats=new Map();n.itens.forEach(i=>{const c=mapa.get(i).cat;cats.set(c,soma([cats.get(c),i.t],v=>v))});
  const aviso=conferir(n);
  return `<p><button id="voltarN">← Notas</button></p><h2>${esc(loja(n))}</h2><p class="mut">${dt(n.data)} às ${esc(n.data.slice(11,16))} · ${esc(n.end)}</p>
  <div class="kpis"><div class="kpi"><small>Total pago</small><b>${brl(n.total)}</b>${n.desc?`<small class="good">desconto ${brl(n.desc)}</small>`:""}</div><div class="kpi"><small>Linhas de produto</small><b>${n.itens.length}</b></div><div class="kpi"><small>Tributos</small><b>${n.trib?brl(n.trib):"não informado"}</b></div></div>
  ${aviso?`<div class="msg err">Confira esta nota: ${esc(aviso)}.</div>`:""}
  <div class="grid"><div class="panel"><h3>Por categoria</h3>${barras([...cats].sort((a,b)=>b[1]-a[1]).map(([a,b])=>[esc(a),b]))}</div>
  <div class="panel"><h3>Pagamento</h3><table>${(n.pag||[]).map((p,i)=>`<tr><td><select data-forma="${i}" aria-label="Forma de pagamento">${[...new Set([formaPag(p,n,i),p.f,...FORMAS])].map(f=>`<option ${f===formaPag(p,n,i)?"selected":""}>${esc(f)}</option>`).join("")}</select><div class="mut">Na nota: ${esc(p.f)}${p.b?`, ${esc(p.b.replace(/^\d+ - /,""))}`:""}</div></td><td class="n">${brl(p.v)}</td></tr>`).join("")||"<tr><td>Não informado</td></tr>"}</table><p class="mut" style="overflow-wrap:anywhere">Chave: ${esc(n.chave||"não encontrada")}</p></div></div>
  <div class="panel"><h3>Itens</h3><div class="scroll"><table><tr><th>Produto</th><th class="n">Preço</th><th class="n">Total</th></tr>${n.itens.map(i=>{const p=mapa.get(i),c=p.compras.find(c=>c.it===i),pu=c?c.pu:i.t/i.q;let d="";if(p.compras.length>1){const x=pu/p.medio-1;if(Math.abs(x)>0.01)d=`<div class="${x>0?"bad":"good"}">${Math.abs(x*100).toFixed(0)}% ${x>0?"acima":"abaixo"} da sua média</div>`}return `<tr><td>${lkProd(p,`<br>${qtd(i.q)} ${esc(i.u.toLowerCase())} · ${esc(i.n)}`)}</td><td class="n">${brl(i.t/i.q)}${d}</td><td class="n">${brl(i.t)}</td></tr>`}).join("")}</table></div></div>
  <button class="danger" id="apagar">${confirma===n.id?"Clique de novo para excluir de vez":"Excluir nota"}</button>`;
}

