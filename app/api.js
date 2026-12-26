// Talks to Supabase. The key here is the public one; the database itself decides who can see what.
{
const URL_='https://noqtoyvauipknlyfejom.supabase.co',KEY='sb_publishable_TJwKNsq1HtbyoiCl_1uYJg_uwPh4tfm';
const sb=supabase.createClient(URL_,KEY,{auth:{storageKey:'crave-app',detectSessionInUrl:false,persistSession:true,autoRefreshToken:true}});
const ok=({data,error})=>{if(error)throw new Error(error.message);return data};
window.api={
user:async()=>(await sb.auth.getSession()).data.session?.user?.id||null,
email:async()=>(await sb.auth.getSession()).data.session?.user?.email||'',
login:async(email,password)=>{ok(await sb.auth.signInWithPassword({email,password}))},
logout:()=>sb.auth.signOut({scope:'local'}),
check:async code=>ok(await sb.rpc('check_invite',{code})),
join:async b=>{const r=await fetch(URL_+'/functions/v1/join',{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'try again')},
load:async()=>{const [a,venues,members,posts,events,rules,drive,requests,fb,pd,pt,pp,fx,rd,ai,ss,ld]=await Promise.all([sb.rpc('is_admin'),sb.from('venues').select('*').order('name'),sb.from('members').select('*'),sb.from('posts').select('*').order('goes_out').limit(500),sb.from('events').select('post_id,who,kind,note,at').in('kind',['redo','fix','no','approve','edit','changed']).order('id',{ascending:false}).limit(1000),sb.from('rules').select('*').order('id',{ascending:false}),sb.from('drive_sync').select('last_run,problems').maybeSingle(),sb.from('requests').select('*').eq('done',false).order('wanted'),sb.rpc('fb_info'),sb.from('page_days').select('*').order('day').limit(1000),sb.from('page_totals').select('*'),sb.from('page_posts').select('*').order('people',{ascending:false,nullsFirst:false}).limit(400),sb.from('fixes').select('*').eq('used',false),sb.from('redos').select('*'),sb.rpc('ai_info'),sb.from('stories').select('*').gte('goes_out',new Date(Date.now()-8*864e5).toISOString().slice(0,10)).order('goes_out').limit(200),sb.from('leads').select('id,venue_id,agent,name,mobile,topic,wanted,guests,note,talk,secs,conv,status,at,summary,visit,prep,memo,called_by,called_at').order('at',{ascending:false}).limit(300)]);return {admin:ok(a),venues:ok(venues),members:ok(members),posts:ok(posts),events:ok(events),rules:ok(rules),drive:drive.data||null,requests:requests.data||[],fb:fb.data||null,fixes:fx.data||[],redos:rd.data||[],ai:ai.data||null,stories:a.data?ss.data||[]:[],leads:ld.data||[],res:pt.error||pd.error||pp.error?null:{days:pd.data,totals:pt.data,posts:pp.data}}},
reset:async b=>{const r=await fetch(URL_+'/functions/v1/reset',{method:'POST',headers:{'content-type':'application/json',apikey:KEY},body:JSON.stringify(b)});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'try again');return j.email},
fbStart:async()=>{const t=(await sb.auth.getSession()).data.session?.access_token;const r=await fetch(URL_+'/functions/v1/fb-connect',{method:'POST',headers:{'content-type':'application/json',apikey:KEY,authorization:'Bearer '+t},body:'{}'});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||'try again');return j.url},
rpc:async(n,a)=>ok(await sb.rpc(n,a)),
setpw:async pw=>{const {error}=await sb.auth.updateUser({password:pw});if(error)throw new Error(/least|weak|short/i.test(error.message)?'bad password':error.message)},
// Two-step login (an authenticator app). The database refuses an account that has it on until the code is given.
needCode:async()=>{const d=ok(await sb.auth.mfa.getAuthenticatorAssuranceLevel());return d.nextLevel==='aal2'&&d.currentLevel!=='aal2'},
hasCode:async()=>ok(await sb.auth.mfa.listFactors()).totp.length>0,
startCode:async()=>{for(const f of ok(await sb.auth.mfa.listFactors()).all)if(f.status!=='verified')ok(await sb.auth.mfa.unenroll({factorId:f.id}));const d=ok(await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Phone '+Date.now(),issuer:'Crave'}));return {id:d.id,qr:d.totp.qr_code,key:d.totp.secret}},
giveCode:async(code,id)=>{const factorId=id||ok(await sb.auth.mfa.listFactors()).totp[0]?.id;ok(await sb.auth.mfa.challengeAndVerify({factorId,code}))},
thumb:async(path,blob)=>{const {error}=await sb.storage.from('posts').upload(path,blob,{contentType:'image/jpeg',cacheControl:'604800'});if(error&&!/exists|duplicate/i.test(error.message))throw new Error(error.message)},
upload:async(venue,file,ask)=>{const path=venue+'/'+(ask?'ask/':'')+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/quicktime':'mov'}[file.type]);ok(await sb.storage.from('posts').upload(path,file,{contentType:file.type,cacheControl:'604800'}));return path},
urls:async paths=>Object.fromEntries(ok(await sb.storage.from('posts').createSignedUrls(paths,21600)).filter(x=>x.signedUrl).map(x=>[x.path,x.signedUrl]))};
}
