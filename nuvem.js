import {initializeApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app=initializeApp({
  apiKey:"AIzaSyATWq_HxCI5AHzR8hLFQkrni470oxqMtaw",
  authDomain:"quanto-deu-91bb8.firebaseapp.com",
  projectId:"quanto-deu-91bb8",
  storageBucket:"quanto-deu-91bb8.firebasestorage.app",
  messagingSenderId:"1000384875721",
  appId:"1:1000384875721:web:38449b286e06c436c31118"
});
const auth=getAuth(app);
const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const avisar=e=>{console.error(e);document.querySelector("#aviso").innerHTML='<div class="msg">Não foi possível sincronizar. Confira as regras do Firestore e a conexão.</div>'};

// cada documento guarda o conteúdo como texto: evita limites do Firestore para listas aninhadas
function colecao(uid){
  const c=collection(db,"users",uid,"docs");
  const api={
    // não espera o servidor: offline, o Firestore guarda e envia depois
    doc:id=>({set:async v=>{setDoc(doc(c,id),{json:JSON.stringify(v)}).catch(avisar)},delete:async()=>{deleteDoc(doc(c,id)).catch(avisar)}}),
    limit:()=>api,
    onSnapshot(ok,erro){
      let servidor=false;
      return onSnapshot(c,{includeMetadataChanges:true},s=>{
        const primeiro=!servidor&&!s.metadata.fromCache;
        if(primeiro)servidor=true;
        if(!primeiro&&!s.docChanges().length)return;
        ok({metadata:s.metadata,docs:s.docs.map(d=>({id:d.id,data:()=>JSON.parse(d.data().json)}))});
      },e=>{avisar(e);erro(e)});
    }
  };
  return api;
}

const tela=document.createElement("div");
tela.style.cssText="position:fixed;inset:0;z-index:100;display:flex;flex-direction:column;gap:16px;align-items:center;justify-content:center;background:var(--card,#fff);padding:24px;text-align:center";
tela.innerHTML='<h2>QuantoDeu</h2><button class="pri">Entrar com Google</button><p class="mut"></p>';
tela.querySelector("button").onclick=()=>signInWithPopup(auth,new GoogleAuthProvider()).catch(e=>tela.querySelector("p").textContent="Não consegui entrar ("+e.code+").");

let dentro=false;
onAuthStateChanged(auth,u=>{
  if(!u){if(dentro)location.reload();else document.body.append(tela);return}
  if(dentro)return;
  dentro=true;tela.remove();window.sair=()=>signOut(auth);window.nuvemOk(colecao(u.uid));
});
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
