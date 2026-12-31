(function(){if(window.__VG)return;window.__VG=1;var K='vegadrop_gps_location',wId=null;
function te(){var b=document.querySelector('[data-lang-toggle],#langToggle,.lang-toggle');return(b&&/english|\ben\b/i.test(b.textContent||''))||(localStorage.getItem('vegadrop_lang')||'').toLowerCase().indexOf('te')===0;}
function patchAll(){
  var pth=location.pathname.toLowerCase();
  if(/customer\.html|admin\.html/.test(pth)){
    document.querySelectorAll('input,label,div,p,h4,button').forEach(function(e){
      if(e.dataset.c)return;
      if(/admin\.html/.test(pth)&&!e.closest('#customer-section,[data-tab="customers"],form'))return;
      var t=(e.textContent||'').trim(),p=(e.placeholder||'')+' '+(e.name||'')+' '+(e.id||'');
      if(/admin\.html/.test(pth)&&/rider|shop|restaurant|support/i.test((e.closest('section,div[id]')||{}).id||''))return;
      if((e.tagName==='INPUT'&&e.type!=='file'&&/aadhaar|aadhar|pan/i.test(p+' '+t))||(/LABEL|P|H4/.test(e.tagName)&&/aadhaar|aadhar|pan|front\s*&\s*back/i.test(t)&&t.length<120)){var b=e.closest('.form-group,.field-group,.kyc-field,.input-group')||e;b.style.display='none';b.dataset.c='1';}
      if(e.tagName==='INPUT'&&e.type==='file'){var d=e.closest('.kyc-upload,.upload-box,.doc-upload,.form-group,.grid,div');if(d&&/aadhaar|aadhar|pan|front image|back image|no selfie/i.test(d.textContent||'')&&d.tagName!=='FORM'){d.style.display='none';d.dataset.c='1';}}
      if(e.tagName==='BUTTON'&&/submit customer kyc/i.test(t)){e.textContent=te()?'సైన్ అప్ & కొనసాగండి':'Sign Up & Continue';e.dataset.c='1';}
    });
  }
  if(/rider\.html/.test(pth)){
    document.querySelectorAll('input').forEach(function(i){if(/demo/i.test(i.placeholder||''))i.placeholder=te()?'6 అంకెల OTP నమోదు చేయండి':'Enter 6-digit OTP';});
  }
  if(/support\.html/.test(pth)){
    document.querySelectorAll('div,section,p,button').forEach(function(e){if(/something went wrong|reload router/i.test(e.textContent||'')&&(e.textContent||'').length<80)e.style.display='none';});
  }
  if(/admin\.html/.test(pth)){
    document.querySelectorAll('label,span,p,h3').forEach(function(e){if(/^admin pin$/i.test((e.textContent||'').trim()))e.textContent='Admin Password';});
  }
}
function fix(cb){return new Promise(function(res,rej){if(!navigator.geolocation)return rej();var best=null,id=null,ok=0;function end(p,e){if(ok)return;ok=1;if(id!==null)navigator.geolocation.clearWatch(id);p?res(p):rej(e);}
var tm=setTimeout(function(){best?end(best):navigator.geolocation.getCurrentPosition(end,function(e){end(null,e);},{enableHighAccuracy:true,timeout:15000,maximumAge:0});},3500);
id=navigator.geolocation.watchPosition(function(p){if(!best||p.coords.accuracy<best.coords.accuracy){best=p;if(cb)cb(p);}if(p.coords.accuracy<=15){clearTimeout(tm);end(p);}},function(e){if(e&&e.code===1){clearTimeout(tm);end(null,e);}},{enableHighAccuracy:true,timeout:20000,maximumAge:0});});}
async function geo(lat,lng,acc){var dno='',st='',ar='',ct='',dt='',stt='',pin='';try{var r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat='+lat+'&lon='+lng+'&addressdetails=1&zoom=18');if(r.ok){var a=(await r.json()).address||{};dno=a.house_number||a.building||a.amenity||'';st=a.road||a.street||'';ar=a.neighbourhood||a.suburb||a.residential||a.quarter||'';ct=a.city||a.town||a.village||'';dt=a.state_district||a.county||'';stt=a.state||'';pin=a.postcode||'';}}catch(e){}
if(!ct||!pin){try{var b=await(await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+lat+'&longitude='+lng+'&localityLanguage=en')).json();ar=ar||b.locality||'';ct=ct||b.city||'';stt=stt||b.principalSubdivision||'';pin=pin||b.postcode||'';}catch(e2){}}
var arr=[];if(dno)arr.push('D.No: '+dno);if(st)arr.push(st);if(ar&&arr.indexOf(ar)<0)arr.push(ar);if(ct&&arr.indexOf(ct)<0)arr.push(ct);if(dt&&dt!==ct)arr.push(dt);if(stt)arr.push(stt);
var full=arr.join(', ')+(pin?(arr.length?' - ':'')+pin:'')||('GPS ('+lat.toFixed(6)+', '+lng.toFixed(6)+')');
return{lat:+lat.toFixed(6),lng:+lng.toFixed(6),accuracy:Math.round(acc||0),dno:dno,pincode:pin,fullAddress:full,mapUrl:'https://www.google.com/maps?q='+lat+','+lng,geoTaggedAt:new Date().toISOString()};}
function save(g){try{localStorage.setItem(K,JSON.stringify(g));if(window.firebase&&firebase.database)firebase.database().ref('geo_tags/'+(localStorage.getItem('vegadrop_user_phone')||'guest_'+Date.now())).set(g);}catch(e){}}
function bind(){document.querySelectorAll('textarea,input[type="text"],input:not([type])').forEach(function(f){if(f.dataset.g||f.offsetParent===null)return;var c=((f.placeholder||'')+' '+(f.name||'')+' '+(f.id||'')+' '+(f.previousElementSibling?f.previousElementSibling.textContent:'')).toLowerCase();
if(!/address|చిరునామా|pincode|పిన్‌కోడ్|pickup|drop|location|లొకేషన్|store|shop|city|area/.test(c))return;if(/email|password|otp|aadhaar|aadhar|pan|name|phone|mobile|search/.test(c)&&!/address|చిరునామా|pickup|drop|location|లొకేషన్/.test(c))return;f.dataset.g='1';
var btn=document.createElement('button');btn.type='button';btn.textContent=te()?'📍 ప్రస్తుత లొకేషన్ వాడండి (Geo-Tag)':'📍 Use Current Location (Geo-Tag)';btn.style.cssText='margin:6px 0;background:#0f766e;color:#fff;border:none;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600;cursor:pointer;';
var card=document.createElement('div');card.style.cssText='display:none;margin:6px 0;background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:8px;font-size:12px;color:#14532d;';
btn.onclick=async function(){var o=btn.textContent;btn.disabled=1;btn.textContent=te()?'🛰️ GPS గుర్తిస్తోంది...':'🛰️ Locking GPS...';try{var p=await fix(function(x){btn.textContent='🛰️ GPS ±'+Math.round(x.coords.accuracy)+'m...';});var g=await geo(p.coords.latitude,p.coords.longitude,p.coords.accuracy);f.value=g.fullAddress;f.dispatchEvent(new Event('input',{bubbles:true}));f.dispatchEvent(new Event('change',{bubbles:true}));save(g);
card.style.display='block';card.innerHTML='<b>✅ Geo-Tagged: '+g.lat+', '+g.lng+' (±'+g.accuracy+'m)</b><div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap;align-items:center;"><input type="text" placeholder="D.No / Landmark" value="'+(g.dno||'')+'" style="flex:1;min-width:110px;padding:5px;border:1px solid #4ade80;border-radius:6px;font-size:12px;"><button type="button" style="background:#15803d;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;">Apply D.No</button><a href="'+g.mapUrl+'" target="_blank" style="color:#0369a1;font-weight:600;font-size:12px;">🗺️ Map</a></div>';
card.querySelector('button').onclick=function(){var v=card.querySelector('input').value.trim();if(!v)return;f.value='D.No: '+v+', '+f.value.replace(/^D\.No:\s*[^,]*,\s*/i,'');g.dno=v;g.fullAddress=f.value;f.dispatchEvent(new Event('input',{bubbles:true}));save(g);};}catch(e){alert(te()?'దయచేసి మొబైల్ Settings లో Location (GPS) ఆన్ చేయండి.':'Please turn ON Location (GPS) in Settings.');}finally{btn.disabled=0;btn.textContent=o;}};
f.parentNode.insertBefore(btn,f);f.parentNode.insertBefore(card,f.nextSibling);});}
window.VegaGPS={getSaved:function(){try{return JSON.parse(localStorage.getItem(K)||'null');}catch(e){return null;}},haversineKm:function(a,b,c,d){var R=6371,d1=(c-a)*Math.PI/180,d2=(d-b)*Math.PI/180,x=Math.sin(d1/2)*Math.sin(d1/2)+Math.cos(a*Math.PI/180)*Math.cos(c*Math.PI/180)*Math.sin(d2/2)*Math.sin(d2/2);return R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x));},
startRiderWatch:function(id){if(!navigator.geolocation||wId!==null)return;var rid=id||localStorage.getItem('vegadrop_rider_id')||'rider_live';wId=navigator.geolocation.watchPosition(function(p){var d={lat:p.coords.latitude,lng:p.coords.longitude,speed:p.coords.speed||0,accuracy:Math.round(p.coords.accuracy||0),updatedAt:Date.now()};localStorage.setItem('vegadrop_rider_live_gps',JSON.stringify(d));try{if(window.firebase&&firebase.database)firebase.database().ref('live_locations/riders/'+rid).set(d);}catch(e){}},function(){},{enableHighAccuracy:true,timeout:15000,maximumAge:0});},
stopRiderWatch:function(){if(wId!==null){navigator.geolocation.clearWatch(wId);wId=null;}},openMap:function(lat,lng){window.open('https://www.google.com/maps?q='+lat+','+lng,'_blank');}};
function run(){patchAll();bind();}document.readyState==='loading'?document.addEventListener('DOMContentLoaded',run):run();new MutationObserver(run).observe(document.documentElement,{childList:true,subtree:true});})();
