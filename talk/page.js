// Form first (saves the lead), then the call. WRAP: when we tell the agent to finish. MAX: the call always ends here.
(function(){
var T=window.TALK,API='https://noqtoyvauipknlyfejom.supabase.co/functions/v1/lead',WRAP=120,MAX=235;
var $=function(i){return document.getElementById(i)},go=$('go'),lb=$('lb'),st=$('st'),tm=$('tm'),val=function(i){return $(i)?$(i).value.trim():''};
var label=$('sv').textContent,c=null,busy=false,t=0,iv=0,failed=false,log=[],note='',L=null,told=false,all='',secs=0,conv='';
var Who=T.who.replace(/^the /,'The ');
var Saved='Saved na po. ',NA=Saved+T.name+' is not available right now, but '+T.who+' will call you.';
if(T.id&&/FBAN|FBAV|FB_IAB|Messenger|Instagram/i.test(navigator.userAgent))$('tip').hidden=false;
function post(b,k){return fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b),keepalive:!!k}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok)throw{message:j.error};return j})})}
$('f').onsubmit=async function(e){e.preventDefault();var er=$('er'),bad=function(m,i){er.textContent=m;$(i).focus()};er.textContent='';
 var m=val('f_mobile').replace(/\D/g,'').replace(/^639/,'09');
 if(!val('f_topic'))return bad(T.agent!=='cara'?'Choose what it is for.':'Tell us your business.','f_topic');
 if(!val('f_name'))return bad('Enter your name.','f_name');
 if(!/^09\d{9}$/.test(m))return bad('Check the mobile number. It should have 11 digits, like 0917 123 4567.','f_mobile');
 if(!$('f_ok').checked)return bad('Please tick the box so we can save your details and call you.','f_ok');
 var D={act:'start',agent:T.agent,name:val('f_name'),mobile:m,topic:val('f_topic'),wanted:val('f_wanted'),guests:val('f_guests'),ok:true};
 $('sv').disabled=true;$('sv').textContent='Saving...';
 try{L=await post(D);L.D=D;$('f').hidden=true;$('ld').hidden=true;$('call').hidden=false;if(!T.id){st.textContent=Saved+Who+' will call you.';return}st.textContent=Saved+'Want to ask '+T.name+' now?';go.focus()}
 catch(x){er.textContent=x&&x.message==='busy'?'Too many people right now. Please try again in a while.':"We couldn't save it. Check your internet and try again."}
 $('sv').disabled=false;$('sv').textContent=label};
function idle(m){clearInterval(iv);c=null;busy=false;go.disabled=false;document.body.className='';lb.textContent='Tap to talk';st.textContent=m;tm.textContent=''}
function hang(){if(c)try{var p=c.endSession();if(p&&p.catch)p.catch(function(){})}catch(e){}}
function save(k){if(!L||!log.length)return;var s=t?Math.round((Date.now()-t)/1000):0;post({act:'talk',id:L.id,key:L.key,talk:(all?all+'\n--- called again ---\n':'')+log.join('\n'),secs:secs+s,conv:conv},k).catch(function(){})}
function tick(){var s=Math.floor((Date.now()-t)/1000);tm.textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2);
 if(s>=WRAP&&!told&&c){told=true;try{c.sendContextualUpdate('WRAP UP: the time is almost over. Do not ask anything new. Say goodbye and use end_call.')}catch(e){}}
 if(s>=MAX)hang()}
go.onclick=async function(){
 if(busy)return;
 if(c){go.disabled=true;st.textContent='Ending the call...';hang();return}
 busy=true;failed=false;told=false;t=0;log=[];go.disabled=true;st.textContent='Please allow the microphone...';
 try{if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw{name:'NoMic'};
  var s=await navigator.mediaDevices.getUserMedia({audio:true});s.getTracks().forEach(function(x){x.stop()})}
 catch(e){$('tip').hidden=false;return idle(e.name==='NotFoundError'?'No microphone found on this device. '+Who+' will call you.':'We need your microphone. Please allow it, then tap again.')}
 st.textContent='Connecting to '+T.name+'...';
 var D=L.D,first=D.name.split(/\s+/)[0].replace(/[^\p{L}'.-]/gu,'').slice(0,30);
 try{
  var s2=await CraveTalk.start({agentId:T.id,connectionType:'webrtc',
   dynamicVariables:{hi:first?'Hello po, '+first+'!':'Hello po!',details:['Name: '+D.name,'Mobile: '+D.mobile,(T.agent==='cara'?'Business: ':'Wants: ')+D.topic,D.wanted&&'Date: '+D.wanted,D.guests&&'Guests: '+D.guests].filter(Boolean).join('\n')},
   onMessage:function(m){if(m&&m.message)log.push((m.source==='user'?D.name:T.name)+': '+m.message)},
   onModeChange:function(m){if(!document.body.classList.contains('live'))return;var sp=m.mode==='speaking';document.body.classList.toggle('speak',sp);st.textContent=sp?T.name+' is talking...':'Your turn. '+T.name+' is listening.'},
   onDisconnect:function(d){if(failed)return;var s=t?(Date.now()-t)/1000:0,cut=s>=MAX-2||(d&&d.reason==='error'&&s>5);if(s<4&&!log.length){failed=true;return idle(NA)}
    save();secs+=Math.round(s);all+=(all?'\n--- called again ---\n':'')+log.join('\n');note=cut?log.join('\n').slice(-3000):'';log=[];
    idle(cut?'The call ended. Tap to continue, or '+T.who+' will call you.':'Thank you po! '+Who+' will call you.');lb.textContent=cut?'Continue call':'Talk again'},
   onError:function(m){console.log('talk error',m)}});
  if(failed)return;c=s2;try{conv=s2.getId()||''}catch(e){}
  if(conv)post({act:'talk',id:L.id,key:L.key,talk:all,secs:secs,conv:conv}).catch(function(){});
  if(note)try{s2.sendContextualUpdate('Notes from the earlier call with this same person, which was cut off:\n'+note);note=''}catch(e){}
  busy=false;go.disabled=false;document.body.className='live';lb.textContent='End call';st.textContent='Connected. Say hello!';t=Date.now();tick();iv=setInterval(tick,500);
 }catch(e){failed=true;console.log('talk failed',e&&(e.message||e));idle(NA)}
};
addEventListener('pagehide',function(){if(c){save(true);hang()}});
})();
