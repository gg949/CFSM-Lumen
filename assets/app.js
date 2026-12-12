'use strict';
/* 澄 Lumen — CF-Server-Monitor 第三方主题
   API 对齐 theme-develop.md：/api/config /api/servers /api/server /api/history/all /api/ws /api/theme_options */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const num=v=>{const n=parseFloat(v);return Number.isFinite(n)?n:0};
const apiBases=(()=>{const m=document.querySelector('meta[name=apiBase]');const v=m&&m.content.trim();return v?v.split(',').map(s=>s.trim().replace(/\/$/,'')).filter(Boolean):[location.origin]})();
const API=apiBases[0];
const LINES=['ct','cu','cm','bd','node_1','node_2','node_3','node_4'];
/* 配色：CFSM-SAO STATUS_BAR_PRESETS 原值，每套四组独立颜色 */
const PRESETS={
 classic:{name:'经典标准',spectrum:{start:'#10b981',mid:'#eab308',high:'#f97316',end:'#ef4444'},latency:{excellent:'#10b981',good:'#84cc16',moderate:'#eab308',elevated:'#f97316',critical:'#ef4444'},loss:{zero:'#10b981',loss:'#ef4444'},metric:{cpu:'#3b82f6',memory:'#8b5cf6',disk:'#f97316',load:'#ec4899',swap:'#6366f1',speedIdle:'#10b981',speedLow:'#f59e0b',speedHigh:'#f97316',speedMax:'#ef4444',trafficUp:'#3b82f6',trafficDown:'#10b981'}},
 eva:{name:'EVA 初号机',spectrum:{start:'#60289b',mid:'#8b5cf6',high:'#f58d39',end:'#e52c2c'},latency:{excellent:'#b8e84c',good:'#52d053',moderate:'#7c3aed',elevated:'#f58d39',critical:'#e52c2c'},loss:{zero:'#7c3aed',loss:'#f58d39'},metric:{cpu:'#7c3aed',memory:'#7c3aed',disk:'#b8e84c',load:'#b8e84c',swap:'#4d4d4d',speedIdle:'#60289b',speedLow:'#7c3aed',speedHigh:'#f58d39',speedMax:'#e52c2c',trafficUp:'#60289b',trafficDown:'#b8e84c'}},
 divergence:{name:'命运石之门',spectrum:{start:'#facc15',mid:'#ff7700',high:'#ea580c',end:'#991b1b'},latency:{excellent:'#ff7700',good:'#ea580c',moderate:'#c2410c',elevated:'#9a3412',critical:'#dc2626'},loss:{zero:'#ff7700',loss:'#facc15'},metric:{cpu:'#ff7700',memory:'#ff7700',disk:'#ff7700',load:'#ff7700',swap:'#ff7700',speedIdle:'#ff7700',speedLow:'#ea580c',speedHigh:'#c2410c',speedMax:'#dc2626',trafficUp:'#ff7700',trafficDown:'#facc15'}},
 aurora:{name:'云雾抹茶',spectrum:{start:'#b4f475',mid:'#82dd2d',high:'#4f8f1c',end:'#234c0e'},latency:{excellent:'#82dd2d',good:'#68bb1e',moderate:'#4f8f1c',elevated:'#386c14',critical:'#234c0e'},loss:{zero:'#82dd2d',loss:'#dce5da'},metric:{cpu:'#82dd2d',memory:'#82dd2d',disk:'#82dd2d',load:'#82dd2d',swap:'#82dd2d',speedIdle:'#82dd2d',speedLow:'#68bb1e',speedHigh:'#4f8f1c',speedMax:'#234c0e',trafficUp:'#82dd2d',trafficDown:'#4f8f1c'}}
};
const BG_PRESETS={aurora:{name:'澄蓝紫',cols:['#38bdf8','#818cf8','#e879f9','#5eead4']},mint:{name:'薄荷青柠',cols:['#34d399','#a3e635','#facc15','#2dd4bf']},peach:{name:'日落桃粉',cols:['#fb923c','#f472b6','#fda4af','#fde68a']},abyss:{name:'深海夜幕',cols:['#1d4ed8','#4338ca','#0f766e','#6d28d9']},mist:{name:'雾灰极简',cols:['#e2e8f0','#cbd5e1','#f8fafc','#94a3b8']}};
const BG_ALIAS={sunset:'mint',ocean:'peach',forest:'abyss',mono:'mist'};const bgPresetOf=st=>BG_PRESETS[st.bgPreset]||BG_PRESETS[BG_ALIAS[st.bgPreset]]||BG_PRESETS.aurora;
const DEFAULTS={material:'standard',appearance:'auto',bgMode:'preset',bgPreset:'aurora',bgColor1:'#4f8ff7',bgColor2:'#9b6ff2',bgSolid:false,bgUrl:'',bgBlur:6,bgMask:18,bgSat:110,textInk:'',textMut:'',textWeak:'',textTone:0,textToneInk:0,textToneMut:0,textToneWeak:0,colorScheme:'classic',customScheme:null,customBase:'classic',view:'card',latencyMode:'triple',showRemaining:true,showPrice:true,showExpire:true,tagDisplay:'off',allowVisitorAsset:true,lineNames:{},lineChoice:{}};
let S={config:null,servers:[],stats:null,regionStats:{},sys:{},settings:clone(DEFAULTS),serverSettings:null,route:{page:'home'},detail:null,history:[],paused:false,wsState:'off',lastData:null,error:null,loading:true,
 speedHist:[],filter:{continent:'全部',country:'',status:'all',q:'',tag:'',sort:'default',sortDir:1},asset:{cur:'CNY',sort:'expire',mask:false},detailTab:'load',range:'24',pingHidden:{},smooth:false,connect:true};
const isAdmin=()=>!!(S.config&&S.config.authorization);
function scheme(){return S.settings.colorScheme==='custom'&&S.settings.customScheme?S.settings.customScheme:PRESETS[S.settings.colorScheme]||PRESETS.classic}
function toast(msg,err){const t=document.createElement('div');t.className='toast'+(err?' err':'');t.textContent=msg;$('#toastRoot').appendChild(t);setTimeout(()=>t.remove(),4200)}
/* ---------- 鉴权 / Turnstile ---------- */
const token=()=>localStorage.getItem('jwt_token')||'';
let tsVerified=sessionStorage.getItem('cfsm_ts_verified')||'',tsToken='';
function headers(json){const h={};if(json)h['Content-Type']='application/json';const t=token();if(t)h.Authorization='Bearer '+t;if(tsVerified)h['X-Turnstile-Verified']=tsVerified;else if(tsToken)h['X-Turnstile-Token']=tsToken;return h}
async function api(path,opts={}){const r=await fetch(API+path,{...opts,headers:{...headers(!!opts.body),...(opts.headers||{})}});
 let data=null;try{data=await r.json()}catch(e){}
 if(data&&data.turnstile_verified){tsVerified=data.turnstile_verified;sessionStorage.setItem('cfsm_ts_verified',tsVerified)}
 if(!r.ok){const e=new Error((data&&(data.error||data.message))||('HTTP '+r.status));e.status=r.status;throw e}
 return data}
function errText(e){if(e.status===401)return'未授权（401）：站点非公开或登录已过期，请到管理后台登录后再刷新。';
 if(e.status===403)return'人机验证未通过（403）：请完成 Turnstile 验证后重试。';
 if(e.status===404)return'资源不存在（404）。';if(e.status===409)return'数据库需要升级（409 databaseUpgradeRequired），请管理员在后台执行升级。';
 if(e.status===503)return'服务暂不可用（503），已保留上次数据。';return'加载失败：'+e.message}
