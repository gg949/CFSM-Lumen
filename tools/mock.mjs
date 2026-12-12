const pingWindow=o=>Array.from({length:20},(_,k)=>({ts:Math.floor(Date.now()/1000)-(19-k)*360,ct:(o.ping_ct??30)+k,cu:(o.ping_cu??40)+k,cm:(o.ping_cm??50)+k,bd:(o.ping_bd??60)+k}));
const lossWindow=o=>Array.from({length:20},(_,k)=>({ts:Math.floor(Date.now()/1000)-(19-k)*360,ct:0,cu:0,cm:k===19?2.5:0,bd:0}));
// 本地 mock API：按 theme-develop.md 字段造 12 台示例数据，静态托管 dist/
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=new URL('../dist/',import.meta.url).pathname;
const now=Date.now();
const base=(i,o)=>({id:'srv-'+i,name:'Node-'+i,server_group:'',tags:'',price:'30',billing_cycle:'month',auto_renewal:'0',currency:'¥',
 expire_date:'2027-03-31',traffic_limit:'1000',traffic_calc_type:'total',reset_day:1,report_interval:60,wss_report_interval:2,is_hidden:'0',sort_order:i,
 cpu:20+i*4,load_avg:'0.40 0.30 0.20',net_in_speed:4e6,net_out_speed:1e6,net_rx:5e11,net_tx:4e11,net_rx_monthly:4.12e11,net_tx_monthly:2e11,
 processes:180, tcp_conn:120,udp_conn:8,ping_ct:18+i*6,ping_cu:24+i*7,ping_cm:31+i*9,ping_bd:42+i*5,
 ping_node_1:55+i*8,ping_node_2:70+i*5,ping_node_3:120+i*6,ping_node_4:180+i*7,
 loss_ct:0,loss_cu:0,loss_cm:i%4===0?2.5:0,loss_bd:0,loss_node_1:0,loss_node_2:0,loss_node_3:0,loss_node_4:0,
 ram_total:8192,ram_used:3700,swap_total:2048,swap_used:100,disk_total:102400,disk_used:38000,
 disk:{read_bps:4096,write_bps:2048,read_iops:12,write_iops:8,await_ms:1.5,util:3.2},
 cpu_cores:4,cpu_info:'AMD EPYC 7K62',gpu_info:'[]',arch:'x86_64',os:'Debian 13',kernel_version:'6.12.0',region:'HK',
 ip_v4:'1',ip_v6:'1',boot_time:String(now-40*864e5),last_updated:now,timestamp:now,is_online:true,
 ping:pingWindow(o),loss:lossWindow(o),...o});
const servers=[
 base(1,{name:'HK-01 香港入口',tags:'主力,NAT切片'}),
 base(2,{traffic_limit:'50',net_rx_monthly:2e9,net_tx_monthly:8e8,name:'JP-01 东京节点',region:'JP',os:'Ubuntu 24.04',price:'150',billing_cycle:'year',expire_date:'2027-01-15',tags:'落地'}),
 base(3,{name:'US-SJC-01 圣何塞',region:'US',cpu:87,ram_used:7200,tags:'NAT切片,到期提醒',expire_date:'2027-01-02'}),
 base(4,{name:'US-NY-01 纽约',region:'US',is_online:false,last_updated:now-3600e3,ping_ct:null,ping_cu:null,ping_cm:null,ping_bd:null,ping_node_1:null,loss_ct:100,loss_cu:100,loss_cm:100,loss_bd:100}),
 base(5,{name:'SG-01 新加坡',region:'SG',price:'0',expire_date:'',traffic_limit:'',tags:'免费'}),
 base(6,{name:'TW-01 台北',region:'TW',tags:'家宽'}),
 base(7,{name:'MO-01 澳门',region:'MO',tags:'家宽'}),
 base(8,{name:'DE-01 法兰克福',region:'DE',os:'Debian 12',price:'4.5',currency:'€',tags:'落地'}),
 base(9,{traffic_limit:'2048',traffic_calc_type:'dl',name:'GB-01 伦敦',region:'GB',price:'3.9',currency:'$'}),
 base(10,{traffic_limit:'256',traffic_calc_type:'max',name:'AU-01 悉尼',region:'AU',ping_ct:168,ping_cu:185,ping_cm:210,tags:'测试'}),
 base(11,{name:'US-LAX-01 洛杉矶',region:'US',tags:'NAT切片',traffic_limit:'500',net_rx_monthly:4.6e11,net_tx_monthly:1e10}),
 base(12,{name:'HK-02 香港家宽',region:'HK',tags:'自用',disk:undefined})];
