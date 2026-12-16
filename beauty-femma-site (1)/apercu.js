/* ===== Aperçu des produits sur la page d'accueil : lit le même stock que la boutique ===== */
(function(){
  const box=document.getElementById('preview');
  const logged=()=>{try{const s=JSON.parse(localStorage.getItem('bf_session')||'null');return !!(s&&s.exp>Date.now())}catch(e){return false}};
  function render(){
    document.querySelectorAll('[data-svc]').forEach(el=>{const v=(store.services||{})[el.dataset.svc]||0;el.textContent=v>0?fcfa(v):'Tarif sur demande'});
    const go=logged()?'client.html':'#login';           // connecté(e) → boutique ; sinon → formulaire
    document.getElementById('seeShop').href=go;
    box.textContent='';
    const list=store.products.slice(0,4);                // les 4 premiers articles publiés
    if(!list.length){const p=document.createElement('p');p.className='empty serif';p.style.gridColumn='1/-1';p.textContent='Les produits arrivent bientôt ✿';box.appendChild(p);return}
    list.forEach(p=>{
      const r=store.remaining(p);
      const a=document.createElement('a');a.className='pv';a.href=go;
      const art=document.createElement('div');art.className='art';
      if(p.img&&p.img.startsWith('data:image/')){const im=new Image();im.alt='';im.src=p.img;art.appendChild(im)}
      else{const sp=document.createElement('span');sp.textContent=(p.n[0]||'B').toUpperCase();art.appendChild(sp)}
      const h=document.createElement('h3');h.textContent=p.n;
      const pr=document.createElement('div');pr.className='price';pr.textContent=fcfa(p.p);
      const tg=document.createElement('span');tg.className='tag'+(r<=LOW?' low':'');
      tg.textContent=r===0?'Épuisé':r<=LOW?`Plus que ${r} !`:`${r} en stock`;
      a.append(art,h,pr,tg);box.appendChild(a);
    });
  }
  store.on(render);
  store.init('client').then(render);
})();
