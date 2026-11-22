import type { GameConfig } from '@/game/config'

export function generateStandaloneHTML(config: GameConfig, gameName: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escHtml(gameName)} — Regalo personalizado</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#1e1b4b;display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui,sans-serif}
#game{width:100%;max-width:400px;aspect-ratio:2/3}
</style>
</head>
<body>
<div id="game"></div>
<script id="game-config" type="application/json">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/phaser/3.80.1/phaser.min.js"></script>
<script>
(function(){
"use strict";
var GAME_CONFIG = JSON.parse(document.getElementById("game-config").textContent);

function hexToNumber(hex){return parseInt(hex.replace("#",""),16)}

var DEFAULT_CONFIG = {
  recipientName:"Jugador",senderName:"Tu admirador secreto",
  dedication:"¡Este juego fue hecho especialmente para ti!",
  theme:"romantic",primaryColor:"#e91e63",secondaryColor:"#9c27b0"
};

var BootScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Boot")},
  create: function(){
    var w=this.scale.width,h=this.scale.height;
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);
    var barBg=this.add.rectangle(w/2,h/2+30,200,16,0x312e81).setOrigin(0.5);
    var barFill=this.add.rectangle(barBg.x-98,h/2+30,4,12,0xc084fc).setOrigin(0,0.5);
    this.add.text(w/2,h/2-20,"Cargando...",{fontFamily:"system-ui,sans-serif",fontSize:"18px",color:"#c084fc"}).setOrigin(0.5);
    var self=this;
    this.tweens.add({targets:barFill,displayWidth:196,duration:800,ease:"Power2",onComplete:function(){
      self.scene.start("Main",{config:GAME_CONFIG});
    }});
  }
});

