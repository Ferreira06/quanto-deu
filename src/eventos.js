let rolagem=0; // altura da lista de produtos antes de abrir um deles
document.addEventListener("click",e=>{
  const t=e.target.closest("button,a");if(!t)return;
  if(t.dataset.prod!==undefined){rolagem=aba()==="produtos"&&!sel?scrollY:0;sel=t.dataset.prod;confAberto=false;aba()==="produtos"?render():location.hash="produtos";scrollTo(0,0)}
  else if(t.dataset.nota!==undefined){e.preventDefault();notaSel=t.dataset.nota;aba()==="notas"?render():location.hash="notas";scrollTo(0,0)}
  else if(t.closest("#nav")){sel=notaSel=null;if(t.getAttribute("href")===location.hash)render()}
  else if(t.id==="vermais"){limite+=30;$("#tb").innerHTML=linhasProdutos()}
  else if(t.dataset.abaitem!==undefined){confAberto=t.dataset.abaitem==="1";render()}
  else if(t.dataset.per!==undefined){perGraf=+t.dataset.per;render()}
  else if(t.id==="modo"){modoMercado=!modoMercado;render()}
  else if(t.dataset.depois!==undefined){cfg.adiar={...cfg.adiar,[t.dataset.depois]:Date.now()+7*864e5};gravarCfg()}
  else if(t.dataset.nunca!==undefined){cfg.naoAvisar={...cfg.naoAvisar,[t.dataset.nunca]:1};gravarCfg()}
  else if(t.dataset.volta!==undefined){const [tipo,k]=JSON.parse(t.dataset.volta);delete cfg[tipo][k];gravarCfg()}
  else if(t.dataset.cor!==undefined){cfg.cor=t.dataset.cor;gravarCfg()}
  else if(t.id==="urlfoto"){const u=$("#url").value.trim();if(/^https:\/\//.test(u))gravarFoto(sel,u);else $("#url").value="",$("#url").placeholder="O endereço precisa começar com https://"}
  else if(t.id==="voltar"){sel=null;render();scrollTo(0,rolagem)}
  else if(t.id==="voltarN"){notaSel=null;confirma=null;render()}
  else if(t.id==="apagar"){if(confirma===notaSel){const id=notaSel;notaSel=confirma=null;apagarNota(id)}else{confirma=notaSel;render()}}
  else if(t.dataset.add!==undefined)addProduto(t.dataset.add);
  else if(t.dataset.junta!==undefined){const x=paresSugeridos().find(x=>par(x.a,x.b)===t.dataset.junta);if(x)juntar(x.a,x.b,$("#"+t.dataset.campo).value.trim())}
  else if(t.dataset.org!==undefined){orgAba=t.dataset.org;jBase=null;zerarJuntar();render()}
  else if(t.dataset.sugord!==undefined){sugOrd=t.dataset.sugord;sugLim=10;render()}
  else if(t.dataset.sugmais!==undefined){sugLim+=10;render()}
  else if(t.dataset.jord!==undefined){jOrd=t.dataset.jord;jLim=30;render()}
  else if(t.dataset.jmais!==undefined){jLim+=30;atualizarJuntar()}
  else if(t.dataset.jlimpar!==undefined){jSel.clear();jAviso="";atualizarJuntar()}
  else if(t.dataset.jfazer!==undefined)fazerJuntar();
  else if(t.dataset.pula!==undefined){fotoPulos.add(fotoAtual);render()}
  else if(t.dataset.nao!==undefined){cfg.nao[t.dataset.nao]=1;gravarCfg()}
  else if(t.dataset.okNome!==undefined){const [k,m]=JSON.parse(t.dataset.okNome);cfg.conferido={...cfg.conferido,[k]:m};gravarCfg().then(()=>{const f=$("#fila");if(f)f.open=true})}
  else if(t.id==="vistos"){cfg.vistos={...cfg.vistos};pendentes.forEach(x=>cfg.vistos[x]=1);gravarCfg()}
  else if(t.dataset.fam!==undefined){const x=paresSugeridos().find(x=>par(x.a,x.b)===t.dataset.fam);if(x){const f=cfg.familias?.[x.a.k]||cfg.familias?.[x.b.k]||x.a.titulo;cfg.familias={...cfg.familias,[x.a.k]:f,[x.b.k]:f};gravarCfg()}}
  else if(t.dataset.desfaz!==undefined){const [tipo,v]=JSON.parse(t.dataset.desfaz);if(tipo==="unir")cfg.unir=cfg.unir.filter(j=>j.k!==v);else if(tipo==="nome")delete cfg.nomes[v];else if(tipo==="sep")cfg.separar=cfg.separar.filter(c=>c!==v);else delete cfg.familias[v];gravarCfg()}
  else if(t.dataset.separa!==undefined){if(!confirmar(t))return;const antes=JSON.stringify(cfg),p=produtos(notas).find(x=>x.k===sel);const c=p.compras.filter(c=>c.lk===t.dataset.separa&&c.it.c).map(c=>"C:"+c.n.cnpj+"|"+c.it.c);cfg.separar=[...new Set([...(cfg.separar||[]),...c])];gravarCfg();oferecerDesfazer("Compras separadas.",antes)}
  else if(t.id==="revernao"){cfg.nao={};gravarCfg()}
  else if(t.id==="addlivre"){const v=$("#novo").value.trim();if(v){novoItem({k:null,nome:v,q:1});gravarCfg()}}
  else if(t.dataset.tira!==undefined){cfg.lista=cfg.lista.filter(i=>i.id!==t.dataset.tira);gravarCfg()}
  else if(t.id==="limpar"){cfg.lista=cfg.lista.filter(i=>!i.ok);gravarCfg()}
  else if(t.id==="copiar"){const s=textoLista(),manual=()=>{const a=document.createElement("textarea");a.value=s;t.closest(".panel").append(a);a.select()};navigator.clipboard?navigator.clipboard.writeText(s).then(()=>$("#copiado").textContent="Copiada.",manual):manual()}
  else if(t.id==="fotos")fotosQueFaltam();
  else if(t.id==="semfoto")gravarFoto(sel,null);
  else if(t.id==="procurar"){const p=produtos(notas).find(x=>x.k===sel),k=sel;cands={k,msg:"Procurando…"};render();
    buscarFotos(p).then(l=>{cands=l.length?{k,l}:{k,msg:"Nada encontrado. Envie sua própria foto."}},()=>{cands={k,msg:"A busca falhou. Verifique a internet e tente em um minuto."}}).then(()=>{if(sel===k&&aba()==="produtos")render()})}
  else if(t.dataset.cand!==undefined){const c=cands.l[+t.dataset.cand];cands=null;gravarFoto(sel,c.src)}
  else if(t.id==="juntar"){const alvo=$("#alvo").value;if(!alvo)return;const P=produtos(notas),b=P.find(x=>x.k===sel),a=P.find(x=>x.k===alvo);sel=alvo;juntar(a,b,a.titulo)}
  else if(t.id==="separar"){if(!confirmar(t))return;const antes=JSON.stringify(cfg),p=produtos(notas).find(x=>x.k===sel);p.origs.forEach(o=>delete cfg.nomes[o]);cfg.unir=(cfg.unir||[]).filter(j=>!p.ids.has(j.a)&&!p.ids.has(j.b));delete cfg.titulos[p.k];gravarCfg();oferecerDesfazer("Junção desfeita.",antes)}
  else if(t.id==="csv"){const c=v=>{let s=String(v);if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};const f=v=>String(Math.round(v*1000)/1000).replace(".",",");
    const mapa=new Map();produtos(notas).forEach(p=>p.compras.forEach(c=>mapa.set(c.it,p)));
    const cab="Data;Hora;Mercado;CNPJ;Chave;Produto;Nome no app;Grupo;Categoria;Código;EAN;NCM;Quantidade;Unidade;Preço unitário;Desconto;Total;Nota completa";
    salvar("compras.csv","\ufeff"+cab+"\n"+notas.flatMap(n=>n.itens.map(i=>{const p=mapa.get(i);
      return [c(dt(n.data)),c(n.data.slice(11,19)),c(loja(n)),c(n.cnpj||""),c(n.chave||""),c(i.n),c(p.titulo),c(p.k),c(p.cat),c(i.c||""),c(i.e||""),c(i.m||""),f(i.q),c(i.u),f(i.t/i.q),f(i.d||0),f(i.t),c(n.completa?"sim":"não")].join(";")})).join("\n"))}
  else if(t.id==="bkp2"){
    const antes=cfg.ultimoBkp;cfg.ultimoBkp=new Date().toISOString();
    salvar("quantodeu-backup.json",JSON.stringify(paraV2({notas,cfg,fotos}))).then(ok=>{if(ok)gravarCfg();else cfg.ultimoBkp=antes})}
});
document.addEventListener("change",async e=>{
  const t=e.target;
  if(t.id==="mes"){mes=t.value;render()}
  else if(t.id==="ladoA"){ladoA=t.value;ladoB=ladoB===t.value?null:ladoB;render()}
  else if(t.id==="ladoB"){if(t.value!==ladoA)ladoB=t.value;render()}
  else if(t.id==="cesta"){cestaModo=t.value;render()}
  else if(["janela","minComum","minCob"].includes(t.id)){t.value===""?delete cfg[t.id]:cfg[t.id]=+t.value;gravarCfg()}
  else if(t.id==="viagem"||t.id==="ecoMin"){t.value===""?delete cfg[t.id]:cfg[t.id]=Math.max(+t.value,0);gravarCfg()}
  else if(t.id==="cor"){cfg.cor=t.value;gravarCfg()}
  else if(t.dataset.sub!==undefined){cfg.lista.find(i=>i.id===t.dataset.sub).sub=t.checked;gravarCfg()}
  else if(t.id==="orc"){cfg.orc=Math.max(+t.value||0,0);gravarCfg()}
  else if(t.id==="cat"){catSel=t.value;limite=30;$("#tb").innerHTML=linhasProdutos()}
  else if(t.id==="ord"){ord=t.value;limite=30;$("#tb").innerHTML=linhasProdutos()}
  else if(t.id==="pnome"){const v=t.value.trim();v?cfg.titulos[sel]=v:delete cfg.titulos[sel];gravarCfg()}
  else if(t.dataset.ok!==undefined){cfg.lista.find(i=>i.id===t.dataset.ok).ok=t.checked;gravarCfg()}
  else if(t.dataset.qt!==undefined){cfg.lista.find(i=>i.id===t.dataset.qt).q=Math.max(+t.value||0,0);gravarCfg()}
  else if(t.dataset.jmarca!==undefined){t.checked?jSel.add(t.dataset.jmarca):jSel.delete(t.dataset.jmarca);jAviso="";atualizarJuntar()}
  else if(t.id==="filafoto"&&t.files[0]){try{await gravarFoto(fotoAtual,await reduzir(t.files[0]));render()}catch(e){$("#colaraviso").textContent="Não consegui ler essa imagem."}}
  else if(t.id==="minhafoto"&&t.files[0]){const k=sel;try{await gravarFoto(k,await reduzir(t.files[0]))}catch(e){logs=[{err:1,t:"Não consegui ler essa imagem."}]}}
  else if(t.dataset.forma!==undefined){cfg.formas={...cfg.formas,[notaSel+"#"+t.dataset.forma]:t.value};gravarCfg()}
  else if(t.id==="pfam"){const v=t.value.trim();cfg.familias={...cfg.familias};v?cfg.familias[sel]=v:delete cfg.familias[sel];gravarCfg()}
  else if(t.id==="pcat"){cfg.cats[sel]=t.value;gravarCfg()}
  else if(t.dataset.loja!==undefined){const v=t.value.trim();v?cfg.lojas[t.dataset.loja]=v:delete cfg.lojas[t.dataset.loja];gravarCfg()}
  else if(t.id==="arq")importar([...t.files].map(f=>[f.name,()=>lerArquivo(f)]));
  else if(t.id==="rest"&&t.files[0]){
    try{await restaurar(JSON.parse(await t.files[0].text()));
    }catch(err){logs=[{err:1,t:"Este arquivo não é um backup válido."}];render()}
  }
});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="novo")$("#addlivre").click()});
document.addEventListener("input",e=>{if(e.target.id==="jbusca"){jBusca=e.target.value;jLim=30;clearTimeout(tBusca);tBusca=setTimeout(atualizarJuntar,150)}});
document.addEventListener("input",e=>{if(e.target.id==="busca"){busca=e.target.value;limite=30;$("#tb").innerHTML=linhasProdutos()}});
["dragover","dragleave","drop"].forEach(ev=>document.addEventListener(ev,e=>{
  if(!e.dataTransfer?.types.includes("Files"))return;
  e.preventDefault();$("#drop")?.classList.toggle("over",ev==="dragover");
  if(ev==="drop"){if(aba()!=="adicionar")location.hash="adicionar";importar([...e.dataTransfer.files].map(f=>[f.name,()=>lerArquivo(f)]))}
}));

