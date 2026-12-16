// All geometry lives in the same coordinate system. Objects and their cartons
// keep their identities through packing, transport and the return to the room.
(() => {
  const root = document.querySelector(".svg-journey");
  if (!root || !window.gsap) return;
  const svg = root.querySelector(".land");
  const many = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join("");
  const group = (x,y,art,extra="")=>`<g transform="translate(${x} ${y})" ${extra}>${art}</g>`;
  const rect = (x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot = (x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c,stroke="none",w=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const line = (d,c,w)=>path(d,"none",c,w);
  const shadow = (x,y,w,h)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#shade)"/>`;
  const paint = id=>"url(#"+id+")";
  const ink="#122547",blue="#154aca",gold="#ffb72e",paper="#fff9ea",white="#fff";
  const defs = `<defs>
    <radialGradient id="shade"><stop stop-color="#502502" stop-opacity=".37"/><stop offset="1" stop-color="#632700" stop-opacity="0"/></radialGradient>
    ${Object.entries({
      oak:["#ffcb83","#bd6933"], walnut:["#ac5425","#622e1e"], wall:["#fff1ce","#f3c690"],
      sea:["#84d0ca","#4388ac"], glass:["#91dada","#fff3cb"], leaf:["#51ae79","#126459"],
      denim:["#447efa","#123092"], velvet:["#578fff","#1f50cf"], amber:["#ffcf46","#fa8121"],
      steel:["#fffef6","#b4c4ca"], clay:["#ff9968","#c8431c"], kraft:["#ffce80","#e69741"],
      rubber:["#354664","#101b31"], cab:["#ffda58","#ff961e"], hills:["#81c7a2","#298676"],
      sun:["#ffe57f","#ff9f39"],skin:["#e79860","#a0492d"], palm:["#ffc591","#dc7e45"]
    }).map(([id,[a,b]])=>`<linearGradient id="${id}" x2=".16" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}
    <pattern id="parquet" width="132" height="36" patternUnits="userSpaceOnUse" patternTransform="skewX(-26)">
      ${rect(0,0,132,36,"#ffda9e")}${rect(0,0,132,18,"#ffd38b")}
      ${line("M0 0H132M0 18H132M62 0V18M2 18V36","#d99449",1)}
    </pattern>
    </defs>`;
  function landscape() {
    return `<g id="route">
      ${dot(324,-123,94,paint("sun"))}
      <g id="clouds">${many(12,i=>group(-1320+i*292,-182+50*Math.sin(i*4),
        rect(-70,-5,158,23,white,12)+dot(12,-12,32,white)+dot(-23,-5,21,white)+dot(46,-3,15,white)))}</g>
      <g id="ridge">${many(12,i=>group(-2100+390*i,0,
        path("M-20 120V15Q55 35 128-41T253-53Q322 18 420 10V120Z",i%2?"#a6cbbc":"#b3d8c9")))}</g>
      <g id="skyline">${many(55,i=>group(-2450+i*105,42-95*Math.sin(i*32)**2,
        rect(0,0,85,185,"#679fa4")+rect(0,0,16,185,"#548493")+rect(32,-12,38,12,"#679fa4")+
        many(5,j=>rect(28,14+j*22,40,7,"#b4dbce"))))}
      ${many(15,i=>group(-2490+i*350,0,path("M0 145V92Q85 84 173 21Q229-6 265 41T370 73V145Z",paint("hills"))))}</g>
      ${rect(-3000,126,6000,1800,paint("sea"))}
      <g id="river">${many(90,i=>rect(-2400+i*55,226+(i*79)%230,34+i%5*14,3,"#a6e3da",2))}</g>
      <g id="bridge">${many(28,i=>group(-2700+i*230,0,
        path("M0 176H58L44 217V315H14V217Z","#516587")+rect(14,225,12,90,"#8596ae")+
        line("M0 140V112H230V140M58 112V140M115 112V140M172 112V140","#305078",5)))}
        ${rect(-3000,137,6850,43,"#344561")}${rect(-3000,180,6850,12,"#162948")}
        ${many(66,i=>rect(-2900+i*100,167,57,4,paper,2))}
        ${many(9,i=>group(-2140+i*620,0,line("M0 136V-78Q0-99 28-99H70","#355276",6)+rect(36,-104,48,12,ink,6)))}
      </g></g>`;
  }
  function room() {
    return `<g id="interior">
      ${shadow(0,234,482,48)}
      ${path("M-465-151L-355-238H358L465-151V232H-465Z","#e4ad76")}
      ${rect(-356,-237,712,300,paint("wall"))}
      ${path("M-465-151L-356-237V61L-465 220Z","#edb981")}
      ${path("M465-151L356-237V61L465 220Z","#fbd49d")}
      ${path("M-465 220L-356 56H356L465 220Z",paint("parquet"))}
      ${line("M-466-150L-356-238H356L466-150M-356 50H356",paper,9)}
      ${path("M-120-190L132-190L358 55L452 201H257L-120-50Z","#fff4ca66")}
      ${rect(-142,-206,284,164,"#e5af73",4)}${rect(-147,-212,284,164,white,4)}
      ${rect(-137,-202,264,143,paint("glass"))}${dot(68,-162,26,"#ffce61")}
      ${path("M-137-105Q-75-170 4-117T127-111V-59H-137Z","#84bb98")}
      ${line("M-51-205V-52M40-205V-52M-140-142H132",white,7)}
      ${rect(-160,-55,308,11,paper,3)}
      ${[-165,108].map(x=>many(5,i=>rect(x+i*12,-220,15,202-i%2*4,paint("steel"),6))).join("")}
      ${rect(-184,-224,354,5,ink,3)}
      ${group(-299,-169,rect(-48,-56,96,113,paint("walnut"),3)+rect(-42,-50,84,100,paper)+dot(6,-14,23,gold)+path("M-34 39V15L-10-4L13 18L34 0V39Z","#2f8078"))}
      ${group(238,-156,dot(0,0,40,paint("walnut"))+dot(0,0,34,paper)+line("M-16-10L0 0V-23",ink,4)+dot(0,0,4,gold))}
      ${path("M-256 200L-201 97H195L260 200Z","#ed935b")}
      ${path("M-238 193L-194 104H189L243 193Z","#ffebc1")}
      ${many(14,i=>path(`M${-211+i*31} 183l13-12 14 12-14 4Z`,"#ed995e"))}
      </g>`;
  }
  function couch(w,chair=false) {
    const fabric=paint(chair?"clay":"denim"), cushion=paint(chair?"amber":"velvet");
    const n=chair?1:3;
    return shadow(0,0,w*.69,23)+[-1,1].map(d=>rect(d*(w/2-23)-6,-25,12,25,ink,3)).join("")+
      rect(-w/2,-131,w,110,fabric,23)+rect(-w/2-5,-57,w+10,43,fabric,12)+
      many(n,i=>group(-w/2+23+i*(w-46)/n,0,
        rect(0,-124,(w-46)/n-2,80,cushion,12)+rect(0,-64,(w-46)/n-1,33,cushion,10)))+
      [-1,1].map(d=>rect(d*(w/2-10)-16,-86,32,69,fabric,12)).join("")+
      `<g transform="translate(${chair?0:93},-88) rotate(13)">${rect(-27,-26,54,55,chair?paper:paint("amber"),11)}</g>`+
      (chair?"":`<g transform="translate(-93,-86) rotate(-18)">${rect(-28,-26,56,54,paper,11)}${line("M-18-20V20M-12-20V20","#ffae38",3)}</g>`);
  }
  const furniture=[
    shadow(0,0,125,17)+rect(-90,-23,10,23,ink)+rect(80,-23,10,23,ink)+rect(-105,-71,210,60,paint("walnut"),4)+
    many(3,i=>rect(-101+i*68,-65,64,48,paint("oak"),3)+dot(-69+i*68,-50,3,ink))+
    rect(-109,-76,218,9,"#ffd287",3)+rect(-22,-92,44,16,ink)+rect(-96,-194,192,107,ink,6)+rect(-89,-187,178,93,paint("rubber"))+path("M-89-187H36L-58-94H-89Z","#ffffff10"),
    couch(330),
    shadow(0,0,56,11)+many(7,i=>`<g transform="translate(0 -53) rotate(${i*21-65})">${path("M0 0Q-35-58 0-112Q26-65 0 0",paint("leaf"))}${line("M0 0V-86","#21664f",2)}</g>`)+path("M-41-67H41L30-2H-30Z",paint("clay"))+rect(-44,-70,88,13,"#ffa06d",5),
    shadow(0,0,81,15)+rect(-56,-255,112,251,"#70869c",10)+rect(-66,-260,114,253,paint("steel"),10)+rect(-66,-165,114,6,ink)+rect(-55,-207,7,35,ink,3)+rect(-55,-148,7,70,ink,3)+rect(-19,-236,35,30,paper,2)+dot(-1,-231,5,blue),
    shadow(0,0,52,11)+rect(-4,-206,8,196,ink)+rect(-37,-13,74,12,ink,6)+path("M-52-163L-32-232H32L52-163Z",paint("amber"))+rect(-50,-166,100,6,"#fff2af",3),
    shadow(0,0,126,13)+line("M-66-54L-78-3M67-54L78-3",ink,10)+rect(-102,-64,204,25,paint("walnut"),12)+rect(-102,-72,204,24,paint("oak"),12)+rect(5,-80,51,12,blue,3)+rect(0,-91,52,11,paper,3)+rect(-49,-95,24,29,paint("clay"),6)+line("M-29-91Q-6-86-29-74","#d75b32",5),
    couch(145,true)
  ];
  // Room feet, parcel dimensions, position inside the van.
  const plan=[
    [-305,103,188,99,-278,44],[6,98,200,104,-78,44],
    [228,54,91,94,-92,-64],[368,96,114,200,90,44],
    [-199,46,85,86,-339,-64],[-46,185,148,78,-216,-64],[246,179,71,90,-6,-64]
  ];
  // The upper row is split around the tall appliance.
  function parcel(i,w,h){
    const x=-w/2;
    return shadow(0,1,w*.69,13)+rect(x,-h,w,h,paint("kraft"),3)+
      path(`M${x} ${-h}l12 -11h${w}l-12 11Z`,"#ffe2a5")+
      path(`M${-x} ${-h}l12 -11v${h}l-12 11Z`,"#c27133")+
      line(`M${x} ${-h+2}h${w}`,"#ffe3a4",3)+
      `<g class="tape">${path(`M-10 ${-h+26}v-26l12-11h20l-12 11v26Z`,blue)}</g>`+
      rect(x+10,-44,45,32,paper,2)+
      `<text x="${x+14}" y="-28" fill="${ink}" font-size="14" font-weight="800">0${i+1}</text>`+
      many(11,j=>rect(x+15+j*3,-24,1+j%2,7,ink));
  }
  const wheel = x=>group(x,105,`<g class="tyre">${dot(0,0,51,ink)+dot(0,0,42,paint("rubber"))+dot(0,0,30,paint("steel"))+dot(0,0,17,ink)+dot(0,0,10,gold)+many(8,j=>dot(23*Math.cos(j*.785),23*Math.sin(j*.785),3,ink))}</g>`);
  function van(){
    return `<g id="van">
      ${shadow(0,151,478,24)}
      ${rect(-412,-201,592,265,ink,12)}
      ${rect(-391,-180,550,224,"#603a2b")}
      ${rect(-406,50,806,43,ink,8)}
      ${rect(-392,50,562,9,gold)}
      ${rect(-132,72,226,48,paint("steel"),8)}
      ${[-112,61].map(x=>rect(x,72,12,48,ink)).join("")}
      ${path("M185 68V-132Q185-154 206-154H300Q325-154 340-125L404-17Q422-11 425 13V82H372Q301 5 246 86H187Z",paint("cab"))}
      ${path("M201-134H296Q308-134 318-113L369-29H201Z",ink)}
      ${path("M212-124H294Q303-124 312-104L348-39H212Z","#497496")}
      ${path("M212-124H288L221-39H212Z","#79a7ba")}
      ${line("M203-19V39H252L274 18H385","#cc711b",3)}
      ${rect(213,-7,34,8,ink,4)}${rect(389,29,36,22,paper,6)}${rect(370,68,65,30,ink,6)}
      ${line("M351-54H385V-94",ink,6)}${rect(375,-98,22,50,ink,9)}
      ${rect(-430,69,38,28,"#e65334",6)}
      ${wheel(-303)}${wheel(-190)}${wheel(309)}
    </g>`;
  }
  const panel=`<g id="shutter">${rect(-406,-196,581,240,paint("denim"),7)}
    ${many(28,i=>rect(-401+i*21,-189,3,224,"#0f2d882e"))}
    ${path("M-405 43L-328-48H-283L-359 43ZM-347 43L-271-48H-253L-329 43Z",gold)}
    <text x="-113" y="-72" font-size="68" font-weight="800" letter-spacing="-3" text-anchor="middle" fill="white">Sri Vinayaka</text>
    <text x="-96" y="-30" text-anchor="middle" fill="#ffcf59" font-size="23" font-weight="800" letter-spacing="3">PACKERS &amp; MOVERS</text>
    ${rect(-221,-7,248,3,white)}
    ${rect(-409,37,590,11,"#8ca3b9",3)}</g>`;
  const check=(i)=>group(-133,-100+i*48,
    rect(0,0,268,1,"#d5d6cf")+rect(0,10,28,28,"#e2eadc",5)+
    `<text x="44" y="31" font-size="20" fill="${ink}" font-weight="650">${["Living room","Kitchen","Bedroom","Appliances"][i]}</text>
    <path class="tick" d="M5 22l9 9 18-24" fill="none" stroke="#00734c" stroke-width="5" pathLength="1" stroke-dasharray="1"/>`);
  function list(){
    return `<g id="paperwork">
      ${shadow(0,231,255,38)}${rect(-192,-227,384,469,paint("walnut"),22)}
      ${rect(-174,-208,348,429,"#ddb480",6)}${rect(-174,-218,348,430,paper,6)}
      ${rect(-84,-242,168,45,ink,9)}${rect(-75,-238,150,28,paint("steel"),8)}
      <text x="-134" y="-134" font-weight="800" font-size="35" fill="${blue}">Packing list</text>
      ${many(4,check)}${line("M-134 166H130","#ae9c7a",2)}
      <path id="signed" pathLength="1" stroke-dasharray="1" d="M-119 147Q-21 78-72 110T-79 157T-44 117L-64 154Q-5 110-35 149T-2 128Q-10 180 38 108Q6 170 53 136T81 148L127 128M-123 182L97 155" stroke="#174693" stroke-width="4" fill="none"/>
      <g id="seal" transform="translate(58 120) rotate(-14)" fill="#006b48">
        <circle r="93" fill="#fffbe9" stroke="#006b48" stroke-width="6"/>
        <circle r="82" fill="none" stroke="#006b48" stroke-width="2" stroke-dasharray="3 3"/>
        ${rect(-111,-27,222,54,"#006b48",6)}
        <text y="14" font-size="40" font-weight="800" text-anchor="middle" fill="#fffbe9">CHECKED</text>
        <text text-anchor="middle" y="-43" font-size="16" font-weight="800" letter-spacing="2">SVPM</text>
        ${line("M-19 50l13 12 25-26","#006b48",8)}
      </g>
    </g>`;
  }
  // A close-up keeps the final gesture legible even in a narrow viewport.
  function handshake(){
    return `<g id="thanks">
      ${dot(0,0,228,"#fff0bb")}${dot(0,0,200,"#ffde77")}
      ${many(12,i=>`<g transform="rotate(${i*30})">${rect(-4,-254,8,23,blue,4)}</g>`)}
      <g id="grip">
      <g id="rightArm">
      ${path("M450-120L164-64L67-105Q45-117 10-95L-85-33L-60 69L42 98L195 51L450 53Z",paint("skin"))}
      ${path("M171-80L245-101L284 71L204 86Z",paint("steel"))}
      ${path("M218-110L500-162H3000V68H500L259 88Z",paint("rubber"))}
      ${dot(286,54,8,gold)}${dot(314,51,8,gold)}
      </g>
      <g id="leftArm">
      ${path("M-417-99L-173-49L-100-91Q-81-105-49-90L19-61L151 40Q181 86 123 86Q123 126 80 112Q69 144 28 124Q8 147-29 123L-155 62L-420 82Z",paint("palm"))}
      ${line("M122 85L65 42M81 111L27 71M28 123L-7 97","#c97846",5)}
      ${path("M-219-92L-151-69L-187 92L-261 77Z",paper)}
      ${path("M-3000-158H-500L-192-103L-239 107L-500 67H-3000Z",paint("denim"))}
      ${dot(-266,70,10,white)}
      </g>
      <g id="thumb">
      ${path("M95-62L49-101Q25-116-5-93L-80-39Q-92-15-67-5Q-43 7-2-30L20-31L69 0Z",paint("skin"))}
      ${many(4,i=>`<g transform="translate(${-138+i*34} ${62+i*18}) rotate(31)">${rect(-18,-27,36,60-i*4,paint("skin"),18)}</g>`)}
      </g></g></g>`;
  }
  svg.setAttribute("font-family","Bricolage, Arial, sans-serif");
  svg.setAttribute("stroke-linejoin","round");
  svg.setAttribute("stroke-linecap","round");
  svg.innerHTML=defs+landscape()+room()+van()+
    [4,2,3,0,1,6,5].map(i=>{
      const [x,y,w,h]=plan[i];
      return `<g id="load${i}">${group(x,y,
        `<g id="item${i}">${furniture[i]}</g><g id="box${i}">${parcel(i,w,h)}</g>`)}
      </g>`;
    }).join("")+panel+'<g id="documents">'+list()+'</g><g id="salute">'+handshake()+'</g>';

  const captions=root.querySelectorAll(".story-copy>div");
  const t=gsap.timeline({paused:true,defaults:{ease:"power2.inOut"}});
  // The timeline is measured in percent of scroll travel, not wall time.
  function tween(el,at,duration,props,ease="power2.inOut"){
    t.to(el,{duration,ease,...props},at);
  }
  const init=(el,props)=>gsap.set(el,props);
  const appear=(el,at,len=2)=>tween(el,at,len,{autoAlpha:1});
  const fade=(el,at,len=2)=>tween(el,at,len,{autoAlpha:0});
  const center={transformOrigin:"50% 50%"};
  const foot={transformOrigin:"50% 100%"};
  init("#route,#paperwork,#thanks,.story-sky,.story-quote", {autoAlpha:0});
  init("#paperwork",{...center,y:375,rotation:-12,scale:.7});
  init("#shutter",{transformOrigin:"50% 0%",scaleY:0});
  init("#seal",{...center,scale:2,autoAlpha:0});
  init(".tick,#signed",{strokeDashoffset:1});
  init(".tape",{transformOrigin:"50% 0%",scaleY:0});
  init("#van",{x:1350,autoAlpha:0});
  init("#thanks",{...center,scale:.7,y:-35});
  init("#grip",{...center});
  init("#leftArm",{x:-260});
  init("#rightArm,#thumb",{x:260});
  init("#thumb",{autoAlpha:0});
  init(".tyre",center);

  [0,8,19,31,45,62,73,82,92].forEach((start,i)=>{
    if (!i) return;
    const old=captions[i-1],next=captions[i];
    init(next,{autoAlpha:0,y:25});
    tween(old,start-1.9,1.8,{autoAlpha:0,y:-19});
    tween(next,start-.6,2.1,{autoAlpha:1,y:0});
  });
  function checklist(at){
    appear("#paperwork",at);
    tween("#paperwork",at,3,{y:0,rotation:3,scale:1});
    tween("#paperwork",at+9,2.5,{y:-350,rotation:-7,scale:.75});
    fade("#paperwork",at+9,2);
  }
  checklist(18);
  tween(".tick",21,.85,{strokeDashoffset:0,stagger:.88});
  appear("#seal",25,.45);
  tween("#seal",25,.85,{scale:1},"back.out(2)");
  tween("#seal",29,.01,{autoAlpha:0});
  tween("#paperwork",30,.1,{y:360,rotation:-8});
  checklist(81);
  tween("#signed",85,3.6,{strokeDashoffset:0},"none");

  const roomItems="#interior,"+plan.map((_,i)=>"#load"+i).join(",");
  tween(roomItems,18,2.4,{opacity:.23});
  tween(roomItems,27,2.5,{opacity:1});
  tween("#interior",29,6,{x:-650,opacity:0});
  tween("#interior",60,.1,{x:620});
  tween("#interior",68,6,{x:0,opacity:1});
  tween(roomItems,81,2.5,{opacity:.2});
  tween(roomItems,89,3,{opacity:0});
  appear(".story-sky",28,7);
  appear("#route",30,6);
  fade("#route",67,6);
  fade(".story-sky",68,7);
  appear("#van",31,2);
  tween("#van",31,6,{x:0});
  tween("#shutter",42,2.4,{scaleY:1});
  tween("#shutter",62,2.4,{scaleY:0});
  tween("#van",68,6,{x:1500});
  fade("#van",72,2);
  tween(".tyre",31,6,{rotation:-990});
  tween(".tyre",44,18,{rotation:1850});
  tween(".tyre",68,6,{rotation:3200});
  for (const [id,distance] of Object.entries({clouds:180,ridge:375,skyline:860,river:1160,bridge:2170})){
    init("#"+id,{x:distance*.5});
    tween("#"+id,43,20,{x:-distance*.5},"power1.inOut");
  }
  // Each parcel travels from its own room position to an assigned cargo bay.
  plan.forEach(([x,y,w,h,cx,cy],i)=>{
    const pack=6+[2,4,0,3,1,6,5][i]*1.08;
    const unpack=72+(6-i)*.89;
    const load=34+[1,2,5,0,3,4,6][i]*.8;
    const unload=63+[5,4,1,6,3,2,0][i]*.8;
    const item="#item"+i,box="#box"+i,unit="#load"+i;
    init(item,foot);
    init(box,{...foot,scaleY:.04,autoAlpha:0});
    tween(item,pack,1.65,{y:-58,scale:.86});
    tween(item,pack+1.65,1.9,{y:-5,scale:.24,autoAlpha:0});
    appear(box,pack+1.2,1);
    tween(box,pack+1.2,2.4,{scaleY:1},"back.out(1.3)");
    tween(box+" .tape",pack+3.55,1.2,{scaleY:1});
    tween(unit,load,2.9,{x:cx-x});
    tween(unit,load,1.8,{y:cy-y-74},"power2.out");
    tween(unit,load+1.8,1.1,{y:cy-y},"power2.in");
    // Conceal carton edges behind the roller door on the road.
    fade(unit,44,.4);
    appear(unit,62,.4);
    tween(unit,unload,3.4,{x:0});
    tween(unit,unload,1.3,{y:cy-y-72},"power1.out");
    tween(unit,unload+1.3,2.1,{y:0},"power2.in");
    tween(box+" .tape",unpack,.75,{scaleY:0});
    tween(box,unpack+.6,1.9,{scaleY:.02,autoAlpha:0});
    tween(item,unpack+.7,1.8,{scale:.9,y:-65,autoAlpha:1});
    tween(item,unpack+2.5,1.55,{scale:1,y:0},"back.out(1.3)");
  });
  appear(".story-sky",89,5);
  appear("#thanks",91,2);
  tween("#thanks",91,3,{scale:.83});
  tween("#leftArm,#rightArm,#thumb",91,3,{x:0});
  appear("#thumb",92.8,1);
  tween("#grip",94,1.2,{rotation:4,y:13});
  tween("#grip",95.2,1.5,{rotation:-3,y:-13});
  tween("#grip",96.7,1.3,{rotation:0,y:0});
  appear(".story-quote",96,2);
  tween(".story-quote",96,2,{y:0,startAt:{y:20}});
  t.to({}, {duration:2},98);

  root.classList.add("drawn");
  const stage=root.querySelector(".stage");
  let target=0, current=0, frame=0, last=0;
  function draw(now){
    const elapsed=Math.min(64,now-last);
    last=now;
    current+=(target-current)*(1-Math.exp(-elapsed/115));
    if(Math.abs(target-current)<.008) current=target;
    t.time(current);
    frame=current===target ? 0 : requestAnimationFrame(draw);
  }
  function update(){
    const bounds=root.getBoundingClientRect();
    target=Math.max(0,Math.min(100,-100*bounds.top/(bounds.height-stage.offsetHeight)));
    if(!frame && target!==current){
      last=performance.now();
      frame=requestAnimationFrame(draw);
    }
  }
  addEventListener("scroll",update,{passive:true});
  addEventListener("resize",update);
  addEventListener("pageshow",update);
  update();
})();
