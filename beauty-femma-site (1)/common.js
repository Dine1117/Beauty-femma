/* ===== Beauty-Femma · code commun (données partagées entre la page admin, la boutique et l'accueil) ===== */
const $=s=>document.querySelector(s);
const num=v=>{v=+v;return Number.isFinite(v)?v:0};
const fcfa=n=>new Intl.NumberFormat('fr-FR').format(num(n))+' FCFA';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LOW=5;                    // seuil d’alerte de stock faible
const ADMIN_PHONE='0707070707'; // ← numéro de l’administrateur (10 chiffres), à modifier
const PAYS=[['Orange Money','#ff7900'],['MTN MoMo','#ffcc00'],['Moov Money','#0a6cc4'],['Wave','#1fb5e0']];
const SEED=[{n:'Baume de corps',p:6500,s:15},{n:'Gel douche',p:4500,s:20},{n:'Gel lavant visage',p:5500,s:12},{n:'Crème hydratante',p:8000,s:10},{n:'Crayon à lèvres',p:2500,s:30},{n:'Rouge à lèvres',p:4500,s:25}]; // exemples : prix et stocks à adapter dans l’admin
const SERVICES=[{id:'hydrafacial',n:'Soin du visage (Hydra-facial)'},{id:'blanchiment',n:'Blanchiment dentaire'},{id:'hydralips',n:'Hydralips'}]; // services dont le prix se règle dans l’admin
const BASE=location.href.split('#')[0];
const URLS={client:new URL('client.html',location.href).href,admin:new URL('admin.html',location.href).href};
const LOGO_IMG='beauty-femma-logo.png'; // le logo est le fichier beauty-femma-logo.png, placé dans le même dossier
const LOGO=`<img class="logoimg" src="${LOGO_IMG}" alt="Logo Beauty">`;
/* icône de l’onglet = le logo */
{const l=document.createElement('link');l.rel='icon';l.href=LOGO_IMG;document.head.appendChild(l)}

function toast(m,ms=3200){const t=$('#toast');t.textContent=m;t.classList.toggle('warn',m.startsWith('⚠️'));t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms)}
function modal(html){const m=$('#modal');m.innerHTML=`<div class="mask"><div class="sheet">${html}</div></div>`;m.querySelector('.mask').onclick=e=>{if(e.target.classList.contains('mask'))m.innerHTML=''};return m}
function toData(file){return new Promise((res,rej)=>{
  if(!file||!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>8e6)return rej(new Error('refusée'));const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,480/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.78))};im.onerror=rej;im.src=u})}

/* Assainissement : toute donnée lue dans le stockage du navigateur est considérée non fiable, typée et bornée avant affichage */
const cleanSvc=o=>Object.fromEntries(SERVICES.map(s=>[s.id,Math.max(0,Math.floor(num((o||{})[s.id])))]));
const int=v=>Math.min(99,Math.max(0,Math.floor(num(v))));
const CLEAN={
  products:p=>({id:String(p.id),n:String(p.n||'').slice(0,80),p:Math.max(0,num(p.p)),s:Math.max(0,Math.floor(num(p.s))),img:typeof p.img==='string'&&p.img.startsWith('data:image/jpeg;base64,')?p.img:''}),
  orders:o=>({id:String(o.id),ref:String(o.ref||o.id),n:String(o.n||'').slice(0,80),nom:String(o.nom||'').slice(0,40),prenom:String(o.prenom||'').slice(0,40),tel:String(o.tel||'').replace(/\D/g,'').slice(-10),email:String(o.email||'').slice(0,80),pid:String(o.pid),q:int(o.q),price:Math.max(0,num(o.price)),pay:String(o.pay||'').slice(0,20),t:num(o.t)})
};

/* Magasin de données : stock, produits et commandes, enregistrés dans le navigateur (localStorage).
   Les pages admin, boutique et accueil, ouvertes depuis le même site, partagent ces données et se mettent à jour entre onglets. */
const store={
  K:'bf_demo_v2',products:[],orders:[],services:{},ready:{o:false},cbs:[],
  on(f){this.cbs.push(f)},emit(){this.cbs.forEach(f=>f())},
  get sales(){return this.orders},
  remaining(p){return Math.max(0,p.s-this.sales.filter(o=>o.pid===p.id).reduce((a,o)=>a+o.q,0))},
  async init(){
    this.load();addEventListener('storage',e=>{if(e.key===this.K){this.load();this.emit()}});this.emit();
    return false;
  },
  load(){try{const d=JSON.parse(localStorage.getItem(this.K)||'null');if(d){this.products=(d.products||[]).map(CLEAN.products);this.orders=(d.orders||[]).map(CLEAN.orders);this.services=cleanSvc(d.services)}}catch(e){}this.ready.o=true},
  persist(){try{localStorage.setItem(this.K,JSON.stringify({products:this.products,orders:this.orders,services:this.services}))}catch(e){toast('Stockage plein : photo trop lourde ?')}},
  async local(fn){await new Promise(r=>setTimeout(r,200));this.load();fn();this.persist();this.emit()},
  async saveProduct(p){await this.local(()=>{const i=this.products.findIndex(x=>x.id===p.id);i<0?this.products.push(p):this.products[i]=p})},
  async delProduct(id){await this.local(()=>{this.products=this.products.filter(x=>x.id!==id)})},
  async saveServices(o){await this.local(()=>{this.services=cleanSvc(o)})},
  async saveOrder(o){await this.local(()=>{this.orders.push(o)})}
};
