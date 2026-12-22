// ---------- fotos ----------
let pdfPronto=null;
const script=src=>new Promise((ok,no)=>{const e=document.createElement("script");e.src=src;e.onload=ok;e.onerror=()=>{e.remove();no(Error("Não consegui carregar o leitor de PDF."))};document.head.append(e)});
const carregarPdf=()=>pdfPronto||=script("vendor/pdf.js").then(()=>script("vendor/pdf.worker.js")).catch(e=>{pdfPronto=null;throw e});
const ONLINE=!!window.claude; // a versão online bloqueia imagens de outros sites
const ICONE={"Mercearia":"🛒","Carnes e frios":"🥩","Laticínios":"🥛","Bebidas":"🥤","Doces e lanches":"🍪","Hortifruti":"🥕","Padaria":"🥖","Limpeza":"🧽","Higiene":"🧴","Casa e utilidades":"🏠","Outros":"🛍️"};
const fotoOk=u=>typeof u==="string"&&/^(https:\/\/|data:image\/)/.test(u);
// foto só na página do produto (g); nas listas, ícone e cor da categoria
const thumb=(p,g="")=>g&&fotoOk(fotos[p.k])?`<img class="ft ${g}" src="${esc(fotos[p.k])}" alt="" loading="lazy" data-ic="${ICONE[p.cat]}">`:`<span class="ft ${g}" data-c="${CATS.indexOf(p.cat)}" title="${p.cat}" aria-hidden="true">${ICONE[p.cat]}</span>`;
document.addEventListener("error",e=>{const i=e.target;if(i.tagName==="IMG"&&i.dataset.ic){const s=document.createElement("span");s.className=i.className;s.textContent=i.dataset.ic;i.replaceWith(s)}},true);
let fila=Promise.resolve(),ultimaBusca=0,buscando="",cands=null;
// Open Food Facts: consulta só pelo código de barras (API v3), até 15 por minuto
const eanConsulta=p=>{const e=[...p.ids].find(i=>i[0]==="E")?.slice(2);return !e?"":e.startsWith("000000")?e.slice(-8):e.replace(/^0/,"")};
function buscarFotos(p){
  const ean=eanConsulta(p);
  const r=fila.then(async()=>{
    if(!ean)return [];
    await new Promise(ok=>setTimeout(ok,Math.max(0,ultimaBusca+4500-Date.now())));ultimaBusca=Date.now();
    const x=await fetch(`https://world.openfoodfacts.org/api/v3/product/${ean}?product_type=all&fields=product_name_pt,product_name,brands,image_front_small_url`);
    if(x.status===404)return [];
    if(!x.ok)throw Error("busca");
    const i=(await x.json()).product||{};i.product_name=i.product_name_pt||i.product_name;
    if(i.product_name){cfg.catalogo={...cfg.catalogo,[ean.padStart(14,"0")]:{nome:i.product_name,marca:i.brands||"",origem:"off"}};await gravarCfg()}
    return fotoOk(i.image_front_small_url)&&(!i.product_name||combina({nome:i.product_name,marca:i.brands},p.origs))?[{src:i.image_front_small_url,nome:[i.product_name,i.brands].filter(Boolean).join(" · ")}]:[];
  });
  fila=r.catch(()=>{});return r;
}
const sa=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const termosDe=p=>{const n=nomear([...p.origs][0]);return [p.titulo,...n.marca].join(" ")};
// em lote: a busca aceita vários códigos por pedido (limite de 10 pedidos por minuto)
const BASES=["openfoodfacts","openproductsfacts","openbeautyfacts","openpetfoodfacts"],POR_PEDIDO=50,INTERVALO=6500;
const cheio=c=>String(c).padStart(14,"0");
async function fotosQueFaltam(){
  if(buscando){buscando="";render();return}
  const alvo=produtos(notas).filter(p=>!fotos[p.k]&&eanConsulta(p));
  let achou=0,faltam=alvo;
  const aviso=t=>{buscando=t;const el=$("#prog");if(el)el.textContent=t};
  buscando="iniciando";render();
  try{
    for(const base of BASES){
      const resto=[];
      for(let i=0;i<faltam.length;i+=POR_PEDIDO){
        const lote=faltam.slice(i,i+POR_PEDIDO);
        aviso(`procurando… ${achou} de ${alvo.length} encontradas`);
        await new Promise(ok=>setTimeout(ok,Math.max(0,ultimaBusca+INTERVALO-Date.now())));
        if(!buscando)return;
        ultimaBusca=Date.now();
        const x=await fetch(`https://world.${base}.org/api/v2/search?code=${lote.map(eanConsulta).join(",")}&fields=code,product_name_pt,product_name,brands,image_front_small_url&page_size=100`);
        if(!x.ok)throw Error("busca");
        const M=new Map(((await x.json()).products||[]).map(r=>[cheio(r.code),r]));
        if(!buscando)return;
        for(const p of lote){
          const ean=cheio(eanConsulta(p)),r=M.get(ean);if(r)r.product_name=r.product_name_pt||r.product_name;
          if(!r){resto.push(p);continue}
          if(r.product_name)cfg.catalogo={...cfg.catalogo,[ean]:{nome:r.product_name,marca:r.brands||"",origem:"off"}};
          if(fotoOk(r.image_front_small_url)&&(!r.product_name||combina({nome:r.product_name,marca:r.brands},p.origs))){fotos[p.k]=r.image_front_small_url;achou++}
        }
        await gravarCfg();
      }
      faltam=resto;
      if(!faltam.length)break;
    }
    buscando="";logs=[];render();
    const el=$("#prog");if(el)el.textContent=`Pronto: ${achou} de ${alvo.length} fotos encontradas.`;
  }catch(e){
    // se a busca em lote não responder, segue um por um (lento, mas funciona)
    if(buscando)await umPorUm(alvo.filter(p=>!fotos[p.k]));
  }
}
async function umPorUm(alvo){
  let achou=0,i=0;
  for(const p of alvo){
    if(!buscando)return;
    buscando=`um por um: ${++i} de ${alvo.length}, ${achou} encontradas`;const el=$("#prog");if(el)el.textContent=buscando;
    try{
      const c=(await buscarFotos(p))[0];
      if(c&&buscando){await gravarFoto(p.k,c.src);achou++}
    }catch(e){buscando="";logs=[{err:1,t:"A busca de fotos falhou. Verifique a internet e tente de novo em um minuto."}];render();return}
  }
  buscando="";render();
}
function reduzir(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,240/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.8))};i.onerror=no;i.src=u})}

