import type { GameConfig } from '@/game/config'

function getMainSceneJS(gameType: string): { sceneJS: string; victoryMessage: string } {
  switch (gameType) {
    case 'memory-match':
      return { victoryMessage: '¡Encontraste todas las parejas!', sceneJS: `
var COLS=4,ROWS=3,TOTAL_PAIRS=(COLS*ROWS)/2;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.cards=[];this.flippedCards=[];this.canFlip=true;this.matchedPairs=0;this.moves=0;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.cards=[];this.flippedCards=[];this.canFlip=true;this.matchedPairs=0;this.moves=0},
  create: function(){
    var w=this.scale.width,h=this.scale.height;
    var primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.add.text(w/2,30,"¡Encuentra las parejas, "+this.gameConfig.recipientName+"!",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#f0abfc",align:"center",wordWrap:{width:w-40}}).setOrigin(0.5);
    this.movesText=this.add.text(16,55,"🃏 Movimientos: 0",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#c084fc"}).setDepth(10);
    var symbols=this._shuffle([]);for(var s=0;s<TOTAL_PAIRS;s++){symbols.push(s);symbols.push(s)}symbols=this._shuffle(symbols);
    var cW=70,cH=90,gX=14,gY=14,gridW=COLS*cW+(COLS-1)*gX,gridH=ROWS*cH+(ROWS-1)*gY,sX=(w-gridW)/2+cW/2,sY=(h-gridH)/2+cH/2+20;
    for(var r=0;r<ROWS;r++){for(var c=0;c<COLS;c++){var idx=r*COLS+c,x=sX+c*(cW+gX),y=sY+r*(cH+gY);this._createCard(x,y,cW,cH,symbols[idx],primary,secondary)}}
    this._genSound();
  },
  _createCard: function(x,y,w,h,symbol,primary,secondary){
    var cc=this.add.container(x,y);
    var back=this.add.graphics();back.fillStyle(0x312e81,1);back.fillRoundedRect(-w/2,-h/2,w,h,8);back.lineStyle(2,0x6366f1);back.strokeRoundedRect(-w/2,-h/2,w,h,8);
    var qm=this.add.text(0,0,"?",{fontFamily:"system-ui,sans-serif",fontSize:"28px",fontStyle:"bold",color:"#818cf8"}).setOrigin(0.5);
    var face=this.add.graphics();face.fillStyle(0x1e1b4b,1);face.fillRoundedRect(-w/2,-h/2,w,h,8);face.lineStyle(2,primary);face.strokeRoundedRect(-w/2,-h/2,w,h,8);
    var sg=this._drawSymbol(symbol,primary,secondary);face.setVisible(false);sg.setVisible(false);
    cc.add([back,qm,face,sg]);
    var card={container:cc,symbol:symbol,faceUp:false,matched:false};this.cards.push(card);
    var self=this;this.add.zone(x,y,w,h).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._flip(card,face,sg,back,qm)});
  },
  _drawSymbol: function(s,primary,secondary){
    var g=this.add.graphics();var colors=[primary,secondary,0xf472b6,0xa78bfa,0x34d399,0xfbbf24];var c=colors[s%colors.length];
    switch(s){
      case 0:g.fillStyle(c,1);g.fillCircle(-8,-5,9);g.fillCircle(8,-5,9);g.fillTriangleShape(new Phaser.Geom.Triangle(-17,-3,17,-3,0,18));break;
      case 1:g.fillStyle(c,1);this._star(g,0,0,18,9,5);break;
      case 2:g.fillStyle(c,1);g.fillTriangleShape(new Phaser.Geom.Triangle(0,-18,14,0,0,18));g.fillTriangleShape(new Phaser.Geom.Triangle(0,-18,-14,0,0,18));break;
      case 3:g.fillStyle(c,1);g.fillCircle(0,0,16);g.fillStyle(0x1e1b4b,1);g.fillCircle(0,0,8);break;
      case 4:g.fillStyle(c,1);g.fillCircle(0,0,16);g.fillStyle(0x1e1b4b,1);g.fillCircle(8,-4,13);break;
      case 5:g.fillStyle(c,1);g.fillRect(-14,-4,28,20);g.fillRect(-16,-8,32,8);g.fillStyle(0x1e1b4b,1);g.fillRect(-2,-8,4,28);break;
    }return g;
  },
  _star: function(g,cx,cy,o,inn,pts){var pp=[];for(var i=0;i<pts*2;i++){var r=i%2===0?o:inn;var a=i*Math.PI/pts-Math.PI/2;pp.push(new Phaser.Math.Vector2(cx+Math.cos(a)*r,cy+Math.sin(a)*r))}g.fillPoints(pp,true)},
  _flip: function(card,face,sg,back,qm){
    if(!this.canFlip||card.faceUp||card.matched)return;
    card.faceUp=true;back.setVisible(false);qm.setVisible(false);face.setVisible(true);sg.setVisible(true);
    this.tweens.add({targets:card.container,scaleX:1.05,scaleY:1.05,duration:100,yoyo:true});
    this.flippedCards.push(card);
    if(this.flippedCards.length===2){
      this.canFlip=false;this.moves++;this.movesText.setText("🃏 Movimientos: "+this.moves);
      var a=this.flippedCards[0],b=this.flippedCards[1],self=this;
      if(a.symbol===b.symbol){
        this.matchedPairs++;this.flippedCards=[];this._playSound();
        this.tweens.add({targets:[a.container,b.container],alpha:0.6,scaleX:0.9,scaleY:0.9,duration:300});
        a.matched=true;b.matched=true;
        this.time.delayedCall(400,function(){self.canFlip=true;if(self.matchedPairs>=TOTAL_PAIRS)self.scene.start("Victory",{config:self.gameConfig,victoryMessage:VICTORY_MSG})});
      }else{
        this.time.delayedCall(800,function(){
          for(var i=0;i<self.flippedCards.length;i++){var fc=self.flippedCards[i];fc.faceUp=false;var ch=fc.container.list;ch[0].setVisible(true);ch[1].setVisible(true);ch[2].setVisible(false);ch[3].setVisible(false)}
          self.flippedCards=[];self.canFlip=true;
        });
      }
    }
  },
  _shuffle: function(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}},
  _genSound: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.2,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var i=0;i<len;i++){var t=i/sr;d[i]=(Math.sin(660*2*Math.PI*t)+Math.sin(880*2*Math.PI*t))*Math.exp(-t*15)*0.2}this.cache.audio.add("match",buf);this.matchSound=this.sound.add("match",{volume:0.4})}catch(e){}}},
  _playSound: function(){if(this.matchSound)try{this.matchSound.play()}catch(e){}}
});` }

    case 'star-catcher':
      return { victoryMessage: '¡Atrapaste todos los deseos!', sceneJS: `
var GOAL=15;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.items=[];this.caught=0;this.lives=3;this.paused=false;this.gameOver=false;this.touchX=null;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.items=[];this.caught=0;this.lives=3;this.paused=false;this.gameOver=false;this.touchX=null},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.basket=this._createBasket(w/2,h-40,primary);
    this.scoreText=this.add.text(16,16,"⭐ 0 / "+GOAL,{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    this.livesText=this.add.text(w-16,16,this._livesLabel(),{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setOrigin(1,0).setDepth(10);
    var self=this;
    this.add.text(w-16,44,"⏸",{fontSize:"24px"}).setOrigin(1,0).setDepth(10).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._togglePause()});
    this.pauseOverlay=this._createPauseOverlay(w,h);this.pauseOverlay.setVisible(false);
    if(this.input.keyboard){this.input.keyboard.on("keydown-P",function(){self._togglePause()});this.input.keyboard.on("keydown-M",function(){self.soundEnabled=!self.soundEnabled})}
    this.input.on("pointerdown",function(p){if(!self.paused&&!self.gameOver)self.touchX=p.x});
    this.input.on("pointermove",function(p){if(p.isDown&&!self.paused&&!self.gameOver)self.touchX=p.x});
    this.input.on("pointerup",function(){self.touchX=null});
    this.spawnTimer=this.time.addEvent({delay:800,callback:function(){self._spawnItem()},loop:true});
    this._genSound();
  },
  update: function(_t,delta){if(this.paused||this.gameOver)return;var dt=delta/1000;this._moveBasket(dt);this._updateItems(dt)},
  _moveBasket: function(dt){
    var w=this.scale.width,speed=350,vx=0;
    if(this.input.keyboard){var c=this.input.keyboard.createCursorKeys();if(c.left.isDown)vx=-1;else if(c.right.isDown)vx=1}
    if(this.touchX!==null){var dx=this.touchX-this.basket.x;if(Math.abs(dx)>10)vx=dx>0?1:-1}
    this.basket.x+=vx*speed*dt;this.basket.x=Phaser.Math.Clamp(this.basket.x,30,w-30);
  },
  _spawnItem: function(){
    if(this.paused||this.gameOver)return;
    var w=this.scale.width,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    var x=Phaser.Math.Between(30,w-30),good=Math.random()>0.3,c=this.add.container(x,-20),g=this.add.graphics();
    if(good){var t=Math.floor(Math.random()*3);if(t===0){g.fillStyle(primary,1);this._star(g,0,0,14,7,5)}else if(t===1){g.fillStyle(primary,1);g.fillCircle(-5,-3,6);g.fillCircle(5,-3,6);g.fillTriangleShape(new Phaser.Geom.Triangle(-11,-1,11,-1,0,12))}else{g.fillStyle(0xfbbf24,1);g.fillCircle(0,0,10);g.fillStyle(0x1e1b4b,1);g.fillCircle(-3,-2,1.5);g.fillCircle(3,-2,1.5);g.lineStyle(1.5,0x1e1b4b);g.beginPath();g.arc(0,1,4,Phaser.Math.DegToRad(10),Phaser.Math.DegToRad(170),false);g.strokePath()}}
    else{g.fillStyle(secondary,0.7);g.fillCircle(-8,0,10);g.fillCircle(0,-4,12);g.fillCircle(8,0,10);g.fillCircle(0,4,8)}
    c.add(g);c.setDepth(3);var speed=120+Math.random()*100+this.caught*3;this.items.push({container:c,good:good,speed:speed});
  },
  _updateItems: function(dt){
    var h=this.scale.height,bx=this.basket.x,by=this.basket.y;
    for(var i=this.items.length-1;i>=0;i--){
      var it=this.items[i];it.container.y+=it.speed*dt;it.container.angle+=(it.good?60:-40)*dt;
      if(Math.abs(it.container.x-bx)<35&&Math.abs(it.container.y-by)<25){
        if(it.good){this.caught++;this.scoreText.setText("⭐ "+this.caught+" / "+GOAL);this._playSound();if(this.caught>=GOAL){this.gameOver=true;this.spawnTimer.destroy();this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG});return}}
        else{this.lives--;this.livesText.setText(this._livesLabel());var self=this;this.tweens.add({targets:this.basket,alpha:0.3,yoyo:true,duration:100,repeat:2,onComplete:function(){self.basket.setAlpha(1)}});if(this.lives<=0){this.gameOver=true;this.spawnTimer.destroy();this._showGameOver();return}}
        it.container.destroy();this.items.splice(i,1);continue;
      }
      if(it.container.y>h+30){it.container.destroy();this.items.splice(i,1)}
    }
  },
  _showGameOver: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    var c=this.add.container(0,0).setDepth(20);c.add(this.add.rectangle(w/2,h/2,w,h,0,0.7));
    c.add(this.add.text(w/2,h/2-30,"¡Se acabaron las vidas!",{fontFamily:"system-ui,sans-serif",fontSize:"22px",fontStyle:"bold",color:"#f0abfc"}).setOrigin(0.5));
    var btnY=h/2+30,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);c.add(btn);
    c.add(this.add.text(w/2,btnY,"Intentar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5));
    var self=this;this.add.zone(w/2,btnY,160,36).setDepth(21).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _createBasket: function(x,y,color){var c=this.add.container(x,y),g=this.add.graphics();g.fillStyle(color,1);g.fillRoundedRect(-28,-10,56,20,6);g.fillStyle(color,0.6);g.fillTriangleShape(new Phaser.Geom.Triangle(-22,-10,22,-10,0,-22));c.add(g);c.setDepth(5);return c},
  _star: function(g,cx,cy,o,inn,pts){var pp=[];for(var i=0;i<pts*2;i++){var r=i%2===0?o:inn;var a=i*Math.PI/pts-Math.PI/2;pp.push(new Phaser.Math.Vector2(cx+Math.cos(a)*r,cy+Math.sin(a)*r))}g.fillPoints(pp,true)},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<30;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1.5)}},
  _togglePause: function(){this.paused=!this.paused;this.pauseOverlay.setVisible(this.paused);this.spawnTimer.paused=this.paused},
  _createPauseOverlay: function(w,h){var c=this.add.container(0,0).setDepth(20);c.add([this.add.rectangle(w/2,h/2,w,h,0,0.6),this.add.text(w/2,h/2,"PAUSA\\n\\nPresiona P o toca ⏸\\npara continuar",{fontFamily:"system-ui,sans-serif",fontSize:"20px",color:"#f0abfc",align:"center"}).setOrigin(0.5)]);return c},
  _livesLabel: function(){var s="";for(var i=0;i<this.lives;i++)s+="❤️";return s},
  _genSound: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.12,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var i=0;i<len;i++){var t=i/sr;d[i]=Math.sin(1046*2*Math.PI*t)*Math.exp(-t*25)*0.3}this.cache.audio.add("catch",buf);this.catchSound=this.sound.add("catch",{volume:0.4})}catch(e){}}},
  _playSound: function(){if(this.catchSound)try{this.catchSound.play()}catch(e){}}
});` }

    case 'pinata-smash':
      return { victoryMessage: '¡Rompiste la piñata!', sceneJS: `
var TAPS_TO_WIN=30;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.taps=0;this.gameOver=false;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.taps=0;this.gameOver=false},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.add.text(w/2,40,"¡"+this.gameConfig.recipientName+", rompe la piñata!",{fontFamily:"system-ui,sans-serif",fontSize:"16px",fontStyle:"bold",color:"#f0abfc",align:"center",wordWrap:{width:w-40}}).setOrigin(0.5);
    this.add.text(w/2,68,"Toca rápido para romperla",{fontFamily:"system-ui,sans-serif",fontSize:"12px",color:"#a78bfa"}).setOrigin(0.5);
    var rope=this.add.graphics();rope.lineStyle(3,0x6366f1);rope.lineBetween(w/2,0,w/2,h/2-90);
    this.pinata=this._createPinata(w/2,h/2-10,primary,secondary);
    this.tweens.add({targets:this.pinata,angle:8,duration:600,yoyo:true,repeat:-1,ease:"Sine.easeInOut"});
    var barW=240,barH=20,barX=w/2-barW/2,barY=h-100;
    this.progressBg=this.add.graphics().setDepth(10);this.progressBg.fillStyle(0x312e81,1);this.progressBg.fillRoundedRect(barX,barY,barW,barH,6);this.progressBg.lineStyle(2,0x6366f1);this.progressBg.strokeRoundedRect(barX,barY,barW,barH,6);
    this.progressBar=this.add.graphics().setDepth(11);this._updateBar(barX,barY,barW,barH,primary);
    this.tapText=this.add.text(w/2,barY+barH+20,"🎉 0%",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#c084fc"}).setOrigin(0.5).setDepth(10);
    var self=this;
    this.add.zone(w/2,h/2-10,180,180).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._hit()});
    if(this.input.keyboard){this.input.keyboard.on("keydown-SPACE",function(){self._hit()});this.input.keyboard.on("keydown-M",function(){self.soundEnabled=!self.soundEnabled})}
    this._genSound();
  },
  _hit: function(){
    if(this.gameOver)return;this.taps++;
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.tweens.add({targets:this.pinata,scaleX:0.9,scaleY:1.1,duration:50,yoyo:true});
    var px=this.pinata.x+Phaser.Math.Between(-30,30),py=this.pinata.y+Phaser.Math.Between(-30,30);this._particle(px,py,primary,secondary);
    this._playSound();
    var barW=240,barH=20,barX=w/2-barW/2,barY=h-100;this._updateBar(barX,barY,barW,barH,primary);
    this.tapText.setText("🎉 "+Math.min(Math.round(this.taps/TAPS_TO_WIN*100),100)+"%");
    var shake=Math.min(this.taps/TAPS_TO_WIN*4,4);this.cameras.main.shake(50,shake*0.001);
    if(this.taps>=TAPS_TO_WIN){this.gameOver=true;this._breakPinata()}
  },
  _breakPinata: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.tweens.add({targets:this.pinata,scaleX:1.3,scaleY:1.3,alpha:0,duration:400,ease:"Back.easeIn"});
    var self=this;for(var i=0;i<40;i++){(function(j){self.time.delayedCall(j*20,function(){var px=w/2+Phaser.Math.Between(-80,80),py=h/2-10+Phaser.Math.Between(-60,60);self._confetti(px,py,primary,secondary)})})(i)}
    this.time.delayedCall(1000,function(){self.scene.start("Victory",{config:self.gameConfig,victoryMessage:VICTORY_MSG})});
  },
  _particle: function(x,y,primary,secondary){
    var colors=[primary,secondary,0xfbbf24,0x34d399,0xf472b6];var color=colors[Math.floor(Math.random()*colors.length)];
    var g=this.add.graphics(),sz=2+Math.random()*4;if(Math.random()>0.5){g.fillStyle(color,1);g.fillCircle(x,y,sz)}else{g.fillStyle(color,1);g.fillRect(x-sz/2,y-sz/2,sz,sz)}
    this.tweens.add({targets:g,x:Phaser.Math.Between(-30,30),y:Phaser.Math.Between(20,60),alpha:0,duration:400+Math.random()*300,onComplete:function(){g.destroy()}});
  },
  _confetti: function(x,y,primary,secondary){
    var colors=[primary,secondary,0xfbbf24,0x34d399,0xf472b6,0x60a5fa,0xfb923c];var color=colors[Math.floor(Math.random()*colors.length)];
    var g=this.add.graphics(),cw=3+Math.random()*6,ch=2+Math.random()*4;g.fillStyle(color,1);g.fillRect(x,y,cw,ch);g.setDepth(15);
    var ang=(Math.random()-0.5)*Math.PI,spd=100+Math.random()*200;
    this.tweens.add({targets:g,x:Math.cos(ang)*spd,y:Math.sin(ang)*spd+200,angle:Phaser.Math.Between(-360,360),alpha:0,duration:1500+Math.random()*1000,onComplete:function(){g.destroy()}});
  },
  _createPinata: function(x,y,primary,secondary){
    var c=this.add.container(x,y),g=this.add.graphics();g.fillStyle(primary,1);g.fillEllipse(0,0,100,80);
    g.fillStyle(secondary,0.8);for(var r=-3;r<=3;r++){for(var cl=-4;cl<=4;cl++){var sx=cl*11+(r%2===0?5:0),sy=r*10;if(sx*sx/2500+sy*sy/1600<0.85)g.fillRect(sx-3,sy-3,7,7)}}
    var cone=this.add.graphics();cone.fillStyle(primary,0.9);cone.fillTriangleShape(new Phaser.Geom.Triangle(-50,10,-70,-10,-50,-10));cone.fillTriangleShape(new Phaser.Geom.Triangle(50,10,70,-10,50,-10));cone.fillTriangleShape(new Phaser.Geom.Triangle(-10,40,10,40,0,60));
    var st=this.add.graphics(),sC=[0xfbbf24,0x34d399,0xf472b6,0x60a5fa,0xfb923c];for(var i=0;i<7;i++){st.lineStyle(2,sC[i%sC.length]);var sx2=-30+i*10;st.beginPath();st.moveTo(sx2,40);st.lineTo(sx2+Phaser.Math.Between(-8,8),55);st.lineTo(sx2+Phaser.Math.Between(-12,12),70);st.strokePath()}
    c.add([cone,g,st]);c.setDepth(5);return c;
  },
  _updateBar: function(x,y,maxW,h,color){this.progressBar.clear();var pct=Math.min(this.taps/TAPS_TO_WIN,1);if(pct>0){this.progressBar.fillStyle(color,1);this.progressBar.fillRoundedRect(x+2,y+2,(maxW-4)*pct,h-4,4)}},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<25;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1.5)}},
  _genSound: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.08,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var i=0;i<len;i++){var t=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-t*40)*0.15}this.cache.audio.add("tap",buf);this.tapSound=this.sound.add("tap",{volume:0.3})}catch(e){}}},
  _playSound: function(){if(this.tapSound)try{this.tapSound.play()}catch(e){}}
});` }

    case 'gift-snake':
      return { victoryMessage: '¡Recogiste todos los regalos!', sceneJS: `
var GRID=20,S_COLS=20,S_ROWS=30,S_GOAL=15,TICK_MS=140;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.snake=[];this.dir={x:0,y:-1};this.nextDir={x:0,y:-1};this.food={x:0,y:0};this.collected=0;this.gameOver=false;this.paused=false;this.tickTimer=0;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.snake=[];this.dir={x:0,y:-1};this.nextDir={x:0,y:-1};this.collected=0;this.gameOver=false;this.paused=false;this.tickTimer=0},
  create: function(){
    var w=this.scale.width,h=this.scale.height;this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    var cx=Math.floor(S_COLS/2),cy=Math.floor(S_ROWS/2);for(var i=0;i<4;i++)this.snake.push({x:cx,y:cy+i});
    this.gfx=this.add.graphics().setDepth(5);
    this.scoreText=this.add.text(16,16,"🎁 0 / "+S_GOAL,{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    var self=this;this.add.text(w-16,16,"⏸",{fontSize:"24px"}).setOrigin(1,0).setDepth(10).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._togglePause()});
    this.pauseOverlay=this._createPauseOverlay(w,h);this.pauseOverlay.setVisible(false);
    this._placeFood();this._draw();
    if(this.input.keyboard){var kb=this.input.keyboard;kb.on("keydown-UP",function(){if(self.dir.y!==1)self.nextDir={x:0,y:-1}});kb.on("keydown-DOWN",function(){if(self.dir.y!==-1)self.nextDir={x:0,y:1}});kb.on("keydown-LEFT",function(){if(self.dir.x!==1)self.nextDir={x:-1,y:0}});kb.on("keydown-RIGHT",function(){if(self.dir.x!==-1)self.nextDir={x:1,y:0}});kb.on("keydown-P",function(){self._togglePause()})}
    var swipeStart=null;this.input.on("pointerdown",function(p){swipeStart={x:p.x,y:p.y}});
    this.input.on("pointerup",function(p){if(!swipeStart)return;var dx=p.x-swipeStart.x,dy=p.y-swipeStart.y;if(Math.abs(dx)<20&&Math.abs(dy)<20)return;if(Math.abs(dx)>Math.abs(dy)){if(dx>0&&self.dir.x!==-1)self.nextDir={x:1,y:0};else if(dx<0&&self.dir.x!==1)self.nextDir={x:-1,y:0}}else{if(dy>0&&self.dir.y!==-1)self.nextDir={x:0,y:1};else if(dy<0&&self.dir.y!==1)self.nextDir={x:0,y:-1}}swipeStart=null});
  },
  update: function(_t,delta){if(this.paused||this.gameOver)return;this.tickTimer+=delta;if(this.tickTimer>=TICK_MS){this.tickTimer-=TICK_MS;this._step()}},
  _step: function(){
    this.dir={x:this.nextDir.x,y:this.nextDir.y};var head=this.snake[0],nx=head.x+this.dir.x,ny=head.y+this.dir.y;
    if(nx<0||nx>=S_COLS||ny<0||ny>=S_ROWS||this.snake.some(function(s){return s.x===nx&&s.y===ny})){this.gameOver=true;this._showGameOver();return}
    this.snake.unshift({x:nx,y:ny});
    if(nx===this.food.x&&ny===this.food.y){this.collected++;this.scoreText.setText("🎁 "+this.collected+" / "+S_GOAL);if(this.collected>=S_GOAL){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG});return}this._placeFood()}else{this.snake.pop()}
    this._draw();
  },
  _placeFood: function(){var x,y,self=this;do{x=Phaser.Math.Between(0,S_COLS-1);y=Phaser.Math.Between(0,S_ROWS-1)}while(self.snake.some(function(s){return s.x===x&&s.y===y}));this.food={x:x,y:y}},
  _draw: function(){
    this.gfx.clear();var primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    for(var i=0;i<this.snake.length;i++){var s=this.snake[i],a=1-i*0.03;this.gfx.fillStyle(primary,Math.max(a,0.4));this.gfx.fillRoundedRect(s.x*GRID,s.y*GRID,GRID-1,GRID-1,3)}
    var fx=this.food.x*GRID+GRID/2,fy=this.food.y*GRID+GRID/2;this.gfx.fillStyle(secondary,1);this.gfx.fillRect(fx-6,fy-2,12,10);this.gfx.fillRect(fx-7,fy-5,14,5);this.gfx.fillStyle(0xfbbf24,1);this.gfx.fillRect(fx-1,fy-5,2,15);
    var hd=this.snake[0];this.gfx.fillStyle(0xffffff,0.9);this.gfx.fillCircle(hd.x*GRID+6,hd.y*GRID+7,2.5);this.gfx.fillCircle(hd.x*GRID+14,hd.y*GRID+7,2.5);this.gfx.fillStyle(0,1);this.gfx.fillCircle(hd.x*GRID+6,hd.y*GRID+7,1);this.gfx.fillCircle(hd.x*GRID+14,hd.y*GRID+7,1);
  },
  _showGameOver: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    var c=this.add.container(0,0).setDepth(20);c.add(this.add.rectangle(w/2,h/2,w,h,0,0.7));
    c.add(this.add.text(w/2,h/2-30,"¡Chocaste!",{fontFamily:"system-ui,sans-serif",fontSize:"22px",fontStyle:"bold",color:"#f0abfc"}).setOrigin(0.5));
    var btnY=h/2+30,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);c.add(btn);
    c.add(this.add.text(w/2,btnY,"Intentar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5));
    var self=this;this.add.zone(w/2,btnY,160,36).setDepth(21).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _togglePause: function(){this.paused=!this.paused;this.pauseOverlay.setVisible(this.paused)},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}},
  _createPauseOverlay: function(w,h){var c=this.add.container(0,0).setDepth(20);c.add([this.add.rectangle(w/2,h/2,w,h,0,0.6),this.add.text(w/2,h/2,"PAUSA\\n\\nDesliza o usa flechas\\npara continuar",{fontFamily:"system-ui,sans-serif",fontSize:"20px",color:"#f0abfc",align:"center"}).setOrigin(0.5)]);return c}
});` }

    case 'simon-says':
      return { victoryMessage: '¡Completaste la secuencia!', sceneJS: `
var ROUNDS_TO_WIN=8,SI_COLORS=[0xe91e63,0x2196f3,0x4caf50,0xffc107],FLASH_MS=400,GAP_MS=200;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.sequence=[];this.playerIndex=0;this.round=0;this.playing=false;this.gameOver=false;this.buttons=[];this.overlays=[];this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.sequence=[];this.playerIndex=0;this.round=0;this.playing=false;this.gameOver=false;this.buttons=[];this.overlays=[]},
  create: function(){
    var w=this.scale.width,h=this.scale.height;this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.add.text(w/2,40,"¡"+this.gameConfig.recipientName+", repite la secuencia!",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#f0abfc",align:"center",wordWrap:{width:w-40}}).setOrigin(0.5);
    this.roundText=this.add.text(w/2,70,"🔔 Ronda 0 / "+ROUNDS_TO_WIN,{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#c084fc"}).setOrigin(0.5).setDepth(10);
    this.msgText=this.add.text(w/2,h-50,"Observa...",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#a78bfa"}).setOrigin(0.5).setDepth(10);
    var cx=w/2,cy=h/2+20,size=80,gap=10;
    var positions=[{x:cx-size/2-gap/2,y:cy-size/2-gap/2},{x:cx+size/2+gap/2,y:cy-size/2-gap/2},{x:cx-size/2-gap/2,y:cy+size/2+gap/2},{x:cx+size/2+gap/2,y:cy+size/2+gap/2}];
    var self=this;
    for(var i=0;i<4;i++){(function(idx){var p=positions[idx];var bg=self.add.graphics();bg.fillStyle(SI_COLORS[idx],0.4);bg.fillRoundedRect(p.x-size/2,p.y-size/2,size,size,12);self.buttons.push(bg);var ov=self.add.graphics();ov.fillStyle(SI_COLORS[idx],1);ov.fillRoundedRect(p.x-size/2,p.y-size/2,size,size,12);ov.setAlpha(0);ov.setDepth(2);self.overlays.push(ov);self.add.zone(p.x,p.y,size,size).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._playerPress(idx)})})(i)}
    this._genSounds();this.time.delayedCall(600,function(){self._nextRound()});
  },
  _nextRound: function(){this.round++;this.roundText.setText("🔔 Ronda "+this.round+" / "+ROUNDS_TO_WIN);this.sequence.push(Phaser.Math.Between(0,3));this.playing=false;this.playerIndex=0;this.msgText.setText("Observa...");this._playSeq()},
  _playSeq: function(){var delay=0,self=this;for(var i=0;i<this.sequence.length;i++){(function(idx){self.time.delayedCall(delay,function(){self._flash(self.sequence[idx])})})(i);delay+=FLASH_MS+GAP_MS}self.time.delayedCall(delay+200,function(){self.playing=true;self.msgText.setText("¡Tu turno!")})},
  _flash: function(idx){var ov=this.overlays[idx];this.tweens.add({targets:ov,alpha:1,duration:FLASH_MS/2,yoyo:true});this._playTone(idx)},
  _playerPress: function(idx){
    if(!this.playing||this.gameOver)return;this._flash(idx);
    if(this.sequence[this.playerIndex]!==idx){this.gameOver=true;this._showGameOver();return}
    this.playerIndex++;
    if(this.playerIndex>=this.sequence.length){this.playing=false;if(this.round>=ROUNDS_TO_WIN){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG});return}this.msgText.setText("¡Correcto!");var self=this;this.time.delayedCall(800,function(){self._nextRound()})}
  },
  _showGameOver: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);this.msgText.setText("¡Secuencia incorrecta!");
    var c=this.add.container(0,0).setDepth(20);c.add(this.add.rectangle(w/2,h/2,w,h,0,0.7));
    c.add(this.add.text(w/2,h/2-40,"¡Secuencia incorrecta!",{fontFamily:"system-ui,sans-serif",fontSize:"20px",fontStyle:"bold",color:"#f0abfc"}).setOrigin(0.5));
    c.add(this.add.text(w/2,h/2-10,"Llegaste a la ronda "+this.round,{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#c084fc"}).setOrigin(0.5));
    var btnY=h/2+40,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);c.add(btn);
    c.add(this.add.text(w/2,btnY,"Intentar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5));
    var self=this;this.add.zone(w/2,btnY,160,36).setDepth(21).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}},
  _genSounds: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,freqs=[261,329,392,523];for(var i=0;i<4;i++){var sr=ctx.sampleRate,len=sr*0.25,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var j=0;j<len;j++){var t=j/sr;d[j]=Math.sin(freqs[i]*2*Math.PI*t)*Math.exp(-t*8)*0.3}this.cache.audio.add("tone"+i,buf)}}catch(e){}}},
  _playTone: function(idx){try{if(this.cache.audio.exists("tone"+idx))this.sound.play("tone"+idx,{volume:0.3})}catch(e){}}
});` }

    case 'brick-breaker':
      return { victoryMessage: '¡Rompiste todos los bloques!', sceneJS: `
var B_COLS=8,B_ROWS=5,B_W=44,B_H=16,B_GAP=4,PADDLE_W=70,BALL_R=6;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.bricks=[];this.bricksAlive=0;this.launched=false;this.gameOver=false;this.paused=false;this.lives=3;this.touchX=null;this.ball={x:0,y:0,vx:0,vy:0};this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.bricks=[];this.bricksAlive=0;this.launched=false;this.gameOver=false;this.paused=false;this.lives=3;this.touchX=null},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    var pg=this.add.graphics();pg.fillStyle(primary,1);pg.fillRoundedRect(-PADDLE_W/2,-6,PADDLE_W,12,4);
    this.paddle=this.add.container(w/2,h-40);this.paddle.add(pg);this.paddle.setDepth(5);
    var gridW=B_COLS*B_W+(B_COLS-1)*B_GAP,startX=(w-gridW)/2,startY=80;
    var rowColors=[primary,secondary,0xf472b6,0xa78bfa,0x34d399];
    for(var r=0;r<B_ROWS;r++){for(var c=0;c<B_COLS;c++){var bx=startX+c*(B_W+B_GAP),by=startY+r*(B_H+B_GAP);this.bricks.push({x:bx,y:by,w:B_W,h:B_H,alive:true,color:rowColors[r]});this.bricksAlive++}}
    this.ball={x:w/2,y:h-55,vx:0,vy:0};this.gfx=this.add.graphics().setDepth(6);
    this.livesText=this.add.text(16,16,this._livesLabel(),{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    var self=this;this.add.text(w-16,16,"⏸",{fontSize:"24px"}).setOrigin(1,0).setDepth(10).setInteractive({useHandCursor:true}).on("pointerdown",function(){self._togglePause()});
    this.pauseOverlay=this._createPauseOverlay(w,h);this.pauseOverlay.setVisible(false);
    if(this.input.keyboard){this.input.keyboard.on("keydown-P",function(){self._togglePause()});this.input.keyboard.on("keydown-SPACE",function(){self._launch()})}
    this.input.on("pointerdown",function(p){if(!self.launched)self._launch();self.touchX=p.x});
    this.input.on("pointermove",function(p){if(p.isDown)self.touchX=p.x});this.input.on("pointerup",function(){self.touchX=null});
    this.add.text(w/2,h-15,"Espacio o toca para lanzar",{fontFamily:"system-ui,sans-serif",fontSize:"11px",color:"#6366f1"}).setOrigin(0.5);
    this._genSound();this._drawAll();
  },
  update: function(_t,delta){if(this.paused||this.gameOver)return;var dt=delta/1000;this._movePaddle(dt);if(this.launched)this._moveBall(dt);else{this.ball.x=this.paddle.x;this.ball.y=this.paddle.y-15}this._drawAll()},
  _launch: function(){if(this.launched||this.gameOver)return;this.launched=true;var a=-Math.PI/2+(Math.random()-0.5)*0.6;this.ball.vx=Math.cos(a)*300;this.ball.vy=Math.sin(a)*300},
  _movePaddle: function(dt){var w=this.scale.width,speed=400,vx=0;if(this.input.keyboard){var k=this.input.keyboard.createCursorKeys();if(k.left.isDown)vx=-1;else if(k.right.isDown)vx=1}if(this.touchX!==null){var dx=this.touchX-this.paddle.x;if(Math.abs(dx)>5)vx=dx>0?1:-1}this.paddle.x+=vx*speed*dt;this.paddle.x=Phaser.Math.Clamp(this.paddle.x,PADDLE_W/2,w-PADDLE_W/2)},
  _moveBall: function(dt){
    var w=this.scale.width,h=this.scale.height;this.ball.x+=this.ball.vx*dt;this.ball.y+=this.ball.vy*dt;
    if(this.ball.x-BALL_R<0){this.ball.x=BALL_R;this.ball.vx=Math.abs(this.ball.vx)}if(this.ball.x+BALL_R>w){this.ball.x=w-BALL_R;this.ball.vx=-Math.abs(this.ball.vx)}if(this.ball.y-BALL_R<0){this.ball.y=BALL_R;this.ball.vy=Math.abs(this.ball.vy)}
    if(this.ball.y+BALL_R>h){this.lives--;this.livesText.setText(this._livesLabel());if(this.lives<=0){this.gameOver=true;this._showGameOver();return}this.launched=false;this.ball.vx=0;this.ball.vy=0;return}
    var px=this.paddle.x,py=this.paddle.y;if(this.ball.vy>0&&this.ball.y+BALL_R>=py-6&&this.ball.y+BALL_R<=py+6&&this.ball.x>=px-PADDLE_W/2&&this.ball.x<=px+PADDLE_W/2){this.ball.vy=-Math.abs(this.ball.vy)*1.02;var off=(this.ball.x-px)/(PADDLE_W/2);this.ball.vx+=off*100;this._playSound()}
    for(var i=0;i<this.bricks.length;i++){var b=this.bricks[i];if(!b.alive)continue;if(this.ball.x+BALL_R>b.x&&this.ball.x-BALL_R<b.x+b.w&&this.ball.y+BALL_R>b.y&&this.ball.y-BALL_R<b.y+b.h){b.alive=false;this.bricksAlive--;this._playSound();var oL=this.ball.x+BALL_R-b.x,oR=b.x+b.w-(this.ball.x-BALL_R),oT=this.ball.y+BALL_R-b.y,oB=b.y+b.h-(this.ball.y-BALL_R),mn=Math.min(oL,oR,oT,oB);if(mn===oL||mn===oR)this.ball.vx=-this.ball.vx;else this.ball.vy=-this.ball.vy;if(this.bricksAlive<=0){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG});return}break}}
  },
  _drawAll: function(){this.gfx.clear();for(var i=0;i<this.bricks.length;i++){var b=this.bricks[i];if(!b.alive)continue;this.gfx.fillStyle(b.color,1);this.gfx.fillRoundedRect(b.x,b.y,b.w,b.h,3)}this.gfx.fillStyle(0xffffff,1);this.gfx.fillCircle(this.ball.x,this.ball.y,BALL_R)},
  _showGameOver: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    var c=this.add.container(0,0).setDepth(20);c.add(this.add.rectangle(w/2,h/2,w,h,0,0.7));
    c.add(this.add.text(w/2,h/2-30,"¡Se acabaron las vidas!",{fontFamily:"system-ui,sans-serif",fontSize:"22px",fontStyle:"bold",color:"#f0abfc"}).setOrigin(0.5));
    var btnY=h/2+30,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);c.add(btn);
    c.add(this.add.text(w/2,btnY,"Intentar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5));
    var self=this;this.add.zone(w/2,btnY,160,36).setDepth(21).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _livesLabel: function(){var s="";for(var i=0;i<this.lives;i++)s+="❤️";return s},
  _togglePause: function(){this.paused=!this.paused;this.pauseOverlay.setVisible(this.paused)},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}},
  _createPauseOverlay: function(w,h){var c=this.add.container(0,0).setDepth(20);c.add([this.add.rectangle(w/2,h/2,w,h,0,0.6),this.add.text(w/2,h/2,"PAUSA\\n\\nPresiona P o toca ⏸\\npara continuar",{fontFamily:"system-ui,sans-serif",fontSize:"20px",color:"#f0abfc",align:"center"}).setOrigin(0.5)]);return c},
  _genSound: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.08,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var i=0;i<len;i++){var t=i/sr;d[i]=Math.sin(587*2*Math.PI*t)*Math.exp(-t*30)*0.25}this.cache.audio.add("hit",buf)}catch(e){}}},
  _playSound: function(){if(this.cache.audio.exists("hit"))try{this.sound.play("hit",{volume:0.3})}catch(e){}}
});` }

    case 'balloon-pop':
      return { victoryMessage: '¡Reventaste todos los globos!', sceneJS: `
var BP_GOAL=20,BP_SPAWN=600;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.balloons=[];this.popped=0;this.missed=0;this.maxMisses=5;this.gameOver=false;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.balloons=[];this.popped=0;this.missed=0;this.gameOver=false},
  create: function(){
    var w=this.scale.width,h=this.scale.height;this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.add.text(w/2,25,"¡"+this.gameConfig.recipientName+", revienta los globos!",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#f0abfc",align:"center",wordWrap:{width:w-40}}).setOrigin(0.5);
    this.scoreText=this.add.text(16,50,"🎈 0 / "+BP_GOAL,{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    this.missText=this.add.text(w-16,50,"💨 0 / "+this.maxMisses,{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#f87171"}).setOrigin(1,0).setDepth(10);
    var self=this;this.spawnTimer=this.time.addEvent({delay:BP_SPAWN,callback:function(){self._spawnBalloon()},loop:true});
    this._genPopSound();
  },
  update: function(_t,delta){
    if(this.gameOver)return;var dt=delta/1000;
    for(var i=this.balloons.length-1;i>=0;i--){var b=this.balloons[i];b.container.y-=b.speed*dt;b.container.x+=Math.sin(b.container.y*0.02)*0.5;
      if(b.container.y<-40){b.container.destroy();if(b.hitZone)b.hitZone.destroy();this.balloons.splice(i,1);this.missed++;this.missText.setText("💨 "+this.missed+" / "+this.maxMisses);if(this.missed>=this.maxMisses){this.gameOver=true;this.spawnTimer.destroy();this._showGameOver();return}}}
  },
  _spawnBalloon: function(){
    if(this.gameOver)return;var w=this.scale.width,h=this.scale.height;var primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    var colors=[primary,secondary,0xf472b6,0xa78bfa,0x34d399,0xfbbf24,0x60a5fa,0xfb923c];var color=colors[Math.floor(Math.random()*colors.length)];
    var x=Phaser.Math.Between(40,w-40),y=h+30,c=this.add.container(x,y);
    var g=this.add.graphics();g.fillStyle(color,1);g.fillEllipse(0,0,36,44);g.fillStyle(color,0.7);g.fillTriangleShape(new Phaser.Geom.Triangle(-6,20,6,20,0,28));g.lineStyle(1,0x6366f1,0.5);g.lineBetween(0,28,0,48);g.fillStyle(0xffffff,0.3);g.fillEllipse(-6,-8,8,12);
    c.add(g);c.setDepth(3);
    var hz=this.add.zone(x,y,44,52).setInteractive({useHandCursor:true});var self=this;
    hz.on("pointerdown",function(){self._popBalloon(c,hz)});
    var speed=60+Math.random()*60+this.popped*2;var balloon={container:c,speed:speed,hitZone:hz};this.balloons.push(balloon);
    this.tweens.add({targets:c,scaleX:1.03,scaleY:0.97,duration:400+Math.random()*200,yoyo:true,repeat:-1,ease:"Sine.easeInOut"});
    this.time.addEvent({delay:16,loop:true,callback:function(){if(c.active){hz.setPosition(c.x,c.y)}else{hz.destroy()}}});
  },
  _popBalloon: function(container,hitZone){
    if(this.gameOver||!container.active)return;var idx=-1;for(var i=0;i<this.balloons.length;i++){if(this.balloons[i].container===container){idx=i;break}}if(idx===-1)return;
    this.balloons.splice(idx,1);this.popped++;this.scoreText.setText("🎈 "+this.popped+" / "+BP_GOAL);this._playPopSound();
    this.tweens.add({targets:container,scaleX:1.5,scaleY:1.5,alpha:0,duration:150,onComplete:function(){container.destroy();hitZone.destroy()}});
    var primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    for(var i=0;i<6;i++){var pg=this.add.graphics();var pc=[primary,secondary,0xfbbf24,0xf472b6][Math.floor(Math.random()*4)];pg.fillStyle(pc,1);pg.fillCircle(container.x,container.y,2+Math.random()*3);pg.setDepth(4);this.tweens.add({targets:pg,x:Phaser.Math.Between(-40,40),y:Phaser.Math.Between(-40,40),alpha:0,duration:400,onComplete:function(){pg.destroy()}})}
    if(this.popped>=BP_GOAL){this.gameOver=true;this.spawnTimer.destroy();this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG})}
  },
  _showGameOver: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    var c=this.add.container(0,0).setDepth(20);c.add(this.add.rectangle(w/2,h/2,w,h,0,0.7));
    c.add(this.add.text(w/2,h/2-30,"¡Se escaparon muchos globos!",{fontFamily:"system-ui,sans-serif",fontSize:"20px",fontStyle:"bold",color:"#f0abfc"}).setOrigin(0.5));
    var btnY=h/2+30,btn=this.add.graphics();btn.fillStyle(primary,1);btn.fillRoundedRect(w/2-80,btnY-18,160,36,8);c.add(btn);
    c.add(this.add.text(w/2,btnY,"Intentar de nuevo",{fontFamily:"system-ui,sans-serif",fontSize:"15px",color:"#ffffff",fontStyle:"bold"}).setOrigin(0.5));
    var self=this;this.add.zone(w/2,btnY,160,36).setDepth(21).setInteractive({useHandCursor:true}).on("pointerdown",function(){self.scene.start("Main",{config:self.gameConfig})});
  },
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}},
  _genPopSound: function(){var mgr=this.sound;if(!this.sound.locked&&mgr.context){try{var ctx=mgr.context,sr=ctx.sampleRate,len=sr*0.1,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0);for(var i=0;i<len;i++){var t=i/sr;d[i]=(Math.random()*2-1)*Math.exp(-t*50)*0.2+Math.sin(800*2*Math.PI*t*Math.exp(-t*20))*0.15}this.cache.audio.add("pop",buf)}catch(e){}}},
  _playPopSound: function(){if(this.cache.audio.exists("pop"))try{this.sound.play("pop",{volume:0.3})}catch(e){}}
});` }

    case 'tilt-labyrinth':
      return { victoryMessage: '¡Recogiste todas las estrellas!', sceneJS: `
var BALL_R=12,STAR_R=10,TOTAL_STARS=10,WALL_T=8;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.ballX=0;this.ballY=0;this.velX=0;this.velY=0;this.stars=[];this.walls=[];this.collected=0;this.gameOver=false;this.paused=false;this.tiltX=0;this.tiltY=0;this.hasGyro=false;this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.stars=[];this.walls=[];this.collected=0;this.gameOver=false;this.paused=false;this.velX=0;this.velY=0;this.tiltX=0;this.tiltY=0;this.hasGyro=false},
  create: function(){
    var w=this.scale.width,h=this.scale.height;this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.ballX=w/2;this.ballY=h-60;this._buildMaze(w,h);this._placeStars(w,h);
    this.gfx=this.add.graphics().setDepth(5);
    this.scoreText=this.add.text(16,16,this._scoreLabel(),{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setDepth(10);
    this.add.text(w/2,50,"Inclina el telefono para mover la bola",{fontFamily:"system-ui,sans-serif",fontSize:"13px",color:"#c084fc",align:"center",wordWrap:{width:w-40}}).setOrigin(0.5).setDepth(10);
    var self=this;
    var DOE=DeviceOrientationEvent;
    if(typeof DOE.requestPermission==="function"){
      this.add.text(w/2,h/2,"Toca para activar\\nel giroscopio",{fontFamily:"system-ui,sans-serif",fontSize:"18px",color:"#f0abfc",align:"center"}).setOrigin(0.5).setDepth(30).setInteractive({useHandCursor:true}).on("pointerdown",function(){DOE.requestPermission().then(function(p){if(p==="granted")self._bindOrientation()}).catch(function(){})});
    }else{this._bindOrientation()}
    this._draw();
  },
  _bindOrientation: function(){var self=this;window.addEventListener("deviceorientation",function(e){if(e.gamma!==null&&e.beta!==null){self.hasGyro=true;self.tiltX=Phaser.Math.Clamp(e.gamma/30,-1,1);self.tiltY=Phaser.Math.Clamp((e.beta-40)/30,-1,1)}})},
  update: function(t,delta){
    if(this.paused||this.gameOver)return;var dt=delta/1000;
    this.velX+=this.tiltX*600*dt;this.velY+=this.tiltY*600*dt;this.velX*=0.92;this.velY*=0.92;
    this.velX=Phaser.Math.Clamp(this.velX,-300,300);this.velY=Phaser.Math.Clamp(this.velY,-300,300);
    var nx=this.ballX+this.velX*dt,ny=this.ballY+this.velY*dt,w=this.scale.width,h=this.scale.height;
    if(nx-BALL_R<0){nx=BALL_R;this.velX=0}if(nx+BALL_R>w){nx=w-BALL_R;this.velX=0}
    if(ny-BALL_R<0){ny=BALL_R;this.velY=0}if(ny+BALL_R>h){ny=h-BALL_R;this.velY=0}
    for(var i=0;i<this.walls.length;i++){var wl=this.walls[i];if(nx+BALL_R>wl.x&&nx-BALL_R<wl.x+wl.w&&ny+BALL_R>wl.y&&ny-BALL_R<wl.y+wl.h){var oL=nx+BALL_R-wl.x,oR=wl.x+wl.w-(nx-BALL_R),oT=ny+BALL_R-wl.y,oB=wl.y+wl.h-(ny-BALL_R),mn=Math.min(oL,oR,oT,oB);if(mn===oL){nx=wl.x-BALL_R;this.velX=0}else if(mn===oR){nx=wl.x+wl.w+BALL_R;this.velX=0}else if(mn===oT){ny=wl.y-BALL_R;this.velY=0}else{ny=wl.y+wl.h+BALL_R;this.velY=0}}}
    this.ballX=nx;this.ballY=ny;
    for(var j=0;j<this.stars.length;j++){var s=this.stars[j];if(!s.alive)continue;if(Phaser.Math.Distance.Between(this.ballX,this.ballY,s.x,s.y)<BALL_R+STAR_R){s.alive=false;this.collected++;this.scoreText.setText(this._scoreLabel());if(this.collected>=TOTAL_STARS){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG});return}}}
    this._draw();
  },
  _buildMaze: function(w,h){var walls=[{x:80,y:120,w:240,h:WALL_T},{x:0,y:200,w:160,h:WALL_T},{x:240,y:200,w:160,h:WALL_T},{x:100,y:280,w:200,h:WALL_T},{x:0,y:360,w:180,h:WALL_T},{x:220,y:360,w:180,h:WALL_T},{x:60,y:440,w:280,h:WALL_T},{x:160,y:160,w:WALL_T,h:80},{x:280,y:240,w:WALL_T,h:80},{x:100,y:320,w:WALL_T,h:80}];for(var i=0;i<walls.length;i++){var wl=walls[i];if(wl.x+wl.w<=w&&wl.y+wl.h<=h)this.walls.push(wl)}},
  _placeStars: function(w,h){var pos=[{x:40,y:90},{x:360,y:90},{x:200,y:160},{x:60,y:240},{x:340,y:240},{x:200,y:320},{x:60,y:400},{x:340,y:400},{x:200,y:480},{x:100,y:540}];for(var i=0;i<pos.length;i++){if(pos[i].x<w&&pos[i].y<h)this.stars.push({x:pos[i].x,y:pos[i].y,alive:true})}},
  _draw: function(){this.gfx.clear();var primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);this.gfx.fillStyle(0x312e81,0.8);for(var i=0;i<this.walls.length;i++){var wl=this.walls[i];this.gfx.fillRoundedRect(wl.x,wl.y,wl.w,wl.h,2)}this.gfx.fillStyle(secondary,1);for(var j=0;j<this.stars.length;j++){var s=this.stars[j];if(s.alive)this._fillStar(this.gfx,s.x,s.y,STAR_R,STAR_R*0.5,5)}this.gfx.fillStyle(primary,1);this.gfx.fillCircle(this.ballX,this.ballY,BALL_R);this.gfx.fillStyle(0xffffff,0.6);this.gfx.fillCircle(this.ballX-3,this.ballY-3,3)},
  _fillStar: function(g,cx,cy,o,inn,pts){var pp=[];for(var i=0;i<pts*2;i++){var r=i%2===0?o:inn;var a=i*Math.PI/pts-Math.PI/2;pp.push(new Phaser.Math.Vector2(cx+Math.cos(a)*r,cy+Math.sin(a)*r))}g.fillPoints(pp,true)},
  _scoreLabel: function(){return "\\u2B50 "+this.collected+" / "+TOTAL_STARS},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}}
});` }

    case 'shake-gift':
      return { victoryMessage: '¡Abriste tu regalo!', sceneJS: `
var SHAKE_GOAL=50,SHAKE_THRESHOLD=15;
var MainScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Main");this.shakeCount=0;this.gameOver=false;this.paused=false;this.particles=[];this.hasMotion=false;this.lastAccel={x:0,y:0,z:0};this.gameConfig=Object.assign({},DEFAULT_CONFIG)},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);this.shakeCount=0;this.gameOver=false;this.paused=false;this.particles=[]},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);this._addStars(w,h);
    this.add.text(w/2,40,"Agita el telefono!",{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc",align:"center"}).setOrigin(0.5).setDepth(10);
    this.boxContainer=this._createBox(w/2,h/2-20,primary);
    this.progressBar=this.add.graphics().setDepth(10);this._drawProgress();
    this.progressText=this.add.text(w/2,h/2+100,this.shakeCount+" / "+SHAKE_GOAL,{fontFamily:"system-ui,sans-serif",fontSize:"18px",color:"#c084fc",fontStyle:"bold"}).setOrigin(0.5).setDepth(10);
    this.msgText=this.add.text(w/2,h-60,"Agita fuerte!",{fontFamily:"system-ui,sans-serif",fontSize:"14px",color:"#a78bfa"}).setOrigin(0.5).setDepth(10);
    this.gfx=this.add.graphics().setDepth(8);
    var self=this;
    var DME=DeviceMotionEvent;
    if(typeof DME.requestPermission==="function"){
      var btn=this.add.text(w/2,h/2+150,"Toca para activar\\nel acelerometro",{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc",align:"center"}).setOrigin(0.5).setDepth(30).setInteractive({useHandCursor:true}).on("pointerdown",function(){DME.requestPermission().then(function(p){if(p==="granted"){self._bindMotion();btn.destroy()}}).catch(function(){})});
    }else{this._bindMotion()}
  },
  _bindMotion: function(){var self=this;window.addEventListener("devicemotion",function(e){var a=e.accelerationIncludingGravity;if(!a||a.x===null)return;self.hasMotion=true;var dx=a.x-self.lastAccel.x,dy=a.y-self.lastAccel.y,dz=a.z-self.lastAccel.z,mag=Math.sqrt(dx*dx+dy*dy+dz*dz);self.lastAccel={x:a.x,y:a.y,z:a.z};if(mag>SHAKE_THRESHOLD&&!self.paused&&!self.gameOver)self._registerShake()})},
  _registerShake: function(){
    if(this.gameOver)return;this.shakeCount++;this.progressText.setText(this.shakeCount+" / "+SHAKE_GOAL);this._drawProgress();
    this.tweens.add({targets:this.boxContainer,x:this.boxContainer.x+Phaser.Math.Between(-8,8),angle:Phaser.Math.Between(-5,5),duration:50,yoyo:true});
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor),secondary=hexToNumber(this.gameConfig.secondaryColor);
    for(var i=0;i<3;i++){this.particles.push({x:w/2+Phaser.Math.Between(-40,40),y:h/2-60,vx:Phaser.Math.Between(-100,100),vy:Phaser.Math.Between(-200,-50),color:Math.random()>0.5?primary:secondary,life:1})}
    if(this.shakeCount<SHAKE_GOAL/3)this.msgText.setText("Sigue agitando!");else if(this.shakeCount<SHAKE_GOAL*2/3)this.msgText.setText("Ya casi!");else this.msgText.setText("Un poco mas!");
    if(this.shakeCount>=SHAKE_GOAL){this.gameOver=true;for(var j=0;j<40;j++){this.particles.push({x:w/2,y:h/2-20,vx:Phaser.Math.Between(-200,200),vy:Phaser.Math.Between(-300,-50),color:[primary,secondary,0xfbbf24,0xf472b6,0x34d399][Phaser.Math.Between(0,4)],life:2})}var self=this;this.time.delayedCall(1500,function(){self.scene.start("Victory",{config:self.gameConfig,victoryMessage:VICTORY_MSG})})}
  },
  update: function(t,delta){
    if(this.paused)return;var dt=delta/1000;this.gfx.clear();
    for(var i=this.particles.length-1;i>=0;i--){var p=this.particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.life-=dt;if(p.life<=0){this.particles.splice(i,1);continue}this.gfx.fillStyle(p.color,p.life);this.gfx.fillRect(p.x-3,p.y-3,6,6)}
  },
  _drawProgress: function(){var w=this.scale.width,barW=240,barH=16,x=(w-barW)/2,y=this.scale.height/2+70,pct=Math.min(this.shakeCount/SHAKE_GOAL,1);this.progressBar.clear();this.progressBar.fillStyle(0x312e81,1);this.progressBar.fillRoundedRect(x,y,barW,barH,8);if(pct>0){this.progressBar.fillStyle(hexToNumber(this.gameConfig.primaryColor),1);this.progressBar.fillRoundedRect(x,y,barW*pct,barH,8)}},
  _createBox: function(x,y,color){var c=this.add.container(x,y).setDepth(5);var g=this.add.graphics();g.fillStyle(color,1);g.fillRoundedRect(-50,-20,100,70,6);g.fillStyle(Phaser.Display.Color.IntegerToColor(color).brighten(30).color,1);g.fillRoundedRect(-55,-30,110,25,6);g.fillStyle(0xfbbf24,1);g.fillRect(-5,-30,10,100);g.fillRect(-55,10,110,10);g.fillEllipse(-15,-40,20,16);g.fillEllipse(15,-40,20,16);c.add(g);return c},
  _addStars: function(w,h){var g=this.add.graphics();for(var i=0;i<20;i++){g.fillStyle(0xc084fc,0.1+Math.random()*0.2);g.fillCircle(Math.random()*w,Math.random()*h,0.5+Math.random()*1)}}
});` }

    default: // catch-hearts
      return { victoryMessage: '¡Atrapaste todos los corazones!', sceneJS: `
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
  _winGame: function(){this.gameOver=true;this.scene.start("Victory",{config:this.gameConfig,victoryMessage:VICTORY_MSG})},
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
});` }
  }
}

