"use strict";
/* ---------- Question bank: [category, difficulty, question, [correct, wrong, wrong, wrong], explanation] ---------- */
const CATS=['General Knowledge','Science','History','Geography','Sports','Technology','Entertainment'];
let Q=[
[0,'easy','How many days are in a leap year?',['366','365','364','367'],'A leap year adds 29 February, making 366 days.'],
[0,'easy','Mixing blue and yellow paint gives which colour?',['Green','Orange','Purple','Brown'],'Blue and yellow are subtractive primaries that combine to green.'],
[0,'medium','Which is the largest ocean on Earth?',['Pacific Ocean','Atlantic Ocean','Indian Ocean','Arctic Ocean'],'The Pacific covers about a third of Earth’s surface.'],
[0,'easy','How many continents are there on Earth, by the commonly taught model?',['7','5','6','8'],'The common model counts Africa, Antarctica, Asia, Australia/Oceania, Europe, North America and South America.'],
[0,'medium','Which language has the most native speakers worldwide?',['Mandarin Chinese','English','Spanish','Hindi'],'Mandarin Chinese has the most native speakers, over 900 million.'],
[0,'hard','Which is the smallest country in the world by area?',['Vatican City','Monaco','San Marino','Liechtenstein'],'Vatican City covers roughly 0.44 square kilometres.'],
[1,'easy','Which planet is known as the Red Planet?',['Mars','Earth','Jupiter','Venus'],'Mars looks red because of iron-rich dust on its surface.'],
[1,'easy','What is the chemical formula of water?',['H2O','CO2','O2','NaCl'],'Each water molecule has two hydrogen atoms and one oxygen atom.'],
[1,'medium','What is the hardest naturally occurring substance?',['Diamond','Quartz','Steel','Granite'],'Diamond tops the Mohs hardness scale at 10.'],
[1,'medium','Which gas do plants absorb for photosynthesis?',['Carbon dioxide','Oxygen','Nitrogen','Helium'],'Plants take in carbon dioxide and release oxygen.'],
[1,'hard','What is the atomic number of carbon?',['6','8','12','14'],'Carbon has 6 protons, so its atomic number is 6.'],
[1,'hard','About how fast does light travel in a vacuum?',['300,000 km per second','3,000 km per second','30,000 km per second','3,000,000 km per second'],'The speed of light is about 299,792 km per second.'],
[2,'easy','Who was the first President of the United States?',['George Washington','Abraham Lincoln','Thomas Jefferson','John Adams'],'Washington served from 1789 to 1797.'],
[2,'medium','In which year did World War II end?',['1945','1939','1918','1950'],'The war ended in 1945, with Japan’s surrender in September.'],
[2,'medium','Which ancient civilisation built the pyramids of Giza?',['Egyptians','Romans','Greeks','Mayans'],'The Giza pyramids were built by ancient Egyptians around 4,500 years ago.'],
[2,'hard','In which year did the Berlin Wall fall?',['1989','1991','1985','1979'],'The wall was opened on 9 November 1989.'],
[2,'medium','Who was the first Prime Minister of independent India?',['Jawaharlal Nehru','Mahatma Gandhi','Sardar Patel','Lal Bahadur Shastri'],'Nehru took office on 15 August 1947.'],
[2,'medium','Which of the Seven Wonders of the Ancient World still stands today?',['Great Pyramid of Giza','Colossus of Rhodes','Hanging Gardens of Babylon','Lighthouse of Alexandria'],'Only the Great Pyramid of Giza survives.'],
[3,'easy','What is the capital of Japan?',['Tokyo','Kyoto','Osaka','Seoul'],'Tokyo has been Japan’s capital since 1868.'],
[3,'easy','On which continent is Egypt mostly located?',['Africa','Asia','Europe','South America'],'Egypt is in north-east Africa, with the Sinai Peninsula in Asia.'],
[3,'medium','What is the capital of Australia?',['Canberra','Sydney','Melbourne','Perth'],'Canberra was purpose-built as the capital.'],
[3,'medium','Which mountain is the highest above sea level?',['Mount Everest','K2','Kangchenjunga','Mont Blanc'],'Everest stands about 8,849 metres above sea level.'],
[3,'hard','Which river flows through Baghdad?',['Tigris','Euphrates','Nile','Jordan'],'Baghdad sits on the banks of the Tigris.'],
[3,'medium','Which of these countries is landlocked?',['Nepal','Portugal','Vietnam','Chile'],'Nepal has no coastline; it lies between India and China.'],
[4,'easy','How many players per side are on the field in a football (soccer) match?',['11','9','10','12'],'Each team fields eleven players including the goalkeeper.'],
[4,'easy','Which sport is played at Wimbledon?',['Tennis','Cricket','Golf','Badminton'],'Wimbledon is the oldest tennis tournament in the world.'],
[4,'medium','How often are the Summer Olympic Games normally held?',['Every four years','Every two years','Every three years','Every five years'],'The Summer Games take place every four years.'],
[4,'medium','How many legal balls are bowled in one over of cricket?',['6','4','8','10'],'An over consists of six legal deliveries.'],
[4,'medium','Which country won the 2018 FIFA World Cup?',['France','Croatia','Brazil','Germany'],'France beat Croatia 4-2 in the final.'],
[4,'hard','What is the official distance of a marathon?',['42.195 km','40 km','45 km','38.5 km'],'The standard marathon is 42.195 km (26 miles 385 yards).'],
[5,'easy','What does HTML stand for?',['HyperText Markup Language','HighText Machine Language','Hyperlink Text Mode Logic','Home Tool Markup Language'],'HTML structures content on web pages.'],
[5,'easy','What does CPU stand for?',['Central Processing Unit','Computer Personal Unit','Central Program Utility','Core Power Unit'],'The CPU executes a computer’s instructions.'],
[5,'medium','Who co-founded Microsoft with Paul Allen?',['Bill Gates','Steve Jobs','Larry Page','Mark Zuckerberg'],'Gates and Allen founded Microsoft in 1975.'],
[5,'medium','Which digits does the binary number system use?',['0 and 1','1 and 2','0 to 9','0 and 2'],'Binary is base 2, so it only uses 0 and 1.'],
[5,'hard','Which company originally created the Java programming language?',['Sun Microsystems','Microsoft','Apple','IBM'],'Java was created at Sun Microsystems and released in 1995.'],
[5,'medium','In HTTPS, what does the “S” stand for?',['Secure','Server','Speed','Standard'],'HTTPS is HTTP carried over an encrypted, secure connection.'],
[6,'easy','How many strings does a standard guitar have?',['6','4','5','8'],'A standard guitar has six strings.'],
[6,'easy','What is the name of the wizarding school in Harry Potter?',['Hogwarts','Beauxbatons','Durmstrang','Ilvermorny'],'Harry attends Hogwarts School of Witchcraft and Wizardry.'],
[6,'medium','Who wrote the play Romeo and Juliet?',['William Shakespeare','Charles Dickens','Jane Austen','Christopher Marlowe'],'Shakespeare wrote it in the 1590s.'],
[6,'easy','Which animated film features a lion cub named Simba?',['The Lion King','Madagascar','Jungle Book','Bambi'],'Simba is the hero of Disney’s The Lion King (1994).'],
[6,'medium','Which Indian city is the centre of the Hindi film industry known as Bollywood?',['Mumbai','Chennai','Kolkata','Hyderabad'],'Bollywood is based in Mumbai, formerly called Bombay.'],
[6,'easy','Which instrument has black and white keys?',['Piano','Violin','Flute','Drums'],'A piano has 88 keys in black and white.']
];
/* The game reads its questions from data/questions.js (window.D7_DB). Without that file it uses the small built-in set above. */
if(window.D7_DB&&window.D7_DB.length>=100)Q=window.D7_DB.map(x=>[CATS.indexOf(x.category),x.difficulty,x.question,[x.options[x.correctAnswer]].concat(x.options.filter((_,i)=>i!==x.correctAnswer)),x.explanation]);
/* ---------- Helpers ---------- */
const $=s=>document.querySelector(s),app=$('#app');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const TZ='Asia/Kolkata',API_URL='';/* set API_URL to enable optional score submission to a backend */
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(new Date());
const dn=s=>Date.parse(s+'T00:00:00Z')/864e5,dstr=n=>new Date(n*864e5).toISOString().slice(0,10);
function seed(n){let a=(n*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function mk(q,r){const o=shuffle(q[3].map((t,i)=>[t,i===0]),r);return{cat:q[0],diff:q[1],q:q[2],o:o.map(x=>x[0]),a:o.findIndex(x=>x[1]),e:q[4]||'The correct answer is '+q[3][0]+'.'}}
const START='2026-12-19';let SCHED=null;
/* One fixed plan for every day: 7 questions per day, no question repeats until the whole database is used, then the plan starts again. */
function schedule(){if(SCHED)return SCHED;const r=seed(20261219),idx=Q.map((_,i)=>i),pools=CATS.map((_,c)=>shuffle(idx.filter(i=>Q[i][0]===c),r)),all=CATS.map((_,c)=>c),out=[];
for(;;){const day=[],cnt=CATS.map(()=>0);for(let k=0;k<7;k++){let cand=all.filter(c=>pools[c].length&&cnt[c]===0);if(!cand.length)cand=all.filter(c=>pools[c].length&&cnt[c]<4);if(!cand.length)break;const c=cand.reduce((a,b)=>pools[b].length>pools[a].length?b:a);cnt[c]++;day.push(pools[c].pop())}if(day.length<7)break;out.push(day)}return SCHED=out}
function dailySet(date){const n=dn(date),r=seed(n),P_=schedule(),L=P_.length,i=((n-dn(START))%L+L)%L;return shuffle(P_[i].map(q=>mk(Q[q],r)),r)}
/* ---------- Save system (versioned) ---------- */
const KEY='d7q_v1';
const def=()=>({v:1,daily:{},pts:0,xp:0,coins:0,fast:0,ach:{},st:{q:0,ok:0,t:0},cs:{},cat:{},prac:{n:0,best:0},set:{snd:1,mv:.8,mus:.4,fx:.8,rm:0,cb:0,ptimer:15}});
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v===1&&typeof s.daily==='object'){const d=def();return Object.assign(d,s,{set:Object.assign(d.set,s.set||{})})}}catch(e){}return def()}
let S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
/* ---------- Audio ---------- */
let AC;function ac(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}
function tone(f,d,type,v,w,bus){if(!S.set.snd)return;try{const a=ac(),o=a.createOscillator(),g=a.createGain(),t=a.currentTime+(w||0),vol=Math.max((v||.2)*S.set.mv*S.set[bus||'fx'],.0002);o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.05)}catch(e){}}
const SFX={click:()=>tone(520,.07,'triangle'),pop:()=>tone(700,.06,'sine',.12),ok:()=>[523,659,784].forEach((f,i)=>tone(f,.2,'sine',.25,i*.09)),bad:()=>[300,240].forEach((f,i)=>tone(f,.24,'triangle',.2,i*.12)),warn:()=>tone(880,.08,'square',.07),to:()=>tone(180,.4,'sawtooth',.1),win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.35,'sine',.25,i*.12))};
let mus=0,step=0;const NOTES=[262,330,392,440,392,330,294,330];
function music(){if(mus)return;mus=setInterval(()=>{if(S.set.snd&&S.set.mus>0)tone(NOTES[step++%8],.7,'sine',.14,0,'mus')},620)}
/* ---------- Progress logic ---------- */
function streaks(){const ds=Object.keys(S.daily).filter(k=>S.daily[k].done).sort();let best=0,run=0,prev=null;for(const d of ds){run=prev&&dn(d)-dn(prev)===1?run+1:1;best=Math.max(best,run);prev=d}
const t=dn(today());let k=S.daily[today()]&&S.daily[today()].done?t:t-1,cur=0;while(S.daily[dstr(k)]&&S.daily[dstr(k)].done){cur++;k--}return{cur,best}}
const dones=()=>Object.entries(S.daily).filter(e=>e[1].done);
const best=()=>Math.max(0,...dones().map(e=>e[1].score));
const ACH=[['first','First Quiz Completed',c=>1],['perfect','Perfect Seven',c=>c.ok===7],['fast','Fast Thinker (a correct answer in under 2 seconds)',c=>S.fast],['s3','Three-Day Streak',c=>streaks().best>=3],['s7','Seven-Day Streak',c=>streaks().best>=7],['master','Quiz Master (100 correct answers)',c=>S.st.ok>=100],['sci','Science Expert (20 correct)',c=>(S.cs[1]||{ok:0}).ok>=20],['geo','Geography Expert (20 correct)',c=>(S.cs[3]||{ok:0}).ok>=20],['pb','Personal Best',c=>c.pb]];
function cd(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,+x.value]));const r=86400-(p.hour*3600+p.minute*60+p.second);return[Math.floor(r/3600),Math.floor(r%3600/60),r%60].map(x=>String(x).padStart(2,'0')).join(':')}
setInterval(()=>{const e=$('#cd');if(e)e.textContent=cd()},1000);
/* ---------- Quiz engine ---------- */
let G=null,raf=0,adv=0,view='menu',LAST=null;
function toast(m){const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;document.body.append(t);setTimeout(()=>t.remove(),2200)}
function go(v,a){view=v;cancelAnimationFrame(raf);clearTimeout(adv);R[v](a||{});window.scrollTo(0,0)}
function ask(){const q=G.qs[G.i];G.locked=0;view='quiz';
if(G.daily){const D=S.daily[G.date];D.fl=1;save()}
app.innerHTML=`<div class="qhead"><button class="btn mini" data-a="quit" aria-label="Quit quiz">✕</button><div style="text-align:center"><b>Question ${G.i+1} of ${G.qs.length}</b><br><small>${CATS[q.cat]} – ${q.diff}</small></div><div class="score" id="sc" aria-label="Score">${G.score}</div></div>
<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${G.qs.length}" aria-valuenow="${G.i}"><i style="width:${G.i/G.qs.length*100}%"></i></div>
<div class="glass card">${G.lim?`<div class="ring" id="ring"><svg width="86" height="86" viewBox="0 0 86 86"><circle class="bg" cx="43" cy="43" r="38"/><circle class="fg" id="fg" cx="43" cy="43" r="38"/></svg><span id="tl" role="timer" aria-label="Seconds left">${G.lim}</span></div>`:'<small>No timer</small>'}<h2>${esc(q.q).replace(/\n(.*)$/,'<br><span class="em">$1</span>')}</h2></div>
<div class="opts" role="group" aria-label="Answer choices">${q.o.map((o,i)=>`<button class="opt" data-i="${i}"><b>${'ABCD'[i]}</b>${esc(o)}</button>`).join('')}</div><div id="fb" aria-live="polite"></div>`;
SFX.pop();G.t0=performance.now();G.lastSec=99;
if(G.lim){const L=G.lim,loop=()=>{const el=(performance.now()-G.t0)/1000,rem=L-el,fg=$('#fg');if(!fg)return;fg.style.strokeDashoffset=238.76*(1-Math.max(rem,0)/L);const s=Math.ceil(Math.max(rem,0));$('#tl').textContent=s;const rg=$('#ring');rg.className='ring'+(rem<=3?' danger':rem<=5?' warn':'');if(s<G.lastSec&&s<=3&&s>0)SFX.warn();G.lastSec=s;if(rem<=0)return resolve(-1);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);document.getElementById('fg').style.strokeDashoffset=0}}
function resolve(i){if(!G||G.locked)return;G.locked=1;cancelAnimationFrame(raf);const q=G.qs[G.i],t=Math.min((performance.now()-G.t0)/1000,G.lim||99),to=i<0,ok=i===q.a,p=ok?(t<=5?100:t<=10?80:60):0;
G.score+=p;G.res.push(to?'T':ok?'C':'W');G.tm.push(+t.toFixed(1));
S.st.q++;S.st.t+=t;const c=S.cs[q.cat]||(S.cs[q.cat]={ok:0,n:0});c.n++;if(ok){S.st.ok++;c.ok++;if(t<2)S.fast=1}S.pts+=p;
if(G.daily){const D=S.daily[G.date];D.res=G.res.slice();D.tm=G.tm.slice();D.score=G.score;D.fl=0}save();
to?SFX.to():ok?SFX.ok():SFX.bad();
document.querySelectorAll('.opt').forEach((b,k)=>{b.disabled=true;if(k===q.a){b.classList.add('ok');b.insertAdjacentHTML('beforeend',' ✓ <small>Correct</small>')}else if(k===i){b.classList.add('bad');b.insertAdjacentHTML('beforeend',' ✗ <small>Your answer</small>')}else b.classList.add('dim')});
$('#sc').textContent=G.score;
if(p){const s=document.createElement('span');s.className='pt';s.textContent='+'+p;document.body.append(s);setTimeout(()=>s.remove(),1000);SFX.pop()}
const last=G.i+1>=G.qs.length;
$('#fb').innerHTML=`<div class="glass"><b>${to?'Time’s up.':ok?'Correct! +'+p+' points':'Not quite. No points.'}</b><p>${esc(q.e)}</p><button class="btn gold" data-a="next" id="nb">${last?'See results':'Next question'}</button></div>`;
$('#nb').focus();adv=setTimeout(next,5000)}
function next(){clearTimeout(adv);if(!G||!G.locked)return;G.i++;G.i>=G.qs.length?finish():ask()}
function finish(){const ok=G.res.filter(x=>x==='C').length;
if(G.daily){const D=S.daily[G.date];const prev=Math.max(0,...dones().filter(e=>e[0]!==G.date).map(e=>e[1].score));D.done=1;D.score=G.score;D.res=G.res.slice();D.tm=G.tm.slice();
const xp=Math.round(G.score/10)+10,coins=ok*5+(ok===7?25:0);S.xp+=xp;S.coins+=coins;
const ctx={ok,pb:prev>0&&G.score>prev};ACH.forEach(a=>{if(!S.ach[a[0]]&&a[2](ctx)){S.ach[a[0]]=G.date;S.xp+=50;S.coins+=25;toast('Achievement unlocked: '+a[1].split(' (')[0])}});
D.xp=xp;D.coins=coins;save();submit(G.date,G.score);go('results',{date:G.date,fresh:1})}
else{S.prac.n++;S.prac.best=Math.max(S.prac.best,G.score);if(G.cat!=null)S.cat[G.cat]=Math.max(S.cat[G.cat]||0,G.score);save();
LAST={qs:G.qs,res:G.res,tm:G.tm,score:G.score,title:G.title};go('results',{prac:1,fresh:1})}}
function submit(date,score){if(!API_URL)return;fetch(API_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({date,score})}).catch(()=>{})}
function startDaily(){const t=today();let D=S.daily[t];if(D&&D.done)return go('results',{date:t});
if(!D)D=S.daily[t]={res:[],tm:[],score:0,done:0,fl:0};
if(D.fl&&D.res.length<7){D.res.push('T');D.tm.push(15);D.fl=0}/* a refresh never gives extra time or a second attempt */
save();G={daily:1,date:t,qs:dailySet(t),i:D.res.length,score:D.score,res:D.res.slice(),tm:D.tm.slice(),lim:15};
G.i>=7?finish():ask()}
/* ---------- Screens ---------- */
const back='<button class="btn mini" data-a="home">← Home</button>';
const R={};
R.menu=()=>{const t=today(),D=S.daily[t],st=streaks(),done=D&&D.done;
app.innerHTML=`<header class="top"><div class="chip" aria-label="Player avatar">🦊 Level ${Math.floor(S.xp/200)+1}</div><div class="chips"><span class="chip">⭐ ${S.pts} pts</span><span class="chip">🏆 Best ${best()}</span><span class="chip">🔥 ${st.cur}</span><span class="chip">🪙 ${S.coins}</span><button class="btn mini" data-a="fs" aria-label="Toggle fullscreen">⛶</button></div></header>
<h1 class="logo">DAILY <b>7</b> QUIZ</h1><p class="tag">7 questions. One daily challenge.</p>
<div class="seven" aria-label="Today’s completion">${[0,1,2,3,4,5,6].map(i=>`<i class="${D&&D.res[i]||''}">${D&&D.res[i]?({C:'✓',W:'✗',T:'–'})[D.res[i]]:'?'}</i>`).join('')}</div>
<button class="btn gold play" data-a="daily">${done?'See today’s result':D&&D.res.length?'Resume today’s quiz':'Play today’s quiz'}</button>
<p class="cd">${done?'Completed today. Next quiz in ':'New quiz in '}<b id="cd">${cd()}</b></p>
<div class="grid"><button class="btn alt" data-a="practice">Practice mode</button><button class="btn alt" data-a="cats">Category quiz</button><button class="btn" data-a="streak">Daily streak</button><button class="btn" data-a="board">Leaderboard</button><button class="btn" data-a="stats">Statistics</button><button class="btn" data-a="settings">Settings</button></div>`};
R.quiz=()=>{};
R.results=a=>{let qs,res,tm,score,title,date=a.date;
if(a.prac){({qs,res,tm,score,title}=LAST)}else{const D=S.daily[date];qs=dailySet(date);res=D.res;tm=D.tm;score=D.score;title='Daily challenge '+date}
const ok=res.filter(x=>x==='C').length,w=res.filter(x=>x==='W').length,avg=tm.length?(tm.reduce((x,y)=>x+y,0)/tm.length).toFixed(1):0,max=qs.length*100,st=streaks();
LAST={qs,res,tm,score,title,date,prac:a.prac};
app.innerHTML=`<header class="top">${back}</header><h2 class="t" style="text-align:center">${a.prac?'QUIZ COMPLETE':'DAILY CHALLENGE COMPLETED'}</h2>
<div class="big" id="bs" aria-label="Score ${score} out of ${max}">0</div><p style="text-align:center">out of ${max}</p>
<div class="cells" aria-label="Result grid">${res.map(r=>`<i class="${r}" title="${({C:'Correct',W:'Incorrect',T:'Timed out'})[r]}">${({C:'✓',W:'✗',T:'–'})[r]}</i>`).join('')}</div>
<div class="stats"><div><b>${ok}/${qs.length}</b>Correct</div><div><b>${w+res.filter(x=>x==='T').length}</b>Incorrect or timed out</div><div><b>${avg}s</b>Average time</div><div><b>${Math.round(ok/qs.length*100)}%</b>Accuracy</div>${a.prac?'':`<div><b>🔥 ${st.cur}</b>Current streak</div><div><b>${best()}</b>Personal best</div>`}</div>
<div class="row"><button class="btn gold" data-a="share">Share result</button><button class="btn alt" data-a="review">Review answers</button><button class="btn" data-a="practice">Practice more</button></div>`;
const el=$('#bs'),t0=performance.now();(function c(){const k=Math.min(1,(performance.now()-t0)/1200);el.textContent=Math.round(score*k);if(k<1&&view==='results')requestAnimationFrame(c)})();
if(a.fresh){SFX.win();confetti()}};
R.review=()=>{const{qs,res}=LAST;app.innerHTML=`<header class="top"><button class="btn mini" data-a="back2">← Results</button></header><h2 class="t">Review answers</h2>`+qs.map((q,i)=>`<div class="rv"><small>${CATS[q.cat]} – ${({C:'You were correct',W:'You were incorrect',T:'Timed out'})[res[i]]||'Not answered'}</small><p><b>${i+1}. ${esc(q.q)}</b></p><p>Answer: ${esc(q.o[q.a])}</p><small>${esc(q.e)}</small></div>`).join('')};
R.practice=()=>{app.innerHTML=`<header class="top">${back}</header><h2 class="t">Practice mode</h2><div class="glass"><p><small>Practice never changes your daily score or streak. The bank holds ${Q.length} questions, so narrow filters may give shorter sets.</small></p>
<label for="pc">Category</label><select id="pc"><option value="-1">Any</option>${CATS.map((c,i)=>`<option value="${i}">${c}</option>`).join('')}</select>
<label for="pd">Difficulty</label><select id="pd"><option value="any">Any</option><option>easy</option><option>medium</option><option>hard</option></select>
<label for="pn">Questions</label><select id="pn"><option>7</option><option>10</option><option>20</option></select>
<label for="pt">Timer</label><select id="pt">${[[0,'Off'],[10,'10 seconds'],[15,'15 seconds'],[20,'20 seconds'],[30,'30 seconds']].map(o=>`<option value="${o[0]}" ${o[0]==S.set.ptimer?'selected':''}>${o[1]}</option>`).join('')}</select>
<div class="row"><button class="btn gold" data-a="startp">Start practice</button></div></div>`};
R.cats=()=>{app.innerHTML=`<header class="top">${back}</header><h2 class="t">Category quiz</h2><div class="grid">${CATS.map((c,i)=>`<button class="btn alt" data-a="catstart" data-c="${i}">${c}<br><small>Best ${S.cat[i]||0} of ${Math.min(10,Q.filter(q=>q[0]===i).length)*100}</small></button>`).join('')}</div>`};
R.streak=()=>{const st=streaks(),t=today(),[y,m]=t.split('-').map(Number),first=new Date(Date.UTC(y,m-1,1)).getUTCDay(),len=new Date(Date.UTC(y,m,0)).getUTCDate();
let cells=['S','M','T','W','T','F','S'].map(d=>`<span class="h">${d}</span>`).join('')+'<span></span>'.repeat(first);
for(let d=1;d<=len;d++){const k=`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,dn_=S.daily[k]&&S.daily[k].done;cells+=`<span class="${dn_?'d':''} ${k===t?'n':''}" ${dn_?'aria-label="Completed '+k+'"':''}>${dn_?'✓':d}</span>`}
app.innerHTML=`<header class="top">${back}</header><h2 class="t">Daily streak</h2><div class="stats"><div><b>🔥 ${st.cur}</b>Current streak</div><div><b>${st.best}</b>Best streak</div><div><b>${S.daily[t]&&S.daily[t].done?'Done':'Not yet'}</b>Today</div><div><b>${dones().length}</b>Days completed</div></div><div class="glass"><p style="margin-bottom:8px"><b>${new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(y,m-1,1)))}</b></p><div class="cal">${cells}</div></div><p style="margin-top:10px"><small>Days reset at midnight India Standard Time for every player.</small></p>`};
R.board=()=>{const t=dn(today()),ds=dones().sort((a,b)=>b[1].score-a[1].score),wk=Math.max(0,...dones().filter(e=>t-dn(e[0])<7).map(e=>e[1].score));
app.innerHTML=`<header class="top">${back}</header><h2 class="t">Leaderboard</h2><div class="glass"><p><b>Local only.</b> No online leaderboard is connected, so this shows your own scores on this device. A global ranking needs a backend; set API_URL in the code to send scores to one.</p></div>
<div class="stats"><div><b>${S.daily[today()]&&S.daily[today()].done?S.daily[today()].score:'–'}</b>Today</div><div><b>${wk}</b>Best this week</div><div><b>${best()}</b>Personal best</div><div><b>${dones().length}</b>Quizzes</div></div>
<div class="glass"><b>Your top daily scores</b>${ds.length?ds.slice(0,10).map((e,i)=>`<p>${i+1}. ${e[1].score} points <small>(${e[0]})</small></p>`).join(''):'<p><small>Complete today’s quiz to appear here.</small></p>'}</div>`};
R.stats=()=>{const s=S.st,acc=s.q?Math.round(s.ok/s.q*100):0;
app.innerHTML=`<header class="top">${back}</header><h2 class="t">Statistics</h2><div class="stats"><div><b>${dones().length}</b>Daily quizzes</div><div><b>${s.q}</b>Questions answered</div><div><b>${s.ok}</b>Correct</div><div><b>${s.q-s.ok}</b>Incorrect or timed out</div><div><b>${acc}%</b>Accuracy</div><div><b>${s.q?(s.t/s.q).toFixed(1):0}s</b>Average time</div><div><b>${best()}</b>Best daily score</div><div><b>${streaks().best}</b>Longest streak</div><div><b>${S.xp}</b>XP</div><div><b>${S.coins}</b>Coins</div></div>
<div class="glass"><b>Category performance</b>${CATS.map((c,i)=>{const x=S.cs[i]||{ok:0,n:0},p=x.n?Math.round(x.ok/x.n*100):0;return`<p style="margin-top:8px">${c}: ${p}% <small>(${x.ok}/${x.n})</small></p><div class="bar"><i style="width:${p}%"></i></div>`}).join('')}</div>
<div class="glass" style="margin-top:12px"><b>Achievements</b>${ACH.map(a=>`<p>${S.ach[a[0]]?'🏅':'🔒'} ${a[1]}</p>`).join('')}</div>`};
R.settings=a=>{const s=S.set;app.innerHTML=`<header class="top">${back}</header><h2 class="t">Settings</h2><div class="glass">
<label><input type="checkbox" data-s="snd" ${s.snd?'checked':''}>Sound on</label>
<label for="s1">Master volume</label><input id="s1" type="range" min="0" max="1" step=".05" data-s="mv" value="${s.mv}">
<label for="s2">Music volume</label><input id="s2" type="range" min="0" max="1" step=".05" data-s="mus" value="${s.mus}">
<label for="s3">Effects volume</label><input id="s3" type="range" min="0" max="1" step=".05" data-s="fx" value="${s.fx}">
<label><input type="checkbox" data-s="rm" ${s.rm?'checked':''}>Reduce motion</label>
<label><input type="checkbox" data-s="cb" ${s.cb?'checked':''}>Colourblind-friendly colours</label>
<p><small>Daily challenge rules (15 seconds, seven questions) cannot be changed. Practice timer is set in Practice mode.</small></p>
<div class="row">${a.ask?'<p>Delete all saved progress on this device?</p><button class="btn gold" data-a="resetyes">Yes, delete everything</button><button class="btn" data-a="settings">Keep my progress</button>':'<button class="btn" data-a="reset">Reset local progress</button>'}</div></div>`};
function confetti(){if(S.set.rm)return;const f=document.createElement('div');f.className='cf';f.setAttribute('aria-hidden','true');for(let i=0;i<50;i++){const s=document.createElement('i');s.style.cssText=`left:${Math.random()*100}%;background:${['#FFD45A','#31D8F0','#8155EF','#378BFF'][i%4]};animation-delay:${Math.random()*.8}s;animation-duration:${2+Math.random()*2}s`;f.append(s)}document.body.append(f);setTimeout(()=>f.remove(),4800)}
function applySet(){document.body.classList.toggle('rm',!!S.set.rm);document.body.classList.toggle('cb',!!S.set.cb)}
/* ---------- Actions ---------- */
const A={daily:startDaily,practice:()=>go('practice'),cats:()=>go('cats'),streak:()=>go('streak'),board:()=>go('board'),stats:()=>go('stats'),settings:()=>go('settings'),home:()=>go('menu'),
quit:()=>go('menu'),next,review:()=>go('review'),back2:()=>go('results',LAST.prac?{prac:1}:{date:LAST.date}),reset:()=>go('settings',{ask:1}),
resetyes:()=>{S=def();save();applySet();toast('Progress deleted');go('menu')},
fs:()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()}catch(e){}},
startp:()=>{const c=+$('#pc').value,d=$('#pd').value,n=+$('#pn').value,l=+$('#pt').value;S.set.ptimer=l;save();
const pool=shuffle(Q.filter(x=>(c<0||x[0]===c)&&(d==='any'||x[1]===d)),Math.random).slice(0,n);
if(!pool.length)return toast('No questions match. Try another mix.');
G={daily:0,qs:pool.map(x=>mk(x,Math.random)),i:0,score:0,res:[],tm:[],lim:l,title:'Practice'};ask()},
catstart:b=>{const c=+b.dataset.c;G={daily:0,cat:c,qs:shuffle(Q.filter(x=>x[0]===c),Math.random).slice(0,10).map(x=>mk(x,Math.random)),i:0,score:0,res:[],tm:[],lim:15,title:CATS[c]};ask()},
share:()=>{const g={C:'🟩',W:'🟥',T:'⬜'},txt=`Daily 7 Quiz ${LAST.prac?'':LAST.date}\n${LAST.res.map(r=>g[r]).join('')}\nScore: ${LAST.score}/${LAST.qs.length*100}`;
if(navigator.share)navigator.share({text:txt}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>toast('Result copied'),()=>toast('Copy failed. Select the result and copy it manually.'));else toast('Copy is not supported in this browser.')}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-i]');if(!b)return;music();
if(b.dataset.i!==undefined)return resolve(+b.dataset.i);SFX.click();const f=A[b.dataset.a];if(f)f(b)});
document.addEventListener('input',e=>{const k=e.target.dataset.s;if(!k)return;S.set[k]=e.target.type==='checkbox'?+e.target.checked:+e.target.value;save();applySet()});
document.addEventListener('keydown',e=>{if(view!=='quiz'||!G||G.locked)return;const i='1234'.indexOf(e.key);const j='abcd'.indexOf(e.key.toLowerCase());const k=i>=0?i:j;if(k>=0)resolve(k)});
applySet();go('menu');