const config={version:'2.7.12 Beta',is_public:true,authorization:false,turnstile_enabled:false,turnstile_login_enabled:false,
 turnstile_site_key:'',custom_ct_name:'电信',custom_cu_name:'联通',custom_cm_name:'移动',custom_bd_name:'BGP',node_1_name:'香港节点',node_2_name:'日本节点',node_3_name:'美西节点',node_4_name:'沪移V6',
 site_title:'Panst 的服务器探针',preferred_theme:'auto',default_language:'zh',theme_options:{},
 verified:false,turnstile_verified:null,frontend_ws_timeout_minutes:0,long_history_points:120,latency_window:{points:20,hours:2}};
const json=(res,o,code=200)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
http.createServer((req,res)=>{const u=new URL(req.url,'http://x');
 if(u.pathname==='/api/config')return json(res,config);
 if(u.pathname==='/api/servers'){const on=servers.filter(s=>s.is_online);
  return json(res,{servers,stats:{total:servers.length,online:on.length,offline:servers.length-on.length,
   globalSpeedIn:on.reduce((a,s)=>a+s.net_in_speed,0),globalSpeedOut:on.reduce((a,s)=>a+s.net_out_speed,0),globalNetTx:0,globalNetRx:0},
   regionStats:servers.reduce((a,s)=>{a[s.region]=(a[s.region]||0)+1;return a},{}),
   sysConfig:{show_price:true,show_expire:true,show_tf:true,show_three_net_details:true,custom_ct_name:'电信',custom_cu_name:'联通',custom_cm_name:'移动',custom_bd_name:'BGP',node_1_name:'香港节点',node_2_name:'日本节点',node_3_name:'美西节点',node_4_name:'沪移V6'}})}
 if(u.pathname==='/api/server'){const s=servers.find(x=>x.id===u.searchParams.get('id'));
  return s?json(res,{...s,sysConfig:{long_history_points:120}}):json(res,{error:'Server not found'},404)}
 if(u.pathname==='/api/history/all'){const hours=parseFloat(u.searchParams.get('hours')||'24');
  const s=servers.find(x=>x.id===u.searchParams.get('id'));if(!s)return json(res,{error:'Server not found'},404);
  const rows=[];for(let i=119;i>=0;i--){const t=now-i*(hours*3600e3/120);const w=Math.sin(i/9)*.3+1;
   rows.push({timestamp:t,cpu:clamp(s.cpu*w),ram_total:s.ram_total,ram_used:s.ram_used*w,swap_total:s.swap_total,swap_used:s.swap_used,
    disk_total:s.disk_total,disk_used:s.disk_used,net_in_speed:s.net_in_speed*w,net_out_speed:s.net_out_speed*w,
    processes:s.processes,tcp_conn:s.tcp_conn,udp_conn:s.udp_conn,load_avg:s.load_avg,
    ping_ct:s.ping_ct==null?null:s.ping_ct*w,ping_cu:s.ping_cu==null?null:s.ping_cu*w,ping_cm:s.ping_cm==null?null:s.ping_cm*w,
    ping_bd:s.ping_bd==null?null:s.ping_bd*w,ping_node_1:s.ping_node_1*w,ping_node_2:s.ping_node_2*w,ping_node_3:s.ping_node_3*w,ping_node_4:1,
    ...(s.disk?{disk:s.disk}:{})})}
  return json(res,rows)}
 if(u.pathname==='/api/theme_options'&&req.method==='POST'){
  if(!req.headers.authorization)return json(res,{error:'unauthorized'},401);
  let body='';req.on('data',c=>body+=c);req.on('end',()=>{const o=JSON.parse(body||'{}');
   if(!o.theme_options||typeof o.theme_options!=='object'||Array.isArray(o.theme_options))return json(res,{error:'invalidThemeOptionsFormat'},400);
   config.theme_options=o.theme_options;json(res,{success:true,theme_options:o.theme_options,message:'updateSuccess'})});return}
 if(u.pathname.startsWith('/flags/')){res.writeHead(200,{'Content-Type':'image/svg+xml'});return res.end('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="14"><rect width="20" height="14" fill="#88a"/></svg>')}
 const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
 if(fs.existsSync(file)&&fs.statSync(file).isFile()){const type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
  res.writeHead(200,{'Content-Type':type});return res.end(fs.readFileSync(file))}
 res.writeHead(404);res.end('not found')}).listen(process.env.PORT||8791,()=>console.log('mock http://localhost:'+(process.env.PORT||8791)));
function clamp(v){return Math.max(0,Math.min(100,v))}
