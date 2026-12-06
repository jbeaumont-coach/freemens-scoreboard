import {getApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getDatabase, ref, get, set, remove, serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';
const $=id=>document.getElementById(id), dialog=$('logoAdmin');
let busy=false;
function report(id,text,good=false){const el=$(id);el.textContent=text;el.style.color=good?'#227b36':'#a51c2d';}
function controls(){for(const id of ['openLogoAdmin','closeLogoAdmin','logoPin','logoSync'])$(id).disabled=busy;$('logoSync').textContent=busy?'Synchronising…':'Unlock and sync';}
function close(){if(!busy&&dialog.open){$('logoPin').value='';dialog.close();}}
$('openLogoAdmin').onclick=()=>{if(busy||dialog.open)return;$('logoPin').value='';report('logoMessage','');dialog.showModal();$('logoPin').focus();};
$('closeLogoAdmin').onclick=close;
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();else $('logoPin').value='';});
dialog.addEventListener('close',()=>{$('logoPin').value='';});
$('navControl').addEventListener('click',close);
$('logoPin').oninput=()=>{$('logoPin').value=$('logoPin').value.replace(/\D/g,'').slice(0,4);};
function validate(ready){
 const data=ready?.catalogue;
 if(!ready||typeof ready.runId!=='string'||!Number.isFinite(ready.preparedAt)||!data||typeof data!=='object'||Array.isArray(data))throw Error('No completed catalogue is ready. Check the latest Power Automate export.');
 const entries=Object.entries(data);
 if(!entries.length||entries.length>500||entries.length!==ready.count)throw Error('Prepared catalogue is incomplete. Current logos have not been changed.');
 for(const [id,t] of entries){if(!/^sp-[0-9]{1,20}$/.test(id)||!t||Object.keys(t).length!==2||typeof t.name!=='string'||!t.name.trim()||t.name.length>80||typeof t.logo!=='string'||t.logo.length>4194304||!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(t.logo))throw Error('Invalid prepared school record: '+id);}
 return data;
}
function diff(old,data){const added=Object.keys(data).filter(k=>!Object.hasOwn(old,k)).length,removed=Object.keys(old).filter(k=>!Object.hasOwn(data,k)).length,updated=Object.keys(data).filter(k=>Object.hasOwn(old,k)&&(old[k]?.name!==data[k].name||old[k]?.logo!==data[k].logo)).length;return {added,removed,updated};}
$('logoUpdateForm').onsubmit=async e=>{
 e.preventDefault();if(busy)return;const pin=$('logoPin').value;if(!/^\d{4}$/.test(pin))return;
 busy=true;controls();report('logoMessage','Checking administrator access…',true);let grant=null,authorised=false,stage='access',success=false;
 try{
  const app=getApp(),user=getAuth(app).currentUser;if(!user?.isAnonymous)throw Error('Unlock the match controller first.');
  if(!$('connection').classList.contains('live'))throw Error('The controller must be connected before synchronising.');
  const db=getDatabase(app);grant=ref(db,'logoAdminAccess/'+user.uid);stage='pin';await set(grant,{pin,at:serverTimestamp()});authorised=true;$('logoPin').value='';
  stage='read';report('logoMessage','Retrieving the latest completed catalogue…',true);
  const readyRef=ref(db,'logoSync/ready'),teamsRef=ref(db,'teams');const ready=(await get(readyRef)).val(),data=validate(ready);const old=(await get(teamsRef)).val()||{};const {added,removed,updated}=diff(old,data);
  if(added||removed||updated){stage='write';report('logoMessage','Updating team logos…',true);await set(teamsRef,data);}
  const stamp=new Date(ready.preparedAt).toLocaleString('en-GB');
  report('logoStatus',(added||removed||updated?`Sync successful — ${Object.keys(data).length} teams. ${added} added, ${updated} changed, ${removed} removed.`:`Already up to date — ${Object.keys(data).length} teams.`)+`\nCatalogue prepared: ${stamp}`,true);success=true;
 }catch(err){const denied=/permission.denied/i.test(String(err.code)+' '+err.message);report('logoMessage',denied?(stage==='pin'?'Incorrect administrator code or access not configured.':stage==='read'?'Cannot read the prepared catalogue. Check Firebase staging permissions.':'Firebase denied the update. Check database rules.'):err.message);}
 finally{$('logoPin').value='';if(authorised&&grant){try{await Promise.race([remove(grant),new Promise(resolve=>setTimeout(resolve,2000))]);}catch{ /* Grant expires automatically. */ }}busy=false;controls();if(success)close();else $('logoPin').focus();}
};
