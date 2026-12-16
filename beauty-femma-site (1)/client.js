/* ===== BOUTIQUE (page clients) : produits, panier, paiement. La connexion se fait sur la page d'accueil (login.js) ===== */
function startClient(root){
  let cart={},me={},email='';const sel={};
  /* ----- BARRIÈRE : pas d'accès à la boutique sans formulaire de connexion validé (page d'accueil) ----- */
  {
    let s=null;try{s=JSON.parse(localStorage.getItem('bf_session')||'null')}catch(e){}
    if(!s||!(s.exp>Date.now())||!s.nom||!s.prenom||!s.tel||!s.email){location.replace('index.html#login');return}
    me={nom:s.nom,prenom:s.prenom,tel:s.tel,email:s.email};email=s.email;
    $('#app').classList.remove('hidden');
    $('#outBtn').onclick=()=>{try{localStorage.removeItem('bf_session')}catch(e){}location.href='index.html'};
    if(s.admin)$('#adminBack').classList.remove('hidden');
    toast(s.admin?'Vue administrateur de votre boutique ✿':'Bienvenue '+me.prenom+' ✿');
  }

  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.1});
  const observe=()=>root.querySelectorAll('.reveal:not(.in)').forEach(e=>io.observe(e));
  function tween(el,to){const from=+el.dataset.v||0;el.dataset.v=to;const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/700);el.textContent=Math.round(from+(to-from)*k);if(k<1)requestAnimationFrame(f)})(t0)}

  /* ----- boutique ----- */
  function render(){
    const g=$('#grid');
    if(!store.products.length)g.innerHTML='<div class="empty serif" style="grid-column:1/-1">Les produits arrivent bientôt ✿</div>';
    else{
      g.querySelectorAll('.empty').forEach(e=>e.remove());
      store.products.forEach(p=>{
        let c=document.getElementById('p-'+p.id);const r=store.remaining(p),pct=p.s?Math.round(r/p.s*100):0;
        if(!c){c=document.createElement('article');c.id='p-'+p.id;c.className='pcard reveal';
          c.innerHTML=`<div class="art"><span>${esc((p.n[0]||'B').toUpperCase())}</span></div><h3></h3><div class="price"></div>
          <div class="bar"><i></i></div><div class="stock"><span>Restants</span><span><b data-v="0">0</b> / <u></u></span></div>
          <div class="row"><div class="qty"><button data-a="-">−</button><span data-q>1</span><button data-a="+">+</button></div><button class="rose" data-add style="flex:1">Ajouter</button></div>`;
          c.querySelector('[data-a="-"]').onclick=()=>step(p.id,-1);c.querySelector('[data-a="+"]').onclick=()=>step(p.id,1);
          c.querySelector('[data-add]').onclick=()=>addCart(p.id);g.appendChild(c)}
        c.querySelector('h3').textContent=p.n;c.querySelector('.price').textContent=fcfa(p.p);c.querySelector('u').textContent=p.s;
        const ar=c.querySelector('.art');let im=ar.querySelector('img');
        if(p.img&&p.img.startsWith('data:image/')){if(!im){im=document.createElement('img');im.alt='';ar.appendChild(im)}if(im.getAttribute('src')!==p.img)im.src=p.img}else if(im)im.remove();
        const b=c.querySelector('.bar i');b.style.width=pct+'%';b.style.background=pct<=20?'var(--bad)':pct<=50?'var(--gold)':'var(--ok)';
        const n=c.querySelector('b');if(+n.dataset.v!==r)tween(n,r);
        const add=c.querySelector('[data-add]');add.disabled=r<1;add.textContent=r<1?'Épuisé':'Ajouter';
      });
      [...g.children].forEach(c=>{if(c.id&&!store.products.find(p=>'p-'+p.id===c.id))c.remove()});
    }
    const n=Object.values(cart).reduce((a,b)=>a+b.q,0),cn=$('#cartN');
    if(cn.textContent!=n){cn.textContent=n;cn.classList.remove('pop');void cn.offsetWidth;cn.classList.add('pop')}
    observe();
  }
  function step(id,d){const p=store.products.find(x=>x.id===id);sel[id]=Math.min(Math.max(1,(sel[id]||1)+d),Math.max(1,store.remaining(p)));document.querySelector(`#p-${CSS.escape(id)} [data-q]`).textContent=sel[id]}
  function addCart(id){const p=store.products.find(x=>x.id===id),q=sel[id]||1,cur=cart[id]?.q||0;
    if(cur+q>store.remaining(p)){toast('Stock insuffisant pour cette quantité');return}
    cart[id]={q:cur+q};toast(p.n+' ajouté au panier');render()}

  /* ----- panier & paiement ----- */
  $('#cartBtn').onclick=openCart;
  function openCart(){
    const items=Object.entries(cart).map(([id,c])=>({p:store.products.find(x=>x.id===id),q:c.q})).filter(x=>x.p);
    const total=items.reduce((a,x)=>a+x.p.p*x.q,0);
    const m=modal(`<h2>Mon panier</h2>${items.length?items.map(x=>`<div class="line"><span>${esc(x.p.n)} × ${x.q}</span><b>${fcfa(x.p.p*x.q)}</b></div>`).join('')+`<div class="line"><b>Total</b><b>${fcfa(total)}</b></div><button class="rose" id="go" style="width:100%">Payer</button>`:'<p class="empty">Votre panier est vide</p>'}<button class="ghost" id="cl" style="width:100%">Fermer</button>`);
    m.querySelector('#cl').onclick=()=>m.innerHTML='';const go=m.querySelector('#go');if(go)go.onclick=()=>payStep(items,total);
  }
  function payStep(items,total){
    let choice=-1;
    const m=modal(`<h2>Mode de paiement</h2><div class="pays">${PAYS.map((x,i)=>`<button class="pay" data-i="${i}"><span class="dot" style="background:${x[1]}"></span>${x[0]}</button>`).join('')}</div>
    <input id="tel" type="tel" inputmode="numeric" value="${esc(me.tel||'')}" placeholder="N° Mobile Money (ex. 07 00 00 00 00)">
    <div class="err" id="pe"></div><button class="rose" id="pay" style="width:100%">Payer ${fcfa(total)}</button><button class="ghost" id="bk" style="width:100%">Retour</button>`);
    m.querySelectorAll('.pay').forEach(b=>b.onclick=()=>{choice=+b.dataset.i;m.querySelectorAll('.pay').forEach(x=>x.classList.toggle('sel',x===b))});
    m.querySelector('#bk').onclick=openCart;
    m.querySelector('#pay').onclick=async()=>{
      const tel=m.querySelector('#tel').value.replace(/\D/g,'').slice(-10),pe=m.querySelector('#pe');
      if(choice<0)return pe.textContent='Choisissez un opérateur.';
      if(!/^(01|05|07|27|25)\d{8}$/.test(tel))return pe.textContent='Numéro ivoirien invalide (10 chiffres).';
      for(const x of items){if(x.q>store.remaining(x.p)){pe.textContent=`Stock insuffisant : ${x.p.n}`;return}}
      m.querySelector('.sheet').innerHTML=`<div class="load"></div><p style="text-align:center">Confirmez le paiement sur votre téléphone (${PAYS[choice][0]})…</p>`;
      await new Promise(r=>setTimeout(r,2400));
      const ref='c'+Date.now().toString(36);
      for(const x of items)await store.saveOrder({id:'o'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ref,n:x.p.n,nom:me.nom,prenom:me.prenom,tel:me.tel,pid:x.p.id,q:x.q,price:x.p.p,email,pay:PAYS[choice][0],t:Date.now()});
      cart={};render();
      m.querySelector('.sheet').innerHTML=`<div class="check">✓</div><h2 style="text-align:center">Merci ${esc(me.prenom)} !</h2><p style="text-align:center;color:var(--mute)">Paiement de ${fcfa(total)} reçu. Le salon a été prévenu de votre commande.</p><button class="rose" style="width:100%" id="ok">Continuer</button>`;
      m.querySelector('#ok').onclick=()=>m.innerHTML='';
    };
  }

  store.on(render);
  store.init('client').then(d=>{$('#who').textContent=d?'synchronisé':'backend démo';render()});
}

startClient(document.getElementById('root'));
