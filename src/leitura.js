"use strict";
// ---------- utilidades ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=s=>{s=String(s??"").trim();if(s.includes(","))s=s.replace(/\./g,"").replace(",",".");return parseFloat(s)};
const brl=v=>(+v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const qtd=v=>(+v).toLocaleString("pt-BR",{maximumFractionDigits:3});
const dt=iso=>iso?iso.slice(8,10)+"/"+iso.slice(5,7)+"/"+iso.slice(0,4):"";
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
// dinheiro é somado em centavos inteiros
const cent=v=>Math.round((+v||0)*100);
const soma=(a,f)=>a.reduce((s,x)=>s+cent(f(x)),0)/100;
const nomeMes=m=>{const [a,b]=m.split("-");return ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][b-1]+"/"+a};

// ---------- leitura das notas ----------
function lerTexto(t){
  t=t.replace(/\u00a0/g," ").replace(/\r/g,"").replace(/[ \t]+/g," ");
  const itens=[];
  const re=/([^\n]+?) ?\(C[óo]digo: ?([^)]*?) ?\)\s*(?:Vl\. ?Total\s*)?(?:([\d.]+,\d{2})\s*)?Qtde\.: ?([\d.,]+)\s*UN: ?(\S+)\s*Vl\. ?Unit\.: ?([\d.,]+)(?:\s*Vl\. ?Total)?(?:\s*([\d.]+,\d{2})(?![\d]))?/g;
  let m;
  while((m=re.exec(t))){
    const q=num(m[4]),u=num(m[6]),tot=m[7]?num(m[7]):m[3]?num(m[3]):Math.round(q*u*100)/100;
    itens.push({n:m[1].replace(/^.*Vl\. ?Total ?/,"").trim(),c:m[2],q,u:m[5].toUpperCase(),t:tot});
  }
  const g=(r)=>{const x=t.match(r);return x?x[1].trim():""};
  const cnpj=g(/CNPJ: ?([\d./-]{14,20})/);
  const linhas=t.split("\n").map(s=>s.trim()).filter(Boolean);
  const iC=linhas.findIndex(l=>/CNPJ:/.test(l));
  const d=t.match(/Emiss[ãa]o: ?(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d(?::\d\d)?)/);
  const chave=(g(/((?:\d{4}[ \n]?){11})/)||"").replace(/\D/g,"");
  const pag=[];
  const bloco=(t.match(/Forma de pagamento([\s\S]*?)(?:Informa[çc][ãa]o|EMISS|$)/)||[])[1]||"";
  const rp=/(Cart[ãa]o de Cr[ée]dito|Cart[ãa]o de D[ée]bito|Dinheiro|PIX|Pagamento Instant[âa]neo[^\n\d]*|Vale [^\n\d]+|Cr[ée]dito Loja|Outros)\s*:?\s*([\d.]+,\d{2})/gi;
  while((m=rp.exec(bloco)))pag.push({f:m[1].trim(),v:num(m[2])});
  const soma=Math.round(sum(itens,i=>i.t)*100)/100;
  return montar({itens,cnpj,chave,
    loja:(iC>0?linhas[iC-1]:iC===0?linhas[0].split("CNPJ")[0]:"").trim()||"Mercado não identificado",
    end:iC>=0?(linhas[iC+1]||"").replace(/( ?,)+/g,",").replace(/ ,/g,","):"",
    data:d?`${d[3]}-${d[2]}-${d[1]}T${d[4]}`:"",
    total:num(g(/Valor a pagar R\$ ?:?\s*([\d.]+,\d{2})/))||soma,
    desc:num(g(/Descontos? R\$ ?:?\s*([\d.]+,\d{2})/))||0,
    trib:num(g(/12\.741\/2012\) ?R\$\s*([\d.]+,\d{2})/))||0,
    declarados:parseInt(g(/Qtd\. ?total de itens: ?\s*(\d+)/))||0,pag});
}
function lerXML(s){
  const x=new DOMParser().parseFromString(s,"application/xml");
  const v=(el,n)=>el?.getElementsByTagName(n)[0]?.textContent||"";
  const emit=x.getElementsByTagName("emit")[0],inf=x.getElementsByTagName("infNFe")[0];
  const itens=[...x.getElementsByTagName("det")].map(e=>{const d=+v(e,"vDesc")||0,ean=v(e,"cEAN"),it={n:v(e,"xProd"),c:v(e,"cProd"),q:+v(e,"qCom"),u:v(e,"uCom").toUpperCase(),t:Math.round((+v(e,"vProd")-d)*100)/100,m:v(e,"NCM")};if(/^\d{8,14}$/.test(ean))it.e=ean;if(d)it.d=d;return it});
  const FORMA={"01":"Dinheiro","02":"Cheque","03":"Cartão de Crédito","04":"Cartão de Débito","05":"Crédito Loja","10":"Vale Alimentação","11":"Vale Refeição","17":"PIX"};
  const pag=[...x.getElementsByTagName("detPag")].map(e=>({f:FORMA[v(e,"tPag")]||"Outros",v:+v(e,"vPag")}));
  return montar({itens,cnpj:v(emit,"CNPJ").replace(/^(\d\d)(\d{3})(\d{3})(\d{4})(\d\d)$/,"$1.$2.$3/$4-$5"),chave:(inf?.getAttribute("Id")||"").replace(/\D/g,""),
    loja:v(emit,"xFant")||v(emit,"xNome"),end:[v(emit,"xLgr"),v(emit,"nro"),v(emit,"xBairro"),v(emit,"xMun")].filter(Boolean).join(", "),
    data:v(x,"dhEmi").slice(0,19),total:+v(x,"vNF"),desc:Math.round(sum(itens,i=>i.d||0)*100)/100,trib:+v(x.getElementsByTagName("total")[0],"vTotTrib")||0,declarados:0,pag});
}
// página "Consulta Completa" da SEFAZ-SP, lida por bloco e rótulo.
// O CPF, o número de autorização e o identificador do terminal nunca são lidos.
const VERSAO_PARSER=2;
const txt=e=>(e?.textContent||"").replace(/\s+/g," ").trim();
function lerConsulta(d){
  const erro=o=>{throw Error(`Não reconheci a página da nota (${o}). Nada foi gravado. A SEFAZ pode ter mudado o formato.`)};
  const bloco=id=>d.getElementById(id)||erro("falta o bloco "+id);
  const campo=(raiz,rotulo)=>{const l=[...raiz.querySelectorAll("label")].find(l=>txt(l)===rotulo);return l?txt(l.parentElement.querySelector("span")):null};
  const obrig=(raiz,rotulo)=>campo(raiz,rotulo)||erro("falta "+rotulo);
  const numero=(s,o)=>/^\d{1,3}(\.?\d{3})*(,\d+)?$/.test(s||"")?num(s):erro("valor inválido em "+o);
  const cent=v=>Math.round(v*100)/100;
  const nfe=bloco("NFe"),emit=bloco("Emitente"),prod=bloco("Prod"),tot=bloco("Totais");

  const itens=[...prod.querySelectorAll("table.toggle")].map((cab,i)=>{
    const det=cab.nextElementSibling;
    if(!det?.classList.contains("toggable"))erro("item "+(i+1)+" sem detalhes");
    const col=c=>txt(cab.querySelector(".fixo-prod-serv-"+c))||erro("item "+(i+1)+" incompleto");
    const dsc=campo(det,"Valor do Desconto"),ds=dsc?numero(dsc,"desconto"):0,ean=campo(det,"Código EAN Comercial");
    if(ean===null)erro("item "+(i+1)+" sem o campo de código de barras");
    const it={n:col("descricao"),c:obrig(det,"Código do Produto"),q:numero(col("qtd"),"quantidade"),u:col("uc").toUpperCase(),t:cent(numero(col("vb"),"valor")-ds),m:campo(det,"Código NCM")||""};
    if(/^\d{8,14}$/.test(ean))it.e=ean;
    if(ds)it.d=ds;
    return it;
  });
  if(!itens.length)erro("nenhum item");
  if(prod.querySelectorAll("table.toggable.box").length!==itens.length)erro("quantidade de itens não confere");

  const pag=[],cob=d.getElementById("Cobranca");
  for(const cab of cob?cob.querySelectorAll("table.toggle"):[]){
    const det=cab.nextElementSibling;
    const forma=[...cab.querySelectorAll("td")].map(txt).map(x=>x.match(/^\d{1,2} - (Dinheiro|Cheque|Cartão.*|Crédito Loja|Vale.*|PIX.*|Pagamento Instantâneo.*|Boleto.*|Outros)$/)?.[1]).find(Boolean);
    if(!forma||!det)continue;
    // nesta tabela os rótulos ficam numa linha e os valores na linha de baixo, na mesma coluna
    const linhas=[...det.querySelectorAll("table tr")];
    const col=rotulo=>{for(let i=0;i<linhas.length-1;i++){const k=[...linhas[i].children].findIndex(td=>txt(td)===rotulo);if(k>=0)return txt(linhas[i+1].children[k])}return ""};
    const p={f:forma,v:numero(col("Valor do Pagamento"),"pagamento")},b=col("Bandeira da operadora"),o=col("CNPJ da Credenciadora");
    if(b)p.b=b;if(o)p.o=o;
    pag.push(p);
  }
  const trS=campo(tot,"Valor Aproximado dos Tributos");let trib=trS?numero(trS,"tributos"):0;
  const info=txt(d.getElementById("Inf")).match(/FEDERAL R\$ ?([\d.]+,\d\d) ESTADUAL R\$ ?([\d.]+,\d\d) MUNICIPAL R\$ ?([\d.]+,\d\d)/);
  if(info)trib=cent(num(info[1])+num(info[2])+num(info[3]));
  const dh=obrig(nfe,"Data de Emissão").match(/(\d\d)\/(\d\d)\/(\d{4}) (\d\d:\d\d:\d\d)/)||erro("data inválida");
  const sit=[...nfe.querySelectorAll("legend")].map(txt).find(x=>x.startsWith("Situação Atual:"))?.match(/Situação Atual: ([^(]+)/)?.[1].trim();
  const chave=(txt(nfe.querySelector("legend")).match(/\d{44}/)||[""])[0]||erro("sem chave de acesso");
  const mun=(campo(emit,"Município")||"").replace(/^\d+\s*-?\s*/,"");
  const n=montar({itens,cnpj:obrig(emit,"CNPJ"),chave,loja:obrig(emit,"Nome / Razão Social"),
    end:[campo(emit,"Endereço"),campo(emit,"Bairro / Distrito"),mun].filter(Boolean).join(", "),
    data:`${dh[3]}-${dh[2]}-${dh[1]}T${dh[4]}`,total:numero(obrig(nfe,"Valor Total da Nota Fiscal"),"total"),
    desc:cent(sum(itens,i=>i.d||0)),trib,declarados:0,pag,completa:1,vp:VERSAO_PARSER});
  if(sit)n.sit=sit;
  return n;
}
function montar(n){
  if(!n.itens.length)throw Error("Não encontrei itens. Use a página de consulta da NFC-e (PDF, texto copiado ou HTML) ou o XML. Foto e PDF escaneado não funcionam.");
  if(!n.data)throw Error("Não encontrei a data de emissão. Copie a página inteira da nota, até o final.");
  let h=0;for(const c of JSON.stringify([n.cnpj,n.data,n.total]))h=(h*31+c.charCodeAt(0))>>>0;
  n.id=n.chave&&n.chave.length===44?n.chave:"sem-chave-"+h;
  return n;
}
function conferir(n){
  const soma=sum(n.itens,i=>i.t),a=[];
  if(Math.abs(soma-n.desc-n.total)>0.05&&Math.abs(soma-n.total)>0.05)a.push(`a soma dos itens (${brl(soma)}) difere do total (${brl(n.total)})`);
  if(n.declarados&&n.declarados!==n.itens.length)a.push(`a nota informa ${n.declarados} itens e li ${n.itens.length}`);
  if(n.sit&&!/AUTORIZAD/i.test(n.sit))a.push(`a situação da nota é ${n.sit}`);
  return a.join("; ");
}
async function textoPDF(buf){
  await carregarPdf();const doc=await pdfjsLib.getDocument({data:buf,isEvalSupported:false}).promise;let out="";
  for(let p=1;p<=doc.numPages;p++){
    const c=await (await doc.getPage(p)).getTextContent(),ls=[];
    for(const it of c.items){
      if(!it.str.trim())continue;
      const x=it.transform[4],y=it.transform[5];
      let l=ls.find(l=>Math.abs(l.y-y)<3);
      if(!l)ls.push(l={y,p:[]});
      l.p.push({x,s:it.str});
    }
    ls.sort((a,b)=>b.y-a.y);
    out+=ls.map(l=>l.p.sort((a,b)=>a.x-b.x).map(i=>i.s).join(" ")).join("\n")+"\n";
  }
  return out;
}
async function lerArquivo(f){
  if(/\.pdf$/i.test(f.name))return lerTexto(await textoPDF(await f.arrayBuffer()));
  const s=await f.text();
  if(/\.xml$/i.test(f.name))return lerXML(s);
  if(/\.html?$/i.test(f.name)){
    if(s.includes("Consulta Completa"))return lerConsulta(new DOMParser().parseFromString(s,"text/html"));
    const d=new DOMParser().parseFromString(s.replace(/<\/(tr|div|p|li|h\d|table)>|<br\s*\/?>/gi,"$&\n").replace(/<\/(td|th|span|strong|label)>/gi,"$& "),"text/html");
    d.querySelectorAll("script,style").forEach(e=>e.remove());
    return lerTexto(d.body.textContent.replace(/[ \t]*\n\s*/g,"\n"));
  }
  return lerTexto(s);
}