var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){
    Phaser.Scene.call(this,"Main");
    this.hearts=[];this.obstacles=[];this.collected=0;this.paused=false;
    this.gameOver=false;this.soundEnabled=true;this.playerSpeed=300;this.touchPointer=null;
    this.gameConfig=Object.assign({},DEFAULT_CONFIG);
  },
  init: function(data){
    if(data.config) this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);
    this.collected=0;this.gameOver=false;this.paused=false;this.hearts=[];this.obstacles=[];
  },
  create: function(){
    var w=this.scale.width,h=this.scale.height;
    var primary=hexToNumber(this.gameConfig.primaryColor);
    var secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);
    this._addStars(w,h);
    this.player=this._createPlayer(w/2,h-60,primary);
    this._spawnHearts(w,h,primary);
    this._spawnObstacles(w,h,secondary);
    this.scoreText=this.add.text(16,16,this._scoreLabel(),{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    var self=this;
    this.add.text(w-16,16,"⏸",{fontSize:"24px"}).setOrigin(1,0).setDepth(10).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._togglePause()});
    this.pauseOverlay=this._createPauseOverlay(w,h);this.pauseOverlay.setVisible(false);
    if(this.input.keyboard){
      this.cursors=this.input.keyboard.createCursorKeys();
      this.input.keyboard.on("keydown-P",function(){self._togglePause()});
      this.input.keyboard.on("keydown-M",function(){self.soundEnabled=!self.soundEnabled});
    }
    this.input.on("pointerdown",function(p){if(!self.paused&&!self.gameOver)self.touchPointer=p});
    this.input.on("pointermove",function(p){if(p.isDown&&!self.paused&&!self.gameOver)self.touchPointer=p});
    this.input.on("pointerup",function(){self.touchPointer=null});
    this._generateCollectSound();
  },
  update: function(_t,delta){
    if(this.paused||this.gameOver)return;
    var dt=delta/1000;this._movePlayer(dt);this._checkCollisions();this._moveObstacles(dt);
  },
  _movePlayer: function(dt){
    var w=this.scale.width,h=this.scale.height,vx=0,vy=0;
    if(this.cursors&&this.cursors.left.isDown)vx=-1;
    else if(this.cursors&&this.cursors.right.isDown)vx=1;
    if(this.cursors&&this.cursors.up.isDown)vy=-1;
    else if(this.cursors&&this.cursors.down.isDown)vy=1;
    if(this.touchPointer&&this.touchPointer.isDown){
      var dx=this.touchPointer.x-this.player.x,dy=this.touchPointer.y-this.player.y;
      var dist=Math.sqrt(dx*dx+dy*dy);if(dist>10){vx=dx/dist;vy=dy/dist}
    }
    var len=Math.sqrt(vx*vx+vy*vy);if(len>0){vx/=len;vy/=len}
    this.player.x+=vx*this.playerSpeed*dt;this.player.y+=vy*this.playerSpeed*dt;
    this.player.x=Phaser.Math.Clamp(this.player.x,20,w-20);
    this.player.y=Phaser.Math.Clamp(this.player.y,20,h-20);
  },
  _checkCollisions: function(){
    var px=this.player.x,py=this.player.y,pr=18;
    for(var i=this.hearts.length-1;i>=0;i--){
      var hh=this.hearts[i];if(!hh.visible)continue;
      if(Phaser.Math.Distance.Between(px,py,hh.x,hh.y)<pr+14){
        hh.setVisible(false);this.collected++;this.scoreText.setText(this._scoreLabel());this._playCollectSound();
        if(this.collected>=10)this._winGame();
      }
    }
    for(var j=0;j<this.obstacles.length;j++){
      var obs=this.obstacles[j];if(!obs.visible)continue;
      if(Phaser.Math.Distance.Between(px,py,obs.x,obs.y)<pr+12)this._hitObstacle(obs);
    }
  },
  _hitObstacle: function(obs){
    var self=this;
    this.tweens.add({targets:this.player,alpha:0.3,yoyo:true,duration:100,repeat:2,onComplete:function(){self.player.setAlpha(1)}});
    var dx=this.player.x-obs.x,dy=this.player.y-obs.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    this.player.x+=(dx/d)*40;this.player.y+=(dy/d)*40;
  },
  _moveObstacles: function(dt){
    var w=this.scale.width,h=this.scale.height;
    for(var i=0;i<this.obstacles.length;i++){
      var obs=this.obstacles[i],vel=obs.getData("vel");
      obs.x+=vel.vx*dt;obs.y+=vel.vy*dt;
      if(obs.x<-20)obs.x=w+20;if(obs.x>w+20)obs.x=-20;
      if(obs.y<-20)obs.y=h+20;if(obs.y>h+20)obs.y=-20;
      obs.angle+=60*dt;
    }
  },
  _winGame: function(){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig})},
  _togglePause: function(){this.paused=!this.paused;this.pauseOverlay.setVisible(this.paused)},
  _createPlayer: function(x,y,color){
    var c=this.add.container(x,y);
    c.add([this.add.circle(0,0,18,color),this.add.circle(-6,-5,3,0xffffff),this.add.circle(6,-5,3,0xffffff),this.add.circle(-5,-5,1.5,0),this.add.circle(7,-5,1.5,0)]);
    var m=this.add.graphics();m.lineStyle(2,0xffffff);m.beginPath();m.arc(0,2,6,Phaser.Math.DegToRad(10),Phaser.Math.DegToRad(170),false);m.strokePath();
    c.add(m);c.setDepth(5);return c;
  },
  _spawnHearts: function(w,h,color){
    for(var i=0;i<10;i++){
      var x=Phaser.Math.Between(40,w-40),y=Phaser.Math.Between(40,h-120);
      var c=this.add.container(x,y),g=this.add.graphics();
      g.fillStyle(color,1);g.fillCircle(-6,-4,7);g.fillCircle(6,-4,7);
      g.fillTriangleShape(new Phaser.Geom.Triangle(-13,-2,13,-2,0,14));c.add(g);
      this.tweens.add({targets:c,scaleX:1.15,scaleY:1.15,yoyo:true,repeat:-1,duration:600+Math.random()*400,ease:"Sine.easeInOut"});
      this.hearts.push(c);
    }
  },
  _spawnObstacles: function(w,h,color){
    for(var i=0;i<4;i++){
      var x=Phaser.Math.Between(40,w-40),y=Phaser.Math.Between(40,h-120);
      var c=this.add.container(x,y),g=this.add.graphics();
      if(i%2===0){g.fillStyle(color,0.8);var pts=[];for(var j=0;j<10;j++){var r=j%2===0?16:8;var a=j*Math.PI/5-Math.PI/2;pts.push(new Phaser.Math.Vector2(Math.cos(a)*r,Math.sin(a)*r))}g.fillPoints(pts,true)}
      else{g.fillStyle(color,0.8);g.fillRect(-10,-10,20,20)}
      c.add(g);c.setDepth(3);
      var spd=40+Math.random()*60,ang=Math.random()*Math.PI*2;
      c.setData("vel",{vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd});
      this.obstacles.push(c);
    }
  },
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<30;i++){g.fillStyle(0xc084fc,0.15+Math.random()*0.3);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1.5)}},
  _createPauseOverlay: function(w,h){
    var c=this.add.container(0,0).setDepth(20);
    c.add([this.add.rectangle(w/2,h/2,w,h,0,0.6),this.add.text(w/2,h/2,"PAUSA\\n\\nPresiona P o toca ⏸\\npara continuar",{fontFamily:"system-ui,sans-serif",fontSize:"20px",color:"#f0abfc",align:"center"}).setOrigin(0.5)]);
    return c;
  },
  _scoreLabel: function(){return "❤️ "+this.collected+" / 10"},
  _generateCollectSound: function(){
    var mgr=this.sound;if(!this.sound.locked&&mgr.context){
      try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.15,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);
      for(var i=0;i<len;i++){var t=i/sr;d[i]=Math.sin(880*2*Math.PI*t)*Math.exp(-t*20)*0.3}
      this.cache.audio.add("collect",buf);this.collectSound=this.sound.add("collect",{volume:0.4})}catch(e){}
    }
  },
  _playCollectSound: function(){if(this.soundEnabled&&this.collectSound)try{this.collectSound.play()}catch(e){}}
});

var VictoryScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Victory");this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config)},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);
    this._spawnFloatingHearts(w,h,primary);
    var cy=h/2;
    this.add.text(w/2,cy-80,"¡"+this.gameConfig.recipientName+"!",{fontFamily:"system-ui,sans-serif",fontSize:"28px",fontStyle:"bold",color:"#ffffff"}).setOrigin(0.5);
    this.add.text(w/2,cy-40,"¡Atrapaste todos los corazones!",{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setOrigin(0.5);
    var dw=Math.min(w-60,360),g=this.add.graphics();g.fillStyle(0x312e81,0.6);g.fillRoundedRect(w/2-dw/2,cy-10,dw,80,12);
    this.add.text(w/2,cy+30,'"'+this.gameConfig.dedication+'"',{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#e9d5ff",align:"center",wordWrap:{width:dw-30},fontStyle:"italic"}).setOrigin(0.5);
    this.add.text(w/2,cy+90,"— "+this.gameConfig.senderName,{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#c084fc"}).setOrigin(0.5);
    var btnY=cy+140,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);
    this.add.text(w/2,btnY,"Jugar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5);
    var self=this;
    this.add.zone(w/2,btnY,160,36).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _spawnFloatingHearts: function(w,h,color){
    for(var i=0;i<8;i++){
      var x=Phaser.Math.Between(20,w-20),y=Phaser.Math.Between(20,h-20);
      var g=this.add.graphics();g.fillStyle(color,0.2+Math.random()*0.2);
      g.fillCircle(-4,-3,5);g.fillCircle(4,-3,5);g.fillTriangleShape(new Phaser.Geom.Triangle(-9,-1,9,-1,0,10));
      g.setPosition(x,y);
      this.tweens.add({targets:g,y:y-20-Math.random()*30,alpha:0,duration:2000+Math.random()*2000,repeat:-1,yoyo:true,ease:"Sine.easeInOut"});
    }
  }
});

new Phaser.Game({
  type:Phaser.AUTO,parent:"game",width:400,height:600,backgroundColor:"#1e1b4b",
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},
  physics:{default:"arcade",arcade:{gravity:{x:0,y:0},debug:false}},
  scene:[BootScene,MainScene,VictoryScene],audio:{disableWebAudio:false}
});
})();
</script>
</body>
</html>`
}

export function generateReadme(gameName: string, recipientName: string): string {
  return `╔══════════════════════════════════════════════╗
║          ${gameName.padEnd(35)}║
║          Regalo personalizado para ${recipientName.padEnd(10)}║
╚══════════════════════════════════════════════╝

¡INSTRUCCIONES!
===============

1. Abre el archivo "index.html" en tu navegador (Chrome, Firefox, Safari o Edge).
2. Usa las flechas del teclado para mover al personaje.
   En móvil o tablet, toca y arrastra.
3. Recoge los 10 corazones para ver tu mensaje especial.
4. Esquiva las estrellas y cuadrados en movimiento.
5. Presiona P o toca ⏸ para pausar.
6. Presiona M para silenciar el sonido.

REQUISITOS
==========
- Un navegador web moderno (Chrome, Firefox, Safari, Edge).
- Conexión a internet la primera vez (para cargar el motor del juego).
  Después, el navegador lo guardará en caché.

¿PUEDO ALOJAR ESTE JUEGO EN MI PROPIA PÁGINA?
===============================================
¡Sí! Sube la carpeta completa a cualquier servidor web estático
(GitHub Pages, Netlify, Vercel, tu propio hosting, etc.)
y comparte el enlace a index.html.

Nota: Abrir directamente desde el disco (file://) funciona en la
mayoría de navegadores, pero algunos pueden restringir el audio.

SOPORTE
=======
Este regalo fue creado con MCXI Play.
Visita nuestro sitio para más información.

¡Disfruta tu regalo! 🎁
`
}

export function generateLicense(): string {
  return `LICENCIA DE USO PERSONAL
========================

Este videojuego personalizado fue creado como un regalo
a través de la plataforma MCXI Play.

PERMISOS:
- Puedes jugar este juego las veces que quieras.
- Puedes compartirlo con la persona a quien fue dedicado.
- Puedes alojarlo en un servidor web para uso personal.
- Puedes conservar una copia de respaldo.

RESTRICCIONES:
- No puedes vender este juego ni cobrar por el acceso a él.
- No puedes modificar el código para hacerlo pasar como
  creación propia.
- No puedes usar el motor del juego para crear productos
  comerciales derivados.

PROPIEDAD INTELECTUAL:
- El motor del juego y el diseño son propiedad de MCXI Technologies.
- Phaser 3 se utiliza bajo licencia MIT.
- La personalización (nombres, dedicatoria, colores) pertenece al comprador.

Este archivo no constituye un contrato legal formal.
Para los términos completos, consulta los términos de servicio
de MCXI Play en nuestro sitio web.

© MCXI Technologies — Todos los derechos reservados.
`
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
