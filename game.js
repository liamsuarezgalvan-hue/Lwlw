(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d');
const W=960,H=540, GRAVITY=.58, SPEED=3.15, JUMP=-11.6;
const platforms=[
 {x:0,y:470,w:150,h:70},{x:205,y:410,w:110,h:17},{x:365,y:350,w:105,h:17},
 {x:525,y:405,w:100,h:17},{x:680,y:330,w:105,h:17},{x:835,y:420,w:125,h:70}
];
const spikes=[{x:325,y:450,w:25},{x:485,y:450,w:25},{x:645,y:450,w:25},{x:805,y:450,w:25}];
const colors=['#5eead4','#f9a8d4','#93c5fd','#fde047','#c4b5fd','#fdba74'];
const INPUT_INTERVAL=100, STATE_INTERVAL=180; // 10 inputs/s, ~5.5 snapshots/s
let peer=null, host=false, solo=false, hostConn=null, connections=[];
let players={}, myId='', winner='', running=false, frame=0, lastInput=0,lastState=0;
let controls={left:false,right:false,jump:false};
function status(s){$('status').textContent=s}
function makePlayer(id,index){return{id,x:35+index*30,y:420,vx:0,vy:0,w:26,h:36,onGround:false,alive:true,finished:false,color:colors[index%colors.length],name:index===0?'Anfitrión':'Jugador '+(index+1),input:{left:false,right:false,jump:false},jumpLock:false}}
function showGame(){ $('modePanel').hidden=true;$('lobby').hidden=true;$('gamePanel').hidden=false;running=true;updateHud();draw();requestAnimationFrame(loop)}
function updateHud(){$('count').textContent='Jugadores: '+Object.keys(players).length}
function send(c,data){try{if(c&&c.open)c.send(data)}catch(_){}}
function broadcast(data){connections.forEach(c=>send(c,data))}
function announceDeath(p){p.alive=false;p.input={left:false,right:false,jump:false};}
function createRoom(){
 if(!window.Peer){status('No se pudo cargar PeerJS. Revisa Internet.');return}
 $('createBtn').disabled=true;status('Creando código…');
 const id='lava'+Math.random().toString(36).slice(2,8);
 peer=new Peer(id);
 peer.on('open',openedId=>{
  myId=openedId;host=true;solo=false;players={[myId]:makePlayer(myId,0)};
  $('roomInfo').hidden=false;$('roomCode').textContent=openedId.toUpperCase();
  status('Partida creada. Comparte el código.');$('role').textContent='Anfitrión';showGame();
 });
 peer.on('connection',conn=>{
  connections.push(conn);
  conn.on('open',()=>{
   players[conn.peer]=makePlayer(conn.peer,Object.keys(players).length);
   send(conn,{type:'welcome',id:conn.peer,players});
   broadcast({type:'players',players});updateHud();
  });
  conn.on('data',d=>{
   if(!d||!players[conn.peer])return;
   if(d.type==='input')players[conn.peer].input=d.input;
   if(d.type==='respawn'){respawnPlayer(conn.peer);broadcast({type:'state',players,winner});}
  });
  conn.on('close',()=>{connections=connections.filter(c=>c!==conn);delete players[conn.peer];broadcast({type:'players',players});updateHud()});
 });
 peer.on('error',e=>{status('No se pudo crear la partida: '+e.type+'. Inténtalo otra vez.');$('createBtn').disabled=false});
}
function joinRoom(){
 const code=$('joinCode').value.trim().toLowerCase();if(!code){status('Escribe el código de la partida.');return}
 if(!window.Peer){status('No se pudo cargar PeerJS. Revisa Internet.');return}
 $('joinBtn').disabled=true;status('Conectando…');peer=new Peer();
 peer.on('open',id=>{
  myId=id;host=false;hostConn=peer.connect(code,{reliable:true});
  hostConn.on('open',()=>status('Conectado con el anfitrión.'));
  hostConn.on('data',d=>{
   if(d.type==='welcome'){players=d.players;myId=d.id;$('role').textContent='Jugador conectado';showGame()}
   if(d.type==='state'||d.type==='players'){players=d.players;winner=d.winner||'';updateHud();syncNotice();draw()}
  });
  hostConn.on('close',()=>{alert('El anfitrión se desconectó.');leave()});
 });
 peer.on('error',e=>{status('Error de conexión: '+e.type+'. Comprueba el código.');$('joinBtn').disabled=false});
}
function syncNotice(){const me=players[myId];if(me&&!me.alive){$('notice').hidden=false;$('notice').innerHTML='💥 ¡HAS MUERTO!<br><small>La lava o una trampa te atrapó.</small><br><button id="respawn">Volver al principio</button>';$('respawn').onclick=respawn} else if(me&&me.finished){$('notice').hidden=false;$('notice').textContent='🏆 ¡LLEGASTE A LA META!'}else $('notice').hidden=true}
function respawnPlayer(id){const old=players[id];if(!old)return;const fresh=makePlayer(id,Math.max(0,Object.keys(players).indexOf(id)));fresh.name=old.name;players[id]=fresh;winner='';syncNotice()}
function respawn(){if(host){respawnPlayer(myId);broadcast({type:'state',players,winner})}else send(hostConn,{type:'respawn'})}
function move(p){
 if(!p.alive||p.finished)return;
 const i=p.input||{};p.vx=(i.left?-SPEED:0)+(i.right?SPEED:0);
 if(i.jump&&p.onGround&&!p.jumpLock){p.vy=JUMP;p.onGround=false;p.jumpLock=true}
 if(!i.jump)p.jumpLock=false;
 p.x=Math.max(0,Math.min(W-p.w,p.x+p.vx));p.vy+=GRAVITY;p.y+=p.vy;p.onGround=false;
 for(const q of platforms)if(p.vy>=0&&p.x+p.w>q.x&&p.x<q.x+q.w&&p.y+p.h>=q.y&&p.y+p.h-p.vy<=q.y){p.y=q.y-p.h;p.vy=0;p.onGround=true}
 for(const s of spikes)if(p.x+p.w>s.x&&p.x<s.x+s.w&&p.y+p.h>s.y&&p.y<s.y+15)announceDeath(p);
 if(p.y>H+10)announceDeath(p);
 if(p.x+p.w>=925&&p.y+p.h>365&&p.y<FLOOR){p.finished=true;winner=p.name+' llegó a la meta'}
}
function draw(){
 ctx.clearRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#17274b');sky.addColorStop(1,'#49233c');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#292039';ctx.beginPath();ctx.moveTo(0,350);ctx.lineTo(160,190);ctx.lineTo(300,350);ctx.lineTo(470,210);ctx.lineTo(650,355);ctx.lineTo(790,190);ctx.lineTo(960,350);ctx.lineTo(960,540);ctx.lineTo(0,540);ctx.fill();
 ctx.fillStyle='#ef4326';ctx.fillRect(0,480,W,60);ctx.fillStyle='#ffad28';for(let x=0;x<W;x+=50){const y=486+Math.sin(Date.now()/240+x)*4;ctx.beginPath();ctx.ellipse(x+18,y,18,5,0,0,Math.PI*2);ctx.fill()}
 platforms.forEach(q=>{ctx.fillStyle='#62536d';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#b0f36b';ctx.fillRect(q.x,q.y,q.w,5)});
 spikes.forEach(s=>{ctx.fillStyle='#ffcf4a';ctx.beginPath();ctx.moveTo(s.x,s.y+18);ctx.lineTo(s.x+s.w/2,s.y-5);ctx.lineTo(s.x+s.w,s.y+18);ctx.fill()});
 ctx.fillStyle='#eee';ctx.fillRect(930,330,5,140);ctx.fillStyle='#ffe15a';ctx.beginPath();ctx.moveTo(935,332);ctx.lineTo(990,350);ctx.lineTo(935,370);ctx.fill();
 Object.values(players).forEach(p=>{if(!p.alive)return;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#172033';ctx.fillRect(p.x+5,p.y+8,4,4);ctx.fillRect(p.x+17,p.y+8,4,4);ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText(p.name,p.x+p.w/2,p.y-8)});
 if(winner){ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillRect(170,195,620,90);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 26px system-ui';ctx.fillText('🏆 '+winner,480,250)}
}
function loop(t){
 if(!running)return;
 if(host){
  Object.values(players).forEach(move);
  if(!solo&&t-lastState>=STATE_INTERVAL){broadcast({type:'state',players,winner});lastState=t}
  syncNotice();updateHud();
 }
 draw();requestAnimationFrame(loop)
}
function setControl(k,v){controls[k]=v;if(host&&players[myId])players[myId].input={...controls};}
function sendInput(t=performance.now()){if(!host&&hostConn&&t-lastInput>=INPUT_INTERVAL){send(hostConn,{type:'input',input:controls});lastInput=t}}
function bindHold(id,key){const el=$(id);const down=e=>{e.preventDefault();setControl(key,true);sendInput()};const up=e=>{e.preventDefault();setControl(key,false);sendInput()};el.addEventListener('pointerdown',down);['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,up))}
bindHold('left','left');bindHold('right','right');bindHold('jump','jump');
window.addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))setControl('left',true);if(['ArrowRight','d','D'].includes(e.key))setControl('right',true);if(e.code==='Space')setControl('jump',true);sendInput()});
window.addEventListener('keyup',e=>{if(['ArrowLeft','a','A'].includes(e.key))setControl('left',false);if(['ArrowRight','d','D'].includes(e.key))setControl('right',false);if(e.code==='Space')setControl('jump',false);sendInput()});
function leave(){running=false;try{hostConn?.close();peer?.destroy()}catch(_){}peer=null;hostConn=null;connections=[];players={};host=false;solo=false;$('gamePanel').hidden=true;$('lobby').hidden=true;$('modePanel').hidden=false;$('createBtn').disabled=false;$('joinBtn').disabled=false;$('roomInfo').hidden=true;$('notice').hidden=true}
$('soloBtn').onclick=()=>{solo=true;host=true;myId='local';players={local:makePlayer('local',0)};$('role').textContent='Un jugador';showGame()};
$('multiBtn').onclick=()=>{$('modePanel').hidden=true;$('lobby').hidden=false};
$('backBtn').onclick=()=>{$('lobby').hidden=true;$('modePanel').hidden=false};
$('createBtn').onclick=createRoom;$('joinBtn').onclick=joinRoom;$('leave').onclick=leave;
})();
