/* Guild portrait layer renderer — prototype. No game state mutation. */
(function(global){
  'use strict';
  const W=128,H=160,MAX_CACHE=128;
  const script=document.currentScript;
  const assetBase=script && script.src ? new URL('../assets/characters/',script.src).href : new URL('assets/characters/',location.href).href;
  const skinPalette=['#e9c6a2','#d6a87e','#b38058','#8a5a3b','#f2d6bc','#c89170','#69452f','#f5cbb6'];
  const hairPalette=['#2a2220','#6b4426','#c9a24a','#9a3b22','#b4b4ac','#3a4f7a','#ded5b1','#8b5033','#77716b','#9b752f','#63425f','#58504b'];
  const clothPalette=['#5a4632','#3f4d3a','#4a3f5a','#6a3434','#35485a','#5a5a52','#6a5a3a','#6d504d','#324745','#514d72','#786c38','#3b5c64','#745b74','#59413d','#697f51','#7a5141','#414358','#886e52','#2d5057','#6c6c7b'];
  const eyePalette=['#68513c','#63734c','#527993','#8d7460','#59535d'];
  const moods={calm:['open_01','neutral_01','neutral_01'],smile:['open_01','happy_01','subtle_01'],happy:['narrow_01','happy_01','smile_01'],worried:['wide_01','worried_01','open_01'],sad:['narrow_01','worried_01','frown_01'],annoyed:['narrow_01','angry_01','neutral_01'],angry:['narrow_01','angry_01','open_01']};
  const imageCache=new Map(), tintCache=new Map(), composeCache=new Map(), gameCache=new Map();
  let loaded=false, loadPromise=null, manifest=null;
  const make=(w=W,h=H)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
  const color=(v,arr,fallback=0)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:arr[Number.isInteger(v)&&v>=0&&v<arr.length?v:fallback];
  const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
  function bounded(cache,k,value){if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);cache.set(k,value);return value;}
  function load(options={}){
    if(loadPromise)return loadPromise;
    const base=options.base?new URL(options.base,location.href).href:assetBase;
    loadPromise=(async()=>{
      manifest=options.manifest||await fetch(new URL('character_manifest.json',base)).then(r=>{if(!r.ok)throw Error('Manifest '+r.status);return r.json();});
      if(manifest.canvas.width!==W||manifest.canvas.height!==H||!Array.isArray(manifest.assets))throw Error('Unexpected manifest');
      await Promise.all(manifest.assets.map(a=>new Promise((resolve,reject)=>{
        const img=new Image();img.onload=()=>{if(img.naturalWidth!==W||img.naturalHeight!==H){reject(Error('Invalid asset dimensions: '+a.path));return;}imageCache.set(a.id,img);resolve();};img.onerror=()=>reject(Error('Cannot load '+a.path));img.src=options.embedded?.[a.path]||new URL(a.path,base).href;
      })));
      loaded=true;return api;
    })().catch(e=>{imageCache.clear();loaded=false;loadPromise=null;throw e;});
    return loadPromise;
  }
  function tinted(id,target,reference,maskId,amount=1){
    const img=imageCache.get(id);if(!img)return null;if(!target)return img;
    const key=[id,target,reference,maskId,amount].join('|');if(tintCache.has(key))return tintCache.get(key);
    const c=make(),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
    const data=g.getImageData(0,0,W,H),p=data.data, to=rgb(target),from=rgb(reference);let mask=null;
    if(maskId){const mi=imageCache.get(maskId);if(!mi)return img;const m=make(),mg=m.getContext('2d',{willReadFrequently:true});mg.drawImage(mi,0,0);mask=mg.getImageData(0,0,W,H).data;}
    for(let i=0;i<p.length;i+=4){if(!p[i+3]||(mask&&!mask[i+3]))continue;const w=amount*(mask?mask[i+3]/255:1);for(let j=0;j<3;j++){const v=p[i+j];const mapped=v*to[j]/Math.max(1,from[j]);p[i+j]=clamp(v+(mapped-v)*w);}}
    g.putImageData(data,0,0);return bounded(tintCache,key,c);
  }
  function normalized(L={}){
    const gender=L.gender==='female'?'female':'male';const face=Number(L.faceVariant||0)||((Number(L.face)||0)>0?2:1);
    const hs=Number(L.hs)||0;let hairstyle=L.hairstyle||((hs===7)?'bald':([1,6,9,10,11,12,13].includes(hs)||gender==='female'&&hs!==2?'long':'short'));
    if(!['bald','short','long',...Array.from({length:5},(_,i)=>'short_'+String(i+2).padStart(2,'0')),...Array.from({length:5},(_,i)=>'long_'+String(i+2).padStart(2,'0'))].includes(hairstyle))hairstyle='short';
    let garment=L.garment||({"전사":"warrior","기사":"knight","궁수":"archer","마법사":"mage","도적":"thief","암살자":"assassin","성직자":"cleric","레인저":"ranger","연금술사":"alchemist","용병":"mercenary"})[L.cls]||({"noble":"noble","herald":"royal_herald","inspector":"royal_inspector","thug":"criminal","guard":"royal_guard","merchant":"merchant"})[L.role]||'commoner';
    if(!['peasant','steel','ranger',...Object.keys(manifest?.roleGarments||{})].includes(garment))garment='peasant';
    const beardStyle=L.beardStyleName||((!L.beard)?'none':({2:'trimmed',3:'pointed',4:'mustache'}[L.beardStyle]||'full'));
    return {gender,faceVariant:Math.min(5,Math.max(1,face)),bodyVariant:Math.min(5,Math.max(1,Number(L.bodyVariant)||1)),skin:color(L.skinColor??L.skin,skinPalette,1),hair:color(L.hairColor??L.hair,hairPalette,1),iris:color(L.eyeColor??L.eyeShape,eyePalette,0),cloth:color(L.clothColor??L.out,clothPalette,0),hairstyle,garment,beard:gender==='female'?'none':(/^(full|trimmed|mustache|pointed)(_(02|03))?$/.test(beardStyle)?beardStyle:'none'),scar:['L','R'].includes(L.scar)?L.scar:null,scarVariant:Math.min(5,Math.max(1,Number(L.scarVariant)||1)),tatVariant:Math.min(10,Math.max(1,Number(L.tatVariant)||1)),earVariant:Math.min(5,Math.max(1,Number(L.earVariant)||1)),headwear:/^(hat_0[1-4]|hood_0[1-3])$/.test(L.headwear)?L.headwear:null,patch:['L','R'].includes(L.patch)?L.patch:null,ear:!!L.ear,tat:!!L.tat,hood:!!L.hood,age:Number(L.age)||0,eyeShape:Number(L.eyeShape)||0,noseShape:Number(L.noseShape)||0};
  }
  function identity(L){const n=normalized(L);return JSON.stringify([n.gender,n.faceVariant,n.skin,n.iris,n.eyeShape,n.noseShape,n.age,n.scar,n.scar?n.scarVariant:null,n.tat,n.tat?n.tatVariant:null]);}
  // Neckline alignment: move the upper collar, stretch the lower garment to the original hem.
  // Source artwork remains intact; the front collar is painted after the face, before beard/hair.
  function garmentOffset(garment,id){
    if(['trader','merchant','noble','royal_official','royal_inspector','association_examiner','tax_collector','royal_herald','mage','cleric','suspicious','assassin','rival_guild','criminal'].includes(garment))return -4;
    if(id.startsWith('armor/')||id.startsWith('cloak/'))return -3;
    return -2;
  }
  function garmentParts(n){
    const roleArt=manifest.roleGarments?.[n.garment];
    const id=roleArt||(n.garment==='steel'?'armor/steel_01':n.garment==='ranger'?'cloak/ranger_01':'clothes/peasant_01');
    const mask='masks/'+id.replace('/','_');
    const reference=roleArt?'#725441':n.garment==='ranger'?'#625b40':'#725441';
    const amount=roleArt?.25:n.garment==='ranger'?.70:.65;
    const art=imageCache.has(mask)?tinted(id,n.cloth,reference,mask,amount):imageCache.get(id);
    return {art,id,offset:garmentOffset(n.garment,id)};
  }
  function drawGarmentPart(g,part,front){
    if(!part.art)return;
    const split=112,dy=part.offset;
    if(front){g.drawImage(part.art,0,0,W,split,0,dy,W,split);}
    else{g.drawImage(part.art,0,split,W,H-split,0,split+dy,W,H-split-dy);}
  }
  // The source garments contain a painted dark inner neckline, not transparent holes.
  // Restore only real skin pixels through each individually traced neckline.
  const neckOpenings={"farmer_01":[[47,86],[81,86],[81,95],[78,101],[72,106],[64,114],[57,108],[51,103],[48,98]],"commoner_01":[[47,85],[82,85],[81,96],[77,102],[72,107],[64,114],[57,108],[51,103],[48,98]],"peasant_01":[[46,86],[83,86],[81,97],[77,104],[71,110],[64,117],[57,111],[50,104],[47,99]],"alchemist_01":[[49,85],[81,85],[80,96],[76,101],[70,106],[64,113],[58,106],[52,101]],"merchant_01":[[47,85],[82,85],[81,95],[77,100],[70,104],[64,105],[57,103],[51,100],[48,96]],"noble_01":[[44,85],[84,85],[83,95],[75,98],[70,100],[70,110],[59,110],[58,100],[51,98],[45,95]],"royal_official_01":[[43,85],[85,85],[83,95],[74,99],[70,100],[69,109],[61,109],[58,100],[50,98],[45,95]],"royal_inspector_01":[[43,85],[85,85],[83,94],[76,97],[69,100],[65,109],[61,109],[58,101],[51,98],[45,95]],"royal_herald_01":[[47,85],[81,85],[79,96],[74,101],[68,104],[64,113],[60,113],[57,104],[51,100],[48,96]],"scholar_01":[[46,85],[83,85],[81,96],[76,101],[69,106],[64,113],[59,106],[52,101],[48,97]],"informant_01":[[45,85],[84,85],[83,95],[79,99],[72,103],[64,105],[56,103],[49,100],[46,96]],"criminal_01":[[47,85],[82,85],[81,96],[76,103],[70,107],[64,114],[58,107],[52,103],[48,97]],"thief_01":[[47,85],[83,85],[81,96],[76,103],[70,108],[64,115],[59,108],[52,103],[48,97]],"village_chief_01":[[46,85],[83,85],[80,96],[75,103],[69,110],[64,115],[58,109],[52,103],[48,97]],"cleric_01":[[47,85],[82,85],[80,96],[75,101],[69,104],[64,108],[58,104],[52,100],[48,96]],"knight_01":[[43,85],[85,85],[83,95],[78,98],[71,101],[64,103],[57,101],[50,98],[45,95]],"steel_01":[[43,85],[85,85],[83,95],[77,99],[71,101],[64,104],[57,102],[50,99],[45,95]],"warrior_01":[[44,85],[84,85],[82,95],[75,98],[69,99],[69,108],[60,108],[60,100],[51,98],[45,95]],"mercenary_01":[[45,85],[84,85],[82,95],[78,99],[71,102],[64,103],[56,102],[49,99],[46,95]],"archer_01":[[47,85],[82,85],[80,96],[75,100],[69,104],[64,108],[58,104],[51,100],[48,96]],"mage_01":[[46,85],[82,85],[81,96],[75,101],[69,106],[64,111],[59,106],[52,101],[48,96]],"assassin_01":[[44,85],[83,85],[80,96],[74,100],[67,104],[61,105],[54,102],[48,98],[46,95]],"ranger_01":[[43,85],[85,85],[82,96],[76,100],[69,104],[64,109],[59,104],[52,100],[46,96]],"suspicious_01":[[44,85],[85,85],[82,96],[77,100],[70,104],[64,106],[57,104],[51,100],[46,96]],"trader_01":[[47,85],[82,85],[81,95],[77,100],[70,104],[64,105],[57,103],[51,100],[48,96]],"association_examiner_01":[[43,85],[85,85],[83,94],[76,97],[69,100],[65,109],[61,109],[58,101],[51,98],[45,95]],"tax_collector_01":[[43,85],[85,85],[83,95],[74,99],[70,100],[69,109],[61,109],[58,100],[50,98],[45,95]],"royal_guard_01":[[43,85],[85,85],[83,95],[78,98],[71,101],[64,103],[57,101],[50,98],[45,95]],"rival_guild_01":[[45,85],[84,85],[83,95],[79,99],[72,103],[64,105],[56,103],[49,100],[46,96]]};
  function restoreNeckSkin(g,n,base,torso,garment){
    const points=neckOpenings[garment.id.split('/')[1]];
    if(!points||!garment.art)return;
    const bodyMask=imageCache.get('masks/body_'+torso),faceMask=imageCache.get('masks/face_'+base);
    if(!bodyMask||!faceMask)return;
    const skin=make(),sg=skin.getContext('2d');
    sg.imageSmoothingEnabled=false;
    const b=tinted('body/'+torso,n.skin,'#d0a687','masks/body_'+torso,.78);
    const f=tinted('face/'+base,n.skin,'#d0a687','masks/face_'+base,.78);
    if(b)sg.drawImage(b,0,0);if(f)sg.drawImage(f,0,0);
    const mask=make(),mg=mask.getContext('2d');mg.imageSmoothingEnabled=false;
    mg.drawImage(bodyMask,0,0);mg.drawImage(faceMask,0,0);
    sg.globalCompositeOperation='destination-in';sg.drawImage(mask,0,0);
    // Integer pixel rasterization prevents blurred outline at the collar.
    const opening=make(),og=opening.getContext('2d');
    function inside(x,y){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [ax,ay]=points[i],[bx,by]=points[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
    }return hit;}
    for(let y=80;y<120;y++)for(let x=40;x<88;x++)if(inside(x+.5,y+.5-garment.offset))og.fillRect(x,y,1,1);
    sg.drawImage(opening,0,0);sg.globalCompositeOperation='source-over';
    g.drawImage(skin,0,0);
  }
  function compose(L={},mood='calm',options={}){
    if(!loaded)return null;
    const n=normalized(L);const emotion=moods[mood]||moods.calm;const blink=options.blink==='closed'?'blink_closed_01':options.blink==='half'?'blink_half_01':null;
    const key=JSON.stringify([n,mood,blink]);if(composeCache.has(key))return composeCache.get(key);
    const c=make(),g=c.getContext('2d');g.imageSmoothingEnabled=false;
    const layer=(id,target,reference,mask,amount)=>{const a=target?tinted(id,target,reference,mask,amount):imageCache.get(id);if(a)g.drawImage(a,0,0);};
    const nn=i=>String(i).padStart(2,'0');const base=n.gender+'_'+nn(n.faceVariant),torso=n.gender+'_torso_'+nn(n.bodyVariant);const h=n.hairstyle==='bald'?'':(/_0[2-6]$/.test(n.hairstyle)?n.hairstyle:n.hairstyle+'_01');
    if(h.startsWith('long'))layer('hair_back/'+h,n.hair,'#76523b',null,.88);
    layer('body/'+torso,n.skin,'#d0a687','masks/body_'+torso,.78);
    const garment=garmentParts(n);
    drawGarmentPart(g,garment,false);
    layer('face/'+base,n.skin,'#d0a687','masks/face_'+base,.78);
    drawGarmentPart(g,garment,true);
    restoreNeckSkin(g,n,base,torso,garment);
    if(n.age>=2)layer('face/age_'+nn(n.age===3?3:1));
    const v=nn(Math.min(5,Math.max(1,n.eyeShape+1)));const e=(blink||emotion[0]).replace(/_01$/,'_'+v);
    layer('eyes/'+e,n.iris,'#68513c','masks/eyes_'+e,.75);
    layer('eyebrows/'+emotion[1].replace(/_01$/,'_'+v),n.hair,'#76523b',null,.78);
    layer('nose/straight_'+nn(Math.min(6,Math.max(1,n.noseShape+1))),n.skin,'#d0a687',null,.72);
    layer('mouth/'+emotion[2],n.skin,'#d0a687',null,.48);
    if(n.scar)layer('scars/'+(n.scar==='L'?'left':'right')+'_'+nn(n.scarVariant));
    if(n.tat)layer('tattoos/cheek_'+nn(n.tatVariant));
    if(n.beard!=='none')layer('beard/'+( /_0[2-3]$/.test(n.beard)?n.beard:n.beard+'_01'),n.hair,'#76523b',null,.88);
    if(n.hairstyle!=='bald')layer('hair_front/'+h,n.hair,'#76523b',null,.88);
    if(n.ear)layer('accessories/earring_'+nn(n.earVariant));
    if(n.patch)layer('accessories/patch_'+(n.patch==='L'?'left':'right')+'_01');
    if(n.hood||n.headwear){const hat=n.headwear||'hood_01';layer('headwear/'+hat);}
    return bounded(composeCache,key,c);
  }
  function supportsGameLook(L){
    if(!L||typeof L!=='object')return false;
    // Expanded role garments are selected by the game adapter.
    return true;
  }
  function gameSprite(L,mood,highRes=false,blink=null){
    if(!loaded||!supportsGameLook(L))return null;
    const k=JSON.stringify([normalized(L),mood,highRes,blink]);if(gameCache.has(k))return gameCache.get(k);
    const src=compose(L,mood,{blink});if(!src)return null;
    // Match legacy 48:66 canvas aspect with 16 px transparent lower margin, preserving 128:160 art ratio.
    const c=highRes?make(128,176):make(48,66),g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(src,0,0,c.width,highRes?160:60);return bounded(gameCache,k,c);
  }
  const api={load,compose,identity,normalized,supportsGameLook,gameSprite,get ready(){return loaded;},get manifest(){return manifest;},get assetCount(){return imageCache.size;},palettes:{skin:skinPalette,hair:hairPalette,eye:eyePalette,cloth:clothPalette},moods:Object.keys(moods)};
  global.GuildPortraits=api;
})(window);
