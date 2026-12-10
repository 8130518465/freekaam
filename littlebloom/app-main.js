
(function(){
"use strict";
const $=id=>document.getElementById(id);
const STORE="littlebloom.v1";
const defaultState={name:"Aarav",age:"5-6",lang:"en",stars:0,completed:[],storiesRead:[],studyCompleted:[],activityDays:[],minutes:0,history:[],lastDate:"",streak:0,bestStreak:0,started:false};
let state=loadState(),activeActivity=null,quizQuestions=[],questionIndex=0,correctCount=0,answered=false,deferredInstall=null,activeStory=null;
const learningLibrary=Array.isArray(window.LITTLEBLOOM_LEARNING_LIBRARY)?window.LITTLEBLOOM_LEARNING_LIBRARY:[];
let activeStudyLesson=null;
function loadState(){try{return Object.assign({},defaultState,JSON.parse(localStorage.getItem(STORE)||"{}"))}catch(e){return Object.assign({},defaultState)}}
function save(){const cloudChildActive=Boolean(supa&&cloudUser&&activeCloudChildId&&(cloudProfile?.role==="parent"||!cloudProfile));if(!cloudChildActive)localStorage.setItem(STORE,JSON.stringify(state));renderStats()}
function today(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function localDateKey(value){const d=value instanceof Date?value:new Date(value);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function currentProgressSnapshot(){
  const cloudMode=Boolean(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId);
  const localStudyHistory=(state.studyCompleted||[]).map(id=>{const unit=learningLibrary.flatMap(course=>course.units).find(item=>item.id===id);return {id:"lesson_"+id,subject:unit?.subject||"World",date:today(),stars:0,duration_minutes:unit?studyChapterDuration(unit.levels[state.age],getStudyDepth(unit.id,state.age)):8}});
  const history=cloudMode?cloudChildProgress.map(p=>({id:p.activity_id,subject:p.subject||"World",date:localDateKey(p.completed_at),stars:Number(p.stars)||0,duration_minutes:Number(p.duration_minutes)||0})):[...state.history,...localStudyHistory];
  const ids=[...new Set(history.map(x=>x.id).filter(Boolean))];
  const dayKeys=new Set(cloudMode?history.map(x=>x.date):state.activityDays);
  let streak=0;
  if(dayKeys.size){
    const cursor=new Date();
    if(!dayKeys.has(localDateKey(cursor)))cursor.setDate(cursor.getDate()-1);
    while(dayKeys.has(localDateKey(cursor))&&streak<365){streak++;cursor.setDate(cursor.getDate()-1)}
  }
  const storiesRead=cloudMode?history.filter(x=>x.id.startsWith("story:")).map(x=>x.id.slice(6)):(state.storiesRead||[]);
  const selected=cloudMode?cloudChildren.find(c=>c.id===activeCloudChildId):null;
  return {cloudMode,history,ids,dayKeys,storiesRead,lessons:history.length,
    stars:cloudMode?history.reduce((n,x)=>n+x.stars,0):state.stars,
    minutes:cloudMode?history.reduce((n,x)=>n+x.duration_minutes,0):state.minutes,
    streak:cloudMode?streak:state.streak,childName:selected?.display_name||state.name};
}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
function subjectName(s){return state.lang==="hi"?({English:"अंग्रेज़ी",Hindi:"हिंदी",Maths:"गणित",World:"मेरी दुनिया",Games:"खेल"}[s]||s):s}
const activities=[
{id:"letters",title:"Letter Sound Safari",hi:"अक्षर ध्वनि सफ़ारी",subject:"English",emoji:"🔤",bg:"#fff0e4",desc:"Find the first sound in a friendly word.",level:"Beginner",duration:"5 min",questions:[["Which letter does Apple begin with?","A",["A","B","C","D"],"🍎"],["Which letter does Ball begin with?","B",["A","B","D","M"],"⚽"],["Which letter does Cat begin with?","C",["C","K","S","T"],"🐱"],["Which letter does Dog begin with?","D",["B","D","G","P"],"🐶"],["Which letter does Sun begin with?","S",["C","S","T","R"],"☀️"]]},
{id:"hindi",title:"Hindi Swar Garden",hi:"हिंदी स्वर बग़ीचा",subject:"Hindi",emoji:"अ",bg:"#f0edff",desc:"Meet Hindi vowels and familiar words.",level:"Beginner",duration:"5 min",questions:[["अ से कौन-सा शब्द शुरू होता है?","अनार",["अनार","कमल","मछली","घर"],"🍎"],["आ से कौन-सा शब्द शुरू होता है?","आम",["इमली","आम","उल्लू","कमल"],"🥭"],["इ से कौन-सा शब्द शुरू होता है?","इमली",["आम","उल्लू","इमली","घर"],"🌿"],["उ से कौन-सा शब्द शुरू होता है?","उल्लू",["कमल","उल्लू","आम","अनार"],"🦉"]]},
{id:"numbers",title:"Number Picnic",hi:"अंकों की पिकनिक",subject:"Maths",emoji:"🔢",bg:"#e8f3ff",desc:"Count objects and discover numbers.",level:"Beginner",duration:"5 min",questions:[["How many stars? ⭐ ⭐ ⭐","3",["2","3","4","5"],"⭐"],["What comes after 5?","6",["4","5","6","7"],"🔢"],["How many sides does a triangle have?","3",["2","3","4","5"],"🔺"],["Which is the smallest number?","1",["1","3","5","7"],"🌱"],["What is 2 + 1?","3",["2","3","4","5"],"🧮"]]},
{id:"shapes",title:"Shape Detective",hi:"आकार जासूस",subject:"Maths",emoji:"🔺",bg:"#f0f8e9",desc:"Spot shapes in the world around you.",level:"Beginner",duration:"4 min",questions:[["Which shape has 3 sides?","Triangle",["Circle","Square","Triangle","Rectangle"],"🔺"],["Which shape is round?","Circle",["Circle","Triangle","Square","Star"],"⚽"],["How many sides has a square?","4",["3","4","5","6"],"🟦"],["Which shape looks like a door?","Rectangle",["Circle","Rectangle","Triangle","Oval"],"🚪"]]},
{id:"colours",title:"Rainbow Colour Quest",hi:"रंगों की दुनिया",subject:"World",emoji:"🌈",bg:"#fff1f5",desc:"Name colours and match them to things.",level:"Beginner",duration:"4 min",questions:[["What colour is a ripe banana?","Yellow",["Red","Blue","Yellow","Green"],"🍌"],["What colour is fresh grass?","Green",["Green","Pink","Purple","Black"],"🌱"],["What colour is a clear sky?","Blue",["Orange","Blue","Brown","Red"],"🌤️"],["Mixing red and yellow makes…","Orange",["Green","Purple","Orange","Blue"],"🎨"]]},
{id:"nature",title:"Nature Explorer",hi:"प्रकृति खोजी",subject:"World",emoji:"🦋",bg:"#e5f8ef",desc:"Learn about animals, plants and seasons.",level:"Curious mind",duration:"6 min",questions:[["Which animal gives us wool?","Sheep",["Cow","Sheep","Lion","Dog"],"🐑"],["What do plants need to grow?","Sunlight",["Plastic","Sunlight","Toys","Shoes"],"🌻"],["Which one is a bird?","Parrot",["Fish","Parrot","Cat","Frog"],"🦜"],["Where do fish live?","Water",["Trees","Water","Desert","Nest"],"🐠"]]},
{id:"memory",title:"Memory Garden",hi:"यादों का बग़ीचा",subject:"Games",emoji:"🧠",bg:"#f0edff",desc:"Remember pairs and train your memory.",level:"Brain play",duration:"3 min",questions:[["Remember: 🌻 🌙 🌻. Which appeared twice?","Sunflower",["Moon","Sunflower","Star","Cloud"],"🌻"],["Remember: 🐠 🐟 🐠. Which appeared twice?","Fish",["Bird","Fish","Cat","Dog"],"🐠"],["Which comes next: 🔴 🔵 🔴 …","Blue",["Red","Blue","Green","Yellow"],"🔵"]]},
{id:"manners",title:"Kindness Quest",hi:"अच्छी आदतें",subject:"World",emoji:"💛",bg:"#fff5df",desc:"Practise kind choices and everyday manners.",level:"Life skills",duration:"4 min",questions:[["Your friend drops a pencil. What can you do?","Help pick it up",["Laugh","Walk away","Help pick it up","Hide it"],"✏️"],["What do we say when someone helps us?","Thank you",["Goodbye","Thank you","No","Stop"],"🙏"],["A friend wants a turn. What is kind?","Share",["Push","Share","Shout","Grab"],"🤝"]]}
];
const games=[
{id:"memory",title:"Memory Garden",emoji:"🧠",bg:"#f0edff",desc:"Remember patterns and spot what repeats.",label:"FOCUS"},
{id:"colours",title:"Rainbow Quest",emoji:"🌈",bg:"#fff1f5",desc:"Find colour clues in everyday things.",label:"OBSERVE"},
{id:"shapes",title:"Shape Detective",emoji:"🔺",bg:"#f0f8e9",desc:"Meet shapes and count their sides.",label:"THINK"},
{id:"manners",title:"Kindness Quest",emoji:"💛",bg:"#fff5df",desc:"Choose kind and helpful actions.",label:"LIFE SKILLS"},
{id:"nature",title:"Nature Explorer",emoji:"🦋",bg:"#e5f8ef",desc:"Discover animals, plants and nature.",label:"DISCOVER"},
{id:"numbers",title:"Number Picnic",emoji:"🔢",bg:"#e8f3ff",desc:"Count, compare and solve little puzzles.",label:"MATHS"}
];
const worksheets=[
{id:"letters",title:"My ABC practice",emoji:"🔠",bg:"#fff0e5",desc:"Trace and say the letters A, B, C and D."},
{id:"counting",title:"Count the stars",emoji:"⭐",bg:"#eaf2ff",desc:"Count groups of stars and write the number."},
{id:"shapes",title:"Shape finder",emoji:"🔺",bg:"#f0edff",desc:"Find circles, squares and triangles around you."},
{id:"colours",title:"Colour hunt",emoji:"🌈",bg:"#fff1f5",desc:"Look for objects in four bright colours."},
{id:"hindi",title:"Hindi swar practice",emoji:"अ",bg:"#fff4df",desc:"Read and practise the first Hindi vowels."},
{id:"nature",title:"Nature explorer sheet",emoji:"🌳",bg:"#e5f8ef",desc:"Draw a plant and label what it needs."}
];
const stories=[
{id:"seed",title:"The Little Seed",emoji:"🌱",bg:"#e7f8ef",short:"A tiny seed discovers that growing takes patience.",text:"In a quiet garden, a tiny seed rested under soft, warm soil.\n\n'I want to be a big tree today!' the seed whispered.\n\nThe rain said, 'I will bring you a drink.' The sun said, 'I will share my warmth.' The earth gave the seed a cosy home.\n\nDay by day, a little green shoot reached towards the light. It was not a tree yet, but it was growing.\n\nThe seed smiled. 'I understand now. Little steps help big dreams grow.'\n\nAnd in that garden, a beautiful new plant began its story."},
{id:"fox",title:"Milo Shares the Stars",emoji:"🦊",bg:"#fff0e5",short:"A little fox learns that sharing makes joy bigger.",text:"Milo the fox loved looking at the stars. Every night he counted them from his favourite hill.\n\nOne evening, Luna the rabbit came by. 'May I sit with you?' she asked.\n\nMilo moved over and made room. Soon, a small bird joined them too.\n\nThey took turns choosing a star and making up a wish. Milo noticed something wonderful: the sky felt even bigger when his friends were there.\n\n'We can share the hill, the stories and the wishes,' he said.\n\nThe three friends watched the twinkling sky together."},
{id:"rain",title:"The Rainbow After Rain",emoji:"🌈",bg:"#edf2ff",short:"A curious child discovers how rain and sunshine work together.",text:"After a gentle rain, Tara stepped outside. The garden sparkled with tiny drops.\n\n'Where did all the colours come from?' she wondered.\n\nGrandpa pointed to the bright sky. 'When sunlight meets raindrops, we can sometimes see a rainbow.'\n\nTara looked carefully. Red, orange, yellow, green, blue and violet stretched across the clouds.\n\n'Nature is full of surprises!' she laughed.\n\nShe drew the rainbow in her notebook so she could remember the moment."}
];
const ageQuestionSets={
letters:{
"3-4":[["Which picture starts with the sound A?","Apple",["Apple","Ball","Cat","Dog"],"🍎"],["Which picture starts with B?","Ball",["Sun","Ball","Cat","Fish"],"⚽"],["Find the letter C.","C",["A","B","C","D"],"🐱"],["Which word starts with D?","Dog",["Cat","Dog","Apple","Sun"],"🐶"]],
"5-6":[["Which letter does Apple begin with?","A",["A","B","C","D"],"🍎"],["Which letter does Ball begin with?","B",["A","B","D","M"],"⚽"],["Which letter does Cat begin with?","C",["C","K","S","T"],"🐱"],["Which letter does Dog begin with?","D",["B","D","G","P"],"🐶"],["Which letter does Sun begin with?","S",["C","S","T","R"],"☀️"]],
"7-8":[["Which word begins with the same sound as 'ship'?","Shop",["Chip","Shop","Sip","Tip"],"🚢"],["Choose the missing letter: B, D, F, __","H",["G","H","I","J"],"🔤"],["Which word rhymes with 'light'?","Bright",["Late","Bright","Boat","Little"],"💡"],["Which is a complete sentence?","The bird can fly.",["The bird can fly.","Bird the fly.","Can bird the.","Fly can the bird"],"🐦"]]
},
hindi:{
"3-4":[["अ से कौन-सा शब्द शुरू होता है?","अनार",["अनार","कमल","मछली","घर"],"🍎"],["आ से कौन-सा शब्द शुरू होता है?","आम",["आम","इमली","उल्लू","घर"],"🥭"],["इ से कौन-सा शब्द शुरू होता है?","इमली",["इमली","आम","कमल","घर"],"🌿"],["उ से कौन-सा शब्द शुरू होता है?","उल्लू",["उल्लू","आम","अनार","मछली"],"🦉"]],
"5-6":[["अ से कौन-सा शब्द शुरू होता है?","अनार",["अनार","कमल","मछली","घर"],"🍎"],["आ से कौन-सा शब्द शुरू होता है?","आम",["इमली","आम","उल्लू","कमल"],"🥭"],["इ से कौन-सा शब्द शुरू होता है?","इमली",["आम","उल्लू","इमली","घर"],"🌿"],["उ से कौन-सा शब्द शुरू होता है?","उल्लू",["कमल","उल्लू","आम","अनार"],"🦉"]],
"7-8":[["'किताब' में कौन-सी मात्रा है?","ि",["ा","ि","ु","े"],"📘"],["'फूल' शब्द में कौन-सी मात्रा है?","ू",["ु","ू","ि","े"],"🌸"],["'कमल' शब्द में कितने अक्षर हैं?","3",["2","3","4","5"],"🌺"],["'दिन' का विलोम क्या है?","रात",["सुबह","रात","धूप","शाम"],"🌙"]]
},
numbers:{
"3-4":[["Count these apples: 🍎 🍎","2",["1","2","3","4"],"🍎"],["What comes after 3?","4",["2","3","4","5"],"🔢"],["Which group has more?","🍓🍓🍓",["🍓","🍓🍓🍓","🍓🍓","Same"],"🍓"],["Count the stars: ⭐ ⭐ ⭐ ⭐","4",["2","3","4","5"],"⭐"]],
"5-6":[["How many stars? ⭐ ⭐ ⭐","3",["2","3","4","5"],"⭐"],["What comes after 5?","6",["4","5","6","7"],"🔢"],["How many sides does a triangle have?","3",["2","3","4","5"],"🔺"],["Which is the smallest number?","1",["1","3","5","7"],"🌱"],["What is 2 + 1?","3",["2","3","4","5"],"🧮"]],
"7-8":[["What is 14 + 8?","22",["20","21","22","24"],"➕"],["What is 30 − 12?","18",["16","17","18","20"],"➖"],["What is 5 × 3?","15",["8","12","15","20"],"✖️"],["Which number is even?","28",["15","21","28","33"],"🔢"],["What is half of 18?","9",["6","8","9","12"],"🍰"]]
},
shapes:{
"3-4":[["Which shape is round?","Circle",["Circle","Square","Triangle","Star"],"⚽"],["Which shape has 3 sides?","Triangle",["Circle","Triangle","Square","Oval"],"🔺"],["Which shape looks like a window?","Square",["Circle","Square","Oval","Star"],"🪟"],["Which shape has no corners?","Circle",["Square","Triangle","Circle","Rectangle"],"⭕"]],
"5-6":[["Which shape has 3 sides?","Triangle",["Circle","Square","Triangle","Rectangle"],"🔺"],["Which shape is round?","Circle",["Circle","Triangle","Square","Star"],"⚽"],["How many sides has a square?","4",["3","4","5","6"],"🟦"],["Which shape looks like a door?","Rectangle",["Circle","Rectangle","Triangle","Oval"],"🚪"]],
"7-8":[["How many sides has a hexagon?","6",["4","5","6","8"],"⬡"],["How many corners has a rectangle?","4",["2","3","4","5"],"▭"],["Which shape has all sides equal and 4 right angles?","Square",["Rectangle","Square","Triangle","Circle"],"🟦"],["A cube has how many faces?","6",["4","5","6","8"],"🧊"]]
},
colours:{
"3-4":[["What colour is a banana?","Yellow",["Red","Blue","Yellow","Green"],"🍌"],["What colour is grass?","Green",["Pink","Green","Purple","Black"],"🌱"],["What colour is the sky on a sunny day?","Blue",["Orange","Blue","Brown","Red"],"🌤️"],["Which one is red?","🍓",["🍌","🍓","🥒","🥛"],"🍓"]],
"5-6":[["What colour is a ripe banana?","Yellow",["Red","Blue","Yellow","Green"],"🍌"],["What colour is fresh grass?","Green",["Green","Pink","Purple","Black"],"🌱"],["What colour is a clear sky?","Blue",["Orange","Blue","Brown","Red"],"🌤️"],["Mixing red and yellow makes…","Orange",["Green","Purple","Orange","Blue"],"🎨"]],
"7-8":[["Mixing blue and yellow paint makes…","Green",["Purple","Green","Orange","Pink"],"🎨"],["Which colour is made by mixing red and blue?","Purple",["Orange","Purple","Yellow","Green"],"🖌️"],["Which is a warm colour?","Orange",["Blue","Green","Orange","Violet"],"☀️"],["Which colour is opposite red on a simple colour wheel?","Green",["Blue","Yellow","Green","Orange"],"🎨"]]
},
nature:{
"3-4":[["Which animal says 'meow'?","Cat",["Dog","Cat","Cow","Duck"],"🐱"],["What do plants need to drink?","Water",["Juice","Water","Milk","Soda"],"🌱"],["Which one can fly?","Bird",["Fish","Bird","Cat","Cow"],"🐦"],["Where does a fish live?","Water",["Tree","Water","Nest","Cave"],"🐠"]],
"5-6":[["Which animal gives us wool?","Sheep",["Cow","Sheep","Lion","Dog"],"🐑"],["What do plants need to grow?","Sunlight",["Plastic","Sunlight","Toys","Shoes"],"🌻"],["Which one is a bird?","Parrot",["Fish","Parrot","Cat","Frog"],"🦜"],["Where do fish live?","Water",["Trees","Water","Desert","Nest"],"🐠"]],
"7-8":[["Which part of a plant takes in water?","Roots",["Flower","Roots","Fruit","Leaf"],"🌱"],["What is the first stage of a butterfly's life?","Egg",["Caterpillar","Egg","Pupa","Butterfly"],"🦋"],["Which planet is known as the Red Planet?","Mars",["Venus","Mars","Jupiter","Saturn"],"🪐"],["Which habitat is home to a camel?","Desert",["Ocean","Desert","Rainforest","Arctic"],"🐪"]]
},
memory:{
"3-4":[["Look: 🍎 ⭐ 🍎. Which picture appears twice?","Apple",["Star","Apple","Sun","Tree"],"🍎"],["Look: 🐟 🐱 🐟. Which picture appears twice?","Fish",["Cat","Fish","Bird","Dog"],"🐟"],["Which comes next: 🔴 🔵 🔴 __","Blue",["Red","Blue","Green","Yellow"],"🔵"]],
"5-6":[["Remember: 🌻 🌙 🌻. Which appeared twice?","Sunflower",["Moon","Sunflower","Star","Cloud"],"🌻"],["Remember: 🐠 🐟 🐠. Which appeared twice?","Fish",["Bird","Fish","Cat","Dog"],"🐠"],["Which comes next: 🔴 🔵 🔴 …","Blue",["Red","Blue","Green","Yellow"],"🔵"]],
"7-8":[["Complete the pattern: 2, 4, 6, __","8",["7","8","9","10"],"🧠"],["Complete the pattern: A, C, E, __","G",["F","G","H","I"],"🔤"],["Which pair has the same order as 🟩 🔺 ⭐?","🟩 🔺 ⭐",["⭐ 🔺 🟩","🟩 🔺 ⭐","🔺 🟩 ⭐","🟩 ⭐ 🔺"],"🧩"]]
},
manners:{
"3-4":[["A friend falls down. What can you do?","Help",["Laugh","Help","Run away","Shout"],"🤝"],["What do we say when someone helps us?","Thank you",["No","Thank you","Stop","Go"],"🙏"],["A friend wants a turn. What is kind?","Share",["Grab","Share","Push","Hide"],"💛"]],
"5-6":[["Your friend drops a pencil. What can you do?","Help pick it up",["Laugh","Walk away","Help pick it up","Hide it"],"✏️"],["What do we say when someone helps us?","Thank you",["Goodbye","Thank you","No","Stop"],"🙏"],["A friend wants a turn. What is kind?","Share",["Push","Share","Shout","Grab"],"🤝"]],
"7-8":[["A classmate is left out of a game. What is a kind choice?","Invite them to play",["Ignore them","Invite them to play","Laugh at them","Walk away"],"🤝"],["You accidentally break a friend's pencil. What should you do?","Apologise and tell the truth",["Hide it","Blame someone","Apologise and tell the truth","Say nothing"],"✏️"],["You disagree with a friend. What helps solve it?","Listen and speak calmly",["Shout louder","Listen and speak calmly","Stop being friends","Walk away angrily"],"💬"]]
}
};
function renderStats(){
  const p=currentProgressSnapshot();
  ["starCount","parentStars"].forEach(id=>$(id).textContent=p.stars);
  ["lessonCount","parentLessons"].forEach(id=>$(id).textContent=p.lessons);
  const badges=[p.lessons>=1,p.stars>=5,p.storiesRead.length>0,p.ids.includes("letters"),p.ids.includes("numbers"),p.ids.includes("colours")];
  ["badgeCount","parentBadges"].forEach(id=>$(id).textContent=badges.filter(Boolean).length);
  $("streakCount").textContent=p.streak;
  $("parentMinutes").textContent=p.minutes;
  $("letterProgress").style.width=(p.ids.includes("letters")?"100%":"0%");
  $("letterProgressText").textContent=p.ids.includes("letters")?"Completed · Great job!":"Just getting started";
  $("hello").textContent=(state.lang==="hi"?"नमस्ते, ":"Hello, ")+p.childName+"! 🌈";
}
function card(a){return '<button class="activity-card" data-activity="'+a.id+'"><div class="big">'+a.emoji+'</div><h3>'+(state.lang==="hi"?(a.hi||a.title):a.title)+'</h3><p>'+a.desc+'</p><span class="tagline">'+subjectName(a.subject||"Games")+' · '+a.duration+'</span></button>'}
function studyText(pair,subject){if(!Array.isArray(pair))return String(pair||"");const hindiFirst=subject==="Hindi";const index=state.lang==="hi"?(hindiFirst?0:1):(hindiFirst?1:0);return pair[index]||pair[0]||""}
function studyUnitProgressId(id){return "lesson_"+id}
function isStudyUnitComplete(id){return currentProgressSnapshot().ids.includes(studyUnitProgressId(id))}
const STUDY_AGE_ORDER={"3-4":0,"5-6":1,"7-8":2};
function getStudyDepth(id,age=state.age){
  const source=(window.LITTLEBLOOM_CHAPTER_DEPTH||{})[id]||{};
  const rank=STUDY_AGE_ORDER[age]??1;
  const visible=items=>(items||[]).filter(item=>(STUDY_AGE_ORDER[item.minAge||"3-4"]??0)<=rank);
  return Object.assign({},source,{
    sections:visible(source.sections),
    practice:visible(source.practice),
    quiz:visible(source.quiz),
    terms:rank===0?[]:(source.terms||[]),
    mistakes:rank===0?[]:(source.mistakes||[])
  });
}
function studyChapterDuration(level,depth){
  return Math.max(12,(Number(level?.minutes)||8)+(depth.sections.length*2)+depth.practice.length+depth.quiz.length);
}
function renderStudyLibrary(){
  const grid=$("studyLibraryGrid");
  if(!grid)return;
  const term=($("studySearch").value||"").trim().toLowerCase();
  const filter=$("studyFilter").value;
  const units=learningLibrary.flatMap(course=>course.units.map(unit=>({course,unit,level:unit.levels[state.age],depth:getStudyDepth(unit.id)}))).filter(item=>{
    const {course,unit,level,depth}=item;
    const expanded=(depth.sections||[]).flatMap(section=>[section.title,section.body,...(section.examples||[])]);
    const haystack=[course.subject,course.label,unit.title,unit.description,studyText(level.goal,course.subject),...(level.teach||[]).flat(),...expanded.flat(),...(depth.terms||[]).flat()].join(" ").toLowerCase();
    return (filter==="all"||course.subject===filter)&&(!term||haystack.includes(term));
  });
  const count=learningLibrary.reduce((n,course)=>n+course.units.length,0);
  $("studyTopicCount").textContent=count;
  $("studyVariantCount").textContent=count*3;
  $("studyLevelNote").textContent=(state.lang==="hi"?"आयु-वर्ग ":"For age group ")+state.age+(state.lang==="hi"?" के लिए अध्याय की गहराई चुनी गई है।":" years, chapter depth is adapted to the learner.");
  const artByCourse={
    english:{className:"english",label:["WORD WORLD","शब्दों की दुनिया"],icons:{"letter-sounds":"🔤","blend-words":"🧩","sentences":"📚"}},
    hindi:{className:"hindi",label:["HINDI GARDEN","हिंदी बगिया"],icons:{"swar-vyanjan":"अ","matras":"आ","hindi-reading":"कख"}},
    maths:{className:"maths",label:["NUMBER PLAYGROUND","गिनती का मैदान"],icons:{"numbers-place":"🔢","add-subtract":"➕","shapes-patterns":"🔶","measure-time-money":"⏰"}},
    evs:{className:"world",label:["LITTLE EXPLORERS","नन्हे खोजी"],icons:{"body-senses":"🖐️","plants-living-things":"🌱","weather-water":"🌦️"}},
    thinking:{className:"thinking",label:["BRAINY ADVENTURES","दिमागी खेल"],icons:{"patterns-reasoning":"🧠","feelings-kindness":"💛"}}
  };
  const ageLabel=state.age==="3-4"?(state.lang==="hi"?"पहले कदम":"FIRST STEPS"):state.age==="5-6"?(state.lang==="hi"?"आगे बढ़ो":"GROWING SKILLS"):(state.lang==="hi"?"सुपर लर्नर":"SUPER LEARNER");
  grid.innerHTML=units.map(({course,unit,level,depth})=>{
    const done=isStudyUnitComplete(unit.id);
    const preview=studyText(level.goal,course.subject);
    const minutes=studyChapterDuration(level,depth);
    const art=artByCourse[course.id]||{className:"english",label:["LEARNING ADVENTURE","सीखने का सफर"],icons:{}};
    const icon=art.icons[unit.id]||course.emoji;
    const unitIndex=course.units.findIndex(entry=>entry.id===unit.id)+1;
    const count=String(unitIndex).padStart(2,"0");
    const total=String(course.units.length).padStart(2,"0");
    const progress=done?100:0;
    const cta=done?(state.lang==="hi"?"दोबारा पढ़ें":"Review chapter"):(state.lang==="hi"?"अध्याय खोलें":"Open chapter");
    const subject=escapeText(course.subject);
    const themeClass="study-card--"+art.className;
    return '<button class="study-card '+themeClass+(done?' is-complete':'')+'" data-study-lesson="'+unit.id+'" aria-label="'+escapeText(unit.title)+' — '+cta+'">'+
      '<div class="study-art">'+
        '<span class="study-art-kicker">'+(state.lang==="hi"?art.label[1]:art.label[0])+'</span>'+
        '<span class="study-art-index">'+count+' / '+total+'</span>'+
        '<span class="study-art-orbit study-art-orbit-a"></span><span class="study-art-orbit study-art-orbit-b"></span>'+
        '<span class="study-art-icon">'+icon+'</span>'+
        '<span class="study-art-spark study-art-spark-a">✦</span><span class="study-art-spark study-art-spark-b">✧</span>'+
        '<span class="study-art-bottom">'+(state.lang==="hi"?"चलो सीखें":"LET’S LEARN")+'</span>'+
      '</div>'+
      '<div class="study-card-body">'+
        '<div class="study-card-top"><span class="study-subject">'+subject+'</span><span class="study-level-tag">'+ageLabel+'</span></div>'+
        '<h3>'+escapeText(unit.title)+'</h3>'+
        '<p>'+escapeText(unit.description)+' '+escapeText(preview)+'</p>'+
        '<div class="study-card-meta"><span><b>◷</b> '+minutes+' '+(state.lang==="hi"?"मिनट":"min")+'</span><i></i><span><b>▦</b> '+depth.sections.length+' '+(state.lang==="hi"?"टॉपिक":"sub-topics")+'</span></div>'+
        '<div class="study-progress-row"><div class="study-progress-track"><i style="width:'+progress+'%"></i></div><span>'+(done?(state.lang==="hi"?"पूरा":"Done"):(state.lang==="hi"?"शुरू करें":"New"))+'</span></div>'+
        '<div class="study-card-foot"><span class="study-status '+(done?'done':'')+'">'+(done?(state.lang==="hi"?"पूरा हुआ":"Completed"):(state.lang==="hi"?"अध्याय खोलें":"Open chapter"))+'</span><span class="study-card-arrow" aria-hidden="true">↗</span></div>'+
      '</div>'+
    '</button>';
  }).join("")||'<div class="empty-note">No chapter matches this search. Try another word or subject.</div>';
}
function openStudyLesson(id){
  const found=learningLibrary.flatMap(course=>course.units.map(unit=>({course,unit}))).find(item=>item.unit.id===id);
  if(!found)return;
  activeStudyLesson=found;
  const {course,unit}=found,level=unit.levels[state.age],depth=getStudyDepth(id),done=isStudyUnitComplete(id);
  const t=(en,hi)=>state.lang==="hi"?hi:en;
  const minutes=studyChapterDuration(level,depth);
  const sectionHtml=depth.sections.map((section,i)=>
    '<article class="study-point study-chapter-part"><strong>'+t("Part ","भाग ")+(i+1)+': '+escapeText(studyText(section.title,course.subject))+'</strong><p>'+escapeText(studyText(section.body,course.subject))+'</p>'+
    (section.examples||[]).map(example=>'<div class="study-example"><p>'+escapeText(studyText(example,course.subject))+'</p></div>').join("")+'</article>'
  ).join("");
  const termsHtml=depth.terms.length?'<section class="study-section"><h3>'+t("Key words to know","महत्वपूर्ण शब्द")+'</h3><div class="study-vocab-list">'+depth.terms.map(term=>'<div class="study-vocab-item">'+escapeText(studyText(term,course.subject))+'</div>').join("")+'</div></section>':'';
  const mistakesHtml=depth.mistakes.length?'<section class="study-section study-mistakes"><h3>'+t("Common mistakes to avoid","आम गलतियाँ जिनसे बचना है")+'</h3><ul>'+depth.mistakes.map(item=>'<li>'+escapeText(studyText(item,course.subject))+'</li>').join("")+'</ul></section>':'';
  const practice=[...(level.practice||[]),...(depth.practice||[])];
  const practiceHtml='<section class="study-section study-practice"><h3>'+t("Practice the chapter","अध्याय का अभ्यास करो")+'</h3><ol>'+practice.map(item=>'<li>'+escapeText(studyText(item?.text||item,course.subject))+'</li>').join("")+'</ol></section>';
  const testHtml='<section class="study-section study-test"><h3>'+t("Chapter check — open each answer after trying","अध्याय जाँच — पहले खुद हल करो, फिर उत्तर खोलो")+'</h3>'+
    depth.quiz.map((item,i)=>'<details class="study-check"><summary>'+t("Question ","प्रश्न ")+(i+1)+': '+escapeText(studyText(item.question,course.subject))+'</summary><p><strong>'+t("Answer: ","उत्तर: ")+'</strong>'+escapeText(studyText(item.answer,course.subject))+'</p><p>'+escapeText(studyText(item.why,course.subject))+'</p></details>').join("")+'</section>';
  $("studyLessonMeta").textContent=course.subject.toUpperCase()+" · AGE "+state.age+" · "+minutes+" MIN";
  $("studyLessonTitle").textContent=unit.title;
  $("studyLessonContent").innerHTML=
    '<div class="study-goal"><strong>'+t("Chapter learning goals","इस अध्याय में क्या सीखोगे")+'</strong><p>'+escapeText(studyText(level.goal,course.subject))+'</p><p>'+t("Read every part, study the examples and try the practice before opening the answers.","हर भाग पढ़ो, उदाहरण समझो और उत्तर खोलने से पहले अभ्यास करो।")+'</p></div>'+
    '<section class="study-section"><h3>'+t("Quick introduction — the detailed chapter follows below","छोटा परिचय — इसके बाद पूरा अध्याय विस्तार से दिया है")+'</h3><div class="study-points">'+level.teach.map((point,i)=>'<div class="study-point"><strong>'+t("Starting idea ","शुरुआती बात ")+(i+1)+'</strong><p>'+escapeText(studyText(point,course.subject))+'</p></div>').join("")+'</div></section>'+
    '<section class="study-section"><h3>'+t("Chapter explained in detail","अध्याय की पूरी व्याख्या")+'</h3><div class="study-points">'+sectionHtml+'</div></section>'+
    '<section class="study-section"><h3>'+t("Worked examples","हल किए हुए उदाहरण")+'</h3>'+level.examples.map(example=>'<div class="study-example"><p>'+escapeText(studyText(example,course.subject))+'</p></div>').join("")+'</section>'+
    termsHtml+mistakesHtml+practiceHtml+testHtml+
    '<section class="study-section"><h3>'+t("Quick revision","झटपट दोहराई")+'</h3><p>'+escapeText(studyText(level.remember,course.subject))+'</p></section>';
  $("studyCompletionStatus").textContent=done?t("This chapter is already completed for this learner.","यह अध्याय इस विद्यार्थी के लिए पूरा हो चुका है।"):t("Finish the reading and practice. Use the chapter check to review your understanding, then mark it complete.","पढ़ाई और अभ्यास पूरा करो। अध्याय जाँच से अपनी समझ देखो, फिर इसे पूरा चिह्नित करो।");
  $("studyComplete").disabled=done;
  $("studyComplete").textContent=done?t("Completed ✓","पूरा हुआ ✓"):t("Mark chapter complete","अध्याय पूरा करें");
  $("studyLessonModal").classList.add("open");
}
async function completeStudyLesson(){
  if(!activeStudyLesson)return;
  const {course,unit}=activeStudyLesson;
  if(isStudyUnitComplete(unit.id)){toast(state.lang==="hi"?"यह पाठ पहले ही पूरा है।":"This lesson is already completed.");return}
  const duration=studyChapterDuration(unit.levels[state.age],getStudyDepth(unit.id,state.age));
  const activityId=studyUnitProgressId(unit.id);
  $("studyComplete").disabled=true;
  try{
    const cloudMode=Boolean(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId);
    if(cloudMode){
      const {data:existing,error:lookupError}=await supa.from("activity_completions").select("id").eq("child_id",activeCloudChildId).eq("activity_id",activityId).maybeSingle();
      if(lookupError)throw lookupError;
      if(!existing){
        const {error}=await supa.from("activity_completions").insert({child_id:activeCloudChildId,activity_id:activityId,subject:course.subject,stars:0,score:100,duration_minutes:duration});
        if(error)throw error;
      }
      if(!cloudChildProgress.some(item=>item.activity_id===activityId)){
        cloudChildProgress.unshift({activity_id:activityId,subject:course.subject,stars:0,score:100,duration_minutes:duration,completed_at:new Date().toISOString()});
      }
      await loadCloudData();
    }else{
      if(!Array.isArray(state.studyCompleted))state.studyCompleted=[];
      state.studyCompleted.push(unit.id);
      state.minutes+=duration;
      updateStreak();
      save();
    }
    $("studyCompletionStatus").textContent=state.lang==="hi"?"शाबाश! यह पाठ पूरा हुआ।":"Great work! This lesson is complete.";
    $("studyComplete").textContent=state.lang==="hi"?"पूरा हुआ ✓":"Completed ✓";
    renderStudyLibrary();renderStats();
    if(document.getElementById("view-parent").classList.contains("active"))renderParent();
    toast(state.lang==="hi"?"पाठ पूरा हुआ!":"Lesson completed!");
  }catch(err){
    $("studyComplete").disabled=false;
    toast("Could not save lesson: "+(err.message||"Try again."));
  }
}

function renderLearn(){const term=($("learnSearch").value||"").toLowerCase(),filter=$("learnFilter").value;const arr=activities.filter(a=>(filter==="all"||a.subject===filter)&&(a.title.toLowerCase().includes(term)||a.desc.toLowerCase().includes(term)));$("learnGrid").innerHTML=arr.map(card).join("")||'<div class="empty-note">No activity found. Try another word.</div>'}
function renderGames(){$("gamesGrid").innerHTML=games.map(g=>'<button class="activity-card" data-activity="'+g.id+'"><div class="big">'+g.emoji+'</div><h3>'+g.title+'</h3><p>'+g.desc+'</p><span class="tagline">'+g.label+'</span></button>').join("")}
function renderWorksheets(){$("worksheetGrid").innerHTML=worksheets.map(w=>'<div class="worksheet"><div class="sheet-preview" style="background:'+w.bg+'">'+w.emoji+'</div><h3>'+w.title+'</h3><p>'+w.desc+'</p><button class="outline-btn" data-print="'+w.id+'">⬇ Print worksheet</button></div>').join("")}
function renderStories(){$("storyGrid").innerHTML=stories.map(s=>'<div class="story"><div class="story-cover" style="background:'+s.bg+'">'+s.emoji+'</div><div class="story-content"><h3>'+s.title+'</h3><p>'+s.short+'</p><button class="outline-btn" data-story="'+s.id+'">Read story →</button></div></div>').join("")}
function renderParent(){
  const p=currentProgressSnapshot(),subjects=["English","Hindi","Maths","World","Games"];
  $("subjectBars").innerHTML=subjects.map(s=>{const n=p.history.filter(x=>x.subject===s).length;return '<div class="bar-line"><span>'+subjectName(s)+'</span><div class="progress"><i style="width:'+Math.min(100,n*25)+'%"></i></div><b>'+n+'</b></div>'}).join("");
  const badges=[["🌱","First step",p.lessons>=1],["⭐","Five stars",p.stars>=5],["📚","Story lover",p.storiesRead.length>0],["🔤","Letter friend",p.ids.includes("letters")],["🔢","Number explorer",p.ids.includes("numbers")],["🌈","Rainbow learner",p.ids.includes("colours")]];
  $("badgeGrid").innerHTML=badges.map(b=>'<div class="badge-item" style="opacity:'+(b[2]?1:.42)+'"><div>'+b[0]+'</div><strong>'+b[1]+'</strong><small>'+(b[2]?"Unlocked":"Keep exploring")+'</small></div>').join("");
  const days=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],now=new Date(),monday=new Date(now);
  monday.setDate(now.getDate()-((now.getDay()+6)%7));
  $("weekBars").innerHTML=days.map((d,i)=>{const dt=new Date(monday);dt.setDate(monday.getDate()+i);const yes=p.dayKeys.has(localDateKey(dt));return '<div class="bar-line"><span>'+d+'</span><div class="progress"><i style="width:'+(yes?100:0)+'%;background:#68cba5"></i></div><b>'+(yes?"✓":"—")+'</b></div>'}).join("");
  const note=$("parentProgressDescription");
  if(note)note.textContent=p.cloudMode?"Showing cloud progress for "+p.childName+". This profile syncs across signed-in devices.":"Showing learning saved in this browser on this device. Sign in and select a cloud child profile to sync across devices.";
  const storageNote=$("parentStorageNote");
  if(storageNote)storageNote.textContent=p.cloudMode?"Progress is synced to this child's cloud profile when a lesson is completed.":"Progress stays in this browser on this device until you sign in and select a cloud child profile.";
}
function route(view){document.querySelectorAll(".view").forEach(x=>x.classList.remove("active"));$("view-"+view).classList.add("active");document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x.dataset.view===view));if(view==="parent"){renderParent();renderCloudParent()}if(view==="teacher")renderTeacherCloud();window.scrollTo({top:0,behavior:"smooth"})}
function updateStreak(){const d=today();if(state.lastDate===d)return;const y=new Date();y.setDate(y.getDate()-1);const yesterday=localDateKey(y);state.streak=state.lastDate===yesterday?state.streak+1:1;state.bestStreak=Math.max(state.bestStreak,state.streak);state.lastDate=d;if(!state.activityDays.includes(d))state.activityDays.push(d);state.activityDays=state.activityDays.slice(-30)}
function shuffle(arr){return arr.slice().sort(()=>Math.random()-.5)}
function startActivity(id){const a=activities.find(x=>x.id===id);if(!a)return;activeActivity=a;const ageSet=ageQuestionSets[id]?.[state.age]||a.questions;quizQuestions=shuffle(ageSet).slice(0,Math.min(4,ageSet.length));questionIndex=0;correctCount=0;answered=false;$("quizTitle").textContent=state.lang==="hi"?(a.hi||a.title):a.title;$("quizModal").classList.add("open");renderQuestion()}
function renderQuestion(){const q=quizQuestions[questionIndex];answered=false;$("quizMeta").textContent="CHALLENGE "+(questionIndex+1)+" OF "+quizQuestions.length+" · "+activeActivity.duration.toUpperCase();$("questionText").textContent=q[0];$("questionSub").textContent=q[3]+"  Choose the right answer";$("feedback").textContent="";$("nextQuestion").disabled=true;$("nextQuestion").textContent=questionIndex===quizQuestions.length-1?"Finish adventure":"Next question →";$("answerGrid").innerHTML=shuffle(q[2]).map(v=>'<button class="answer" data-answer="'+v.replace(/"/g,"&quot;")+'">'+v+'</button>').join("")}
function answer(v,btn){if(answered)return;answered=true;const q=quizQuestions[questionIndex],right=v===q[1];if(right)correctCount++;document.querySelectorAll(".answer").forEach(b=>{b.disabled=true;if(b.textContent===q[1])b.classList.add("correct")});if(!right)btn.classList.add("wrong");$("feedback").textContent=right?"Wonderful! You found it. 🌟":"Good try! The answer is "+q[1]+". Keep going!";$("nextQuestion").disabled=false;$("nextQuestion").textContent=questionIndex===quizQuestions.length-1?"Collect stars ✨":"Next question →"}
function finishActivity(){const gained=Math.max(1,Math.round(correctCount/quizQuestions.length*3));state.stars+=gained;state.minutes+=Number((activeActivity.duration.match(/\d+/)||[3])[0]);if(!state.completed.includes(activeActivity.id))state.completed.push(activeActivity.id);state.history.push({id:activeActivity.id,subject:activeActivity.subject,date:today(),score:correctCount,total:quizQuestions.length});updateStreak();save();if(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId){supa.from("activity_completions").insert({child_id:activeCloudChildId,activity_id:activeActivity.id,subject:activeActivity.subject||"Games",stars:gained,score:Math.round(correctCount/quizQuestions.length*100),duration_minutes:Number((activeActivity.duration.match(/\d+/)||[3])[0])}).then(({error})=>{if(error){console.warn("Progress sync:",error);toast("Saved on this device; cloud sync failed. Check your connection.")}else{loadCloudData().then(()=>{renderStats();if(document.getElementById("view-parent").classList.contains("active"))renderParent()})}})}$("quizModal").classList.remove("open");toast("Adventure complete! You earned "+gained+" star"+(gained>1?"s":"")+" ⭐");}
function next(){if(!answered)return;if(questionIndex<quizQuestions.length-1){questionIndex++;renderQuestion()}else finishActivity()}
function recordStoryRead(id){
  if(!Array.isArray(state.storiesRead))state.storiesRead=[];
  if(!state.storiesRead.includes(id)){state.storiesRead.push(id);save()}
  const cloudMode=Boolean(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId);
  const activityId="story:"+id;
  if(!cloudMode||cloudChildProgress.some(item=>item.activity_id===activityId))return;
  supa.from("activity_completions").insert({child_id:activeCloudChildId,activity_id:activityId,subject:"World",stars:0,score:100,duration_minutes:0}).then(({error})=>{
    if(error){console.warn("Story sync:",error);toast("Story opened on this device; cloud sync failed.")}
    else loadCloudData().then(()=>{renderStats();if(document.getElementById("view-parent").classList.contains("active"))renderParent()});
  });
}
function openStory(id){activeStory=stories.find(s=>s.id===id);if(!activeStory)return;recordStoryRead(id);$("storyTitle").textContent=activeStory.title;$("storyBody").textContent=activeStory.text;$("storyModal").classList.add("open")}
function speak(){if(!activeStory||!("speechSynthesis"in window)){toast("Audio reading is not available in this browser.");return}speechSynthesis.cancel();const utter=new SpeechSynthesisUtterance(activeStory.text);utter.lang=state.lang==="hi"?"hi-IN":"en-IN";utter.rate=.88;speechSynthesis.speak(utter)}
const printTemplates={
letters:{title:"My ABC practice",emoji:"🔤",tasks:["Trace each letter with your finger, then write it.","Say one word that begins with each letter."],rows:["A   A   A","B   B   B","C   C   C","D   D   D"]},
counting:{title:"Count the stars",emoji:"⭐",tasks:["Count each group. Write the number in the box."],rows:["⭐ ⭐ ⭐  =  ______","⭐ ⭐ ⭐ ⭐ ⭐  =  ______","⭐ ⭐  =  ______","⭐ ⭐ ⭐ ⭐  =  ______"]},
shapes:{title:"Shape finder",emoji:"🔺",tasks:["Draw a line to match each shape to an object.","Draw one shape you can see in your room."],rows:["○  Circle      □  Square","△  Triangle   ▭  Rectangle"]},
colours:{title:"Colour hunt",emoji:"🌈",tasks:["Find one object for each colour. Draw it in the box."],rows:["RED  ____________________","YELLOW  ____________________","BLUE  ____________________","GREEN  ____________________"]},
hindi:{title:"Hindi swar practice",emoji:"अ",tasks:["Read each swar aloud. Then write it once."],rows:["अ     आ     इ     ई","उ     ऊ     ऋ     ए"]},
nature:{title:"Nature explorer sheet",emoji:"🌳",tasks:["Draw a plant. Label the parts you know.","Circle what a plant needs to grow: water / sunlight / toys / soil."],rows:["My plant drawing:","________________________________________"]}
};
function printSheet(id){const t=printTemplates[id]||printTemplates.letters;$("printArea").innerHTML='<h1>LittleBloom · '+t.title+'</h1><p>Name: __________________________ Date: ______________</p><div class="worksheet-print"><h2>'+t.emoji+' '+t.title+'</h2><p>'+t.tasks.join("<br>")+'</p><div class="big-number">'+t.rows.map(x=>x.replace(/</g,"&lt;")).join("<br><br>")+'</div><div style="margin-top:45px">My favourite part today was:<div class="write-line"></div><div class="write-line"></div></div></div><p>Little steps, big growth. ✿</p>';window.print()}
// Optional cloud layer. It stays disabled until Render supplies the public Supabase URL/key.
let supa=null, cloudUser=null, cloudProfile=null, cloudChildren=[], cloudClasses=[], cloudEnrolments=[], cloudRoster=[], cloudTeacherProgress=[], cloudChildProgress=[], activeCloudChildId=null, authMode="signin", requestedRole="parent";
let authRetryAt=0, authRetryTimer=null;
let pendingSignupEmail="";
const cloudConfig=window.LITTLEBLOOM_CONFIG||{};
function cloudConfigured(){return Boolean(cloudConfig.url&&cloudConfig.publishableKey)}
function setAuthFeedback(message,isError){$("authFeedback").textContent=message||"";$("authFeedback").style.color=isError?"#b45353":"#747995"}
function updateAccountUI(){
  $("accountBtn").textContent=cloudUser?"My account":"Sign in";
  $("cloudSetupNotice").style.display=cloudConfigured()?"none":"block";
  if(cloudUser){
    const role=cloudProfile?.role||"";
    $("cloudParentTitle").textContent=cloudProfile?.display_name||cloudUser.email||"LittleBloom account";
    $("cloudParentStatus").textContent=!role?"Loading your secure profile…":role==="parent"?"Parent account active · Your child profiles are private to you.":"This is a teacher account. Manage classrooms in Teacher Corner.";
    $("parentCloudTools").style.display=role==="parent"?"block":"none";
    $("teacherCloudStatus").textContent=role==="teacher"?"Teacher account active · Your classrooms are private to your account.":"Sign in with a teacher account to create and manage classrooms.";
    $("teacherCloudTools").style.display=role==="teacher"?"block":"none";
  }else{
    $("cloudParentTitle").textContent="Parent account";
    $("cloudParentStatus").textContent=cloudConfigured()?"Sign in to sync child profiles and progress across devices.":"Cloud accounts are waiting for a dedicated database connection. Learning activities work on this device.";
    $("parentCloudTools").style.display="none";
    $("teacherCloudStatus").textContent=cloudConfigured()?"Sign in with a teacher account to create and manage classrooms.":"Teacher classroom accounts will appear after cloud connection is configured.";
    $("teacherCloudTools").style.display="none";
  }
}
async function initCloud(){
  if(!cloudConfigured()){updateAccountUI();return}
  try{
    const {createClient}=await import("https://esm.sh/@supabase/supabase-js@2.120.0");
    supa=createClient(cloudConfig.url,cloudConfig.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    supa.auth.onAuthStateChange((event,sessionNow)=>{
      if(event==="PASSWORD_RECOVERY"){authMode="recovery";renderAuthMode();$("authModal").classList.add("open");}
      cloudUser=sessionNow?.user||null;cloudProfile=null;updateAccountUI();
      if(cloudUser)window.setTimeout(()=>loadCloudData(),0);
      else{cloudChildren=[];cloudClasses=[];cloudEnrolments=[];cloudRoster=[];cloudTeacherProgress=[];cloudChildProgress=[];activeCloudChildId=null;state=loadState();renderCloudParent();renderTeacherCloud();renderAll();if(document.getElementById("view-parent").classList.contains("active"))renderParent()}
    });
    const {data:{session}}=await supa.auth.getSession();
    cloudUser=session?.user||null;
    updateAccountUI();
    if(cloudUser)await loadCloudData();
  }catch(err){
    console.error("LittleBloom cloud init:",err);
    $("cloudParentStatus").textContent="Cloud connection could not start. Free learning activities remain available.";
    $("teacherCloudStatus").textContent="Cloud connection unavailable. Try again later.";
  }
}
async function ensureCloudProfile(){
  if(!supa||!cloudUser)return;
  const displayName=(cloudUser.user_metadata?.display_name||state.name||"").trim();
  const {data:existing,error:readError}=await supa.from("profiles").select("id,role,display_name").eq("id",cloudUser.id).maybeSingle();
  if(readError)throw readError;
  if(existing){cloudProfile=existing;return}
  const {data,error}=await supa.from("profiles").insert({id:cloudUser.id,display_name:displayName,role:authMode==="signup"?(requestedRole||"parent"):"parent"}).select("id,display_name,role").single();
  if(error)throw error;
  cloudProfile=data;
}
async function loadCloudData(){
  if(!supa||!cloudUser)return;
  try{
    await ensureCloudProfile();
    const [childRes,classRes,enrolRes]=await Promise.all([
      supa.from("children").select("id,display_name,age_band,avatar,created_at").order("created_at",{ascending:true}),
      supa.from("classes").select("id,name,join_code,is_active,created_at").order("created_at",{ascending:false}),
      supa.from("class_enrolments").select("id,class_id,child_id,consent_status,class_name,consented_at").order("consented_at",{ascending:false})
    ]);
    if(childRes.error)throw childRes.error;if(classRes.error)throw classRes.error;if(enrolRes.error)throw enrolRes.error;
    cloudChildren=cloudProfile?.role==="parent"?(childRes.data||[]):[];
    cloudClasses=cloudProfile?.role==="teacher"?(classRes.data||[]):[];
    cloudEnrolments=enrolRes.data||[];
    if(cloudProfile?.role==="parent"){
      if(!activeCloudChildId||!cloudChildren.some(c=>c.id===activeCloudChildId))activeCloudChildId=cloudChildren[0]?.id||null;
    const activeChild=cloudChildren.find(c=>c.id===activeCloudChildId);if(activeChild){state.name=activeChild.display_name;state.age=activeChild.age_band}
    }else{
      activeCloudChildId=null;
    }
    cloudChildProgress=[];
    if(cloudProfile?.role==="parent"&&activeCloudChildId){
      const {data,error}=await supa.from("activity_completions").select("activity_id,subject,stars,score,duration_minutes,completed_at").eq("child_id",activeCloudChildId).order("completed_at",{ascending:false}).limit(500);
      if(error)throw error;
      cloudChildProgress=data||[];
    }
    cloudRoster=[];cloudTeacherProgress=[];
    if(cloudProfile?.role==="teacher"&&cloudEnrolments.length){
      const ids=[...new Set(cloudEnrolments.filter(e=>e.consent_status==="approved").map(e=>e.child_id))];
      if(ids.length){
        const [kids,progress]=await Promise.all([
          supa.from("children").select("id,display_name,age_band,avatar").in("id",ids),
          supa.from("activity_completions").select("child_id,stars,score,completed_at").in("child_id",ids).order("completed_at",{ascending:false}).limit(500)
        ]);
        if(kids.error)throw kids.error;
        if(progress.error)throw progress.error;
        cloudRoster=kids.data||[];
        cloudTeacherProgress=progress.data||[];
      }
    }
    updateAccountUI();renderCloudParent();renderTeacherCloud();renderAll();if(document.getElementById("view-parent").classList.contains("active"))renderParent();
  }catch(err){
    console.error("LittleBloom cloud data:",err);
    $("cloudParentStatus").textContent="Signed in, but cloud data could not load: "+(err.message||"Check database setup.");
    $("teacherCloudStatus").textContent="Cloud data could not load: "+(err.message||"Check database setup.");
  }
}
function openAuth(){authMode="signin";renderAuthMode();$("authModal").classList.add("open");setAuthFeedback(cloudConfigured()?"Sign in or create a family/teacher account.":"Cloud database setup is not finished yet.",false)}
function renderAuthMode(){
  $("authTitle").textContent=authMode==="signup"?"Create your LittleBloom account":authMode==="recovery"?"Set a new password":"Welcome back";
  $("authSubmit").textContent=authSubmitLabel();
  $("authModeToggle").style.display=authMode==="recovery"?"none":"inline-block";
  $("authModeToggle").textContent=authMode==="signup"?"I already have an account":"Create new account";
  $("authName").style.display=authMode==="signup"?"block":"none";
  $("authRole").style.display=authMode==="signup"?"block":"none";
  $("adultConsentWrap").style.display=authMode==="signup"?"flex":"none";
  $("forgotPassword").style.display=authMode==="signin"?"inline-block":"none";
  $("authPassword").autocomplete=authMode==="signup"||authMode==="recovery"?"new-password":"current-password";
  $("authPassword").placeholder=authMode==="recovery"?"Enter your new password":"At least 8 characters";
}
function authSubmitLabel(){const email=$("authEmail").value.trim().toLowerCase();return authMode==="signup"&&pendingSignupEmail&&pendingSignupEmail===email?"Resend confirmation":authMode==="signup"?"Create account":authMode==="recovery"?"Update password":"Sign in"}
function startAuthRateLimitCooldown(seconds){
  const wait=Math.max(1,Math.min(Number(seconds)||60,300));
  authRetryAt=Date.now()+wait*1000;
  if(authRetryTimer)window.clearInterval(authRetryTimer);
  const tick=()=>{
    const remaining=Math.max(0,Math.ceil((authRetryAt-Date.now())/1000));
    const button=$("authSubmit");
    if(authMode==="signup"&&remaining>0){
      button.disabled=true;
      button.textContent="Try again in "+remaining+"s";
    }else{
      button.disabled=false;
      button.textContent=authSubmitLabel();
    }
    if(remaining===0){
      window.clearInterval(authRetryTimer);
      authRetryTimer=null;
      if(authMode==="signup")setAuthFeedback("You can try again now. Check your inbox and spam folder before requesting another confirmation email.",false);
    }
  };
  tick();
  authRetryTimer=window.setInterval(tick,1000);
}
async function submitAuth(){
  if(authMode==="signup"&&Date.now()<authRetryAt){
    const remaining=Math.ceil((authRetryAt-Date.now())/1000);
    setAuthFeedback("A confirmation email was requested recently. Please wait "+remaining+" seconds and check your inbox/spam before trying once more.",false);
    startAuthRateLimitCooldown(remaining);
    return;
  }
  if(!cloudConfigured()||!supa){setAuthFeedback("Cloud account connection is not ready yet. You can continue using free lessons on this device.",true);return}
  const email=$("authEmail").value.trim().toLowerCase(),password=$("authPassword").value;
  if(!email||!/^\S+@\S+\.\S+$/.test(email)){setAuthFeedback("Enter a valid email address.",true);return}
  const minPasswordLength=authMode==="signin"?8:12;
  if(password.length<minPasswordLength){setAuthFeedback(authMode==="signin"?"Enter your account password.":"Use at least 12 characters for a new password.",true);return}
  if(authMode!=="signin"&&(!/[a-z]/.test(password)||!/[A-Z]/.test(password)||!/[0-9]/.test(password)||!/[^A-Za-z0-9]/.test(password))){setAuthFeedback("Use upper and lower case letters, a number and a symbol in your new password.",true);return}
  if(authMode==="recovery"){
    $("authSubmit").disabled=true;
    try{const {error}=await supa.auth.updateUser({password});if(error)throw error;$("authModal").classList.remove("open");$("authPassword").value="";toast("Password updated successfully.");}
    catch(err){setAuthFeedback(err.message||"Could not update password.",true)}
    finally{$("authSubmit").disabled=false}
    return;
  }
  if(authMode==="signup"&&!$("adultConsent").checked){setAuthFeedback("Please confirm that you are an adult creating this account for yourself.",true);return}
  requestedRole=$("authRole").value;
  $("authSubmit").disabled=true;
  try{
    if(authMode==="signup"){
      if(pendingSignupEmail===email){
        const {error}=await supa.auth.resend({type:"signup",email,options:{emailRedirectTo:location.origin}});
        if(error)throw error;
        setAuthFeedback("A new confirmation email was requested. Check your inbox and spam folder. You can request another only after the countdown ends.",false);
        startAuthRateLimitCooldown(60);
      }else{
        const display_name=$("authName").value.trim().slice(0,60)||"LittleBloom member";
        const {data,error}=await supa.auth.signUp({email,password,options:{data:{display_name,preferred_role:requestedRole},emailRedirectTo:location.origin}});
        if(error)throw error;
        if(data.session){
          pendingSignupEmail="";
          cloudUser=data.user;await ensureCloudProfile();await loadCloudData();$("authModal").classList.remove("open");toast("Account created. Welcome to LittleBloom!");
        }else{
          pendingSignupEmail=email;
          setAuthFeedback("Account request received. Check your email to confirm the address. If it is not in your inbox, check spam; you can resend after the countdown.",false);
          startAuthRateLimitCooldown(60);
        }
      }
    }else{
      const {data,error}=await supa.auth.signInWithPassword({email,password});
      if(error)throw error;
      cloudUser=data.user;await ensureCloudProfile();await loadCloudData();$("authModal").classList.remove("open");toast("You're signed in. Cloud profile loaded.");
    }
  }catch(err){
    const message=err?.message||"Could not complete account request.";
    if(authMode==="signup"&&(err?.code==="over_email_send_rate_limit"||/over_email_send_rate_limit|only request this after/i.test(message))){
      const matched=message.match(/after\s+(\d+)\s+seconds?/i);
      const wait=matched?Number(matched[1]):60;
      setAuthFeedback("LittleBloom has paused another confirmation email for security. Wait "+wait+" seconds, check your inbox/spam, and retry only once.",false);
      startAuthRateLimitCooldown(wait);
    }else setAuthFeedback(message,true);
  }
  finally{
    const cooling=authMode==="signup"&&Date.now()<authRetryAt;
    $("authSubmit").disabled=cooling;
    if(cooling)$("authSubmit").textContent="Try again in "+Math.ceil((authRetryAt-Date.now())/1000)+"s";
  }
}
async function sendPasswordReset(){
  if(!supa){setAuthFeedback("Cloud account connection is not ready yet.",true);return}
  const email=$("authEmail").value.trim().toLowerCase();
  if(!email){setAuthFeedback("Enter your email address first.",true);return}
  try{
    const {error}=await supa.auth.resetPasswordForEmail(email,{redirectTo:location.origin});
    if(error)throw error;
    setAuthFeedback("Password reset instructions requested. Check your inbox and spam folder.",false);
  }catch(err){setAuthFeedback(err.message||"Could not request reset.",true)}
}
function renderCloudParent(){
  if(!cloudUser||cloudProfile?.role!=="parent")return;
  $("activeChildSelect").innerHTML=cloudChildren.length?cloudChildren.map(c=>'<option value="'+c.id+'">'+escapeText(c.display_name)+' · '+c.age_band+'</option>').join(""):'<option value="">Add a child profile first</option>';
  $("activeChildSelect").value=activeCloudChildId||"";
  $("cloudChildrenList").innerHTML=cloudChildren.length?cloudChildren.map(c=>'<div class="plan-row"><div class="pico">'+escapeText(c.avatar||"🦊")+'</div><div><strong>'+escapeText(c.display_name)+'</strong><small>Age group '+c.age_band+' · Parent-owned profile</small></div><button class="outline-btn" data-remove-child="'+c.id+'">Remove</button></div>').join(""):'<div class="empty-note">No child profiles yet. Add a nickname to get started.</div>';
  $("cloudChildrenList").insertAdjacentHTML("beforeend",cloudChildProgress.length?'<div class="muted" style="margin-top:9px">Selected child: '+cloudChildProgress.length+' cloud activities recorded · '+cloudChildProgress.reduce((n,p)=>n+(p.stars||0),0)+' stars synced.</div>':'<div class="muted" style="margin-top:9px">Complete a lesson while this child is selected to begin cloud progress sync.</div>');
  $("parentJoinedClasses").innerHTML=cloudEnrolments.length?'<h3 style="font-size:12px;margin:0 0 8px">Classroom sharing</h3>'+cloudEnrolments.map(e=>'<div class="plan-row"><div class="pico">🍎</div><div><strong>'+escapeText(e.class_name||"Teacher classroom")+'</strong><small>Sharing status: '+e.consent_status+'</small></div><button class="outline-btn" data-revoke-enrol="'+e.id+'">Stop sharing</button></div>').join(""):'';
}
function renderTeacherCloud(){
  if(!cloudUser||cloudProfile?.role!=="teacher"){$("teacherClassesList").innerHTML=cloudUser?'<div class="empty-note">This account is set up as a parent. Sign out and create a separate teacher account to manage classrooms.</div>':"";$("teacherRoster").innerHTML="";return}
  $("teacherClassesList").innerHTML=cloudClasses.length?cloudClasses.map(c=>'<div class="plan-row"><div class="pico">🏫</div><div><strong>'+escapeText(c.name)+'</strong><small>Private family invite code · '+(c.is_active?"Active":"Inactive")+'</small></div><button class="outline-btn" data-copy-code="'+c.join_code+'">'+c.join_code+' · Copy</button></div>').join(""):'<div class="empty-note">No classroom yet. Create one and share its private code with families.</div>';
  $("teacherRoster").innerHTML=cloudRoster.length?'<h3 style="font-size:12px;margin:6px 0 8px">Children whose parents approved classroom sharing</h3>'+cloudRoster.map(c=>{const entries=cloudTeacherProgress.filter(p=>p.child_id===c.id);return '<div class="plan-row"><div class="pico">'+escapeText(c.avatar||"🦊")+'</div><div><strong>'+escapeText(c.display_name)+'</strong><small>Age '+c.age_band+' · '+entries.length+' activities · '+entries.reduce((n,p)=>n+(p.stars||0),0)+' stars · Parent-approved sharing</small></div></div>'}).join(""):'<div class="muted">No family has joined a classroom yet. A teacher can view child progress only after the parent shares it.</div>';
}
function escapeText(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
async function addCloudChild(){
  if(!supa||!cloudUser){openAuth();return}
  if(cloudProfile?.role!=="parent"){toast("Only a parent account can create child profiles.");return}
  const name=$("cloudChildName").value.trim(),age=$("cloudChildAge").value;
  if(!name){toast("Enter a child nickname first.");return}
  if(!$("childGuardianConsent").checked){toast("Confirm that you are the parent or legal guardian.");return}
  try{
    const {error}=await supa.from("children").insert({parent_id:cloudUser.id,display_name:name,age_band:age,avatar:"🦊"});
    if(error)throw error;
    $("childModal").classList.remove("open");$("cloudChildName").value="";$("childGuardianConsent").checked=false;await loadCloudData();toast("Child profile saved to your account.");
  }catch(err){toast("Could not save child: "+err.message)}
}
function generateJoinCode(){const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",bytes=new Uint8Array(10);crypto.getRandomValues(bytes);return Array.from(bytes,b=>alphabet[b%alphabet.length]).join("")}
async function createClass(){
  if(!supa||!cloudUser){openAuth();return}
  if(cloudProfile?.role!=="teacher"){toast("Sign in with a teacher account to create a classroom.");return}
  const name=$("newClassName").value.trim();if(!name){toast("Enter a classroom name.");return}
  try{
    const {data,error}=await supa.from("classes").insert({teacher_id:cloudUser.id,name,join_code:generateJoinCode()}).select("id,name,join_code,is_active").single();
    if(error)throw error;
    $("newClassName").value="";await loadCloudData();toast("Classroom created. Share its private code with families.");
  }catch(err){toast("Could not create classroom: "+err.message)}
}
async function joinClass(){
  if(!supa||!cloudUser){openAuth();return}
  if(cloudProfile?.role!=="parent"){toast("Only a parent or legal guardian can share a child profile.");return}
  const childId=$("activeChildSelect").value,code=$("joinClassCode").value.trim().toUpperCase();
  if(!childId){toast("Add or select a child profile first.");return}
  if(!/^[A-Z0-9]{10}$/.test(code)){toast("Enter the 10-character class code.");return}
  if(!$("shareConsent").checked){toast("Please confirm the child-progress sharing consent.");return}
  try{
    const {data,error}=await supa.functions.invoke("join-littlebloom-class",{body:{joinCode:code,childId,consent:true}});
    if(error)throw error;
    if(!data?.success)throw new Error(data?.error||"Class sharing was not confirmed.");
    $("joinClassCode").value="";$("shareConsent").checked=false;await loadCloudData();toast("Class joined. Parent-approved progress sharing is active.");
  }catch(err){toast("Could not join class: "+err.message)}
}
async function revokeEnrolment(id){
  if(!supa||!confirm("Stop sharing this child's progress with this classroom?"))return;
  const {error}=await supa.from("class_enrolments").delete().eq("id",id);
  if(error){toast("Could not stop sharing: "+error.message);return}
  await loadCloudData();toast("Classroom progress sharing stopped.");
}
async function deleteAccountForever(){
  if(!supa||!cloudUser){openAuth();return}
  if(!confirm("Permanently delete this adult account, all child profiles, classroom links and cloud learning progress? This cannot be undone."))return;
  const typed=prompt('Type DELETE MY ACCOUNT to confirm permanent deletion:');
  if(typed!=="DELETE MY ACCOUNT"){toast("Account deletion cancelled.");return}
  try{
    const {data,error}=await supa.functions.invoke("delete-littlebloom-account",{body:{confirmation:"DELETE MY ACCOUNT"}});
    if(error)throw error;
    if(!data?.success)throw new Error(data?.error||"Account deletion was not confirmed");
    await supa.auth.signOut({scope:"local"});
    localStorage.removeItem(STORE);
    toast("Account and associated cloud data deleted.");
    window.location.reload();
  }catch(err){toast("Could not delete account: "+(err.message||"Try again after signing in."))}
}
function handleCloudControls(){
  $("accountBtn").addEventListener("click",()=>cloudUser?route("parent"):openAuth());
  $("openAccountFromParent").addEventListener("click",openAuth);
  $("authSubmit").addEventListener("click",submitAuth);
  $("authEmail").addEventListener("input",()=>{if(!(authMode==="signup"&&Date.now()<authRetryAt))$("authSubmit").textContent=authSubmitLabel()});
  $("authModeToggle").addEventListener("click",()=>{authMode=authMode==="signin"?"signup":"signin";renderAuthMode();setAuthFeedback("",false)});
  $("forgotPassword").addEventListener("click",sendPasswordReset);
  $("addChildOpen").addEventListener("click",()=>$("childModal").classList.add("open"));
  $("saveCloudChild").addEventListener("click",addCloudChild);
  $("createClassBtn").addEventListener("click",createClass);
  $("joinClassBtn").addEventListener("click",joinClass);
  $("activeChildSelect").addEventListener("change",async()=>{activeCloudChildId=$("activeChildSelect").value||null;cloudChildProgress=[];const child=cloudChildren.find(c=>c.id===activeCloudChildId);if(child){state.name=child.display_name;state.age=child.age_band}if(supa&&activeCloudChildId){const {data,error}=await supa.from("activity_completions").select("activity_id,subject,stars,score,duration_minutes,completed_at").eq("child_id",activeCloudChildId).order("completed_at",{ascending:false}).limit(500);if(error){toast("Could not load child progress: "+error.message)}else{cloudChildProgress=data||[]}}renderAll();renderCloudParent();if(document.getElementById("view-parent").classList.contains("active"))renderParent()});
  $("signOutBtn").addEventListener("click",async()=>{if(supa){const {error}=await supa.auth.signOut();if(error){toast("Could not sign out: "+error.message);return}}cloudUser=null;cloudProfile=null;cloudChildren=[];cloudClasses=[];cloudEnrolments=[];cloudRoster=[];cloudTeacherProgress=[];cloudChildProgress=[];activeCloudChildId=null;state=loadState();updateAccountUI();renderCloudParent();renderTeacherCloud();renderAll();if(document.getElementById("view-parent").classList.contains("active"))renderParent();toast("Signed out.")});
  $("deleteAccountBtn").addEventListener("click",deleteAccountForever);
  document.addEventListener("click",async e=>{
    const copy=e.target.closest("[data-copy-code]");if(copy){try{await navigator.clipboard.writeText(copy.dataset.copyCode);toast("Class code copied.")}catch{toast("Class code: "+copy.dataset.copyCode)}}
    const revoke=e.target.closest("[data-revoke-enrol]");if(revoke)revokeEnrolment(revoke.dataset.revokeEnrol);
    const remove=e.target.closest("[data-remove-child]");if(remove)removeCloudChild(remove.dataset.removeChild);
  });
}
async function removeCloudChild(id){
  if(!supa||!cloudUser||cloudProfile?.role!=="parent"){toast("Only the parent account can remove this child profile.");return}
  if(!confirm("Remove this child profile and its cloud learning history?"))return;
  const {error}=await supa.from("children").delete().eq("id",id);
  if(error){toast("Could not remove profile: "+error.message);return}
  if(activeCloudChildId===id)activeCloudChildId=null;
  await loadCloudData();toast("Child profile removed.");
}

async function saveLearnerProfile(){
  const name=$("childName").value.trim().slice(0,40);
  const age=$("childAge").value;
  if(!name){toast("Enter a nickname first.");return}
  const button=$("saveProfile");
  button.disabled=true;
  try{
    if(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId){
      const {error}=await supa.from("children").update({display_name:name,age_band:age}).eq("id",activeCloudChildId);
      if(error)throw error;
      state.name=name;state.age=age;
      await loadCloudData();
      $("profileModal").classList.remove("open");
      toast("Cloud child profile updated.");
    }else{
      state.name=name;state.age=age;save();renderAll();
      $("profileModal").classList.remove("open");
      toast("Profile saved on this device.");
    }
  }catch(err){
    toast("Could not update profile: "+(err.message||"Try again."));
  }finally{
    button.disabled=false;
  }
}

window.LittleBloomBridge = {
 snapshot() {
   const p=currentProgressSnapshot();
   return {name:p.childName,age:state.age,lang:state.lang,stars:p.stars,lessons:p.lessons,streak:p.streak,minutes:p.minutes,ids:p.ids,storiesRead:p.storiesRead,history:p.history};
 },
 async completeAdventure(gameId,stars,score,minutes) {
   const safeId=String(gameId||"game").replace(/[^a-z0-9-]/gi,"").slice(0,32)||"game";
   const earned=Math.max(1,Math.min(3,Number(stars)||1));
   const duration=Math.max(1,Math.min(20,Number(minutes)||5));
   const percent=Math.max(0,Math.min(100,Number(score)||0));
   const cloudMode=Boolean(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId);
   const activityId="adventure:"+safeId+":"+Date.now();
   if(cloudMode){
     const {error}=await supa.from("activity_completions").insert({child_id:activeCloudChildId,activity_id:activityId,subject:"Games",stars:earned,score:percent,duration_minutes:duration});
     if(error)throw error;
     await loadCloudData();
   }else{
     state.stars+=earned;state.minutes+=duration;
     state.history.push({id:activityId,subject:"Games",date:today(),score:percent,total:100,stars:earned,duration_minutes:duration});
     updateStreak();save();
   }
   renderStats();
   if(document.getElementById("view-parent")?.classList.contains("active"))renderParent();
   return this.snapshot();
 }
};

function renderAll(){renderStats();renderStudyLibrary();renderLearn();renderGames();renderWorksheets();renderStories();$("dateLabel").textContent=new Intl.DateTimeFormat(state.lang==="hi"?"hi-IN":"en-IN",{weekday:"short",month:"short",day:"numeric"}).format(new Date());$("ageBtn").textContent="Age "+state.age+" ▾";$("childName").value=state.name;$("childAge").value=state.age;const cloudLinked=Boolean(supa&&cloudUser&&cloudProfile?.role==="parent"&&activeCloudChildId);$("profileStorageNote").textContent=cloudLinked?"This learner is linked to your parent account. Saving here updates the cloud child profile.":"This profile stays on this device."}
document.addEventListener("click",e=>{const v=e.target.closest("[data-view]");if(v){route(v.dataset.view);return}const go=e.target.closest("[data-go]");if(go){route(go.dataset.go);return}const act=e.target.closest("[data-activity]");if(act){startActivity(act.dataset.activity);return}const ans=e.target.closest("[data-answer]");if(ans){answer(ans.dataset.answer,ans);return}const pr=e.target.closest("[data-print]");if(pr){printSheet(pr.dataset.print);return}const sl=e.target.closest("[data-study-lesson]");if(sl){openStudyLesson(sl.dataset.studyLesson);return}const st=e.target.closest("[data-story]");if(st){openStory(st.dataset.story);return}if(e.target.matches("[data-close]")){document.querySelectorAll(".modal").forEach(m=>m.classList.remove("open"));if("speechSynthesis"in window)speechSynthesis.cancel()}});
$("nextQuestion").addEventListener("click",next);$("studySearch").addEventListener("input",renderStudyLibrary);$("studyFilter").addEventListener("change",renderStudyLibrary);$("studyComplete").addEventListener("click",completeStudyLesson);$("learnSearch").addEventListener("input",renderLearn);$("learnFilter").addEventListener("change",renderLearn);$("speakStory").addEventListener("click",speak);$("stopStory").addEventListener("click",()=>{if("speechSynthesis"in window)speechSynthesis.cancel()});$("profileBtn").addEventListener("click",()=>$("profileModal").classList.add("open"));$("ageBtn").addEventListener("click",()=>$("profileModal").classList.add("open"));$("saveProfile").addEventListener("click",saveLearnerProfile);$("langBtn").addEventListener("click",()=>{state.lang=state.lang==="en"?"hi":"en";save();renderAll();toast(state.lang==="hi"?"हिंदी चुनी गई":"English selected")});$("printPlan").addEventListener("click",()=>printSheet("colours"));$("hideInstall").addEventListener("click",()=>$("installBanner").style.display="none");$("installBtn").addEventListener("click",async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBanner").style.display="none"});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBanner").style.display="flex"});
window.addEventListener("appinstalled",()=>{$("installBanner").style.display="none";toast("LittleBloom is installed!")});
if("serviceWorker"in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
renderAll();handleCloudControls();renderAuthMode();initCloud();
})();