function loadTurnstile(){return new Promise(res=>{if(!S.config||!S.config.turnstile_enabled||tsVerified)return res();
 const box=document.createElement('div');box.className='glass state';box.innerHTML='<h2>人机验证</h2><p>本站启用了 Turnstile，验证后继续加载。</p><div id="tsBox" style="display:flex;justify-content:center;margin-top:12px"></div>';
 $('#app').innerHTML='';$('#app').appendChild(box);
 const go=()=>{window.turnstile.render('#tsBox',{sitekey:S.config.turnstile_site_key,callback:t=>{tsToken=t;res()}})};
 if(window.turnstile)go();else{const sc=document.createElement('script');sc.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';sc.onload=go;sc.onerror=()=>res();document.head.appendChild(sc)}})}
/* ---------- 格式化 ---------- */
function fmtBytes(b){b=num(b);if(b<=0)return'0 B';const u=['B','KB','MB','GB','TB','PB'];let i=0;while(b>=1024&&i<u.length-1){b/=1024;i++}return(b>=100?b.toFixed(0):b.toFixed(1).replace(/\.0$/,''))+' '+u[i]}
function fmtRate(b){return fmtBytes(b)+'/s'}
function parseLimit(s){if(s==null||s==='')return 0;const m=String(s).trim().match(/^([\d.]+)\s*([KMGT]?B?)$/i);if(!m)return 0;const mult={'':1024**3,K:1024,KB:1024,M:1024**2,MB:1024**2,G:1024**3,GB:1024**3,T:1024**4,TB:1024**4};return parseFloat(m[1])*(mult[m[2].toUpperCase()]||1024**3)}
function trafficUsed(s){const rx=num(s.net_rx_monthly),tx=num(s.net_tx_monthly);const t=s.traffic_calc_type;if(t==='dl'||t==='rx')return rx;if(t==='ul'||t==='tx')return tx;if(t==='max')return Math.max(rx,tx);return rx+tx}
function pct(used,total){return total>0?clamp(used/total*100,0,100):0}
function online(s){if(typeof s.is_online==='boolean')return s.is_online;return Date.now()-num(s.last_updated||s.timestamp)<5*60*1000}
function statusOf(s){if(!online(s))return'off';const cpu=num(s.cpu),mem=pct(num(s.ram_used),num(s.ram_total));return(cpu>=85||mem>=85)?'warn':'on'}
function daysLeft(s){if(!s.expire_date)return null;const d=new Date(s.expire_date+'T23:59:59');if(isNaN(d))return null;return Math.ceil((d-Date.now())/864e5)}
function priceText(s){const p=parseFloat(s.price);if(s.price===''||s.price==null||isNaN(p))return'';if(p<=0)return'免费';const cyc={month:'/月',year:'/年',quarter:'/季',week:'/周',day:'/天'}[s.billing_cycle]||'';return(s.currency||'¥')+p+cyc}
function tagsOf(s){return String(s.tags||'').split(',').map(x=>x.trim()).filter(Boolean)}
function regionOf(s){return String(s.region||'').toUpperCase()}
const CONTINENT={HK:'亚洲',MO:'亚洲',TW:'亚洲',SG:'亚洲',JP:'亚洲',KR:'亚洲',CN:'亚洲',IN:'亚洲',TH:'亚洲',VN:'亚洲',MY:'亚洲',ID:'亚洲',PH:'亚洲',US:'美洲',CA:'美洲',MX:'美洲',BR:'美洲',DE:'欧洲',GB:'欧洲',FR:'欧洲',NL:'欧洲',IT:'欧洲',ES:'欧洲',SE:'欧洲',FI:'欧洲',PL:'欧洲',CH:'欧洲',AT:'欧洲',IE:'欧洲',AU:'大洋洲',NZ:'大洋洲'};
function lineName(s,line){const ov=S.settings.lineNames[s.id]&&S.settings.lineNames[s.id][line];if(ov)return ov;
 const c=S.config||{};if(line==='ct')return c.custom_ct_name||'电信';if(line==='cu')return c.custom_cu_name||'联通';
 if(line==='cm')return c.custom_cm_name||'移动';if(line==='bd')return c.custom_bd_name||'BGP';
 const sys=S.sys||{};return c[line+'_name']||sys[line+'_name']||('Node '+line.slice(-1))}
function pingVal(s,line){const v=s['ping_'+line];return v===false||v===undefined?undefined:v}
function lossVal(s,line){const v=s['loss_'+line];return v===false||v===undefined?undefined:v}
function latColor(ms){const L=scheme().latency;if(ms==null)return'var(--mut)';if(ms<=60)return L.excellent;if(ms<=100)return L.good;if(ms<=160)return L.moderate;if(ms<=200)return L.elevated;return L.critical}
function hexLerp(a,b,t){const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return'#'+pa.map((v,i)=>Math.round(v+(pb[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function spectrumColor(pos){const c=scheme().spectrum;if(pos<=.15)return c.start;if(pos<=.5)return hexLerp(c.start,c.mid,(pos-.15)/.35);if(pos<=.8)return hexLerp(c.mid,c.high,(pos-.5)/.3);return hexLerp(c.high,c.end,(pos-.8)/.2)}
function speedColor(b){const m=scheme().metric;if(b<1024)return m.speedIdle;if(b<1048576)return m.speedLow;if(b<1073741824)return m.speedHigh;return m.speedMax}
/* ---------- 外观应用 ---------- */
function isDark(st){let dark=st.appearance==='dark'||(st.appearance==='auto'&&((S.config&&S.config.preferred_theme==='dark')||(!S.config||S.config.preferred_theme==='auto')&&matchMedia('(prefers-color-scheme: dark)').matches));
 if(st.appearance==='auto'&&S.config&&S.config.preferred_theme==='light')dark=false;return dark}
const TEXT_DEFAULTS={light:{textInk:'#14202e',textMut:'#52657a',textWeak:'#7d90a5'},dark:{textInk:'#edf4fb',textMut:'#a7b8c9',textWeak:'#8499ae'}};
function toneColor(hex,tone){if(!/^#[0-9a-f]{6}$/i.test(hex||''))return hex;const t=clamp(num(tone),-50,50)/100;
 return t>0?hexLerp(hex,'#ffffff',t):t<0?hexLerp(hex,'#000000',-t):hex}
function textColor(st,key){const base=/^#[0-9a-f]{6}$/i.test(st[key]||'')?st[key]:TEXT_DEFAULTS[isDark(st)?'dark':'light'][key];
 const tk='textTone'+key.slice(4);return toneColor(base,st[tk]!=null&&st[tk]!==0?st[tk]:(st.textTone||0))}
function applyAppearance(){const st=S.settings;document.documentElement.dataset.material=st.material==='light'?'light':st.material==='deep'?'deep':'standard';
 const dark=isDark(st);
 document.documentElement.dataset.theme=dark?'dark':'light';
 const rootStyle=document.documentElement.style;
 rootStyle.setProperty('--ink',textColor(st,'textInk'));
 rootStyle.setProperty('--mut',textColor(st,'textMut'));
 rootStyle.setProperty('--weak',textColor(st,'textWeak'));
 document.documentElement.style.setProperty('--blur',st.material==='light'?'10px':st.material==='deep'?'34px':'24px');
 document.documentElement.style.setProperty('--accent',st.colorScheme==='eva'?'#7c3aed':'#2563eb');
 const bg=$('#bg'),img=$('#bgImg');img.style.display='none';
 $$('#bg .blob').forEach(b=>b.style.display='');
 if(st.bgMode==='image'&&st.bgUrl){img.style.display='block';img.style.backgroundImage=`url("${st.bgUrl.replace(/"/g,'')}")`;img.style.filter='';$$('#bg .blob').forEach(b=>b.style.display='none')}
 else if(st.bgMode==='color'){const cols=st.bgSolid?[st.bgColor1,st.bgColor1,st.bgColor1,st.bgColor1]:[st.bgColor1,st.bgColor2,st.bgColor1,st.bgColor2];
  $$('#bg .blob').forEach((b,i)=>b.style.background=cols[i]);bg.style.background=st.bgSolid?st.bgColor1:`linear-gradient(135deg,${st.bgColor1},${st.bgColor2})`}
 else{const cols=bgPresetOf(st).cols;$$('#bg .blob').forEach((b,i)=>b.style.background=cols[i]);bg.style.background=''}
 $('#bg').style.filter=`blur(${clamp(num(st.bgBlur),0,30)}px) saturate(${clamp(num(st.bgSat),40,180)}%)`;
 $('#bgMask').style.opacity=clamp(st.bgMask,0,80)/100*2.2;
 const title=(S.config&&String(S.config.site_title||'').trim())||'CF-Server-Monitor';document.title=title}
function flagImg(code,size){if(!code)return'';return`<img class="flag" src="/flags/${esc(code.toLowerCase())}.svg" alt="${esc(code)}" loading="lazy" onerror="this.style.display='none'">`}
function segBar(frac,segments=18,litOverride){let h='<div class="segs">';const lit=litOverride!=null?litOverride:Math.round(clamp(frac,0,1)*segments);
 for(let i=0;i<segments;i++)h+=`<i style="${i<lit?`background:${spectrumColor((i+.5)/segments)}`:''}"></i>`;return h+'</div>'}
function latTipText(name,ms,loss){return ms==null?`${name} · 超时 · 丢包 100%`:`${name} · ${Math.round(ms)} ms${loss!=null?` · 丢包 ${loss}%`:''}`}
function fmtClock(ts){const d=new Date(num(ts)>1e12?num(ts):num(ts)*1000);return isNaN(d)?'':String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function latBar(s,line,ms,loss){const name=lineName(s,line);const win=Array.isArray(s.ping)?s.ping.filter(p=>p&&line in p):[];
 const lwin=Array.isArray(s.loss)?s.loss.filter(p=>p&&line in p):[];
 let pts=win.slice(-18); /* 最近18个采样点，一段一点；不足左补空段 */
 let h='<div class="segs lat-segs">';
 for(let i=0;i<18;i++){const p=pts[i-(18-pts.length)];
  if(!p){const col=latColor(ms);const lossSeg=loss==null?0:Math.round(clamp(loss,0,100)/100*18);
   const isLoss=i>=18-lossSeg||ms==null;
   h+=`<i data-lat-tip="${esc(latTipText(name,ms,loss))}" style="background:${isLoss?`repeating-linear-gradient(45deg,${scheme().loss.loss} 0 3px,transparent 3px 6px)`:col}"></i>`;continue}
  const v=p[line],lp=lwin.find(x=>x.ts===p.ts),lv=lp?lp[line]:null;
  const tip=`${fmtClock(p.ts)} · ${name} ${v==null?'超时':Math.round(v)+' ms'}${lv!=null?` · 丢包 ${lv}%`:''}`;
  const bg=v==null||lv>=100?`repeating-linear-gradient(45deg,${scheme().loss.loss} 0 3px,transparent 3px 6px)`:latColor(v);
  h+=`<i data-lat-tip="${esc(tip)}" aria-label="${esc(tip)}" style="background:${bg}"></i>`}
 return h+'</div>'}
function latencyBlock(s){const lines=chosenLines(s);if(!lines.length)return'';
 return '<div class="lat-block">'+lines.map((line,idx)=>{const ms=pingVal(s,line),loss=lossVal(s,line);
  return `<div class="lat-item"><div class="lat-top"><button class="lat-name" data-line-btn="${s.id}|${idx}" title="点击切换线路">${esc(lineName(s,line))}<span class="car">▾</span></button><span class="lat-ms" style="color:${latColor(ms)}">${ms==null?'超时':Math.round(ms)+' ms'}</span><span class="lat-loss" style="color:${loss>0?scheme().loss.loss:scheme().loss.zero}">${loss!=null?Number(loss).toFixed(1)+' %':''}</span></div>${latBar(s,line,ms,loss)}</div>`}).join('')+'</div>'}
function metricBar(label,value,color,text){const hot=value>=85;return`<div class="metric"><div class="mlab"><span>${label}</span><b style="${hot?'color:#dc2626':''}">${text}</b></div><div class="bar"><i style="width:${clamp(value,0,100)}%;background:${hot?scheme().latency.critical:color}"></i></div></div>`}
function chosenLines(s){const avail=LINES.filter(l=>pingVal(s,l)!==undefined);
 const saved=S.settings.lineChoice[s.id]||[];let pick=saved.filter(l=>avail.includes(l));
 const def=['ct','cu','cm'].filter(l=>avail.includes(l));
 for(const l of[...def,...avail]){if(pick.length>=(S.settings.latencyMode==='triple'?3:1))break;if(!pick.includes(l))pick.push(l)}
 return pick.slice(0,S.settings.latencyMode==='triple'?3:1)}
/* 延迟条悬停浮层：委托监听 + rAF 跟随；触屏不触发，点按不跳转 */
let latTipEl=null,latTipRaf=0,latTipX=0,latTipY=0;
function hideLatTip(){if(latTipEl)latTipEl.classList.remove('show')}
function placeLatTip(){latTipRaf=0;if(!latTipEl||!latTipEl.classList.contains('show'))return;
 const w=latTipEl.offsetWidth,h=latTipEl.offsetHeight;
 latTipEl.style.left=clamp(latTipX,w/2+8,Math.max(w/2+8,innerWidth-w/2-8))+'px';
 latTipEl.style.top=latTipY+'px';latTipEl.classList.toggle('below',latTipY-h-14<0)}
function queueLatTip(e){latTipX=e.clientX;latTipY=e.clientY;if(!latTipRaf)latTipRaf=requestAnimationFrame(placeLatTip)}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;
 const bar=e.target.closest&&e.target.closest('[data-lat-tip]');if(!bar)return;
 if(!latTipEl){latTipEl=document.createElement('div');latTipEl.className='lat-tip';latTipEl.setAttribute('role','tooltip');document.body.appendChild(latTipEl)}
 latTipEl.textContent=bar.dataset.latTip;latTipEl.classList.add('show');queueLatTip(e)});
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!latTipEl||!latTipEl.classList.contains('show'))return;
 const bar=e.target.closest&&e.target.closest('[data-lat-tip]');
 if(!bar){hideLatTip();return}
 if(latTipEl.textContent!==bar.dataset.latTip)latTipEl.textContent=bar.dataset.latTip;
 queueLatTip(e)});
document.addEventListener('pointerout',e=>{const bar=e.target.closest&&e.target.closest('[data-lat-tip]');
 if(bar&&!(e.relatedTarget&&bar.contains(e.relatedTarget)))hideLatTip()});
document.addEventListener('pointerdown',hideLatTip);
addEventListener('scroll',hideLatTip,{passive:true,capture:true});
function trafficBlock(s){if(S.sys.show_tf===false)return'';const limit=parseLimit(s.traffic_limit),used=trafficUsed(s);
 if(!limit)return`<div><div class="tf-line"><span>剩余流量 不限</span><span>${fmtBytes(used)} 已用</span></div>${segBar(0,18,used>0?clamp(1+Math.floor(Math.log10(used/1073741824+1)),1,3):0)}<div class="tf-sub">本月 ↓ ${fmtBytes(s.net_rx_monthly)} · ↑ ${fmtBytes(s.net_tx_monthly)}${s.reset_day?` · ${s.reset_day} 日重置`:''}</div></div>`;
 const frac=used/limit,remain=Math.max(0,limit-used);
 const left=S.settings.showRemaining?`剩余流量 ${fmtBytes(remain)}`:`已用流量 ${fmtBytes(used)}`;
 return`<div><div class="tf-line"><span>${left}</span><span>${fmtBytes(used)} / ${fmtBytes(limit)}</span></div>${segBar(frac)}<div class="tf-sub">本月 ↓ ${fmtBytes(s.net_rx_monthly)} · ↑ ${fmtBytes(s.net_tx_monthly)}${s.reset_day?` · ${s.reset_day} 日重置`:''}</div></div>`}
function tagChips(s,clickable){const tags=tagsOf(s);if(!tags.length||S.settings.tagDisplay==='off')return'';
 const cols=['#3b82f6','#ec4899','#22c55e','#f59e0b','#8b5cf6','#14b8a6','#ef4444'];
 return`<div class="tags">${tags.map((t,i)=>{const c=cols[[...t].reduce((a,ch)=>a+ch.charCodeAt(0),0)%cols.length];
  return clickable?`<button class="tag" data-tag="${esc(t)}" style="background:${c}26;color:${c}">${esc(t)}</button>`:`<span class="tag" style="background:${c}26;color:${c}">${esc(t)}</span>`}).join('')}</div>`}
function metaLines(s){const m=scheme().metric;const d=daysLeft(s);
 const l1=[s.os||'—',(S.sys.show_price!==false&&S.settings.showPrice)?priceText(s):''].filter(Boolean).join(' · ');
 let exp='';if(S.sys.show_expire!==false&&S.settings.showExpire){exp=s.expire_date?`到期 ${s.expire_date}${d!=null?` · 剩${d}天`:''}`:'无到期日'}
 const expCls=d!=null&&d<=7?'bad-t':d!=null&&d<=30?'warn-t':'';
 return`<div class="meta">${esc(l1)}<br><span class="${expCls}">${esc(exp)}</span>${exp?' · ':''}<span style="color:${m.trafficDown}">↓ ${fmtRate(s.net_in_speed)}</span> <span style="color:${m.trafficUp}">↑ ${fmtRate(s.net_out_speed)}</span></div>`}
function cardHtml(s){const m=scheme().metric,st=statusOf(s);
 const cpu=num(s.cpu),mem=pct(num(s.ram_used),num(s.ram_total)),disk=pct(num(s.disk_used),num(s.disk_total));
 const load1=num(String(s.load_avg||'').split(' ')[0]);const loadPct=s.cpu_cores?load1/s.cpu_cores*100:load1*25;
 return`<article class="card glass"><h3><span class="dot ${st==='off'?'off':st==='warn'?'warn':''}"></span>${flagImg(regionOf(s))}<a href="#/server/${encodeURIComponent(s.id)}">${esc(s.name)}</a><span class="status ${st==='off'?'off':st==='warn'?'warn':''}">${st==='off'?'离线':st==='warn'?'告警':'在线'}</span></h3>
 ${metaLines(s)}
 <div class="mgrid">${metricBar('CPU',cpu,m.cpu,cpu.toFixed(0)+'%')}${metricBar('内存',mem,m.memory,mem.toFixed(0)+'%')}${metricBar('磁盘',disk,m.disk,disk.toFixed(0)+'%')}${metricBar('负载',loadPct,m.load,load1.toFixed(2))}</div>
 ${trafficBlock(s)}${latencyBlock(s)}${tagChips(s,true)}</article>`}
function compactHtml(s){const st=statusOf(s),lines=chosenLines(s),line=lines[0];
 return`<div class="crow glass"><div class="nm"><span class="dot ${st==='off'?'off':st==='warn'?'warn':''}"></span>${flagImg(regionOf(s))}<a href="#/server/${encodeURIComponent(s.id)}" style="color:inherit;text-decoration:none">${esc(s.name)}</a></div>
 <div>CPU <b>${num(s.cpu).toFixed(0)}%</b></div><div>内存 <b>${pct(num(s.ram_used),num(s.ram_total)).toFixed(0)}%</b></div>
 <div style="color:${speedColor(num(s.net_in_speed)+num(s.net_out_speed))}">↓${fmtRate(s.net_in_speed)} ↑${fmtRate(s.net_out_speed)}</div>
 <div>${parseLimit(s.traffic_limit)?'剩余 '+fmtBytes(Math.max(0,parseLimit(s.traffic_limit)-trafficUsed(s))):'不限流量'}</div>
 <div class="crow-lat">${latencyBlock(s)}</div></div>`}
/* ---------- 资产 ---------- */
const RATES={CNY:1,USD:0.14,EUR:0.13};const CURSYM={CNY:'¥',USD:'$',EUR:'€'};
function toCNY(s){const p=parseFloat(s.price);if(!(p>0))return 0;const cur=s.currency||'¥';
 const rate=cur==='$'||/USD/i.test(cur)?1/RATES.USD:cur==='€'||/EUR/i.test(cur)?1/RATES.EUR:1;return p*rate}
function cycleDays(s){return{month:30,year:365,quarter:90,week:7,day:1}[s.billing_cycle]||30}
function remainValueCNY(s){const p=toCNY(s);if(!p)return 0;const d=daysLeft(s);if(d==null)return p;return p*Math.min(Math.max(d,0),cycleDays(s))/cycleDays(s)}
function monthlyCNY(s){return toCNY(s)/cycleDays(s)*30}
function money(cny){const v=cny*RATES[S.asset.cur];const t=CURSYM[S.asset.cur]+v.toFixed(2);return S.asset.mask?'•••':t}
function assetTotals(){const list=S.servers.filter(s=>toCNY(s)>0);
 return{list,remain:list.reduce((a,s)=>a+remainValueCNY(s),0),total:list.reduce((a,s)=>a+toCNY(s),0),
 monthly:S.servers.reduce((a,s)=>a+monthlyCNY(s),0),expiring:S.servers.filter(s=>{const d=daysLeft(s);return d!=null&&d>=0&&d<=30}).length}}
/* ---------- 首页 ---------- */
function filtered(){const f=S.filter;let list=[...S.servers];
 if(f.continent!=='全部')list=list.filter(s=>(CONTINENT[regionOf(s)]||'其他')===f.continent);
 if(f.country)list=list.filter(s=>regionOf(s)===f.country);
 if(f.status!=='all')list=list.filter(s=>statusOf(s)===f.status);
 if(f.tag)list=list.filter(s=>tagsOf(s).includes(f.tag));
 if(f.q){const q=f.q.toLowerCase();list=list.filter(s=>(s.name+' '+regionOf(s)+' '+tagsOf(s).join(' ')).toLowerCase().includes(q))}
 const key={cpu:s=>num(s.cpu),latency:s=>{const l=chosenLines(s)[0];const v=l?pingVal(s,l):null;return v==null?1e9:v},
  expire:s=>{const d=daysLeft(s);return d==null?1e9:d},speed:s=>num(s.net_in_speed)+num(s.net_out_speed),
  traffic:s=>trafficUsed(s),default:s=>num(s.sort_order)}[f.sort];
 const baseDir=(f.sort==='latency'||f.sort==='expire'||f.sort==='default')?1:-1;
 list.sort((a,b)=>(key(a)-key(b))*baseDir*f.sortDir);return list}
const SORTS=[['default','默认排序'],['cpu','CPU'],['latency','延迟'],['expire','到期'],['speed','实时网速'],['traffic','累积流量']];
function sortLabel(){const f=S.filter;const name=SORTS.find(x=>x[0]===f.sort)[1];
 if(f.sort==='default')return name+(f.sortDir<0?' ↓':'');
 const base=(f.sort==='latency'||f.sort==='expire')?'↑':'↓';const arrow=f.sortDir>0?base:(base==='↓'?'↑':'↓');return name+' '+arrow}
function topbar(){const title=(S.config&&String(S.config.site_title||'').trim())||'CF-Server-Monitor';
 const ws=S.wsState==='on'?['','实时连接中 · WS']:S.wsState==='paused'?['warn','已暂停']:S.wsState==='connecting'?['warn','WS 连接中…']:['off','WS 已断开 · 自动重连中'];
 return`<header class="topbar glass"><span class="title-pill">${esc(title)}</span><span class="spacer"></span>
 <span class="pill"><span class="dot ${ws[0]}"></span>${ws[1]}</span>
 <button class="pill" id="pauseBtn">${S.paused?'继续刷新':'暂停刷新'}</button>
 <button class="pill" id="settingsBtn">主题设置</button>
 <a class="pill" href="/admin#/admin">管理后台</a>
 <button class="pill primary" id="refreshBtn">立即刷新</button></header>`}
function footer(){const v=S.config&&S.config.version?esc(S.config.version):'';
 return`<footer class="foot"><span>Powered by <a href="https://github.com/huilang-me/CF-Server-Monitor/" target="_blank" rel="noopener" title="${v}">CF-Server-Monitor</a></span>
 <span>Theme · <a href="https://github.com/gg949/CFSM-Lumen" target="_blank" rel="noopener">CFSM-Lumen</a></span></footer>`}
function sampleSpeed(){const now=Date.now();const last=S.speedHist[S.speedHist.length-1];if(last&&now-last.t<1500)return;
 const down=S.stats&&S.stats.globalSpeedIn!=null?num(S.stats.globalSpeedIn):S.servers.reduce((a,x)=>a+num(x.net_in_speed),0);
 const up=S.stats&&S.stats.globalSpeedOut!=null?num(S.stats.globalSpeedOut):S.servers.reduce((a,x)=>a+num(x.net_out_speed),0);
 S.speedHist.push({t:now,v:down+up});if(S.speedHist.length>48)S.speedHist.shift()}
function sparkline(){const h=S.speedHist;if(h.length<2)return'<svg class="spark" viewBox="0 0 260 34" preserveAspectRatio="none"></svg>';
 const max=Math.max(...h.map(x=>x.v),1);const pts=h.map((x,i)=>`${(i/(h.length-1)*256+2).toFixed(1)},${(30-x.v/max*26).toFixed(1)}`).join(' ');
 return`<svg class="spark" viewBox="0 0 260 34" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${scheme().metric.trafficDown}" stroke-width="2" stroke-linejoin="round"/></svg>`}
function kpis(){const st=S.stats||{};const total=st.total??S.servers.length,onlineN=st.online??S.servers.filter(online).length;
 const warn=S.servers.filter(s=>statusOf(s)==='warn').length,off=total-onlineN;
 const down=st.globalSpeedIn??S.servers.reduce((a,s)=>a+num(s.net_in_speed),0),up=st.globalSpeedOut??S.servers.reduce((a,s)=>a+num(s.net_out_speed),0);
 const proc=S.servers.reduce((a,s)=>a+num(s.processes),0),tcp=S.servers.reduce((a,s)=>a+num(s.tcp_conn),0),udp=S.servers.reduce((a,s)=>a+num(s.udp_conn),0);
 const a=assetTotals();const locked=!isAdmin()&&!S.settings.allowVisitorAsset;
 return`<section class="kpis">
 <div class="kpi glass"><div class="big">${onlineN}<small> / ${total}</small></div><div class="lab">在线服务器</div><div class="sub">${off?`<span class="bad-t">离线 ${off} 台</span>`:''}${warn?` <span class="warn-t">告警 ${warn}</span>`:(!off?'全部在线':'')}</div></div>
 <div class="kpi glass"><div class="big" style="color:${speedColor(down+up)}">↓ ${fmtRate(down)}</div><div class="lab">实时带宽</div><div class="sub">↑ ${fmtRate(up)} · 合计 ${fmtRate(down+up)}</div>${sparkline()}</div>
 <div class="kpi glass"><div class="big">${proc.toLocaleString()}<small> 进程</small></div><div class="lab">活跃进程 / 活跃连接</div><div class="sub">TCP ${tcp.toLocaleString()} · UDP ${udp.toLocaleString()} 条连接</div></div>
 ${locked?`<div class="kpi glass"><div class="big">🔒</div><div class="lab">资产概览</div><div class="sub">管理员已关闭访客查看</div></div>`
 :`<button class="kpi glass" id="assetCard"><div class="big">${money(a.remain)}<small> 剩余价值</small></div><div class="lab">资产概览 · ${S.servers.length} 台机器</div><div class="sub">月均成本 ${money(a.monthly)}${a.expiring?` · <span class="warn-t">30 天内到期 ${a.expiring} 台</span>`:''} · 查看详情 ›</div></button>`}
 </section>`}
function filtersHtml(list){const f=S.filter;
 const continents=['全部',...new Set(S.servers.map(s=>CONTINENT[regionOf(s)]||'其他'))];
 const countries=Object.entries(S.regionStats&&Object.keys(S.regionStats).length?S.regionStats:S.servers.reduce((a,s)=>{const r=regionOf(s);if(r)a[r]=(a[r]||0)+1;return a},{}));
 const allTags=[...new Set(S.servers.flatMap(tagsOf))];
 const tagCounts=allTags.map(t=>[t,S.servers.filter(s=>tagsOf(s).includes(t)).length]);
 return`<section class="filters glass">
 <div class="row"><div class="seg">${continents.map(c=>`<button data-cont="${c}" class="${f.continent===c?'on':''}">${c}</button>`).join('')}</div><span class="spacer"></span><span class="count">显示 ${list.length} / ${S.servers.length} 台</span></div>
 ${countries.length?`<div class="chips">${countries.map(([c,n])=>`<button class="chip ${f.country===c?'on':''}" data-country="${c}">${flagImg(c)}${c} <span class="n">${n}</span></button>`).join('')}</div>`:''}
 ${S.settings.tagDisplay==='all'&&allTags.length?`<div class="chips"><button class="chip ${!f.tag?'on':''}" data-ftag="">全部</button>${tagCounts.map(([t,n])=>`<button class="chip ${f.tag===t?'on':''}" data-ftag="${esc(t)}">${esc(t)} <span class="n">${n}</span></button>`).join('')}</div>`:''}
 <div class="row"><div class="seg">${[['all','全部'],['on','在线'],['warn','告警'],['off','离线']].map(([v,t])=>`<button data-status="${v}" class="${f.status===v?'on':''}">${t}</button>`).join('')}</div>
 <input class="search" id="search" placeholder="搜索名称 / 地区 / 标签" value="${esc(f.q)}">
 <button class="pill" id="sortBtn">${sortLabel()} <span style="opacity:.6">▾</span></button>
 <div class="seg"><button data-view="card" class="${S.settings.view==='card'?'on':''}">卡片</button><button data-view="compact" class="${S.settings.view==='compact'?'on':''}">紧凑列表</button></div></div>
 </section>`}
function renderHome(){const list=filtered();
 let body='';
 if(S.loading&&!S.servers.length)body='<div class="grid">'+'<div class="skel"></div>'.repeat(6)+'</div>';
 else if(S.error&&!S.servers.length)body=`<div class="state glass"><h2>加载失败</h2><p>${esc(errText(S.error))}</p><button class="pill primary" id="retryBtn">重试</button> <a class="pill" href="/admin#/admin">去管理后台</a></div>`;
 else if(!S.servers.length)body='<div class="state glass"><h2>暂无服务器</h2><p>后端返回空列表，请先到管理后台添加服务器。</p><a class="pill primary" href="/admin#/admin">管理后台</a></div>';
 else if(!list.length)body='<div class="state glass"><h2>没有符合筛选的机器</h2><p>换个筛选条件，或清除搜索。</p><button class="pill primary" id="clearFilter">清除筛选</button></div>';
 else body=S.settings.view==='compact'?`<div class="compact">${list.map(compactHtml).join('')}</div>`:`<div class="grid">${list.map(cardHtml).join('')}</div>`;
 $('#app').innerHTML=topbar()+kpis()+filtersHtml(list)+body+footer();bindHome()}
function bindHome(){bindTop();
 $$('[data-cont]').forEach(b=>b.onclick=()=>{S.filter.continent=b.dataset.cont;renderHome()});
 $$('[data-country]').forEach(b=>b.onclick=()=>{S.filter.country=S.filter.country===b.dataset.country?'':b.dataset.country;renderHome()});
 $$('[data-status]').forEach(b=>b.onclick=()=>{S.filter.status=b.dataset.status;renderHome()});
 $$('[data-ftag]').forEach(b=>b.onclick=()=>{S.filter.tag=b.dataset.ftag;renderHome()});
 $$('[data-tag]').forEach(b=>b.onclick=()=>{if(S.settings.tagDisplay!=='all'){S.settings.tagDisplay='all'}S.filter.tag=b.dataset.tag;renderHome()});
 $$('[data-view]').forEach(b=>b.onclick=()=>{S.settings.view=b.dataset.view;saveLocal();renderHome()});
 const q=$('#search');if(q)q.oninput=()=>{S.filter.q=q.value;const pos=q.selectionStart;renderHome();const nq=$('#search');nq.focus();nq.setSelectionRange(pos,pos)};
 const sb=$('#sortBtn');if(sb)sb.onclick=e=>openSortMenu(sb);
 const ac=$('#assetCard');if(ac)ac.onclick=()=>location.hash='#/assets';
 const cf=$('#clearFilter');if(cf)cf.onclick=()=>{S.filter={continent:'全部',country:'',status:'all',q:'',tag:'',sort:'default',sortDir:1};renderHome()};
 const rb=$('#retryBtn');if(rb)rb.onclick=()=>boot();
 bindLineButtons()}
function bindTop(){const p=$('#pauseBtn');if(p)p.onclick=()=>{S.paused=!S.paused;if(S.paused){closeWs();S.wsState='paused'}else{refreshData();connectWs()}render()};
 const r=$('#refreshBtn');if(r)r.onclick=()=>refreshData(true);
 const s=$('#settingsBtn');if(s)s.onclick=openSettings}
/* ---------- 菜单 ---------- */
function closeMenu(){$('#menuRoot').innerHTML='';document.removeEventListener('click',menuOutside)}
function menuOutside(e){if(!e.target.closest('.menu'))closeMenu()}
function openMenu(anchor,html){closeMenu();const m=document.createElement('div');m.className='menu glass';m.innerHTML=html;$('#menuRoot').appendChild(m);
 const r=anchor.getBoundingClientRect();m.style.left=clamp(r.left,8,innerWidth-m.offsetWidth-8)+'px';
 m.style.top=(r.bottom+6+m.offsetHeight>innerHeight?Math.max(8,r.top-m.offsetHeight-6):r.bottom+6)+'px';
 setTimeout(()=>document.addEventListener('click',menuOutside),0);
 m.addEventListener('keydown',e=>{if(e.key==='Escape'){closeMenu();anchor.focus()}});return m}
function openSortMenu(btn){const f=S.filter;
 const m=openMenu(btn,'<div class="mh">再次点击当前项切换方向</div>'+SORTS.map(([v,name])=>{
  const cur=f.sort===v;let arrow='';if(v!=='default'){const base=(v==='latency'||v==='expire')?'↑':'↓';arrow=' '+(cur&&f.sortDir<0?(base==='↓'?'↑':'↓'):base)}
  if(v==='default'&&cur&&f.sortDir<0)arrow=' ↓';
  return`<button class="mi" data-sort="${v}"><span class="ck">${cur?'✓':''}</span>${name}${arrow}</button>`}).join(''));
 $$('[data-sort]',m).forEach(b=>b.onclick=()=>{const v=b.dataset.sort;
  if(f.sort===v)f.sortDir*=-1;else{f.sort=v;f.sortDir=1}closeMenu();renderHome()})}
function bindLineButtons(){$$('[data-line-btn]').forEach(b=>b.onclick=e=>{e.preventDefault();const[id,idx]=b.dataset.lineBtn.split('|');openLineMenu(b,id,+idx)})}
function openLineMenu(btn,id,idx){const s=S.servers.find(x=>x.id===id)||S.detail;if(!s)return;
 const cur=chosenLines(s),avail=LINES.filter(l=>pingVal(s,l)!==undefined);
 const m=openMenu(btn,`<div class="mh">${S.settings.latencyMode==='triple'?'替换这一行线路':'切换显示线路'} · 当前 ${esc(lineName(s,cur[idx]))}</div>`+
  avail.map(l=>{const dup=S.settings.latencyMode==='triple'&&cur.includes(l)&&cur[idx]!==l;
   return`<div style="display:flex;align-items:center"><button class="mi" data-line="${l}" ${dup?'disabled':''} style="flex:1"><span class="ck">${cur[idx]===l?'✓':''}</span>${esc(lineName(s,l))}${dup?' <small>已在其他行</small>':''}<span style="margin-left:auto;color:${latColor(pingVal(s,l))}">${pingVal(s,l)==null?'超时':Math.round(pingVal(s,l))+' ms'}</span></button>${isAdmin()?`<button class="edit" data-rename="${l}" title="改名（管理员）">✎</button>`:''}</div>`}).join(''));
 $$('[data-line]',m).forEach(b=>b.onclick=()=>{const next=[...cur];next[idx]=b.dataset.line;
  S.settings.lineChoice[id]=next;saveLocal();closeMenu();render()});
 $$('[data-rename]',m).forEach(b=>b.onclick=()=>{const l=b.dataset.rename;
  m.innerHTML=`<div class="mh">为 ${esc(s.name)} 的线路改名（访客可见）</div><div class="rename"><input id="rn" value="${esc(lineName(s,l))}"><button class="pill primary" id="rnSave">保存</button></div>`;
  const inp=$('#rn',m);inp.focus();inp.select();
  $('#rnSave',m).onclick=async()=>{const v=inp.value.trim();if(!v)return;
   S.settings.lineNames[id]={...(S.settings.lineNames[id]||{}),[l]:v};closeMenu();render();
   await saveSettings(true)}})}
/* ---------- 资产详情 ---------- */
function renderAssets(){if(!isAdmin()&&!S.settings.allowVisitorAsset){$('#app').innerHTML=topbar()+'<div class="state glass"><h2>🔒 资产概览已锁定</h2><p>管理员已关闭访客查看资产。</p><a class="pill" href="#/">返回首页</a></div>'+footer();bindTop();return}
 const a=assetTotals();let list=[...a.list];
 list.sort((x,y)=>S.asset.sort==='expire'?((daysLeft(x)??1e9)-(daysLeft(y)??1e9)):(remainValueCNY(y)-remainValueCNY(x)));
 $('#app').innerHTML=topbar()+`<section class="glass" style="padding:18px;margin:14px 0"><div class="row"><a class="pill" href="#/">‹ 返回</a><h2 style="margin:0">资产概览</h2><span class="spacer"></span>
 <div class="seg">${['CNY','USD','EUR'].map(c=>`<button data-cur="${c}" class="${S.asset.cur===c?'on':''}">${c}</button>`).join('')}</div>
 <div class="seg"><button data-asort="expire" class="${S.asset.sort==='expire'?'on':''}">按到期</button><button data-asort="value" class="${S.asset.sort==='value'?'on':''}">按剩余价值</button></div>
 <button class="pill" id="maskBtn">${S.asset.mask?'显示金额':'防窥打码'}</button></div>
 <div class="kpis" style="margin-bottom:0">
 <div class="kpi glass"><div class="big">${money(a.remain)}</div><div class="lab">剩余总价值</div></div>
 <div class="kpi glass"><div class="big">${money(a.total)}</div><div class="lab">资产总值（周期价合计）</div></div>
 <div class="kpi glass"><div class="big">${money(a.monthly)}</div><div class="lab">月均成本</div></div>
 <div class="kpi glass"><div class="big">${a.list.length}<small> 台</small></div><div class="lab">计价机器</div><div class="sub">${a.expiring?`<span class="warn-t">30 天内到期 ${a.expiring} 台</span>`:'近期无到期'}</div></div></div>
 <p style="color:var(--mut);font-size:12px">剩余价值 = 周期价 × min(剩余天数, 周期天数) ÷ 周期天数（月付 30 天 / 年付 365 天）；汇率示例 CNY:USD:EUR = 1:0.14:0.13。</p></section>
 <div class="compact">${list.map(s=>{const d=daysLeft(s),rv=remainValueCNY(s),frac=toCNY(s)?rv/toCNY(s):0;
  return`<div class="asset-row glass"><div class="nm" style="font-weight:700;display:flex;gap:8px;align-items:center">${flagImg(regionOf(s))}<a href="#/server/${encodeURIComponent(s.id)}" style="color:inherit;text-decoration:none">${esc(s.name)}</a></div>
  <div>${esc(s.os||'—')}<br><small style="color:var(--mut)">${esc(priceText(s))}</small></div>
  <div>${s.expire_date?esc(s.expire_date):'无到期日'}<br><small class="${d!=null&&d<=30?'warn-t':''}">${d!=null?'剩 '+d+' 天':''}</small></div>
  <div><div class="tf-line"><span>剩余价值</span><b>${money(rv)}</b></div><div class="bar"><i style="width:${frac*100}%;background:${scheme().metric.cpu}"></i></div></div>
  <div>${tagChips(s,false)}</div></div>`}).join('')||'<div class="state glass">暂无计价机器</div>'}</div>`+footer();
 bindTop();$$('[data-cur]').forEach(b=>b.onclick=()=>{S.asset.cur=b.dataset.cur;renderAssets()});
 $$('[data-asort]').forEach(b=>b.onclick=()=>{S.asset.sort=b.dataset.asort;renderAssets()});
 $('#maskBtn').onclick=()=>{S.asset.mask=!S.asset.mask;renderAssets()}}
/* ---------- 详情 ---------- */
const RANGES=[['实时','0.167'],['10分钟','0.167'],['30分钟','0.5'],['1小时','1'],['6小时','6'],['12小时','12'],['1天','24'],['2天','48'],['4天','96'],['7天','168']];
function gpuText(s){try{const g=typeof s.gpu_info==='string'?JSON.parse(s.gpu_info):s.gpu_info;if(Array.isArray(g)&&g.length)return g.map(x=>x.name+(x.info!=null?' '+x.info+'%':'')).join('、')}catch(e){}return''}
async function loadDetail(id){S.loading=true;renderDetail();
 try{S.detail=await api('/api/server?id='+encodeURIComponent(id));S.error=null}
 catch(e){S.error=e;S.detail=null}
 S.loading=false;renderDetail();if(S.detail){loadHistory();connectWs()}}
async function loadHistory(){if(!S.detail)return;const hours=S.range;
 try{S.history=await api(`/api/history/all?id=${encodeURIComponent(S.detail.id)}&hours=${hours}`);if(!Array.isArray(S.history))S.history=[]}
 catch(e){S.history=[];toast(e.status===401?'匿名只能查看 24 小时内历史，登录后可看更长范围':errText(e),true)}
 renderDetail()}
function renderDetail(){const s=S.detail;
 if(S.loading&&!s){$('#app').innerHTML=topbar()+'<div class="skel" style="margin-top:14px"></div>'+footer();bindTop();return}
 if(!s){$('#app').innerHTML=topbar()+`<div class="state glass" style="margin-top:14px"><h2>详情加载失败</h2><p>${esc(S.error?errText(S.error):'')}</p><a class="pill" href="#/">返回首页</a></div>`+footer();bindTop();return}
 const m=scheme().metric,st=statusOf(s),d=daysLeft(s);
 const uptime=s.boot_time?fmtBytes((Date.now()-num(s.boot_time))/1000).replace(/ [A-Z]+$/,''):'';
 const upDays=s.boot_time?Math.floor((Date.now()-num(s.boot_time))/864e5):null;
 $('#app').innerHTML=topbar()+`
 <div class="row" style="margin-top:14px"><a class="pill" href="#/">‹ 返回</a>
 <span class="title-pill">${flagImg(regionOf(s))}&nbsp;${esc(s.name)}</span>
 <button class="pill" id="switchBtn">信息 ▾</button><span class="spacer"></span><span class="status ${st==='off'?'off':st==='warn'?'warn':''}">${st==='off'?'离线':st==='warn'?'告警':'在线'}</span></div>
 <section class="cols">
 <div class="col glass"><h3>系统</h3>
  <div class="kv"><span>CPU</span><b>${esc(s.cpu_info||'—')}${s.cpu_cores?' × '+s.cpu_cores:''}</b></div>
  <div class="kv"><span>架构</span><b>${esc(s.arch||'—')}</b></div>
  ${gpuText(s)?`<div class="kv"><span>GPU</span><b>${esc(gpuText(s))}</b></div>`:''}
  <div class="kv"><span>系统</span><b>${esc(s.os||'—')}</b></div>
  <div class="kv"><span>内核</span><b>${esc(s.kernel_version||'—')}</b></div>
  <div class="kv"><span>地区</span><b>${esc(regionOf(s)||'—')}</b></div>
  <div class="kv"><span>IP 可达</span><b>IPv4 ${s.ip_v4==='1'?'✓':'✗'} · IPv6 ${s.ip_v6==='1'?'✓':'✗'}</b></div>
  ${S.sys.show_price!==false&&priceText(s)?`<div class="kv"><span>价格</span><b>${esc(priceText(s))}</b></div>`:''}
  ${S.sys.show_expire!==false&&s.expire_date?`<div class="kv"><span>到期</span><b>${esc(s.expire_date)}${d!=null?' · 剩'+d+'天':''}</b></div>`:''}
 </div>
 <div class="col glass"><h3>资源</h3>
  ${metricBar('CPU',num(s.cpu),m.cpu,num(s.cpu).toFixed(1)+'%')}
  ${metricBar('内存',pct(num(s.ram_used),num(s.ram_total)),m.memory,fmtBytes(num(s.ram_used)*1048576)+' / '+fmtBytes(num(s.ram_total)*1048576))}
  ${num(s.swap_total)?metricBar('Swap',pct(num(s.swap_used),num(s.swap_total)),m.swap,fmtBytes(num(s.swap_used)*1048576)+' / '+fmtBytes(num(s.swap_total)*1048576)):''}
  ${metricBar('磁盘',pct(num(s.disk_used),num(s.disk_total)),m.disk,fmtBytes(num(s.disk_used)*1048576)+' / '+fmtBytes(num(s.disk_total)*1048576))}
  <div class="kv"><span>负载</span><b>${esc(s.load_avg||'—')}</b></div>
  <div class="kv"><span>进程 / 连接</span><b>${num(s.processes)} · TCP ${num(s.tcp_conn)} / UDP ${num(s.udp_conn)}</b></div>
  ${upDays!=null?`<div class="kv"><span>已运行</span><b>${upDays} 天</b></div>`:''}
 </div>
 <div class="col glass"><h3>网络</h3>
  <div class="kv"><span>实时速率</span><b><span style="color:${m.trafficDown}">↓ ${fmtRate(s.net_in_speed)}</span> <span style="color:${m.trafficUp}">↑ ${fmtRate(s.net_out_speed)}</span></b></div>
  <div class="kv"><span>累计流量</span><b>↓ ${fmtBytes(s.net_rx)} · ↑ ${fmtBytes(s.net_tx)}</b></div>
  <div class="kv"><span>最后更新</span><b>${s.last_updated?new Date(num(s.last_updated)).toLocaleString():'—'}</b></div>
  <div style="margin-top:10px">${trafficBlock(s)}</div>
  <div style="margin-top:10px">${latencyBlock(s)}</div>
 </div></section>
 <div class="row" style="justify-content:center"><div class="seg">
  <button data-tab="load" class="${S.detailTab==='load'?'on':''}">负载</button>
  <button data-tab="ping" class="${S.detailTab==='ping'?'on':''}">Ping</button></div>
  <div class="seg">${RANGES.map(([t,h],i)=>`<button data-range="${h}" data-ri="${i}" class="${S.range===h&&(S.rangeIdx??4)===i?'on':''}">${t}</button>`).join('')}</div></div>
 <div id="detailBody">${S.detailTab==='load'?loadChartsHtml(s):pingChartHtml(s)}</div>`+footer();
 bindTop();bindLineButtons();
 $$('[data-tab]').forEach(b=>b.onclick=()=>{S.detailTab=b.dataset.tab;renderDetail()});
 $$('[data-range]').forEach(b=>b.onclick=()=>{S.range=b.dataset.range;S.rangeIdx=+b.dataset.ri;loadHistory()});
 const sw=$('#switchBtn');if(sw)sw.onclick=()=>{const mnu=openMenu(sw,S.servers.map(x=>`<button class="mi" data-sw="${x.id}"><span class="ck">${x.id===s.id?'✓':''}</span>${flagImg(regionOf(x))} ${esc(x.name)}</button>`).join('')||'<div class="mh">无其他机器</div>');
  $$('[data-sw]',mnu).forEach(b=>b.onclick=()=>{closeMenu();location.hash='#/server/'+encodeURIComponent(b.dataset.sw)})};
 bindCharts()}
/* 图表：SVG 手绘，预计算坐标 + 二分查找 + rAF 节流 tooltip */
function series(key,fn){return S.history.map(r=>({t:num(r.timestamp),v:fn?fn(r):(r[key]==null?null:num(r[key]))})).filter(p=>p.t)}
const CH={l:46,r:10,t:10,b:24};
function linePath(pts,W,H,max,min=0){const ts=pts.map(p=>p.t),t0=Math.min(...ts),t1=Math.max(...ts)||t0+1;
 const X=t=>CH.l+(t-t0)/Math.max(1,t1-t0)*(W-CH.l-CH.r),Y=v=>H-CH.b-clamp((v-min)/Math.max(1e-9,max-min),0,1)*(H-CH.t-CH.b);
 const coords=pts.map(p=>({x:X(p.t),y:p.v==null?null:Y(p.v),...p}));
 let d='',area='',seg=[];
 const flush=()=>{if(seg.length>1)area+=`M${seg[0].x.toFixed(1)} ${H-CH.b}`+seg.map(c=>`L${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join('')+`L${seg[seg.length-1].x.toFixed(1)} ${H-CH.b}Z`;seg=[]};
 let started=false;
 for(const c of coords){if(c.y==null){if(!S.connect){started=false;flush()}continue}
  d+=(started?'L':'M')+c.x.toFixed(1)+' '+c.y.toFixed(1);started=true;seg.push(c)}
 flush();return{d,area,coords,t0,t1}}
function fmtVal(v,unit){if(unit==='%')return v.toFixed(1)+'%';if(unit==='B/s')return fmtRate(v);if(unit==='ms')return Math.round(v)+' ms';
 if(unit==='Mbps')return v.toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+' Mbps';return String(Math.round(v))}
function fmtAxis(v,unit,range){if(unit==='%')return(range<10?v.toFixed(1):Math.round(v))+'%';
 if(unit==='Mbps')return v.toFixed(v<10?2:1).replace(/0+$/,'').replace(/\.$/,'')+' Mbps';return fmtVal(v,unit)}
function fmtTick(t,spanH){const d=new Date(t),p=n=>String(n).padStart(2,'0');
 return spanH>48?`${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`:`${p(d.getHours())}:${p(d.getMinutes())}`}
function chartHtml(id,o){const W=o.w||520,H=o.h||150,lines=o.lines;
 const all=lines.flatMap(l=>l.pts.map(p=>p.v)).filter(v=>v!=null);
 let min=0,max=Math.max(...all,1)*1.15;
 if(o.unit==='ms'&&all.length){const lo=Math.min(...all),hi=Math.max(...all),pad=Math.max(5,(hi-lo)*.25);min=Math.max(0,lo-pad);max=hi+pad}
 if(o.unit==='%'&&all.length&&Math.max(...all)<60){const lo=Math.min(...all),hi=Math.max(...all),pad=Math.max(2,(hi-lo)*.3);min=Math.max(0,lo-pad);max=Math.min(100,hi+pad)}
 const paths=lines.map(l=>({...l,...linePath(l.pts,W,H,max,min)}));
 const t0=Math.min(...paths.map(p=>p.t0)),t1=Math.max(...paths.map(p=>p.t1)),spanH=(t1-t0)/36e5;
 const yTicks=[0,.25,.5,.75,1].map(f=>{const v=min+(max-min)*f,y=H-CH.b-f*(H-CH.t-CH.b);
  return`<line x1="${CH.l}" x2="${W-CH.r}" y1="${y}" y2="${y}" stroke="var(--track)"/><text x="${CH.l-5}" y="${y+3}" text-anchor="end" font-size="10" fill="var(--weak)">${fmtAxis(v,o.unit,max-min)}</text>`}).join('');
 const xTicks=[0,.2,.4,.6,.8,1].map(f=>{const x=CH.l+f*(W-CH.l-CH.r);
  return`<text x="${x}" y="${H-7}" text-anchor="${f===0?'start':f===1?'end':'middle'}" font-size="10" fill="var(--weak)">${fmtTick(t0+(t1-t0)*f,spanH)}</text>`}).join('');
 return`<div class="chart" data-chart="${id}"><div class="chart-head"><span class="chart-title">${o.icon?`<i class="cicon" style="color:${o.iconColor||'var(--accent)'}">${o.icon}</i>`:''}${o.title}</span>
 <span class="chart-cur"><b>${o.big||''}</b>${o.sub?`<small>${o.sub}</small>`:''}</span></div>
 <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" data-svg="${id}">${yTicks}${xTicks}
 ${paths.map(p=>p.area?`<path d="${p.area}" fill="${p.color}" fill-opacity=".16" stroke="none"/>`:'').join('')}
 ${paths.map(p=>`<path d="${p.d}" fill="none" stroke="${p.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
 <line class="cross" y1="${CH.t}" y2="${H-CH.b}" stroke="var(--mut)" stroke-dasharray="3 3" style="display:none"/>
 ${paths.map(p=>`<circle class="pt" r="3.5" fill="${p.color}" style="display:none"/>`).join('')}
 </svg><div class="tip" style="display:none"></div>
 <script type="application/json" data-chartdata="${id}">${JSON.stringify({unit:o.unit,w:W,h:H,lines:paths.map(p=>({name:p.name,color:p.color,coords:p.coords}))}).replace(/</g,'\\u003c')}<\/script></div>`}
function rangeLabel(){return RANGES[S.rangeIdx??4][0]}
function panelHead(title,extra){const n=S.history.length;
 const span=n>1?(num(S.history[n-1].timestamp)-num(S.history[0].timestamp))/36e5:0;
 const cover=span>=num(S.range)*.85?`覆盖完整 ${rangeLabel()}`:`覆盖 ${span<1?Math.round(span*60)+' 分钟':span.toFixed(1)+' 小时'}`;
 return`<div class="panel-head"><h3>${title}</h3><span class="spacer"></span>
 <span class="badge">${cover}</span><span class="badge">采样 ${n} 点</span>${extra}
 <button class="pill sm" id="histRefresh">↻ 刷新</button><span class="badge">${S.range} 小时</span></div>`}
function toggleHtml(key,label){return`<span class="tgl">${label}<button class="switch sm ${S[key]?'on':''}" data-toggle="${key}" role="switch" aria-checked="${!!S[key]}"><i></i></button><small>${S[key]?'开启':'关闭'}</small></span>`}
function loadChartsHtml(s){const m=scheme().metric;
 if(!S.history.length)return'<div class="state glass" style="margin-top:14px"><p>该时间范围内暂无历史数据。</p></div>';
 const hasDisk=S.history.some(r=>r.disk&&(r.disk.read_bps||r.disk.write_bps));
 const gb=v=>(num(v)/1024).toFixed(2)+' GB',rate1=b=>{b=num(b);return b>=1048576?(b/1048576).toFixed(2)+' MB/s':b>=1024?(b/1024).toFixed(1)+' KB/s':Math.round(b)+' B/s'},load1=num(String(s.load_avg||'').split(' ')[0]);
 const mbps=b=>(num(b)*8/1e6).toFixed(2)+' Mbps';
 const charts=[
  chartHtml('cpu',{icon:'◉',iconColor:m.cpu,title:'CPU',unit:'%',big:num(s.cpu).toFixed(2)+'%',sub:'使用率',lines:[{name:'CPU',color:m.cpu,pts:series('cpu')}]}),
  chartHtml('mem',{icon:'▦',iconColor:m.memory,title:'内存',unit:'%',big:gb(s.ram_used)+' / '+gb(s.ram_total),sub:num(s.swap_total)?`Swap ${num(s.swap_used)>=1024?gb(s.swap_used):Math.round(num(s.swap_used))+' MB'} / ${gb(s.swap_total)}`:'',lines:[{name:'内存',color:m.memory,pts:series(null,r=>pct(num(r.ram_used),num(r.ram_total||s.ram_total)))},{name:'Swap',color:m.swap,pts:series(null,r=>num(r.swap_total||s.swap_total)?pct(num(r.swap_used),num(r.swap_total||s.swap_total)):null)}]}),
  hasDisk?chartHtml('diskio',{icon:'◎',iconColor:m.disk,title:'磁盘 IO',unit:'B/s',big:`读 ${rate1(s.disk?s.disk.read_bps:0)} · 写 ${rate1(s.disk?s.disk.write_bps:0)}`,sub:`已用 ${gb(s.disk_used)} / ${gb(s.disk_total)}`,lines:[{name:'读',color:m.disk,pts:series(null,r=>r.disk?num(r.disk.read_bps):null)},{name:'写',color:m.load,pts:series(null,r=>r.disk?num(r.disk.write_bps):null)}]})
        :chartHtml('disk',{icon:'◎',iconColor:m.disk,title:'磁盘',unit:'%',big:pct(num(s.disk_used),num(s.disk_total)).toFixed(1)+'%',sub:`已用 ${gb(s.disk_used)} / ${gb(s.disk_total)}`,lines:[{name:'磁盘',color:m.disk,pts:series(null,r=>pct(num(r.disk_used),num(r.disk_total||s.disk_total)))}]}),
  chartHtml('net',{icon:'⌁',iconColor:m.trafficDown,title:'网络',unit:'Mbps',big:`${mbps(s.net_in_speed)} / ${mbps(s.net_out_speed)}`,sub:`↓ ${fmtBytes(s.net_rx)} ↑ ${fmtBytes(s.net_tx)}`,lines:[{name:'下行',color:m.trafficDown,pts:series(null,r=>num(r.net_in_speed)*8/1e6)},{name:'上行',color:m.trafficUp,pts:series(null,r=>num(r.net_out_speed)*8/1e6)}]}),
  chartHtml('conn',{icon:'⚭',iconColor:m.load,title:'连接数',unit:'',big:`TCP ${Math.round(num(s.tcp_conn))} / UDP ${Math.round(num(s.udp_conn))}`,sub:'连接',lines:[{name:'TCP',color:m.cpu,pts:series('tcp_conn')},{name:'UDP',color:m.memory,pts:series('udp_conn')}]}),
  chartHtml('proc',{icon:'✦',iconColor:m.load,title:'进程',unit:'',big:String(Math.round(num(s.processes))),sub:'负载 '+load1.toFixed(2),lines:[{name:'进程',color:m.load,pts:series('processes')}]})];
 return`<section class="chart-panel glass">${panelHead('负载图表',toggleHtml('connect','断点连线'))}<div class="charts">${charts.join('')}</div></section>`}
const PING_COLORS=['#3b82f6','#22c55e','#f59e0b','#ec4899','#8b5cf6','#14b8a6','#f97316','#64748b'];
function pingChartHtml(s){const avail=LINES.filter(l=>pingVal(s,l)!==undefined||S.history.some(r=>r['ping_'+l]!=null&&r['ping_'+l]!==false));
 const lines=avail.filter(l=>!S.pingHidden[l]).map(l=>{let pts=series(null,r=>{const v=r['ping_'+l];return v==null||v===false?null:num(v)});
  if(S.smooth)pts=pts.map((p,i,a)=>{const w=a.slice(Math.max(0,i-1),i+2).map(x=>x.v).filter(v=>v!=null);return{t:p.t,v:w.length?w.reduce((x,y)=>x+y,0)/w.length:null}});
  return{name:lineName(s,l),color:PING_COLORS[LINES.indexOf(l)],pts}});
 const legend=`<div class="legend">${avail.map(l=>{const ms=pingVal(s,l),loss=lossVal(s,l);
  return`<button class="lchip ${S.pingHidden[l]?'off':''}" data-pingline="${l}"><i style="background:${PING_COLORS[LINES.indexOf(l)]}"></i>${esc(lineName(s,l))} ${ms==null?'超时':Math.round(ms)+' ms'}${loss!=null?' · '+loss+'%':''}</button>`}).join('')}</div>`;
 if(!S.history.length||!lines.length)return`<section class="chart-panel glass">${panelHead('Ping 图表',toggleHtml('smooth','削峰平滑')+toggleHtml('connect','断点连线'))}${legend}<div class="state"><p>该时间范围内暂无 Ping 历史。</p></div></section>`;
 return`<section class="chart-panel glass">${panelHead('Ping 图表',toggleHtml('smooth','削峰平滑')+toggleHtml('connect','断点连线')+'<button class="pill sm" id="hideAll">隐藏全部</button>')}${legend}
 ${chartHtml('ping',{title:'Ping 延迟',unit:'ms',w:1040,h:230,lines})}</section>`}
function bindCharts(){$$('[data-toggle]').forEach(b=>b.onclick=()=>{S[b.dataset.toggle]=!S[b.dataset.toggle];renderDetail()});
 const hr=$('#histRefresh');if(hr)hr.onclick=loadHistory;
 const ha=$('#hideAll');if(ha)ha.onclick=()=>{LINES.forEach(l=>S.pingHidden[l]=true);renderDetail()};
 $$('[data-pingline]').forEach(b=>b.onclick=()=>{S.pingHidden[b.dataset.pingline]=!S.pingHidden[b.dataset.pingline];renderDetail()});
 $$('[data-chart]').forEach(box=>{const dataEl=box.querySelector('[data-chartdata]');if(!dataEl)return;
  const data=JSON.parse(dataEl.textContent),svg=box.querySelector('svg'),tip=box.querySelector('.tip'),cross=box.querySelector('.cross'),dots=box.querySelectorAll('.pt');
  let raf=0;svg.addEventListener('mousemove',e=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;
   const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*(data.w||520);
   const ref=data.lines[0];if(!ref||!ref.coords.length)return;
   let lo=0,hi=ref.coords.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(ref.coords[mid].x<x)lo=mid+1;else hi=mid}
   const idx=lo>0&&Math.abs(ref.coords[lo-1].x-x)<Math.abs(ref.coords[lo].x-x)?lo-1:lo;
   const cx=ref.coords[idx].x;cross.setAttribute('x1',cx);cross.setAttribute('x2',cx);cross.style.display='';
   const rows=data.lines.map((l,i)=>{const c=l.coords[idx];const dot=dots[i];
    if(c&&c.y!=null){dot.setAttribute('cx',c.x);dot.setAttribute('cy',c.y);dot.style.display=''}else dot.style.display='none';
    return c&&c.v!=null?{name:l.name,color:l.color,v:c.v}:null}).filter(Boolean).sort((a,b)=>b.v-a.v);
   tip.innerHTML=new Date(ref.coords[idx].t).toLocaleString()+'<br>'+rows.map(rw=>`<span style="color:${rw.color}">●</span> ${esc(rw.name)} ${fmtVal(rw.v,data.unit)}`).join('<br>');
   /* 浮层贴竖直十字线、纵向居中于绘图区（SAO 式），左右自动选不溢出的一边 */
   tip.style.display='block';
   const br=box.getBoundingClientRect(),gap=14,tw=tip.offsetWidth,th=tip.offsetHeight;
   const lineX=(r.left-br.left)+cx/(data.w||520)*r.width;
   const plotCY=(r.top-br.top)+((CH.t+(data.h||150)-CH.b)/2)/(data.h||150)*r.height;
   const fitsR=lineX+gap+tw<=br.width-4,fitsL=lineX-gap-tw>=4;
   const onRight=fitsR||(!fitsL&&br.width-lineX>=lineX);
   tip.classList.toggle('tip-r',onRight);tip.classList.toggle('tip-l',!onRight);
   tip.style.left=clamp(onRight?lineX+gap:lineX-gap-tw,4,Math.max(4,br.width-tw-4))+'px';
   tip.style.top=(th+8>=br.height?br.height/2:clamp(plotCY,th/2+4,br.height-th/2-4))+'px'})});
  svg.addEventListener('mouseleave',()=>{tip.style.display='none';cross.style.display='none';dots.forEach(d=>d.style.display='none')})})}
/* ---------- 设置 ---------- */
function saveLocal(){try{localStorage.setItem('cfsm_lumen_local',JSON.stringify({view:S.settings.view,lineChoice:S.settings.lineChoice,local:S.localSettings||null}))}catch(e){}}
async function saveSettings(silent){if(isAdmin()){try{const r=await api('/api/theme_options',{method:'POST',body:JSON.stringify({theme_options:S.settings})});
   S.serverSettings=clone(S.settings);if(!silent)toast('已保存到后端，对所有访客生效');return true}
  catch(e){toast(e.status===401?'保存失败（401）：请先到管理后台登录管理员账号':errText(e),true);return false}}
 S.localSettings=clone(S.settings);saveLocal();if(!silent)toast('已保存到本机（访客偏好）');return true}
function segHtml(name,opts,val){return`<div class="seg">${opts.map(([v,t])=>`<button data-set="${name}" data-val="${v}" class="${val===v?'on':''}">${t}</button>`).join('')}</div>`}
function switchHtml(name,val){return`<button class="switch ${val?'on':''}" data-switch="${name}" role="switch" aria-checked="${!!val}"><i></i></button>`}
function pickHtml(path,label,val){return`<div class="pick"><span>${label}</span><span class="sw" style="background:${val}"><input type="color" data-pick="${path}" value="${val}"></span><input class="hex" data-hex="${path}" value="${val}"></div>`}
function rangeText(name,v){if(name==='bgBlur')return v+'px';if(name.startsWith('textTone'))return v>0?'+'+v+' 更浅':v<0?v+' 更深':'0';
 return v+'%'}
function rangeHtml(name,label,min,max,val){return`<div class="set-row"><div>${label}</div><span class="range-wrap"><input type="range" min="${min}" max="${max}" value="${val}" data-range="${name}"><span class="range-val">${rangeText(name,val)}</span></span></div>`}
function openSettings(){const snapshot=clone(S.settings);let draft=S.settings;
 const draw=()=>{const sc=draft.colorScheme==='custom'&&draft.customScheme?draft.customScheme:PRESETS[draft.colorScheme]||PRESETS.classic;
 $('#drawerRoot').innerHTML=`<div class="scrim" id="scrim"></div><aside class="drawer" role="dialog" aria-label="主题设置">
 <div class="row"><h2>主题设置</h2><span class="spacer"></span><button class="pill" id="drawerClose">关闭</button></div>
 <p style="color:var(--mut);font-size:13px">${isAdmin()?'管理员：保存后对所有访客生效。':'访客：只保存在这台设备的浏览器里。'}</p>
 <h3>外观</h3>
 <div class="set-row"><div>材质<div class="d">轻透 / 标准 / 深邃（深色）毛玻璃</div></div>${segHtml('material',[['light','轻透'],['standard','标准'],['deep','深邃']],draft.material)}</div>
 <div class="set-row"><div>明暗<div class="d">自动跟随后台 / 系统</div></div>${segHtml('appearance',[['auto','自动'],['light','浅色'],['dark','深色']],draft.appearance)}</div>
 <h3>配色方案</h3><div class="schemes">
 ${Object.entries(PRESETS).map(([id,p])=>`<button class="scheme ${draft.colorScheme===id?'on':''}" data-scheme="${id}"><b>${p.name}</b><span class="spec">${['start','mid','high','end'].map(k=>`<i style="background:${p.spectrum[k]}"></i>`).join('')}</span><span class="dots">${Object.values(p.latency).map(c=>`<i style="background:${c}"></i>`).join('')}</span></button>`).join('')}
 <button class="scheme ${draft.colorScheme==='custom'?'on':''}" data-scheme="custom"><b>自定义</b><span class="spec">${['start','mid','high','end'].map(k=>`<i style="background:${sc.spectrum[k]}"></i>`).join('')}</span><span class="dots">${Object.values(sc.latency).map(c=>`<i style="background:${c}"></i>`).join('')}</span></button></div>
 ${draft.colorScheme==='custom'?`<div id="customEdit">
  <div class="set-row"><div>底稿模板</div>${segHtml('customBase',Object.entries(PRESETS).map(([id,p])=>[id,p.name.replace(' 初号机','')]),draft.customBase)}</div>
  <h3>指标色</h3>${[['cpu','CPU'],['memory','内存'],['disk','磁盘'],['load','负载'],['swap','Swap']].map(([k,t])=>pickHtml('metric.'+k,t,sc.metric[k])).join('')}
  <h3>延迟五档</h3>${[['excellent','≤60ms'],['good','≤100ms'],['moderate','≤160ms'],['elevated','≤200ms'],['critical','>200ms']].map(([k,t])=>pickHtml('latency.'+k,t,sc.latency[k])).join('')}
  <h3>流量光谱 / 丢包</h3>${[['start','光谱起始'],['mid','光谱中段'],['high','光谱高段'],['end','光谱末端']].map(([k,t])=>pickHtml('spectrum.'+k,t,sc.spectrum[k])).join('')}
  ${pickHtml('loss.loss','丢包色',sc.loss.loss)}
  <button class="pill" id="customReset">恢复底稿原值</button></div>`:''}
 <h3>自定义背景</h3>
 <p class="set-note">选一套流体配色、自己调颜色，或换成自己的图片。调整即时预览，点保存后生效。</p>
 <div class="set-row"><div>背景模式</div>${segHtml('bgMode',[['preset','预设流体'],['color','自定义颜色'],['image','图片']],draft.bgMode)}</div>
 ${draft.bgMode!=='image'?`<div class="bg-swatches">${Object.entries(BG_PRESETS).map(([k,p])=>`<button class="bg-sw ${draft.bgMode==='preset'&&bgPresetOf(draft)===p?'on':''}" data-bgpreset="${k}"><i style="background:linear-gradient(135deg,${p.cols.join(',')})"></i><span>${p.name}</span></button>`).join('')}<button class="bg-sw ${draft.bgMode==='color'?'on':''}" data-bgpreset="__custom"><i style="background:linear-gradient(135deg,${draft.bgColor1},${draft.bgColor2})"></i><span>自定义颜色</span></button></div><div class="bg-preview" style="background:linear-gradient(120deg,${(draft.bgMode==='color'?[draft.bgColor1,draft.bgColor2]:bgPresetOf(draft).cols).join(',')})"><span>${draft.bgMode==='color'?'自定义颜色':'预设流体 · '+bgPresetOf(draft).name}</span></div>`:''}
 ${draft.bgMode==='color'?pickHtml('bgColor1','主色',draft.bgColor1)+pickHtml('bgColor2','辅色',draft.bgColor2)+`<div class="set-row"><div>纯色（只用主色）</div>${switchHtml('bgSolid',draft.bgSolid)}</div>`:''}
 ${draft.bgMode==='image'?`<input class="txt" id="bgUrl" placeholder="图片 URL（https://…）" value="${esc(draft.bgUrl.startsWith('data:')?'':draft.bgUrl)}">
  <div class="set-row"><div>本地上传<div class="d">转 dataURL 存入配置，注意体积，建议 &lt; 300KB</div></div><label class="pill">选择图片<input type="file" id="bgFile" accept="image/*" hidden></label></div>`:''}
 ${rangeHtml('bgBlur','背景模糊',0,30,draft.bgBlur)}
 ${rangeHtml('bgMask','遮罩浓度',0,60,draft.bgMask)}
 ${rangeHtml('bgSat','饱和度',40,180,draft.bgSat)}
 <div class="set-row"><div>模糊 / 遮罩 / 饱和度<div class="d">默认 ${DEFAULTS.bgBlur}px · ${DEFAULTS.bgMask}% · ${DEFAULTS.bgSat}%</div></div><button class="pill sm" id="bgFxReset">恢复默认</button></div>
 <h3>字体颜色</h3>
 <p class="set-note">换了背景图后文字看不清时在这里调。不改颜色就跟随明暗自动适配；三种文字各有明暗滑杆，可分别变深或变浅。</p>
 ${[['textInk','主文字色','textToneInk'],['textMut','次级文字色','textToneMut'],['textWeak','弱文字色','textToneWeak']].map(([k,t,tk])=>pickHtml(k,t+(/^#[0-9a-f]{6}$/i.test(draft[k]||'')?'':' · 自动'),textColor(draft,k))+rangeHtml(tk,t+'明暗',-50,50,draft[tk]||0)).join('')}
 <div class="set-row"><div>字体颜色<div class="d">恢复跟随明暗自动适配</div></div><button class="pill sm" id="textReset">恢复默认</button></div>
 <h3>显示</h3>
 <div class="set-row"><div>默认视图</div>${segHtml('view',[['card','卡片'],['compact','紧凑列表']],draft.view)}</div>
 <div class="set-row"><div>延迟显示</div>${segHtml('latencyMode',[['triple','三线路并列'],['single','单线路']],draft.latencyMode)}</div>
 <div class="set-row"><div>剩余流量<div class="d">关则显示已用流量</div></div>${switchHtml('showRemaining',draft.showRemaining)}</div>
 <div class="set-row"><div>价格 / 到期</div><span class="row">${switchHtml('showPrice',draft.showPrice)}${switchHtml('showExpire',draft.showExpire)}</span></div>
 <div class="set-row"><div>标签显示<div class="d">默认不显示</div></div>${segHtml('tagDisplay',[['off','不显示'],['card','仅卡片'],['all','全部显示']],draft.tagDisplay)}</div>
 ${isAdmin()?`<div class="set-row"><div>允许访客查看资产<div class="d">关则访客资产卡锁定（只是界面隐藏；真正保密请在后台关掉价格显示）</div></div>${switchHtml('allowVisitorAsset',draft.allowVisitorAsset)}</div>`:''}
 <div class="drawer-foot"><button class="pill" id="setDefault">恢复默认</button><span class="spacer"></span>
 <button class="pill" id="setCancel">取消</button><button class="pill primary" id="setSave">保存</button></div></aside>`;
 bind()};
 const applyDraft=()=>{S.settings=draft;applyAppearance();render()};
 const bind=()=>{const close=()=>{$('#drawerRoot').innerHTML=''};
  $('#scrim').onclick=$('#drawerClose').onclick=()=>{S.settings=snapshot;applyAppearance();render();close()};
  $$('[data-set]').forEach(b=>b.onclick=()=>{const k=b.dataset.set;draft[k]=b.dataset.val;
   if(k==='customBase')draft.customScheme=clone(PRESETS[draft.customBase]);applyDraft();draw()});
  $$('[data-bgpreset]').forEach(b=>b.onclick=()=>{if(b.dataset.bgpreset==='__custom')draft.bgMode='color';else{draft.bgMode='preset';draft.bgPreset=b.dataset.bgpreset}applyDraft();draw()});
  $$('[data-switch]').forEach(b=>b.onclick=()=>{draft[b.dataset.switch]=!draft[b.dataset.switch];applyDraft();draw()});
  $$('[data-scheme]').forEach(b=>b.onclick=()=>{const id=b.dataset.scheme;
   if(id==='custom'&&!draft.customScheme){draft.customBase=draft.colorScheme in PRESETS?draft.colorScheme:'classic';draft.customScheme=clone(PRESETS[draft.customBase])}
   draft.colorScheme=id;applyDraft();draw()});
  $$('[data-pick]').forEach(inp=>inp.oninput=()=>{setPath(draft,inp.dataset.pick,inp.value);applyDraft();
   const hex=inp.closest('.pick').querySelector('.hex');if(hex)hex.value=inp.value;inp.closest('.sw').style.background=inp.value});
  $$('[data-hex]').forEach(inp=>inp.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(inp.value)){setPath(draft,inp.dataset.hex,inp.value);applyDraft();draw()}});
  $$('[data-range]').forEach(inp=>inp.oninput=()=>{draft[inp.dataset.range]=+inp.value;
   const v=inp.closest('.range-wrap')&&inp.closest('.range-wrap').querySelector('.range-val');
   if(v)v.textContent=rangeText(inp.dataset.range,+inp.value);applyDraft()});
  const bfr=$('#bgFxReset');if(bfr)bfr.onclick=()=>{draft.bgBlur=DEFAULTS.bgBlur;draft.bgMask=DEFAULTS.bgMask;draft.bgSat=DEFAULTS.bgSat;applyDraft();draw()};
  const tr=$('#textReset');if(tr)tr.onclick=()=>{draft.textInk='';draft.textMut='';draft.textWeak='';draft.textTone=0;draft.textToneInk=0;draft.textToneMut=0;draft.textToneWeak=0;applyDraft();draw()};
  const bu=$('#bgUrl');if(bu)bu.onchange=()=>{draft.bgUrl=bu.value.trim();applyDraft()};
  const bf=$('#bgFile');if(bf)bf.onchange=()=>{const f=bf.files[0];if(!f)return;
   if(f.size>600*1024)toast('图片较大，存入 theme_options 可能超限，建议压缩到 300KB 内',true);
   const r=new FileReader();r.onload=()=>{draft.bgUrl=r.result;applyDraft();toast('背景图已载入预览')};r.readAsDataURL(f)};
  const cr=$('#customReset');if(cr)cr.onclick=()=>{draft.customScheme=clone(PRESETS[draft.customBase]);applyDraft();draw()};
  $('#setDefault').onclick=()=>{draft={...clone(DEFAULTS),lineNames:draft.lineNames,lineChoice:draft.lineChoice};applyDraft();draw()};
  $('#setCancel').onclick=()=>{S.settings=snapshot;applyAppearance();render();close()};
  $('#setSave').onclick=async()=>{S.settings=draft;if(await saveSettings())close()}};
 draw()}
function setPath(obj,path,val){if(!path.includes('.')){obj[path]=val;return}
 if(!obj.customScheme)obj.customScheme=clone(PRESETS[obj.customBase||'classic']);
 const[a,b]=path.split('.');obj.customScheme[a][b]=val}
/* ---------- 数据 / WS ---------- */
async function refreshData(manual){try{const d=await api('/api/servers');
  S.servers=d.servers||[];S.stats=d.stats;S.regionStats=d.regionStats||{};S.sys=d.sysConfig||{};
  S.lastData=Date.now();S.error=null;sampleSpeed();if(manual)toast('已刷新')}
 catch(e){S.error=e;if(manual)toast(errText(e),true)}
 S.loading=false;render()}
let ws=null,wsTimer=null,wsStoppedByTimeout=false,wsIntentional=false,wsBackoff=2000,wsWatchdog=null,wsRenderTimer=null;
function closeWs(){wsIntentional=true;if(ws){try{ws.close()}catch(e){}ws=null}clearTimeout(wsTimer);clearTimeout(wsWatchdog)}
function scheduleWsRender(){if(wsRenderTimer)return;wsRenderTimer=setTimeout(()=>{wsRenderTimer=null;if(!S.paused)render()},700)}
function armWatchdog(){clearTimeout(wsWatchdog);wsWatchdog=setTimeout(()=>{if(ws){wsIntentional=false;try{ws.close()}catch(e){}}},60000)}
function connectWs(){if(S.paused||wsStoppedByTimeout||document.hidden)return;closeWs();wsIntentional=false;
 const detail=S.route.page==='detail';
 const u=new URL(API.replace(/^http/,'ws')+'/api/ws');
 u.searchParams.set('subscribe',detail?S.route.id:'all');
 if(u.host!==location.host&&token())u.searchParams.set('token',token());
 if(S.wsState!=='on'){S.wsState='connecting';render()}
 try{ws=new WebSocket(u.toString())}catch(e){S.wsState='off';scheduleReconnect();return}
 ws.onopen=()=>{const wasOff=S.wsState!=='on';S.wsState='on';wsBackoff=2000;armWatchdog();
  if(!detail)ws.send(JSON.stringify({type:'subscribe',scope:'all',ids:S.servers.slice(0,500).map(x=>x.id)}));
  const mins=S.config&&num(S.config.frontend_ws_timeout_minutes);
  if(mins>0)wsTimer=setTimeout(()=>{wsStoppedByTimeout=true;closeWs();S.wsState='off';render();
   if(confirm(`实时连接已达到后台设置的 ${mins} 分钟上限，是否继续连接？`)){wsStoppedByTimeout=false;refreshData();connectWs()}},mins*60000);
  if(wasOff)refreshData();else render()};
 ws.onmessage=e=>{armWatchdog();let msg;try{msg=JSON.parse(e.data)}catch(err){return}
  if(msg.type==='ping'){ws.send(JSON.stringify({type:'pong',ts:Date.now()}));return}
  if(msg.type!=='batchUpdate')return;
  for(const u2 of msg.updates||[]){for(const smp of u2.samples||[]){const data=smp.data||smp.payload||smp.metrics||{};
   const target=S.servers.find(x=>x.id===u2.serverId);if(target)Object.assign(target,data,{last_updated:smp.ts||Date.now()});
   if(S.detail&&S.detail.id===u2.serverId)Object.assign(S.detail,data,{last_updated:smp.ts||Date.now()})}}
  S.lastData=Date.now();sampleSpeed();scheduleWsRender()};
 ws.onclose=()=>{clearTimeout(wsWatchdog);if(wsIntentional||S.paused||document.hidden||wsStoppedByTimeout)return;
  S.wsState='off';render();scheduleReconnect()};
 ws.onerror=()=>{try{ws.close()}catch(e){}}}
function scheduleReconnect(){if(S.paused||document.hidden||wsStoppedByTimeout)return;
 const wait=wsBackoff;wsBackoff=Math.min(wsBackoff*2,30000);
 setTimeout(()=>{if(!S.paused&&!document.hidden&&!wsStoppedByTimeout&&S.wsState!=='on')connectWs()},wait)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)closeWs();
 else if(!S.paused&&!wsStoppedByTimeout){refreshData();connectWs()}});
function render(){applyAppearance();
 if(S.route.page==='detail')renderDetail();else if(S.route.page==='assets')renderAssets();else renderHome()}
function parseRoute(){const h=location.hash||'#/';
 const m=h.match(/^#\/server\/(.+)$/);
 if(m)return{page:'detail',id:decodeURIComponent(m[1])};
 if(h.startsWith('#/assets'))return{page:'assets'};return{page:'home'}}
window.addEventListener('hashchange',()=>{const prev=S.route;S.route=parseRoute();closeMenu();
 if(S.route.page==='detail'&&prev.id!==S.route.id){S.detail=null;S.history=[];loadDetail(S.route.id)}
 else{render();if(S.route.page!=='detail')connectWs()}});
async function boot(){S.loading=true;render();
 try{S.config=await api('/api/config')}catch(e){S.error=e;S.loading=false;render();return}
 if(S.config.turnstile_enabled&&!tsVerified){await loadTurnstile();
  try{S.config=await api('/api/config')}catch(e){}}
 const remote=S.config.theme_options&&typeof S.config.theme_options==='object'?S.config.theme_options:{};
 S.serverSettings=clone(remote);
 let local=null;try{local=JSON.parse(localStorage.getItem('cfsm_lumen_local')||'null')}catch(e){}
 S.settings={...clone(DEFAULTS),...remote};
 if(!isAdmin()&&local&&local.local)S.settings={...S.settings,...local.local};
 if(local){if(local.view)S.settings.view=local.view;if(local.lineChoice)S.settings.lineChoice=local.lineChoice}
 if(S.settings.tagDisplay==='off')S.filter.tag='';
 applyAppearance();
 await refreshData();
 S.route=parseRoute();
 if(S.route.page==='detail')loadDetail(S.route.id);else{render();connectWs()}}
boot();
