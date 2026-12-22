// rode com: node tests/qr.test.mjs
import fs from "fs";import vm from "vm";import assert from "assert";
const c=vm.createContext({URL,addEventListener(){},document:{addEventListener(){}},notas:[],cfg:{}});
vm.runInContext(fs.readFileSync(new URL("../src/qr.js",import.meta.url),"utf8")+";globalThis.t={lerQR,naFila}",c);
const chave="35261276430438016418650110000025251011085066";
assert.equal(c.t.lerQR("https://www.nfce.fazenda.sp.gov.br/qrcode?p="+chave+"|2|1|1|AB").chave,chave);
assert.equal(c.t.lerQR("https://exemplo.com/qrcode?p="+chave),null);
c.cfg.qr=[{chave}];assert.equal(c.t.naFila().length,1);
c.notas.push({chave});assert.equal(c.t.naFila().length,0);
console.log("testes ok");