export function generateStandaloneHTML(config: GameConfig, gameName: string, gameType?: string): string {
  const { sceneJS: mainSceneJS, victoryMessage } = getMainSceneJS(gameType ?? 'catch-hearts')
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
<script src="https://cdnjs.cloudflare.com/ajax/libs/phaser/3.80.1/phaser.min.js" integrity="sha384-Fi7F0CYQBHYa+s2vvYJeiqvOQf3tuZ28vafRGXvMt7ijxNTVf3+eXPkNRIUi9JD2" crossorigin="anonymous"></script>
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

var VICTORY_MSG = ${JSON.stringify(victoryMessage)};

` + mainSceneJS + `

var VictoryScene = new Phaser.Class({
  Extends: Phaser.Scene,
  initialize: function(){Phaser.Scene.call(this,"Victory");this.gameConfig=Object.assign({},DEFAULT_CONFIG);this.victoryMessage=VICTORY_MSG},
  init: function(data){if(data.config)this.gameConfig=Object.assign({},DEFAULT_CONFIG,data.config);if(data.victoryMessage)this.victoryMessage=data.victoryMessage},
  create: function(){
    var w=this.scale.width,h=this.scale.height,primary=hexToNumber(this.gameConfig.primaryColor);
    this.add.rectangle(w/2,h/2,w,h,0x1e1b4b).setOrigin(0.5);
    this._spawnFloatingHearts(w,h,primary);
    var cy=h/2;
    this.add.text(w/2,cy-80,"¡"+this.gameConfig.recipientName+"!",{fontFamily:"system-ui,sans-serif",fontSize:"28px",fontStyle:"bold",color:"#ffffff"}).setOrigin(0.5);
    this.add.text(w/2,cy-40,this.victoryMessage,{fontFamily:"system-ui,sans-serif",fontSize:"16px",color:"#f0abfc"}).setOrigin(0.5);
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
