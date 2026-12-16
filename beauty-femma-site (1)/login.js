/* ===== Connexion (page d'accueil) : formulaire + code reçu par e-mail (simulé) → accès à la boutique ===== */
(function(){
  const $=s=>document.querySelector(s),KEY='bf_session',TTL=12*3600*1000; // session valable 12 h
  const read=()=>{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');return s&&s.exp>Date.now()?s:null}catch(e){return null}};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let data=null,code='',codeT=0,tries=0;

  /* 6 cases pour le code */
  const box=$('#codes');
  for(let i=0;i<6;i++){const inp=document.createElement('input');inp.maxLength=1;inp.inputMode='numeric';
    inp.oninput=()=>{inp.value=inp.value.replace(/\D/g,'');if(inp.value&&inp.nextElementSibling)inp.nextElementSibling.focus()};
    inp.onkeydown=e=>{if(e.key==='Backspace'&&!inp.value&&inp.previousElementSibling)inp.previousElementSibling.focus()};box.appendChild(inp)}

  /* déjà connecté(e) ? on propose d'aller à la boutique */
  const s=read();
  if(s){$('#f1').classList.add('hidden');$('#welcome').classList.remove('hidden');$('#wname').textContent=s.prenom+' '+s.nom}
  /* liens de la page d'accueil : connectée → direct vers la boutique ; sinon → formulaire de connexion */
  const go=s?'client.html':'#login';
  $('#navShop').href=go;$('#ctaShop').href=go;
  if(s){$('#navLogin').textContent='👤 '+s.prenom;$('#bandBtn').textContent='Accéder à la boutique';$('#bandBtn').href='client.html'}
  $('#logout').onclick=()=>{try{localStorage.removeItem(KEY)}catch(e){}location.reload()};

  /* Étape 1 : le formulaire doit être entièrement rempli et valide */
  $('#f1').onsubmit=e=>{e.preventDefault();
    const nom=$('#nom').value.trim(),prenom=$('#prenom').value.trim(),
          tel=$('#ltel').value.replace(/\D/g,'').slice(-10),email=$('#mail').value.trim().toLowerCase(),err=$('#e1');
    if(nom.length<2||prenom.length<2)return err.textContent='Renseignez votre nom et votre prénom.';
    if(!/^(01|05|07|27|25)\d{8}$/.test(tel))return err.textContent='Numéro ivoirien invalide (10 chiffres).';
    if(!/^[a-z0-9._%+-]+@gmail\.com$/.test(email))return err.textContent='Utilisez une adresse @gmail.com valide.';
    err.textContent='';data={nom,prenom,tel,email};tries=0;codeT=Date.now();
    code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
    $('#f1').classList.add('hidden');$('#f2').classList.remove('hidden');box.firstChild.focus();
    const d=$('#demo');d.classList.remove('hidden');
    d.innerHTML=`<div class="mail"><b>📬 Boîte Gmail (simulée)</b><br><small>De : Beauty-Femma &lt;no-reply@beauty-femma.ci&gt;<br>À : ${esc(email)}</small><br>Votre code de connexion : <b style="font-size:1.2rem;letter-spacing:.2em">${code}</b><br><small>Valable 5 minutes · démo, aucun vrai e-mail n’est envoyé.</small></div>`};
  $('#back').onclick=()=>{$('#f2').classList.add('hidden');$('#f1').classList.remove('hidden');$('#demo').classList.add('hidden')};

  /* Étape 2 : le bon code ouvre la session, puis la boutique */
  $('#f2').onsubmit=e=>{e.preventDefault();const v=[...box.children].map(i=>i.value).join(''),err=$('#e2');
    if(!data)return;
    if(tries>=5)return err.textContent='Trop d’essais. Recommencez depuis le début.';
    if(Date.now()-codeT>300000)return err.textContent='Code expiré, demandez-en un nouveau.';
    if(v!==code){tries++;return err.textContent='Code incorrect, réessayez.'}
    try{localStorage.setItem(KEY,JSON.stringify({...data,exp:Date.now()+TTL}))}catch(x){return err.textContent='Impossible d’ouvrir la session (stockage bloqué).'}
    location.href='client.html'};
})();
