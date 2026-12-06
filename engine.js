// Life Path Simulator engine: the board, the strategies and one game (a generator that yields
// each decision). Shared by the page (index.html) and Arena's runner (arena.js, under Node).
(function (root) {
  const S=(t,v,label)=>({t,v,label});
  const SEG={
   college:[S('cash',-20,'Textbooks'),S('life',0,'Make lifelong friends'),S('cash',-10,'Spring break'),S('life',0,'Dean\'s list'),S('cash',-10,'Laptop dies'),S('stop','career_degree','Graduate: pick a career')],
   career:[S('cash',10,'Summer job bonus'),S('life',0,'Find a mentor'),S('stop','career_basic','Pick a career')],
   main1:[S('payday'),S('cash',-10,'Buy a used car'),S('life',0,'Adopt a dog'),S('raise',10,'Promotion'),S('payday'),S('life',0,'Run a marathon'),S('cash',-15,'Vacation'),S('stop','marriage','Get married'),S('cash',-20,'Honeymoon'),S('payday'),S('life',0,'Volunteer'),S('disaster',30,'Car breaks down'),S('payday'),S('stop','house','Buy a house')],
   family:[S('kid',1,'Baby girl'),S('cash',-10,'Nursery'),S('kid',1,'Baby boy'),S('payday'),S('life',0,'Family reunion'),S('kid',2,'Twins!'),S('cash',-20,'Minivan'),S('life',0,'School play'),S('payday'),S('kid',1,'Surprise baby'),S('life',0,'Family vacation')],
   fast:[S('payday'),S('life',0,'Climb a mountain'),S('cash',-30,'Sports car'),S('life',0,'Write a novel'),S('payday'),S('raise',10,'Headhunted')],
   main2:[S('stop','night','Night school?'),S('payday'),S('disaster',50,'Storm damage'),S('gamble'),S('life',0,'Learn guitar'),S('lawsuit'),S('payday'),S('raise',10,'Raise'),S('disaster',20,'Fender bender'),S('life',0,'Plant a garden'),S('tax',0,'Tax audit'),S('payday'),S('kid',1,'Adopt a child'),S('gamble'),S('life',0,'Learn to sail'),S('cash',-40,'Midlife crisis'),S('payday'),S('lawsuit'),S('life',0,'Grandkids visit'),S('disaster',80,'Flood'),S('life',0,'Start a charity'),S('payday'),S('gamble'),S('cash',-25,'Roof repair'),S('life',0,'World cruise'),S('payday'),S('stop','retire','Retire')]
  };
  const LANES=[['college','College'],['career','Career'],['main1','Main road'],['family','Family'],['fast','Fast lane'],['main2','Late life']];
  const BASIC=[['Barista',30],['Hairstylist',35],['Salesperson',45],['Mechanic',50],['Police officer',60],['Electrician',65],['Entertainer',70],['Athlete',100]];
  const DEGREE=[['Teacher',55],['Accountant',75],['Scientist',80],['Vet',85],['Architect',90],['Engineer',95],['Lawyer',110],['Doctor',120]];
  const LIFE=[50,100,100,150,150,200,250];
  const HOUSES={starter:100,ranch:220,mansion:450};
  const DEC=[
   ['path','Education',[['college','College'],['career','Career'],['random','Random']]],
   ['career','Career card',[['best','Top salary']]],
   ['stock','Bet the market',[['yes','Buy stock'],['no','No stock'],['random','Random']]],
   ['house','House',[['starter','Starter 100'],['ranch','Ranch 220'],['mansion','Mansion 450'],['afford','Best affordable'],['random','Random']]],
   ['insurance','Insurance',[['yes','Insure'],['no','Go bare'],['random','Random']]],
   ['family','Kids',[['family','Family path'],['fast','Fast lane'],['random','Random']]],
   ['night','Night school',[['low','If pay < 70'],['always','Always'],['never','Never'],['random','Random']]],
   ['gamble','Gamble spaces',[['no','Never bet'],['yes','Always bet'],['random','Random']]],
   ['lawsuit','Lawsuit target',[['richest','Richest']]],
   ['retire','Retirement',[['safe','Safe +150'],['risky','Risky +300'],['adaptive','Risky if ahead'],['random','Random']]]];
  const TYPES={
   opportunist:['Opportunist',{path:'career',stock:'yes',house:'afford',insurance:'yes',family:'family',night:'low',gamble:'no',retire:'adaptive'}],
   scholar:['Scholar',{path:'college',stock:'yes',house:'afford',insurance:'yes',family:'fast',night:'always',gamble:'no',retire:'safe'}],
   family:['Family first',{path:'career',stock:'no',house:'ranch',insurance:'yes',family:'family',night:'never',gamble:'no',retire:'safe'}],
   roller:['High roller',{path:'college',stock:'yes',house:'mansion',insurance:'no',family:'fast',night:'always',gamble:'yes',retire:'risky'}],
   pincher:['Penny pincher',{path:'career',stock:'no',house:'starter',insurance:'yes',family:'fast',night:'never',gamble:'no',retire:'safe'}],
   chaos:['Chaos',{path:'random',stock:'random',house:'random',insurance:'random',family:'random',night:'random',gamble:'random',retire:'random'}]};

  function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

  const worth=p=>p.cash+(p.house?p.house.cost:0)+p.kids*50+p.life.reduce((a,b)=>a+b,0)+(p.stock?50:0)-p.loans*60;

  function* game(C,R,log){
   const L=log||(()=>{});
   const P=C.players.map((c,i)=>({i,name:c.name,cash:200,loans:0,salary:0,career:'—',house:null,insured:false,stock:null,kids:0,life:[],seg:null,idx:-1,retired:false,retire:null,bonus:0,choices:{}}));
   const add=(p,v)=>{p.cash+=v;if(p.cash<0){const n=Math.ceil(-p.cash/50);p.loans+=n;p.cash+=50*n;L(p,`takes ${n} loan${n>1?'s':''}`)}};
   const spin=()=>{const n=1+Math.floor(R()*10);for(const q of P)if(q.stock===n){q.cash+=10}return n};
   const others=p=>P.filter(q=>q!==p);
   function* ask(p,type,opts,q){const a=yield{p,P,type,opts,q};p.choices[type]=p.choices[type]||a;return a}
   const draw=(deck,k)=>{const d=deck.slice(),o=[];for(let j=0;j<k;j++)o.push(d.splice(Math.floor(R()*d.length),1)[0]);return o};
   function* pickCareer(p,cards,q){const opts=cards.map((c,j)=>({id:String(j),label:`${c[0]} (${c[1]}k)`,sal:c[1]}));const a=yield* ask(p,'career',opts,q);const c=cards[+a];p.career=c[0];p.salary=c[1];L(p,`becomes ${c[0]}, salary ${c[1]}k`)}
   function* land(p,sp){
    switch(sp.t){
    case 'payday':add(p,p.salary);L(p,`payday +${p.salary}`);break;
    case 'cash':add(p,sp.v);L(p,`${sp.label} ${sp.v>0?'+':''}${sp.v}`);break;
    case 'raise':p.salary+=sp.v;L(p,`${sp.label}: salary ${p.salary}k`);break;
    case 'life':{const v=LIFE[Math.floor(R()*LIFE.length)];p.life.push(v);L(p,`${sp.label}: life tile`);break}
    case 'kid':p.kids+=sp.v;for(const q of others(p)){add(q,-10*sp.v);p.cash+=10*sp.v}L(p,`${sp.label}: kids ${p.kids}`);break;
    case 'disaster':if(p.insured)L(p,`${sp.label}, insured`);else{add(p,-sp.v);L(p,`${sp.label} −${sp.v}`)}break;
    case 'tax':{const v=Math.round(p.salary/2);add(p,-v);L(p,`tax audit −${v}`);break}
    case 'lawsuit':{const os=others(p);const a=yield* ask(p,'lawsuit',os.map(q=>({id:String(q.i),label:q.name})),'Lawsuit! Who do you sue?');const q=P[+a];add(q,-100);p.cash+=100;L(p,`sues ${q.name} +100`);break}
    case 'gamble':{const a=yield* ask(p,'gamble',[{id:'yes',label:'Bet 25k'},{id:'no',label:'Pass'}],'Gamble: bet 25k for a 1-in-10 shot at 250k?');if(a==='yes'){add(p,-25);const n=spin();if(n===10){p.cash+=250;L(p,`bets, spins ${n}: wins 250!`)}else L(p,`bets, spins ${n}: loses 25`)}break}
    case 'stop':
     if(sp.v.startsWith('career')){yield* pickCareer(p,draw(sp.v==='career_degree'?DEGREE:BASIC,2),'Pick your career card');
      if((yield* ask(p,'stock',[{id:'yes',label:'Buy stock (50k)'},{id:'no',label:'No thanks'}],'Buy a stock? Every spin of your number pays 10k'))==='yes'){const free=[1,2,3,4,5,6,7,8,9,10].filter(n=>!P.some(q=>q.stock===n));p.stock=free[Math.floor(R()*free.length)];add(p,-50);L(p,`buys stock #${p.stock}`)}}
     else if(sp.v==='marriage'){const n=spin(),g=n>=6?30:15;for(const q of others(p)){add(q,-g);p.cash+=g}const v=LIFE[Math.floor(R()*LIFE.length)];p.life.push(v);L(p,`marries, gifts +${g} each`)}
     else if(sp.v==='house'){const h=yield* ask(p,'house',Object.entries(HOUSES).map(([k,c])=>({id:k,label:`${k[0].toUpperCase()+k.slice(1)} (${c}k)`,cost:c})),`Buy a house (cash ${p.cash}k)`);p.house={kind:h,cost:HOUSES[h]};add(p,-HOUSES[h]);L(p,`buys ${h} for ${HOUSES[h]}`);
      if((yield* ask(p,'insurance',[{id:'yes',label:'Insure (30k)'},{id:'no',label:'Skip'}],'Buy home and auto insurance?'))==='yes'){p.insured=true;add(p,-30);L(p,'buys insurance')}}
     else if(sp.v==='night'){if((yield* ask(p,'night',[{id:'enroll',label:'Enroll (100k)'},{id:'skip',label:'Skip'}],`Night school? Current salary ${p.salary}k`))==='enroll'){add(p,-100);const cur=[p.career,p.salary];L(p,'enrolls in night school');yield* pickCareer(p,[cur,...draw(DEGREE,2)],'Keep your job or take a new one')}}
     else if(sp.v==='retire'){const a=yield* ask(p,'retire',[{id:'safe',label:'Safe (+150k)'},{id:'risky',label:'Risky (+300k contest)'}],`Retire: you ~${worth(p)}k, ${others(p).map(q=>q.name+' ~'+worth(q)+'k').join(', ')}`);p.retire=a;p.retired=true;L(p,`retires (${a})`)}
    }
   }
   for(const p of P){const a=yield* ask(p,'path',[{id:'college',label:'College (−100k)'},{id:'career',label:'Start working'}],'College or career?');p.seg=a;if(a==='college'){add(p,-100);L(p,'goes to college')}else L(p,'starts working')}
   let turns=0;
   while(P.some(p=>!p.retired)&&turns<2000){for(const p of P){if(p.retired)continue;yield{type:'turn',p,P};turns++;
    const n=spin();L(p,`spins ${n}`);let sp;
    for(let k=0;k<n;k++){
     if(p.idx+1>=SEG[p.seg].length){if(p.seg==='main1')p.seg=yield* ask(p,'family',[{id:'family',label:'Family path'},{id:'fast',label:'Fast lane'}],'Fork: family path or fast lane?');else p.seg=(p.seg==='family'||p.seg==='fast')?'main2':'main1';p.idx=0}else p.idx++;
     sp=SEG[p.seg][p.idx];
     if(sp.t==='stop')break;
     if(sp.t==='payday'&&k<n-1){add(p,p.salary);L(p,`passes payday +${p.salary}`)}
    }
    yield* land(p,sp);}}
   // scoring
   for(const p of P){p.sale=p.house?Math.round(p.house.cost*(0.6+0.08*spin())):0;p.pre=p.cash+p.sale+p.kids*50+p.life.reduce((a,b)=>a+b,0)+(p.stock?50:0)-p.loans*60}
   const risky=P.filter(p=>p.retire==='risky');
   for(const p of P)if(p.retire==='safe')p.bonus=150;
   if(risky.length>1){const top=risky.reduce((a,b)=>b.pre>a.pre?b:a);top.bonus=300}else if(risky.length===1&&spin()>=7)risky[0].bonus=300;
   for(const p of P){p.total=p.pre+p.bonus;L(p,`final ${p.total}k (house sold ${p.sale}, bonus ${p.bonus})`)}
   const mx=Math.max(...P.map(p=>p.total)),w=P.filter(p=>p.total===mx);
   return{P,winner:w.length>1?-1:w[0].i,turns};
  }

  function auto(C,d,R){const p=d.p,s=C.players[p.i].strat[d.type],o=d.opts;
   if(s==='random')return o[Math.floor(R()*o.length)].id;
   switch(d.type){
   case 'career':return o.reduce((a,b)=>b.sal>a.sal?b:a).id;
   case 'house':if(s==='afford'){const ok=o.filter(x=>x.cost<=p.cash);return(ok.length?ok[ok.length-1]:o[0]).id}return s;
   case 'night':return s==='always'?'enroll':s==='never'?'skip':p.salary<70?'enroll':'skip';
   case 'lawsuit':return String(d.P.filter(q=>q!==p).reduce((a,b)=>worth(b)>worth(a)?b:a).i);
   case 'retire':if(s==='adaptive')return d.P.filter(q=>q!==p).every(q=>worth(p)>worth(q))?'risky':'safe';return s;
   default:return s}}

  // An Arena match: the same strategies over many seeded games, seats rotated so nobody always
  // goes first; ranked by average final score (wins break ties). One board game is mostly the
  // spinner - hundreds of them measure the strategy.
  function playMatch(players, seed, games) {
    const n = players.length, sum = new Array(n).fill(0), wins = new Array(n).fill(0);
    const R = mulberry(seed);
    for (let g = 0; g < games; g++) {
      const rot = g % n, order = players.map((_, k) => (k + rot) % n);
      const C = {players: order.map(k => ({name: players[k].name, strat: players[k].strat}))};
      const it = game(C, R, null);
      let r = it.next();
      while (!r.done) { const d = r.value; r = it.next(d.type === 'turn' ? undefined : auto(C, d, R)); }
      r.value.P.forEach((p, seat) => { sum[order[seat]] += p.total; });
      if (r.value.winner >= 0) wins[order[r.value.winner]]++;
    }
    const mean = sum.map(s => Math.round(s / games));
    const places = mean.map((m, i) => 1 + mean.filter((o, j) => o > m || (o === m && wins[j] > wins[i])).length);
    return {mean, wins, places, games};
  }

  // A strategy as sent in: every decision set to one of its listed choices.
  function checkStrat(strat) {
    const problems = [];
    if (!strat || typeof strat !== 'object') return ['no strategy'];
    for (const [k, , opts] of DEC) {
      if (!(k in strat)) { problems.push('no choice for ' + k); continue; }
      if (!opts.some(o => o[0] === strat[k])) problems.push(k + ': "' + String(strat[k]).slice(0, 20) + '" is not a choice');
    }
    return problems;
  }

  const api = {S, SEG, LANES, BASIC, DEGREE, LIFE, HOUSES, DEC, TYPES, mulberry, worth, game, auto, playMatch, checkStrat};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LifeEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
