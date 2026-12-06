import {getApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getDatabase, ref, get, set, remove, serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';
const $=id=>document.getElementById(id);
const maxFile=14*1024*1024, maxLogo=4*1024*1024;
let candidate=null,busy=false,selection=0;
const message=(s,good=false)=>{$('logoMessage').textContent=s;$('logoMessage').style.color=good?'#227b36':'#a51c2d';};
function controls(){for(const id of ['openLogoAdmin','closeLogoAdmin','logoFile','logoPin'])$(id).disabled=busy;$('logoSync').disabled=busy||!candidate;$('logoSync').textContent=busy?'Updating…':'Upload and update logos';}
function close(){if(busy)return;selection++;candidate=null;$('logoFile').value='';$('logoPin').value='';$('logoSummary').textContent='';message('');$('logoAdmin').hidden=true;controls();}
$('openLogoAdmin').onclick=()=>{if(!$('logoAdmin').hidden){close();return;}$('logoAdmin').hidden=false;};
$('closeLogoAdmin').onclick=close;
$('navControl').addEventListener('click',close);
$('logoPin').oninput=()=>{$('logoPin').value=$('logoPin').value.replace(/\D/g,'').slice(0,4);};
function checkImage(url){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>img.naturalWidth>0&&img.naturalHeight>0?resolve():reject(Error('Empty image'));img.onerror=()=>reject(Error('Invalid image'));img.src=url;});}
async function validate(file){
 if(file.size>maxFile)throw Error('Catalogue exceeds the 14 MiB upload limit. Reduce image sizes in Microsoft Lists.');
 let raw;try{raw=JSON.parse((await file.text()).replace(/^\uFEFF/,''));}catch{throw Error('This is not a valid JSON file. Select the latest teams.json.');}
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid catalogue format.');
 const entries=Object.entries(raw);if(!entries.length||entries.length>500)throw Error('Catalogue must contain 1–500 schools. Empty files will not overwrite Firebase.');
 const result={};
 for(const [id,t] of entries){
  if(!/^sp-[0-9]{1,20}$/.test(id)||!t||typeof t!=='object'||typeof t.name!=='string'||!t.name.trim()||t.name.length>80)throw Error('Invalid school entry: '+id);
  if(typeof t.logo!=='string'||t.logo.length>maxLogo||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(t.logo))throw Error('Invalid or oversized logo: '+t.name);
  try{await checkImage(t.logo);}catch{throw Error('Image cannot be decoded: '+t.name);}
  result[id]={name:t.name,logo:t.logo};
 }
 return result;
}
$('logoFile').onchange=async()=>{
 const token=++selection;candidate=null;controls();message('');$('logoSummary').textContent='';const file=$('logoFile').files[0];if(!file)return;
 $('logoSummary').textContent='Checking catalogue and images…';
 try{const data=await validate(file);if(token!==selection)return;candidate=data;$('logoSummary').textContent=Object.keys(data).length+' valid teams · '+(file.size/1024/1024).toFixed(2)+' MiB\n'+Object.values(data).map(t=>t.name).sort((a,b)=>a.localeCompare(b)).join(', ');message('Ready to update.',true);}catch(e){if(token!==selection)return;$('logoSummary').textContent='';message(e.message);}finally{if(token===selection)controls();}
};
$('logoUpdateForm').onsubmit=async e=>{
 e.preventDefault();if(busy||!candidate)return;const pin=$('logoPin').value;if(!/^\d{4}$/.test(pin))return;
 busy=true;controls();message('Checking access and catalogue…');let grant=null,authorised=false,stage='access';
 try{
  const app=getApp(),user=getAuth(app).currentUser;if(!user?.isAnonymous)throw Error('Unlock the match controller first.');
  const db=getDatabase(app);
  const teams=ref(db,'teams');const old=(await get(teams)).val()||{};const data=candidate;
  const removed=Object.keys(old).filter(id=>!Object.hasOwn(data,id));const added=Object.keys(data).filter(id=>!Object.hasOwn(old,id));const updated=Object.keys(data).filter(id=>Object.hasOwn(old,id)&&(old[id]?.name!==data[id].name||old[id]?.logo!==data[id].logo));
  if(!confirm(`Update ${Object.keys(data).length} teams?\n${added.length} added, ${updated.length} changed, ${removed.length} removed.${removed.length?'\nRemoved: '+removed.map(id=>old[id]?.name||id).join(', '):''}`)){message('Update cancelled.');return;}
  grant=ref(db,'logoAdminAccess/'+user.uid);stage='pin';await set(grant,{pin,at:serverTimestamp()});authorised=true;
  stage='upload';message('Uploading logos…');await set(teams,data);
  candidate=null;$('logoFile').value='';$('logoSummary').textContent='';message(`Success — ${Object.keys(data).length} teams updated. All connected scoreboards will receive the catalogue.`,true);
 }catch(err){const denied=/permission.denied/i.test(String(err.code)+' '+err.message);message(denied?(stage==='pin'?'Incorrect administrator code or logo administrator rules not configured.':'Firebase denied the catalogue update. Check the database rules.'):err.message);}
 finally{$('logoPin').value='';if(authorised&&grant){try{await Promise.race([remove(grant),new Promise(resolve=>setTimeout(resolve,2000))]);}catch(e){console.warn('Temporary logo access will expire automatically',e);}}busy=false;controls();}
};