// ---------- estado e armazenamento ----------
let notas=[],fotos={},cfg={nomes:{},cats:{},lojas:{},orc:0,titulos:{},nao:{},lista:[],unir:[]},mes="",busca="",catSel="",ord="vezes",sel=null,logs=[];
let col=null,dl=null,modoLocal=false;
const LS="minhas-compras-v1";
// IndexedDB no formato v2. O localStorage antigo nunca é apagado nem alterado depois da migração.
let banco=null,destino="idb";
const pedir=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function abrirBanco(){
  navigator.storage?.persist?.().catch(()=>{});
  const r=indexedDB.open("minhas-compras",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("notas",{keyPath:"id"});r.result.createObjectStore("meta")};
  banco=await pedir(r);
}
// uma única transação: ou grava tudo, ou mantém o que estava
function gravarBanco(estado){
  const {notas:ns,...meta}=paraV2(estado);meta.ordem=ns.map(n=>n.id);
  return new Promise((ok,no)=>{const t=banco.transaction(["notas","meta"],"readwrite"),s=t.objectStore("notas");
    s.clear();ns.forEach(n=>s.put(n));t.objectStore("meta").put(meta,"estado");t.oncomplete=ok;t.onabort=()=>no(t.error)});
}
async function lerBanco(){
  const t=banco.transaction(["notas","meta"]);
  const [ns,m]=await Promise.all([pedir(t.objectStore("notas").getAll()),pedir(t.objectStore("meta").get("estado"))]);
  if(!m)return null;
  const {ordem,...meta}=m,por=new Map(ns.map(n=>[n.id,n]));
  return deV2({...meta,notas:ordem.map(id=>por.get(id))});
}
const resumoDe=e=>JSON.stringify(e.notas.map(n=>[n.id,n.itens.length,Math.round(n.total*100),Math.round(sum(n.itens,i=>i.t)*100)]));
async function abrirDadosLocais(){
  let antigo=null,migrado=false;
  try{antigo=JSON.parse(localStorage.getItem(LS));migrado=!!localStorage.getItem(LS+"-idb")}catch(e){}
  const v1=antigo&&{notas:antigo.notas||[],cfg:{...cfg,...antigo.cfg},fotos:antigo.fotos||{}};
  try{
    await abrirBanco();
    let s=await lerBanco();
    if(!s&&v1){
      await gravarBanco(v1);s=await lerBanco();
      if(resumoDe(s)!==resumoDe(v1)){banco.transaction("meta","readwrite").objectStore("meta").clear();throw Error("migração não confere")}
    }
    try{localStorage.setItem(LS+"-idb","1")}catch(e){}
    return s;
  }catch(e){
    console.error(e);
    // se os dados já estão no IndexedDB, a cópia antiga está desatualizada: não grava por cima
    destino=migrado?"nenhum":"antigo";
    return migrado?null:v1;
  }
}
async function salvarLocal(){
  if(destino==="idb")return gravarBanco({notas,cfg,fotos});
  if(destino==="nenhum")throw Error("Não consegui abrir o banco de dados. Nada foi gravado. Reabra a página.");
  localStorage.setItem(LS,JSON.stringify({notas,cfg,fotos}));
}
const idFoto=k=>{let h=5381;for(const c of k)h=(h*33^c.charCodeAt(0))>>>0;return "foto-"+h.toString(36)+"-"+k.length};
async function gravarFoto(k,src){
  try{if(src){fotos[k]=src;if(col)await col.doc(idFoto(k)).set({foto:1,k,src})}else{delete fotos[k];if(col)await col.doc(idFoto(k)).delete()}
    if(modoLocal)await salvarLocal()}catch(e){falha(e)}
  if(aba()==="produtos"&&!buscando)render();
}
const falha=e=>{logs.unshift({err:1,t:"Não foi possível salvar. "+(e?.code==="quota_exceeded"?"O armazenamento está cheio.":"Tente de novo em instantes.")});render()};
async function gravarNota(n){
  if(col)await col.doc(n.id).set(n);
  const i=notas.findIndex(x=>x.id===n.id);i<0?notas.push(n):notas[i]=n;
  if(modoLocal)await salvarLocal();
}
async function gravarCfg(){try{if(col)await col.doc("config").set(cfg);else await salvarLocal();}catch(e){falha(e)}render()}
async function apagarNota(id){try{if(col)await col.doc(id).delete();notas=notas.filter(n=>n.id!==id);if(modoLocal)await salvarLocal();location.hash="notas";render()}catch(e){falha(e)}}

