// ---------- QR Code e notas pendentes ----------
// o link do QR traz a chave de 44 dígitos: UF, ano e mês, CNPJ, modelo 65 (NFC-e)...
function lerQR(texto){
  try{
    const u=new URL(String(texto).trim()),chave=(u.searchParams.get("p")||"").split("|")[0];
    if(!/^https?:$/.test(u.protocol)||!u.hostname.endsWith(".gov.br")||!/^\d{20}65\d{22}$/.test(chave))return null;
    return {chave,url:u.href};
  }catch(e){return null}
}
const chavesImportadas=()=>new Set(notas.map(n=>String(n.chave||"").replace(/\D/g,"")));
// a baixa é automática: some da fila quando a nota com a mesma chave é importada
const naFila=()=>{const t=chavesImportadas();return (cfg.qr||[]).filter(q=>!t.has(q.chave))};
let qrAviso="",camera=null;
function guardarQR(texto){
  const q=lerQR(texto);
  if(!q)qrAviso="Esse não parece ser o link de uma NFC-e.";
  else if(chavesImportadas().has(q.chave))qrAviso="Essa nota já foi importada.";
  else if(naFila().some(x=>x.chave===q.chave))qrAviso="Essa nota já está na fila.";
  else{cfg.qr=[...naFila(),{...q,quando:new Date().toISOString()}];qrAviso="Nota salva na fila.";gravarCfg();return}
  render();
}
const celular=()=>matchMedia("(pointer:coarse)").matches;
function telaFila(){
  const F=naFila();
  const cartao=q=>{
    const c=q.chave,cnpj=c.slice(6,20),n=notas.find(n=>String(n.cnpj||"").replace(/\D/g,"")===cnpj);
    return `<div class="li"><div><b>${esc(n?loja(n):"CNPJ "+cnpj)}</b><div class="mut">Nota de ${c.slice(4,6)}/20${c.slice(2,4)}, escaneada em ${dt(q.quando)}</div></div>
    <span class="chips"><a class="btn pri" href="${esc(q.url)}" target="_blank" rel="noopener">Abrir na SEFAZ</a><a class="btn" data-qrcopia="${c}" href="https://www.nfce.fazenda.sp.gov.br/consulta" target="_blank" rel="noopener">Copiar chave e consultar</a><button data-qrtira="${c}">Remover</button></span></div>`};
  return `<div class="panel"><h2>${celular()?"Escanear nota":"Notas pendentes"}</h2>
  ${celular()?'<p><button class="pri grande" id="escanear">Escanear QR Code</button></p>':'<p class="mut">Abra a nota, salve a página (Ctrl+S) ou imprima em PDF, e solte o arquivo abaixo. A pendência sai sozinha. Se a SEFAZ disser que o QR Code é inválido, recarregue a página ou use “Copiar chave e consultar”.</p>'}
  <div class="campo-url"><input id="qrlink" type="url" placeholder="Ou cole o link do QR Code" aria-label="Link do QR Code"><button id="qrsalvar">Salvar link</button></div>
  <p class="mut" role="status">${esc(qrAviso)}</p>
  ${celular()&&F.length?`<h3>${F.length} na fila</h3>`:""}${F.map(cartao).join("")||'<p class="mut">Nenhuma nota pendente.</p>'}</div>`;
}
function fecharCamera(semVoltar){
  if(!camera)return;camera.vivo=false;camera.fluxo?.getTracks().forEach(t=>t.stop());camera.el.remove();camera=null;
  if(!semVoltar&&history.state?.cam)history.back();
}
async function abrirCamera(){
  fecharCamera();
  const el=document.createElement("div");el.className="camera";
  el.innerHTML='<video playsinline muted></video><p>Aponte para o QR Code da nota</p><button>Cancelar</button>';
  el.querySelector("button").onclick=()=>fecharCamera();
  history.replaceState(retrato(),"");history.pushState({...retrato(),cam:1},"");document.body.append(el);
  const c=camera={el,vivo:true};
  try{
    // leitor nativo (Chrome no Android) quando existe; senão, jsQR
    let nativo=null;
    try{if((await window.BarcodeDetector?.getSupportedFormats())?.includes("qr_code"))nativo=new BarcodeDetector({formats:["qr_code"]})}catch(e){}
    if(!nativo)await script("vendor/jsQR.js");
    const fluxo=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1920},height:{ideal:1080}}});
    if(!c.vivo)return fluxo.getTracks().forEach(t=>t.stop());
    c.fluxo=fluxo;const v=el.querySelector("video");v.srcObject=fluxo;await v.play();
    const faixa=fluxo.getVideoTracks()[0],pode=faixa.getCapabilities?.()||{},ajustar=o=>faixa.applyConstraints({advanced:[o]}).catch(()=>{});
    if(pode.focusMode?.includes("continuous"))ajustar({focusMode:"continuous"});
    if(pode.torch){const b=document.createElement("button");let luz=false;b.textContent="Lanterna";b.onclick=()=>ajustar({torch:luz=!luz});el.append(b)}
    const tela=document.createElement("canvas"),g=tela.getContext("2d",{willReadFrequently:true});
    let volta=0;
    const doCentro=()=>{
      // alterna entre o miolo ampliado e o quadro inteiro
      const lado=Math.min(v.videoWidth,v.videoHeight)*(volta++%2?1:.6),n=Math.min(800,Math.round(lado));
      tela.width=tela.height=n;g.drawImage(v,(v.videoWidth-lado)/2,(v.videoHeight-lado)/2,lado,lado,0,0,n,n);
      return jsQR(g.getImageData(0,0,n,n).data,n,n,{inversionAttempts:"dontInvert"})?.data;
    };
    const olhar=async()=>{
      if(!c.vivo)return;
      let lido="";
      try{if(v.videoWidth)lido=nativo?(await nativo.detect(v))[0]?.rawValue:doCentro()}catch(e){}
      if(!c.vivo)return;
      if(lido){fecharCamera();navigator.vibrate?.(80);guardarQR(lido);return}
      setTimeout(olhar,80);
    };olhar();
  }catch(e){fecharCamera();qrAviso="Não consegui abrir a câmera. Libere a permissão ou cole o link.";render()}
}
addEventListener("hashchange",()=>{qrAviso="";fecharCamera()});
document.addEventListener("click",e=>{
  const t=e.target.closest("button,a[data-qrcopia]");if(!t)return;
  if(t.id==="escanear")abrirCamera();
  else if(t.id==="qrsalvar")guardarQR($("#qrlink").value);
  else if(t.dataset.qrcopia)navigator.clipboard?.writeText(t.dataset.qrcopia).then(()=>t.textContent="Chave copiada",()=>prompt("Copie a chave:",t.dataset.qrcopia));
  else if(t.dataset.qrtira){if(!confirmar(t))return;cfg.qr=naFila().filter(q=>q.chave!==t.dataset.qrtira);gravarCfg()}
});
