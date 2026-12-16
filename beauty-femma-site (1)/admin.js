/* ===== Page ADMINISTRATEUR : accès par numéro, articles, stock, commandes, alarme ===== */
function startAdmin(root){
  document.title='Beauty-Femma · Administration';
  let unlocked=false,seen=null,ctx=null,alarmI=null;const alerted={};
  const sg=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ss=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
  const secLog=m=>{let l=[];try{l=JSON.parse(sg('bf_sec')||'[]')}catch(e){}l.unshift({t:Date.now(),m});ss('bf_sec',JSON.stringify(l.slice(0,50)))};
  function failAttempt(){const n=(+sg('bf_fails')||0)+1;secLog('Tentative d’accès admin refusée');if(n>=5){ss('bf_lock',Date.now()+300000);ss('bf_fails','0');secLog('Accès admin verrouillé 5 min (5 échecs)')}else ss('bf_fails',n)}
  const sus=r=>r.items.some(o=>{const p=store.products.find(x=>x.id===o.pid);return p&&(o.price!==p.p||o.q<1||o.q>p.s)||!/^(01|05|07|27|25)\d{8}$/.test(o.tel)});
  const lastSeen=()=>{try{return +localStorage.getItem('bf_lastseen')||0}catch(e){return 0}};
  root.innerHTML=`
  <section id="gate"><div class="lcard">
    <div class="logo">${LOGO}</div>
    <p>Espace réservé à l’administrateur du salon. Entrez votre numéro de téléphone.</p>
    <form id="gf"><input id="at" type="tel" inputmode="numeric" placeholder="N° de l’administrateur" required><div class="err" id="ge"></div><button class="rose" style="width:100%">Entrer</button></form>
  </div></section>
  <div id="dash" class="hidden">
    <header><div class="logo sm">${LOGO}<span class="tagA">Admin</span></div>
      <nav><a class="lnk" id="shopLink" href="${esc(URLS.client)}" target="_blank" rel="noopener">Voir la boutique ↗</a><span id="bell"></span></nav></header>
    <main>
      <div id="alarm" class="alarm hidden"></div>
      <div class="linkbox"><span>Lien à envoyer à vos clients :</span><input readonly id="cl" value="${esc(URLS.client)}"><button class="rose" id="cp">Copier</button></div>
      <div id="aStats"></div><div id="aAlert"></div>
      <div class="admin"><h2>Publier un article</h2>
        <form id="addF"><input name="n" placeholder="Nom de l’article" required><input name="p" type="number" min="0" placeholder="Prix FCFA" required><input name="s" type="number" min="0" placeholder="Stock" required>
          <label class="photo">📷 Photo de l’article<input name="img" type="file" accept="image/*"></label><button class="rose">Publier l’article</button></form>
        <h3>Articles publiés</h3><div id="aList"></div></div>
      <div class="admin"><h2>Prix des services</h2>
        <p style="color:var(--mute);font-size:.9rem">Ces prix s’affichent sur la page d’accueil, dans « Nos services ». Laisse vide pour afficher « Tarif sur demande ».</p>
        ${SERVICES.map(s=>`<div class="arow"><b>${esc(s.n)}</b><input type="number" min="0" id="svc_${s.id}" placeholder="Prix"><span>FCFA</span></div>`).join('')}
        <button class="rose" id="svcSave" style="margin-top:12px">Enregistrer les prix</button></div>
      <div class="admin" id="aOrders"></div>
      <div class="admin" id="aSec"></div>
    </main>
  </div>`;

  /* ----- accès par numéro ----- */
  $('#gf').onsubmit=e=>{e.preventDefault();
    const lock=+sg('bf_lock')||0;if(Date.now()<lock){$('#ge').textContent='Trop d’essais. Réessayez dans '+Math.ceil((lock-Date.now())/60000)+' min.';return}
    const v=$('#at').value.replace(/\D/g,'').slice(-10);
    if(v===ADMIN_PHONE){
      ss('bf_fails','0');secLog('Connexion administrateur réussie');
      unlocked=true;$('#gate').classList.add('hidden');$('#dash').classList.remove('hidden');
      try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch(x){}
      try{window.Notification&&Notification.requestPermission()}catch(x){}
      renderAll();toast('Bienvenue, administratrice ✿');
    }else{
      failAttempt();
      $('#gate .lcard').innerHTML=`<div class="check" style="background:var(--bad)">✕</div><h2 style="text-align:center">Désolée</h2><p style="text-align:center;color:var(--mute)">Vous n’êtes pas administrateur du site web.</p><button class="ghost" id="retry" style="width:100%">Réessayer</button>`;$('#retry').onclick=()=>location.reload();
    }};

  /* ----- alarme de nouvelle commande ----- */
  function tone(f,t,d){const o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=f;g.gain.value=.12;o.connect(g);g.connect(ctx.destination);o.start(ctx.currentTime+t);o.stop(ctx.currentTime+t+d)}
  function siren(){try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume();tone(880,0,.25);tone(1175,.3,.25);tone(880,.6,.25)}catch(e){}}
  function stopAlarm(){clearInterval(alarmI);$('#alarm').classList.add('hidden')}
  function ring(list){
    const r=list[0],extra=list.length>1?` (+${list.length-1} autre${list.length>2?'s':''})`:'';
    const a=$('#alarm');a.innerHTML=`<span>🔔 <b>Nouvelle commande !</b> ${esc(r.prenom)} ${esc(r.nom)} · ${fcfa(tot(r))}${extra}</span><button id="stopA">Arrêter l’alarme</button>`;
    a.classList.remove('hidden');$('#stopA').onclick=stopAlarm;
    clearInterval(alarmI);siren();let n=0;alarmI=setInterval(()=>{siren();if(++n>=20)stopAlarm()},1300);
    try{navigator.vibrate?.([300,150,300])}catch(e){}
    try{if(window.Notification&&Notification.permission==='granted')new Notification('Beauty-Femma · Nouvelle commande',{body:`${r.prenom} ${r.nom} · ${fcfa(tot(r))}`})}catch(e){}
  }
  function groups(){const g={};store.orders.forEach(o=>{const k=o.ref||o.id;(g[k]=g[k]||{ref:k,t:o.t,nom:o.nom||'—',prenom:o.prenom||'—',tel:o.tel||'',pay:o.pay||'',items:[]}).items.push(o)});return Object.values(g).sort((a,b)=>b.t-a.t)}
  const tot=r=>r.items.reduce((a,o)=>a+o.q*o.price,0);
  function checkOrders(gs){
    if(!store.ready.o)return;
    const refs=new Set(gs.map(r=>r.ref));
    if(seen===null){seen=refs;return}
    const fresh=gs.filter(r=>!seen.has(r.ref));seen=refs;
    if(fresh.length)ring(fresh);
  }

  /* ----- alertes de stock faible ----- */
  const lowList=()=>store.products.map(p=>({p,r:store.remaining(p)})).filter(x=>x.r<=LOW);
  function checkLow(low){
    const fresh=[];
    low.forEach(x=>{const prev=alerted[x.p.id];if(prev===undefined||x.r<prev)fresh.push(x);alerted[x.p.id]=x.r});
    Object.keys(alerted).forEach(id=>{if(!low.find(x=>x.p.id===id))delete alerted[id]});
    if(fresh.length)toast('⚠️ '+fresh.map(x=>x.r?`${x.p.n} : plus que ${x.r}`:`${x.p.n} : épuisé`).join(' · '),6000);
  }

  /* ----- affichage ----- */
  function renderAll(){
    if(!unlocked)return;
    const gs=groups(),low=lowList(),ls=lastSeen();
    const units=store.sales.reduce((a,o)=>a+o.q,0),rev=store.orders.reduce((a,o)=>a+o.q*o.price,0);
    $('#bell').innerHTML=low.length?`<span class="badge" title="Articles en stock faible">⚠️ ${low.length}</span>`:'';
    $('#aStats').innerHTML=`<div class="stats admin"><div><b>${store.products.length}</b>articles</div><div><b>${units}</b>unités vendues</div><div><b>${gs.length}</b>commandes</div><div><b>${fcfa(rev)}</b>chiffre d’affaires</div></div>`;
    $('#aAlert').innerHTML=low.length?`<div class="alert">${low.map(x=>`<div class="arow2"><span>${x.r?'⚠️':'⛔'} <b>${esc(x.p.n)}</b> : ${x.r?`il ne reste que <b>${x.r}</b>`:'<b>épuisé</b>'}</span><button class="rose" data-restock="${esc(x.p.id)}">+10 en stock</button></div>`).join('')}</div>`:'';
    const ae=document.activeElement;
    if(!(ae&&ae.tagName==='INPUT'&&ae.closest('#aList')))renderList();
    const newN=gs.filter(r=>r.t>ls).length;
    $('#aOrders').innerHTML=`<h2>Commandes (${gs.length})${newN?` <span class="new">${newN} nouvelle${newN>1?'s':''}</span>`:''}</h2>
    <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Date</th><th>Nom</th><th>Prénom</th><th>Article(s)</th><th>Qté</th><th>Montant payé</th></tr></thead><tbody>${gs.length?gs.map(r=>`<tr><td>${new Date(r.t).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}${r.t>ls?' <span class="new">Nouveau</span>':''}${sus(r)?' <span class="new" style="background:var(--bad)">⚠ à vérifier</span>':''}</td><td>${esc(r.nom)}</td><td>${esc(r.prenom)}<br><small>${esc(r.tel)}</small></td><td>${r.items.map(o=>esc(o.n||(store.products.find(p=>p.id===o.pid)||{}).n||'Article')).join('<br>')}</td><td>${r.items.map(o=>o.q).join('<br>')}</td><td><b>${fcfa(tot(r))}</b><br><small>${esc(r.pay)}</small></td></tr>`).join(''):'<tr><td colspan="6" style="text-align:center;color:var(--mute)">Aucune commande pour le moment</td></tr>'}</tbody></table></div>${newN?'<button class="ghost" id="seenBtn" style="margin-top:10px">Marquer comme vues</button>':''}`;
    {let log=[];try{log=JSON.parse(sg('bf_sec')||'[]')}catch(e){}const sn=gs.filter(sus).length;
     $('#aSec').innerHTML=`<h2>Sécurité</h2><p>${sn?`⚠️ <b>${sn}</b> commande(s) à vérifier (prix, quantité ou numéro incohérents).`:'✅ Aucune commande suspecte.'}</p><small style="color:var(--mute)">Journal des accès :</small>${log.slice(0,8).map(l=>`<div class="line"><span>${esc(l.m)}</span><small>${new Date(l.t).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</small></div>`).join('')||'<p class="empty">Aucun événement.</p>'}`}
    SERVICES.forEach(s=>{const i=$('#svc_'+s.id);if(i&&document.activeElement!==i)i.value=store.services[s.id]||''});
    checkLow(low);checkOrders(gs);
  }
  function renderList(){
    $('#aList').innerHTML=store.products.length?store.products.map(p=>`<div class="arow">${p.img&&p.img.startsWith('data:image/')?`<img src="${esc(p.img)}" alt="" style="width:38px;height:38px;border-radius:10px;object-fit:cover">`:''}<b>${esc(p.n)}<br><small>reste ${store.remaining(p)}</small></b><input type="number" value="${p.p}" data-id="${esc(p.id)}" data-f="p" title="Prix"><input type="number" value="${p.s}" data-id="${esc(p.id)}" data-f="s" title="Stock publié"><label class="ghost-l">📷<input type="file" accept="image/*" hidden data-pic="${esc(p.id)}"></label><button class="ghost" data-del="${esc(p.id)}">Retirer</button></div>`).join(''):'<p class="empty">Aucun article publié.</p><button class="ghost" data-seed>Charger des exemples</button>';
  }

  /* ----- actions ----- */
  $('#addF').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
    const fl=f.get('img');let img='';try{if(fl&&fl.size)img=await toData(fl)}catch(x){toast('Photo refusée (JPG, PNG ou WebP, 8 Mo max)')}
    await store.saveProduct({id:'p'+Date.now().toString(36),n:f.get('n').trim(),p:+f.get('p'),s:+f.get('s'),img});e.target.reset();toast('Article publié ✿')};
  root.addEventListener('change',async e=>{const t=e.target;
    if(t.dataset.f){const p=store.products.find(x=>x.id===t.dataset.id);if(p){store.saveProduct({...p,[t.dataset.f]:+t.value});toast('Mis à jour')}}
    else if(t.dataset.pic&&t.files[0]){const p=store.products.find(x=>x.id===t.dataset.pic);try{store.saveProduct({...p,img:await toData(t.files[0])});toast('Photo mise à jour')}catch(x){toast('Photo refusée (JPG, PNG ou WebP, 8 Mo max)')}}});
  root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.restock){const p=store.products.find(x=>x.id===b.dataset.restock);if(p){store.saveProduct({...p,s:p.s+10});toast('Stock réapprovisionné (+10)')}}
    else if(b.dataset.del){if(b.dataset.arm){store.delProduct(b.dataset.del)}else{b.dataset.arm=1;b.textContent='Confirmer ?';setTimeout(()=>{b.dataset.arm='';b.textContent='Retirer'},3000)}}
    else if('seed' in b.dataset){SEED.forEach((x,i)=>store.saveProduct({id:'s'+i+Date.now().toString(36),...x}))}
    else if(b.id==='svcSave'){const o={};SERVICES.forEach(s=>{o[s.id]=Math.max(0,Math.floor(+$('#svc_'+s.id).value||0))});store.saveServices(o);toast('Prix enregistrés ✿')}
    else if(b.id==='seenBtn'){try{localStorage.setItem('bf_lastseen',Date.now())}catch(x){}renderAll()}
    else if(b.id==='cp'){const i=$('#cl');i.select();try{navigator.clipboard.writeText(i.value);toast('Lien copié ✿')}catch(x){toast('Sélectionnez et copiez le lien')}}});

  /* « Voir la boutique » : l'administrateur (déjà identifié par son numéro) entre dans sa boutique sans remplir le formulaire client */
  $('#shopLink').addEventListener('click',()=>{try{localStorage.setItem('bf_session',JSON.stringify({nom:'Boutique',prenom:'Admin',tel:ADMIN_PHONE,email:'admin@beauty-femma.local',admin:true,exp:Date.now()+12*3600*1000}))}catch(e){}});
  /* retour depuis la boutique (vue administrateur) : pas besoin de ressaisir le numéro */
  try{const s=JSON.parse(localStorage.getItem('bf_session')||'null');if(s&&s.admin&&s.exp>Date.now()){unlocked=true;$('#gate').classList.add('hidden');$('#dash').classList.remove('hidden')}}catch(e){}
  /* le navigateur n'autorise le son qu'après un clic : on le réveille au premier clic */
  document.addEventListener('click',()=>{try{ctx=ctx||new(window.AudioContext||window.webkitAudioContext)();ctx.resume()}catch(e){}},{once:true});

  store.on(renderAll);
  store.init('admin').then(()=>renderAll());
}

startAdmin(document.getElementById('root'));
