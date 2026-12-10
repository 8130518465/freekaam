(function(){
"use strict";
const $ = id => document.getElementById(id);
const bridge = window.LittleBloomBridge;
if (!document.querySelector(".app") || !bridge) return;
const t=(en,hi)=>(bridge.snapshot().lang==="hi"?hi:en);
const esc=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const worlds=[
{id:"letter-lab",number:"01",title:"Letter Forest",hi:"अक्षर वन",desc:"Letters, sounds & first words",hiDesc:"अक्षर, ध्वनियाँ और पहले शब्द",emoji:"🌳",bg:"linear-gradient(145deg,#def7e9,#c8f1dc)"},
{id:"number-safari",number:"02",title:"Number Safari",hi:"नंबर सफारी",desc:"Count, compare & discover",hiDesc:"गिनती, तुलना और खोज",emoji:"🦁",bg:"linear-gradient(145deg,#fff0c8,#ffdf9c)"},
{id:"memory-garden",number:"03",title:"Memory Garden",hi:"यादों का बगीचा",desc:"Find pairs & train your brain",hiDesc:"जोड़े मिलाओ, याददाश्त बढ़ाओ",emoji:"🦋",bg:"linear-gradient(145deg,#e7e2ff,#d7d0ff)"},
{id:"pattern-train",number:"04",title:"Puzzle Planet",hi:"पहेली ग्रह",desc:"Patterns, logic & clever clues",hiDesc:"पैटर्न, तर्क और सुराग",emoji:"🪐",bg:"linear-gradient(145deg,#e2efff,#cfe6ff)"},
{id:"color-lab",number:"05",title:"Colour Cove",hi:"रंगों की खाड़ी",desc:"Colours, objects & creativity",hiDesc:"रंग, चीज़ें और रचनात्मकता",emoji:"🎨",bg:"linear-gradient(145deg,#ffe4ef,#ffd2e2)"}
];
const gameCards=[
{id:"letter-lab",title:"Letter Pop",hi:"अक्षर पॉप",desc:"Find the matching letter",hiDesc:"सही अक्षर पहचानो",emoji:"🔤",bg:"#fff0df",minutes:"4 MIN"},
{id:"number-safari",title:"Number Safari",hi:"नंबर सफारी",desc:"Count the little creatures",hiDesc:"छोटे जीवों को गिनो",emoji:"🦁",bg:"#fff4d5",minutes:"5 MIN"},
{id:"memory-garden",title:"Memory Garden",hi:"यादों का बगीचा",desc:"Flip cards and find pairs",hiDesc:"कार्ड पलटो और जोड़े खोजो",emoji:"🦋",bg:"#f0edff",minutes:"5 MIN"},
{id:"pattern-train",title:"Pattern Train",hi:"पैटर्न ट्रेन",desc:"What comes next?",hiDesc:"आगे क्या आएगा?",emoji:"🚂",bg:"#eaf4ff",minutes:"4 MIN"},
{id:"color-lab",title:"Colour Lab",hi:"रंग प्रयोगशाला",desc:"Match colours to everyday things",hiDesc:"रंगों को चीज़ों से मिलाओ",emoji:"🎨",bg:"#ffedf3",minutes:"4 MIN"}
];
const home=document.getElementById("view-home"),main=document.querySelector(".main"),sidebar=document.getElementById("sideNav"),mobile=document.getElementById("mobileNav");
if(sidebar&&!sidebar.querySelector('[data-view="world"]'))sidebar.insertAdjacentHTML("beforeend",'<button data-view="world"><span class="ico">🗺️</span>Adventure World</button>');
if(mobile&&!mobile.querySelector('[data-view="world"]'))mobile.insertAdjacentHTML("beforeend",'<button data-view="world"><span>🗺️</span>World</button>');
if(home&&!document.getElementById("lbHomeLaunch")){
 const hero=home.querySelector(".hero");
 if(hero)hero.insertAdjacentHTML("afterend",'<div class="lb-home-launch" id="lbHomeLaunch"><div class="lb-launch-copy"><div class="lb-launch-kicker">YOUR NEXT BIG ADVENTURE</div><h2>Five playful worlds. A thousand little discoveries.</h2><p>Explore letter forests, number safaris and puzzle planets. Every game helps your journey grow.</p><button class="lb-launch-btn" type="button" data-go="world">Explore Adventure World&nbsp; →</button></div><div class="lb-launch-art" aria-hidden="true"><span>🌳</span><span>🦁</span><span>🪐</span></div></div>');
 const oldCta=home.querySelector(".hero [data-go='learn']");if(oldCta){oldCta.dataset.go="world";oldCta.textContent="Enter Adventure World →";}
}
if(main&&!document.getElementById("view-world")){
 const section=document.createElement("section");section.className="view lb-page";section.id="view-world";
 section.innerHTML='<div class="lb-world-top"><div><div class="lb-world-kicker">LITTLEBLOOM ADVENTURE CLUB</div><h1>'+t("Choose your world","अपनी दुनिया चुनो")+' ✨</h1><p>'+t("A playful learning journey made for curious minds. Explore at your own pace.","जिज्ञासु बच्चों के लिए खेल-खेल में सीखने का सफर। अपनी गति से आगे बढ़ो।")+'</p></div><div class="lb-player-chip"><div class="lb-player-face">🦊</div><div><strong id="lbPlayerName">Little Explorer</strong><small id="lbPlayerLevel">Level 1 · Star collector</small></div></div></div>'+
 '<div class="lb-level-banner"><div class="lb-level-copy"><div class="lb-level-meta" id="lbLevelMeta">LEVEL 1 · LITTLE EXPLORER</div><h2 id="lbLevelTitle">'+t("Your journey is just beginning!","तुम्हारा सफर शुरू हो रहा है!")+'</h2><p id="lbLevelText">'+t("Earn stars by playing, reading and discovering.","खेलकर, पढ़कर और नई चीज़ें खोजकर सितारे कमाओ।")+'</p><div class="lb-xp-track"><i id="lbXpBar" style="width:0%"></i></div><div class="lb-xp-caption" id="lbXpCaption">0 / 10 stars to the next level</div></div><div class="lb-level-art" aria-hidden="true">🦊🌟</div></div>'+
 '<div class="lb-section-title"><div><h2>'+t("Explore the learning map","सीखने का नक्शा देखो")+'</h2><p>'+t("Pick an island and jump into a mini adventure.","किसी दुनिया को चुनो और नया खेल शुरू करो।")+'</p></div><span class="lb-section-pill" id="lbWorldCount">5 WORLDS</span></div>'+
 '<div class="lb-map-wrap"><div class="lb-world-grid" id="lbWorldGrid"></div></div>'+
 '<div class="lb-world-lower"><div class="lb-panel"><div class="lb-panel-head"><h3>'+t("Today's little quests","आज के छोटे मिशन")+'</h3><span>'+t("JUST FOR FUN","मज़े के लिए")+'</span></div><div id="lbQuestList"></div></div><div class="lb-streak-card"><div class="lb-streak-art">🔥</div><div><h3 id="lbStreakTitle">'+t("Keep your learning spark alive!","सीखने की चमक बनाए रखो!")+'</h3><p id="lbStreakText">'+t("A few joyful minutes each day can build a lovely habit. No rush, just progress.","हर दिन कुछ मज़ेदार मिनट अच्छी आदत बना सकते हैं। जल्दी नहीं, बस आगे बढ़ते रहो।")+'</p></div></div></div>'+
 '<div class="lb-section-title"><div><h2>'+t("Mini-game arcade","मिनी गेम आर्केड")+'</h2><p>'+t("Five different ways to play, think and learn.","खेलने, सोचने और सीखने के पाँच अलग तरीके।")+'</p></div><span class="lb-section-pill">PLAY • LEARN • REPEAT</span></div>'+
 '<div class="lb-game-grid" id="lbGameGrid"></div>'+
 '<div class="lb-section-title"><div><h2>'+t("Your sticker collection","तुम्हारे इनाम")+'</h2><p>'+t("Little achievements for every big effort.","हर कोशिश के लिए छोटा-सा इनाम।")+'</p></div></div><div class="lb-reward-row" id="lbRewards"></div>'+
 '<p class="footer-note">'+t("Learning is a journey, not a race. Grown-ups can review progress in Parent Dashboard.","सीखना एक सफर है, दौड़ नहीं। बड़े लोग Parent Dashboard में प्रगति देख सकते हैं।")+'</p>';
 main.appendChild(section);
}
if(!document.getElementById("lbGameModal"))document.body.insertAdjacentHTML("beforeend",'<div class="lb-game-modal" id="lbGameModal" role="dialog" aria-modal="true" aria-labelledby="lbGameTitle"><div class="lb-game-box"><div class="lb-game-head"><div class="lb-game-brand"><div class="lb-game-badge" id="lbGameBadge">🎮</div><div><h2 id="lbGameTitle">Mini game</h2><p id="lbGameSubtitle">LittleBloom Adventure Club</p></div></div><button class="lb-game-close" type="button" id="lbGameClose" aria-label="Close game">×</button></div><div class="lb-game-progress"><i id="lbGameProgress" style="width:0%"></i></div><div class="lb-game-stage" id="lbGameStage"></div></div></div>');
function snap(){return bridge.snapshot();}
function renderWorld(){
 const p=snap(),stars=Number(p.stars)||0,level=1+Math.floor(stars/10),within=stars%10;
 if($("lbPlayerName"))$("lbPlayerName").textContent=p.name||"Little Explorer";
 if($("lbPlayerLevel"))$("lbPlayerLevel").textContent=t("Level ","स्तर ")+level+" · "+t("Star collector","सितारों का दोस्त");
 if($("lbLevelMeta"))$("lbLevelMeta").textContent=t("LEVEL "+level+" · LITTLE EXPLORER","स्तर "+level+" · नन्हा खोजी");
 if($("lbLevelTitle"))$("lbLevelTitle").textContent=level===1?t("Your journey is just beginning!","तुम्हारा सफर शुरू हो रहा है!"):t("Look how far you have grown!","देखो तुम कितने आगे बढ़ गए!");
 if($("lbLevelText"))$("lbLevelText").textContent=t("Collect stars by playing games and completing lessons.","खेल और पाठ पूरे करके सितारे इकट्ठा करो।");
 if($("lbXpBar"))$("lbXpBar").style.width=(within*10)+"%";
 if($("lbXpCaption"))$("lbXpCaption").textContent=within+" / 10 "+t("stars to the next level","अगले स्तर के लिए सितारे");
 if($("lbWorldCount"))$("lbWorldCount").textContent="5 "+t("WORLDS","दुनियाएँ");
 const grid=$("lbWorldGrid");
 if(grid)grid.innerHTML=worlds.map(w=>{
  const done=(p.ids||[]).some(id=>String(id).indexOf("adventure:"+w.id+":")===0),progress=done?100:0;
  return '<button type="button" class="lb-world-tile" data-lb-game="'+w.id+'"><div class="lb-world-art" style="background:'+w.bg+'"><span class="lb-world-num">'+t("WORLD ","दुनिया ")+w.number+'</span>'+w.emoji+'</div><h3>'+t(w.title,w.hi)+'</h3><p>'+t(w.desc,w.hiDesc)+'</p><div class="lb-tile-progress"><span>'+(done?t("Visited","देख लिया"):t("Ready to explore","चलो खेलें"))+'</span><b>'+(done?"✓":t("PLAY →","खेलो →"))+'</b></div><div class="lb-tile-track"><i style="width:'+progress+'%"></i></div></button>';
 }).join("");
 const gameGrid=$("lbGameGrid");
 if(gameGrid)gameGrid.innerHTML=gameCards.map(g=>{
  const done=(p.ids||[]).some(id=>String(id).indexOf("adventure:"+g.id+":")===0);
  return '<button type="button" class="lb-game-card" data-lb-game="'+g.id+'"><div class="lb-game-art" style="background:'+g.bg+'">'+g.emoji+'</div><h3>'+t(g.title,g.hi)+'</h3><p>'+t(g.desc,g.hiDesc)+'</p><div class="lb-game-foot"><span>'+g.minutes+'</span><b>'+(done?t("Play again ↗","फिर खेलो ↗"):t("PLAY →","खेलो →"))+'</b></div></button>';
 }).join("");
 const quests=$("lbQuestList");
 if(quests){
  const today=(p.history||[]),key=new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0")+"-"+String(new Date().getDate()).padStart(2,"0");
  const gameToday=today.filter(x=>String(x.id||"").indexOf("adventure:")===0&&x.date===key).length;
  const storyToday=today.filter(x=>String(x.id||"").indexOf("story:")===0&&x.date===key).length;
  const items=[
   {icon:"🎮",title:t("Play one mini-game","एक मिनी गेम खेलो"),sub:t("Try any world in the arcade","आर्केड में कोई भी दुनिया चुनो"),done:gameToday>0},
   {icon:"📖",title:t("Enjoy a story","एक कहानी पढ़ो"),sub:t("Visit the Story Garden","Story Garden में जाओ"),done:storyToday>0},
   {icon:"⭐",title:t("Collect three stars","तीन सितारे कमाओ"),sub:t("Keep trying and learning","कोशिश करते रहो और सीखो"),done:stars>=3}
  ];
  quests.innerHTML=items.map(q=>'<div class="lb-quest"><div class="lb-quest-icon">'+q.icon+'</div><div class="lb-quest-copy"><strong>'+q.title+'</strong><small>'+q.sub+'</small></div><span class="lb-quest-state '+(q.done?"":"pending")+'">'+(q.done?t("DONE ✓","पूरा ✓"):t("TO DO","बाकी"))+'</span></div>').join("");
 }
 if($("lbStreakText"))$("lbStreakText")["textContent"]=(Number(p.streak)||0)>0?t("You have a "+p.streak+" day learning streak. Keep the fun going!","तुम लगातार "+p.streak+" दिन से सीख रहे हो। मज़ा जारी रखो!"):t("A few joyful minutes each day can build a lovely habit. No rush, just progress.","हर दिन कुछ मज़ेदार मिनट अच्छी आदत बना सकते हैं। जल्दी नहीं, बस आगे बढ़ते रहो।");
 const earned=[
  {icon:"🌱",name:t("First Sprout","पहली कोंपल"),yes:(p.lessons||0)>=1,sub:t("Finish a lesson","एक पाठ पूरा करो")},
  {icon:"⭐",name:t("Star Collector","सितारे जमा करो"),yes:stars>=5,sub:t("Earn five stars","पाँच सितारे कमाओ")},
  {icon:"📚",name:t("Story Explorer","कहानी खोजी"),yes:(p.storiesRead||[]).length>0,sub:t("Read a story","कहानी पढ़ो")},
  {icon:"🧩",name:t("Game Adventurer","खेल खोजी"),yes:(p.ids||[]).some(id=>String(id).indexOf("adventure:")===0),sub:t("Finish a mini-game","मिनी गेम पूरा करो")}
 ];
 if($("lbRewards"))$("lbRewards").innerHTML=earned.map(r=>'<div class="lb-reward '+(r.yes?"earned":"")+'"><span>'+r.icon+'</span><strong>'+r.name+'</strong><small>'+(r.yes?t("Unlocked","मिल गया"):r.sub)+'</small></div>').join("");
}
function shuffle(arr){return arr.slice().sort(()=>Math.random()-.5);}
function localChoice(value){const hindi={Yellow:"पीला",Green:"हरा",Blue:"नीला",Red:"लाल",Orange:"नारंगी",Purple:"बैंगनी",Pink:"गुलाबी",Black:"काला",White:"सफेद"};return snap().lang==="hi"?(hindi[value]||value):value;}
const questions={
"letter-lab":[
{q:"Find the little letter for A.",h:"A का छोटा अक्षर चुनो।",visual:"A",answer:"a",choices:["a","e","o"],say:"A, a"},
{q:"Which letter starts the word BIRD?",h:"BIRD शब्द किस अक्षर से शुरू होता है?",visual:"🐦  BIRD",answer:"B",choices:["D","B","P"],say:"Bird starts with B"},
{q:"Find the little letter for M.",h:"M का छोटा अक्षर चुनो।",visual:"M",answer:"m",choices:["n","m","w"],say:"M, m"},
{q:"Which letter starts the word SUN?",h:"SUN शब्द किस अक्षर से शुरू होता है?",visual:"☀️  SUN",answer:"S",choices:["C","S","T"],say:"Sun starts with S"},
{q:"Find the little letter for T.",h:"T का छोटा अक्षर चुनो।",visual:"T",answer:"t",choices:["f","l","t"],say:"T, t"}
],
"number-safari":[
{q:"How many little stars can you see?",h:"कितने छोटे सितारे दिख रहे हैं?",visual:"⭐",count:3,answer:"3",choices:["2","3","4"]},
{q:"Count the happy butterflies.",h:"खुश तितलियों को गिनो।",visual:"🦋",count:5,answer:"5",choices:["4","5","6"]},
{q:"How many apples are here?",h:"यहाँ कितने सेब हैं?",visual:"🍎",count:2,answer:"2",choices:["1","2","3"]},
{q:"Count the little fish.",h:"छोटी मछलियों को गिनो।",visual:"🐠",count:4,answer:"4",choices:["3","4","5"]},
{q:"How many suns are shining?",h:"कितने सूरज चमक रहे हैं?",visual:"☀️",count:6,answer:"6",choices:["5","6","7"]}
],
"pattern-train":[
{q:"What comes next in the pattern?",h:"इस पैटर्न में आगे क्या आएगा?",visual:"🍎　🍌　🍎　?",answer:"🍌",choices:["🍎","🍌","🍇"]},
{q:"Complete the shape train.",h:"आकारों की ट्रेन पूरी करो।",visual:"🔺　🔵　🔺　?",answer:"🔵",choices:["🔺","🔵","🟩"]},
{q:"What comes next?",h:"आगे क्या आएगा?",visual:"🐱　🐶　🐱　?",answer:"🐶",choices:["🐱","🐶","🐰"]},
{q:"Find the missing number.",h:"छूटी हुई संख्या बताओ।",visual:"2　4　6　?",answer:"8",choices:["7","8","9"]},
{q:"Finish the pattern.",h:"पैटर्न पूरा करो।",visual:"🌞　🌙　🌞　?",answer:"🌙",choices:["⭐","🌙","🌞"]}
],
"color-lab":[
{q:"What colour is a banana?",h:"केले का रंग क्या होता है?",visual:"🍌",answer:"Yellow",choices:["Yellow","Blue","Red"]},
{q:"What colour is fresh grass?",h:"हरी घास का रंग क्या होता है?",visual:"🌱",answer:"Green",choices:["Pink","Green","Purple"]},
{q:"What colour is the sky on a clear day?",h:"साफ दिन में आसमान का रंग क्या होता है?",visual:"🌤️",answer:"Blue",choices:["Orange","Blue","Brown"]},
{q:"What colour is a strawberry?",h:"स्ट्रॉबेरी का रंग क्या होता है?",visual:"🍓",answer:"Red",choices:["Red","Yellow","Green"]},
{q:"What colour is a ripe orange?",h:"पका संतरा किस रंग का होता है?",visual:"🍊",answer:"Orange",choices:["Purple","Orange","Blue"]}
]};
let current=null;
function setProgress(done,total){const bar=$("lbGameProgress");if(bar)bar.style.width=Math.min(100,Math.round(done/total*100))+"%";}
function openGame(id){
 const card=gameCards.find(g=>g.id===id);if(!card)return;
 current={id:id,card:card,index:0,score:0,answered:false,locked:false,attempts:0};
 if(id==="memory-garden"){const pairs=["🍎","🐸","🚀","🌈","🐠","🌻"];current.cards=shuffle(pairs.concat(pairs).map((v,i)=>({key:v,index:i,matched:false,flipped:false})));current.pairs=0;}
 $("lbGameBadge").textContent=card.emoji;$("lbGameTitle").textContent=t(card.title,card.hi);$("lbGameSubtitle").textContent=t("A LittleBloom mini adventure","LittleBloom का छोटा रोमांच");$("lbGameModal").classList.add("open");renderGame();
}
function renderGame(){
 if(!current)return;const stage=$("lbGameStage");
 if(current.id==="memory-garden"){renderMemory();return;}
 const qs=questions[current.id],q=qs[current.index];current.answered=false;setProgress(current.index,qs.length);
 const choices=shuffle(q.choices).map(v=>'<button class="lb-choice" type="button" data-lb-choice="'+esc(v)+'">'+esc(localChoice(v))+'</button>').join("");
 let visual=q.visual;if(q.count)visual=Array.from({length:q.count},()=>'<span class="lb-count-thing">'+q.visual+'</span>').join("");
 stage.innerHTML='<div class="lb-game-meta"><span>'+t("CHALLENGE","चुनौती")+' '+(current.index+1)+' / '+qs.length+'</span><span>'+t("NO TIMER · JUST FUN","कोई टाइमर नहीं · बस मज़ा")+'</span></div><h2 class="lb-game-question">'+t(q.q,q.h)+'</h2><p class="lb-game-hint">'+t("Take your time. You can try again!","आराम से सोचो। फिर से कोशिश कर सकते हो!")+'</p><div class="lb-game-visual">'+visual+'</div><button type="button" class="lb-listen" data-lb-speak="'+esc(q.say||q.q)+'">🔊 '+t("Listen","सुनो")+'</button><div class="lb-game-options">'+choices+'</div><div class="lb-game-feedback" id="lbGameFeedback" aria-live="polite"></div><button class="lb-game-next" id="lbGameNext" type="button" disabled>'+t("Choose your answer","अपना जवाब चुनो")+'</button>';
}
function renderMemory(){
 const stage=$("lbGameStage"),done=current.pairs||0;setProgress(done,6);
 stage.innerHTML='<div class="lb-game-meta"><span>'+t("FIND THE MATCHING PAIRS","सही जोड़े खोजो")+'</span><span>'+done+' / 6 '+t("PAIRS","जोड़े")+'</span></div><h2 class="lb-game-question">'+t("Turn over two cards. Do they match?","दो कार्ड पलटो। क्या वे एक जैसे हैं?")+'</h2><p class="lb-game-hint">'+t("Remember where each picture is hiding.","याद रखो हर तस्वीर कहाँ छिपी है।")+'</p><div class="lb-memory-grid">'+current.cards.map((c,i)=>'<button type="button" class="lb-memory-card '+(c.flipped||c.matched?"revealed ":"")+(c.matched?"matched":"")+'" data-lb-card="'+i+'" aria-label="'+(c.flipped||c.matched?c.key:"Hidden card")+'">'+(c.flipped||c.matched?c.key:"✦")+'</button>').join("")+'</div><div class="lb-game-feedback">'+t("Pairs found: ","मिले हुए जोड़े: ")+done+'</div>';
}
function chooseOption(value){
 if(!current||current.id==="memory-garden"||current.answered)return Promise.resolve(false);
 const q=questions[current.id][current.index],feedback=$("lbGameFeedback");
 if(String(value)===String(q.answer)){
  current.answered=true;current.score++;document.querySelectorAll(".lb-choice").forEach(btn=>{btn.disabled=true;if(btn.dataset.lbChoice===String(q.answer))btn.classList.add("correct");});
  feedback.textContent=t("Brilliant! You got it! ✨","शाबाश! बिल्कुल सही! ✨");$("lbGameNext").disabled=false;$("lbGameNext").textContent=current.index===questions[current.id].length-1?t("Collect your stars ✨","सितारे जमा करो ✨"):t("Next challenge →","अगली चुनौती →");return Promise.resolve(true);
 }
 feedback.textContent=t("Good try! Have another go. 💛","अच्छी कोशिश! एक बार और सोचो। 💛");feedback.classList.add("try");return Promise.resolve(false);
}
async function nextRound(){
 if(!current||!current.answered)return;const total=questions[current.id].length;
 if(current.index<total-1){current.index++;renderGame();return;}
 await finishGame(current.score,total);
}
function flipCard(index){
 if(!current||current.id!=="memory-garden"||current.locked)return;
 const c=current.cards[index];if(!c||c.matched||c.flipped)return;c.flipped=true;
 const open=current.cards.filter(item=>item.flipped&&!item.matched);renderMemory();
 if(open.length===2){
  current.attempts++;
  if(open[0].key===open[1].key){open.forEach(item=>item.matched=true);current.pairs++;current.score++;renderMemory();if(current.pairs===6)finishGame(current.score,6);}
  else{const game=current;game.locked=true;window.setTimeout(()=>{if(current!==game)return;open.forEach(item=>item.flipped=false);game.locked=false;renderMemory();},720);}
 }
}
async function finishGame(score,total){
 if(!current)return;const gameId=current.id,percent=Math.round(score/total*100),stars=percent>=90?3:percent>=60?2:1;current.done=true;setProgress(total,total);
 $("lbGameStage").innerHTML='<div class="lb-game-result"><div class="lb-result-emoji">🏆</div><div class="lb-world-kicker">'+t("ADVENTURE COMPLETE","रोमांच पूरा हुआ")+'</div><h2>'+t("You did it, ","तुमने कर दिखाया, ")+esc(snap().name||"Explorer")+'!</h2><p>'+t("You solved ","तुमने हल कीं ")+score+' / '+total+' '+t("challenges. Every try helps you grow.","चुनौतियाँ। हर कोशिश तुम्हें आगे बढ़ाती है।")+'</p><div class="lb-result-stars">'+("⭐".repeat(stars))+'</div><p>'+t("You earned "+stars+" stars for your journey.","तुम्हारे सफर के लिए "+stars+" सितारे!")+'</p><div class="lb-result-actions"><button class="lb-play-again" id="lbReplay" type="button">'+t("Play again","फिर खेलो")+'</button><button class="lb-back-worlds" id="lbBack" type="button">'+t("Back to worlds","दुनिया पर लौटो")+'</button></div></div>';
 try{await bridge.completeAdventure(gameId,stars,percent,5);}catch(error){console.warn("Adventure progress could not sync:",error);}
 renderWorld();$("lbReplay").addEventListener("click",()=>openGame(gameId));$("lbBack").addEventListener("click",closeGame);
}
function closeGame(){const modal=$("lbGameModal");if(modal)modal.classList.remove("open");current=null;if("speechSynthesis"in window)window.speechSynthesis.cancel();}
function say(text){if(!("speechSynthesis"in window)||!text)return;window.speechSynthesis.cancel();const utter=new SpeechSynthesisUtterance(text);utter.lang=snap().lang==="hi"?"hi-IN":"en-IN";utter.rate=.88;window.speechSynthesis.speak(utter);}
document.addEventListener("click",event=>{
 const game=event.target.closest("[data-lb-game]");if(game){openGame(game.dataset.lbGame);return;}
 const choice=event.target.closest("[data-lb-choice]");if(choice){chooseOption(choice.dataset.lbChoice);return;}
 if(event.target.closest("#lbGameNext")){nextRound();return;}
 const card=event.target.closest("[data-lb-card]");if(card){flipCard(Number(card.dataset.lbCard));return;}
 const speaker=event.target.closest("[data-lb-speak]");if(speaker){say(speaker.dataset.lbSpeak);return;}
 if(event.target.closest("#lbGameClose")){closeGame();return;}
});
document.addEventListener("click",event=>{const nav=event.target.closest('[data-view="world"],[data-go="world"]');if(nav)window.setTimeout(renderWorld,0);});
if($("lbGameModal"))$("lbGameModal").addEventListener("click",event=>{if(event.target===$("lbGameModal"))closeGame();});
window.LittleBloomExperience={render:renderWorld,start:openGame,choose:chooseOption,next:nextRound,flip:flipCard,state:()=>current?{id:current.id,index:current.index,score:current.score,rounds:questions[current.id]||[],cards:current.cards?.map(c=>c.key)||[],done:!!current.done}:null,close:closeGame};
const languageButton=$("langBtn");if(languageButton)languageButton.addEventListener("click",()=>window.setTimeout(renderWorld,0));
renderWorld();
})();