function ouvir(){
        let pronto=false;
        const t=setTimeout(()=>{if(!pronto)$("#view").innerHTML='<p>As notas estão demorando a carregar. Verifique a conexão e reabra a página.</p>'},10000);
        col.limit(1000).onSnapshot(s=>{
          if(!s.docs.length&&s.metadata?.fromCache)return;
          pronto=true;clearTimeout(t);notas=[];fotos={};
          s.docs.forEach(x=>{const v=JSON.parse(JSON.stringify(x.data()));if(x.id==="config")cfg={...cfg,...v};else if(v.foto)fotos[v.k]=v.src;else if(v.itens)notas.push(v)});
          const a=document.activeElement;
          if(!a||!a.matches("main input,main textarea,main select"))render();
        },()=>{clearTimeout(t);$("#view").innerHTML='<p>Não consegui abrir suas notas salvas. Reabra a página.</p>'});
}
async function iniciar(){
  try{
    const C=window.claude;
    if(C?.use){
      const [db,user,d]=await Promise.all([C.use("db"),C.use("user"),C.use("downloads")]);
      dl=d;const uid=user&&await user.id();
      if(db&&uid){
        col=db.collection("data/users/"+uid);
        ouvir();
        return;
      }
    }
  }catch(e){}
  const nuvem=await window.nuvemPronta;
  if(nuvem){col=nuvem;ouvir();return}
  modoLocal=true;
  try{const b=localStorage.getItem(LS),a=LS+"-antes-fase0";if(b&&!localStorage.getItem(a))localStorage.setItem(a,b)}catch(e){}
  const s=await abrirDadosLocais();
  if(s){notas=s.notas;cfg={...cfg,...s.cfg};fotos=s.fotos||{}}
    if(destino==="nenhum")$("#aviso").innerHTML='<div class="msg">Não consegui abrir seus dados. Feche outras abas do app e reabra a página.</div>';
  render();
}

