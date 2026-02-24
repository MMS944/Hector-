import { useState, useEffect, useRef, useCallback } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

// ─── Theme ────────────────────────────────────────────────────────────────────
const C = {
  bg:"#1a1a1a", surface:"#242424", card:"#2a2a2a", border:"#383838",
  accent:"#ffffff", red:"#ef5350", blue:"#B0BEC5", purple:"#607D8B",
  orange:"#78909C", green:"#90A4AE", text:"#e0e4e8", muted:"#607D8B", dim:"#303030",
};
const DAY_COLORS = [C.accent, C.blue, C.green, C.orange, C.purple];
const DAY_ICONS  = ["💥","🔩","🏃","🦵","🏆"];

// ─── Equipment ────────────────────────────────────────────────────────────────
const BB_LOADS = [20,25,30,35,40,45,50,55,60];
const DB_LOADS = [5,12,18];
const nextBB = w => { const i=BB_LOADS.indexOf(w); return i>=0&&i<BB_LOADS.length-1?BB_LOADS[i+1]:w; };
const nextDB = w => { const i=DB_LOADS.indexOf(w); return i>=0&&i<DB_LOADS.length-1?DB_LOADS[i+1]:w; };
const nextW  = (w,eq) => eq==="barbell"?nextBB(w):eq==="dumbbell"?nextDB(w):w;
const fmtW   = (w,eq) => (eq==="bodyweight"||eq==="pullbar")&&w===0?"BW":`${w}kg`;

// ─── 5-Day Program ────────────────────────────────────────────────────────────
const PROGRAM = [
  {
    id:0, name:"Push + Metcon", tag:"PUSH · EMOM", color:C.accent, type:"wod",
    warmup:[
      {move:"Arm Circles (fwd + back)", reps:"30 sec each direction"},
      {move:"Band Pull-Aparts / Shoulder Circles", reps:"15 reps"},
      {move:"Slow Push-up (4-sec descent)", reps:"10 reps"},
      {move:"Empty Bar Overhead Press", reps:"15 reps — focus on lockout"},
      {move:"Dumbbell Thruster @ 5kg", reps:"10 reps — prime the pattern"},
    ],
    strength:[
      { label:"SUPERSET A", rounds:3, moves:[
        {name:"Barbell Push Press",              eq:"barbell",  w0:35, reps:[6,8]},
        {name:"Dumbbell Thruster (Wall Ball Sub)",eq:"dumbbell",w0:12, reps:[10,12]},
      ]},
      { label:"SUPERSET B", rounds:3, moves:[
        {name:"Barbell Floor Press",             eq:"barbell",  w0:40, reps:[8,10]},
        {name:"Dumbbell Lateral Raise",          eq:"dumbbell", w0:5,  reps:[12,15]},
      ]},
    ],
    wod:{format:"EMOM",duration:12,description:"12 min EMOM — alternate each minute:",
      rounds:[{min:"ODD",work:"8 DB Thrusters (12kg) + 5 Push-ups"},{min:"EVEN",work:"10 Pull-ups + 10 Sit-ups"}],
      scaling:"Scale: reduce reps to complete within 50s each minute"},
  },
  {
    id:1, name:"Pull + WOD", tag:"PULL · FOR TIME", color:C.blue, type:"wod",
    warmup:[
      {move:"Dead Hang", reps:"30 sec × 2 sets — open the shoulders"},
      {move:"Scapular Pull-ups", reps:"10 reps — activate lats"},
      {move:"Banded Face Pulls / Rear Delt Circles", reps:"20 reps"},
      {move:"Empty Bar Good Morning", reps:"12 reps — prime the hinge"},
      {move:"Empty Bar Bent-Over Row", reps:"15 reps — set the position"},
    ],
    strength:[
      { label:"SUPERSET A", rounds:3, moves:[
        {name:"Barbell Pendlay Row",             eq:"barbell", w0:40, reps:[6,8]},
        {name:"Pull-ups",                        eq:"pullbar", w0:0,  reps:[5,8]},
      ]},
      { label:"SUPERSET B", rounds:3, moves:[
        {name:"Barbell Romanian Deadlift",       eq:"barbell", w0:45, reps:[8,10]},
        {name:"Dumbbell Hammer Curl",            eq:"dumbbell",w0:12, reps:[10,12]},
      ]},
    ],
    wod:{format:"FOR TIME",cap:"15 min cap",description:"For Time — 3 Rounds:",
      rounds:[{min:"Rnd 1-3",work:"15 Barbell Deadlift (40kg) → 12 Pull-ups → 9 Burpees"}],
      scaling:"Scale: reduce deadlift to 30kg, pull-ups to ring rows"},
  },
  {
    id:2, name:"Zone 2 Run", tag:"CARDIO · AEROBIC BASE", color:C.green, type:"run",
    warmup:[
      {move:"Walk on treadmill", reps:"3 min @ 0% incline"},
      {move:"Leg Swings (front/back + side/side)", reps:"15 reps each leg"},
      {move:"Hip Circles", reps:"10 each direction"},
      {move:"Slow jog — build to Zone 2 pace", reps:"2 min"},
    ],
    run:{description:"Easy treadmill run — stay in Zone 2 the entire time.",
      targetHR:"60–70% max HR (roughly: 220 − age × 0.65)",
      duration:"30–45 min",
      pace:"Conversational pace — you should be able to speak in full sentences",
      structure:[
        {phase:"Warm-up",time:"5 min",effort:"Walk / very easy jog"},
        {phase:"Zone 2",time:"25–35 min",effort:"Easy jog — HR 130–150 bpm est."},
        {phase:"Cool-down",time:"5 min",effort:"Walk + light stretching"},
      ],
      tip:"💡 If you can't talk in full sentences, you're going too fast."},
  },
  {
    id:3, name:"Legs + AMRAP", tag:"SQUAT · AMRAP", color:C.orange, type:"wod",
    warmup:[
      {move:"Bodyweight Squat (slow + deep)", reps:"15 reps — full range of motion"},
      {move:"Hip Flexor Lunge Stretch", reps:"30 sec each side"},
      {move:"Glute Bridge", reps:"20 reps — activate glutes before loading"},
      {move:"Goblet Squat @ 5kg", reps:"12 reps — prime the pattern"},
      {move:"Empty Bar Back Squat", reps:"10 reps — check depth + bracing"},
    ],
    strength:[
      { label:"SUPERSET A", rounds:3, moves:[
        {name:"Barbell Back Squat",              eq:"barbell", w0:50, reps:[6,8]},
        {name:"Barbell Hip Thrust",              eq:"barbell", w0:40, reps:[10,12]},
      ]},
      { label:"SUPERSET B", rounds:3, moves:[
        {name:"Dumbbell Walking Lunge",          eq:"dumbbell",w0:12, reps:[10,10]},
        {name:"Dumbbell Romanian Deadlift",      eq:"dumbbell",w0:18, reps:[10,12]},
      ]},
    ],
    wod:{format:"AMRAP",duration:15,description:"15 min AMRAP — as many rounds as possible:",
      rounds:[{min:"Each round",work:"10 Barbell Front Squat (30kg) + 10 DB Thrusters (12kg) + 10 Burpees + 15 Sit-ups"}],
      scaling:"Scale: reduce front squat to 20kg, reduce reps by 20%"},
  },
  {
    id:4, name:"Benchmark WOD", tag:"BENCHMARK · FOR TIME", color:C.purple, type:"wod",
    warmup:[
      {move:"Jump Rope / High Knees", reps:"2 min — elevate heart rate"},
      {move:"Hip 90/90 Stretch", reps:"60 sec each side"},
      {move:"Thoracic Rotation", reps:"10 reps each side"},
      {move:"Empty Bar Deadlift", reps:"12 reps — prime the hinge"},
      {move:"Empty Bar Thruster", reps:"10 reps — rehearse the pattern"},
    ],
    strength:[
      { label:"SUPERSET A", rounds:3, moves:[
        {name:"Barbell Clean & Press",           eq:"barbell", w0:30, reps:[5,6]},
        {name:"Pull-ups",                        eq:"pullbar", w0:0,  reps:[5,8]},
      ]},
      { label:"SUPERSET B", rounds:3, moves:[
        {name:"Barbell Overhead Squat",          eq:"barbell", w0:25, reps:[6,8]},
        {name:"Dumbbell Renegade Row",           eq:"dumbbell",w0:12, reps:[8,8]},
      ]},
    ],
    wod:{format:"FOR TIME",cap:"20 min cap",description:"Benchmark — 21-15-9 For Time:",
      rounds:[{min:"21-15-9",work:"Barbell Deadlift (40kg) + DB Thrusters (12kg) + Pull-ups"}],
      scaling:"Scale weight, ring rows for pull-ups if needed"},
  },
];

const ALL_MOVES = PROGRAM
  .flatMap(d=>d.type==="wod"?d.strength.flatMap(ss=>ss.moves):[])
  .filter((m,i,arr)=>arr.findIndex(x=>x.name===m.name)===i);

// ─── Auto-Progression ─────────────────────────────────────────────────────────
function progressMove(name, eq, w0, logged, prog) {
  const existing = prog[name];
  const p = existing ? {...existing} : {w:w0, wins:0, stalls:0};
  if (p.w == null) p.w = w0;
  const allDone = logged.length>0 && logged.every(s=>s.done && s.reps>=s.targetReps[0]);
  const allTop  = logged.length>0 && logged.every(s=>s.done && s.reps>=s.targetReps[1]);
  if (allTop)        {p.wins++; p.stalls=0; if(p.wins>=2){p.w=nextW(p.w,eq); p.wins=0;}}
  else if (!allDone) {p.stalls++; p.wins=0;}
  return p;
}

function buildSets(move, progState, weekNum) {
  const baseW = progState.progressions?.[move.name]?.w
    ?? progState.startWeights?.[move.name]
    ?? move.w0;
  const nSets = weekNum>=5?5:weekNum>=3?4:3;
  return Array.from({length:nSets},(_,i)=>({
    num:i+1, reps:move.reps[1], weight:baseW, targetReps:move.reps, done:false,
  }));
}

// ─── Storage ──────────────────────────────────────────────────────────────────
const KEY = {sessions:"rcx_s",inbody:"rcx_ib",prog:"rcx_p",wods:"rcx_w",setup:"rcx_su",settings:"rcx_set"};
const store = {
  get: async k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null;}catch{return null;}},
  set: async(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}}
};
const today = ()=>new Date().toISOString().split("T")[0];

// ─── Audio ────────────────────────────────────────────────────────────────────
function beep(freq=880,dur=0.15,vol=0.25){
  try{
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.connect(g);g.connect(ctx.destination);
    o.frequency.value=freq;g.gain.setValueAtTime(vol,ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,ctx.currentTime+dur);
    o.start();o.stop(ctx.currentTime+dur);
  }catch{}
}
function tripleBeep(){beep(660,0.08);setTimeout(()=>beep(880,0.1),130);setTimeout(()=>beep(1100,0.18),280);}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const CSS=`
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Mono:wght@400;500&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:${C.bg};color:${C.text};font-family:'Outfit',sans-serif}
  ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:${C.dim};border-radius:2px}
  input::-webkit-inner-spin-button{opacity:1}
  .rcx-bb{font-family:'Bebas Neue',sans-serif}
  .rcx-mn{font-family:'DM Mono',monospace}
  @keyframes rcx-fu{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
  .rcx-fu{animation:rcx-fu 0.28s ease}
  @keyframes rcx-sd{from{opacity:0;transform:translateY(-10px)}to{opacity:1;transform:translateY(0)}}
  .rcx-sd{animation:rcx-sd 0.22s ease}
  @keyframes rcx-rp{0%,100%{opacity:1}50%{opacity:.55}}
  .rcx-rp{animation:rcx-rp 1.4s ease infinite}
  select option{background:${C.surface}}
`;

// ─── Base UI ──────────────────────────────────────────────────────────────────
const Tag=({ch,col=C.accent,s={}})=>(
  <span style={{background:col+"1e",color:col,border:`1px solid ${col}38`,borderRadius:4,
    padding:"2px 8px",fontSize:11,fontWeight:600,letterSpacing:1,...s}}>{ch}</span>
);
const Card=({children,style,onClick})=>(
  <div onClick={onClick} style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:14,
    padding:16,cursor:onClick?"pointer":"default",...style}}>{children}</div>
);
const Btn=({ch,onClick,col=C.accent,ghost,full,sm,off,s={}})=>(
  <button onClick={onClick} disabled={off} style={{
    background:ghost?"transparent":col,color:ghost?col:"#050508",
    border:`2px solid ${col}`,borderRadius:10,padding:sm?"7px 14px":"12px 22px",
    fontFamily:"Outfit",fontWeight:700,fontSize:sm?13:16,cursor:off?"not-allowed":"pointer",
    opacity:off?0.4:1,width:full?"100%":"auto",letterSpacing:.5,transition:"all .15s",...s}}>{ch}</button>
);
const CTip=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  return <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px"}}>
    <div style={{color:C.muted,fontSize:11,marginBottom:4}}>{label}</div>
    {payload.map((p,i)=><div key={i} className="rcx-mn" style={{color:p.color,fontSize:13}}>
      {p.name}: {typeof p.value==="number"?p.value.toFixed(1):p.value}
    </div>)}
  </div>;
};

// ─── Rest Timer ───────────────────────────────────────────────────────────────
function RestTimer({duration,onDone,col}) {
  const [left,setLeft]=useState(duration);
  const [running,setRunning]=useState(true);
  const ref=useRef(null);

  useEffect(()=>{
    if(!running)return;
    ref.current=setInterval(()=>{
      setLeft(l=>{
        if(l<=1){clearInterval(ref.current);tripleBeep();onDone?.();return 0;}
        if(l<=4)beep(440,0.05,0.12);
        return l-1;
      });
    },1000);
    return()=>clearInterval(ref.current);
  },[running]);

  const pct=left/duration;
  const R=24,circ=2*Math.PI*R;

  return (
    <div className="rcx-sd" style={{display:"flex",alignItems:"center",gap:12,marginTop:8,
      background:col+"10",border:`1px solid ${col}35`,borderRadius:12,padding:"10px 14px"}}>
      <div style={{position:"relative",width:56,height:56,flexShrink:0}}>
        <svg width="56" height="56" style={{transform:"rotate(-90deg)"}}>
          <circle cx="28" cy="28" r={R} fill="none" stroke={C.dim} strokeWidth="3"/>
          <circle cx="28" cy="28" r={R} fill="none" stroke={col} strokeWidth="3"
            strokeDasharray={circ} strokeDashoffset={circ*(1-pct)}
            style={{transition:"stroke-dashoffset 1s linear"}} strokeLinecap="round"/>
        </svg>
        <div className="rcx-mn" style={{position:"absolute",inset:0,display:"flex",alignItems:"center",
          justifyContent:"center",fontSize:15,fontWeight:600,color:col}}>{left}</div>
      </div>
      <div style={{flex:1}}>
        <div style={{fontSize:13,fontWeight:700,color:col}}>REST TIMER</div>
        <div style={{fontSize:11,color:C.muted}}>{running?"Counting down — breathe":"Paused"}</div>
      </div>
      <div style={{display:"flex",gap:6}}>
        <Btn sm ghost col={col} ch={running?"⏸":"▶"} onClick={()=>setRunning(r=>!r)}/>
        <Btn sm ghost col={C.muted} ch="Skip" onClick={onDone}/>
      </div>
    </div>
  );
}

// ─── Warm-up Screen ───────────────────────────────────────────────────────────
function WarmupScreen({day,onDone}) {
  const [done,setDone]=useState({});
  const col=day.color;
  const allDone=day.warmup.every((_,i)=>done[i]);
  return (
    <div className="rcx-fu">
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
        <div style={{width:5,height:50,background:col,borderRadius:3}}/>
        <div>
          <div className="rcx-bb" style={{fontSize:34,lineHeight:1,color:col,letterSpacing:2}}>WARM-UP</div>
          <div style={{fontSize:12,color:C.muted,letterSpacing:3}}>{day.name.toUpperCase()} PREP · ~5 MIN</div>
        </div>
      </div>
      <Card style={{marginBottom:16}}>
        <div style={{fontSize:12,color:C.muted,marginBottom:12,letterSpacing:1}}>TAP TO CHECK OFF AS YOU GO</div>
        <div style={{display:"flex",flexDirection:"column",gap:8}}>
          {day.warmup.map((w,i)=>{
            const isDone=done[i];
            return (
              <div key={i} onClick={()=>{setDone(p=>({...p,[i]:!p[i]}));if(!done[i])beep(660,0.07,0.15);}}
                style={{display:"flex",alignItems:"flex-start",gap:12,padding:"11px 12px",
                  background:isDone?col+"10":C.surface,borderRadius:10,cursor:"pointer",
                  border:`1px solid ${isDone?col+"55":C.border}`,transition:"all .2s"}}>
                <div style={{width:22,height:22,borderRadius:6,border:`2px solid ${isDone?col:C.muted}`,
                  background:isDone?col:"transparent",display:"flex",alignItems:"center",
                  justifyContent:"center",flexShrink:0,transition:"all .15s",marginTop:1}}>
                  {isDone&&<span style={{color:"#050508",fontSize:13,fontWeight:800}}>✓</span>}
                </div>
                <div>
                  <div style={{fontSize:14,fontWeight:600,color:isDone?col:C.text}}>{w.move}</div>
                  <div style={{fontSize:12,color:C.muted,marginTop:2}}>{w.reps}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
      <Btn full col={col} ch={allDone?"✓ DONE — START WORKOUT ▶":"SKIP WARM-UP → START"} onClick={onDone}
        s={{fontSize:17,padding:"13px"}}/>
    </div>
  );
}

// ─── Set Row ──────────────────────────────────────────────────────────────────
function SetRow({s,idx,col,onUpd,onTog,isBW,showTimer,restDur,onTimerDone}) {
  return (
    <div>
      <div style={{display:"grid",gridTemplateColumns:"30px 1fr 1fr 36px",gap:6,alignItems:"center"}}>
        <span className="rcx-mn" style={{fontSize:13,color:s.done?col:C.muted,fontWeight:600}}>{idx+1}</span>
        <input type="number" value={s.reps} min={1} max={99} onChange={e=>onUpd("reps",parseInt(e.target.value)||0)}
          style={{background:C.surface,border:`1px solid ${s.done?col+"99":C.border}`,borderRadius:7,
            padding:"7px 9px",color:C.text,fontFamily:"DM Mono",fontSize:14,width:"100%",outline:"none"}}/>
        <input type="number" value={isBW?0:s.weight} disabled={isBW} step={0.5}
          onChange={e=>onUpd("weight",parseFloat(e.target.value)||0)}
          style={{background:C.surface,border:`1px solid ${s.done?col+"99":C.border}`,borderRadius:7,
            padding:"7px 9px",color:isBW?C.muted:C.text,fontFamily:"DM Mono",fontSize:14,width:"100%",outline:"none"}}/>
        <button onClick={onTog} style={{width:34,height:34,borderRadius:8,border:`2px solid ${s.done?col:C.border}`,
          background:s.done?col:"transparent",color:s.done?"#050508":C.muted,fontSize:16,cursor:"pointer",
          display:"flex",alignItems:"center",justifyContent:"center",transition:"all .15s"}}>{s.done?"✓":"·"}</button>
      </div>
      {showTimer&&s.done&&<RestTimer duration={restDur} col={col} onDone={onTimerDone}/>}
    </div>
  );
}

// ─── WOD Day ──────────────────────────────────────────────────────────────────
function WodDay({day,phase,setPhase,supersets,setSupersets,wodScore,setWodScore,onFinish,restDur}) {
  const col=day.color;
  const [activeTimer,setActiveTimer]=useState(null);

  const totSets=supersets.reduce((a,ss)=>a+ss.moves.reduce((b,m)=>b+m.sets.length,0),0);
  const donSets=supersets.reduce((a,ss)=>a+ss.moves.reduce((b,m)=>b+m.sets.filter(s=>s.done).length,0),0);
  const pct=totSets>0?donSets/totSets:0;

  const togSet=(ssi,mi,si)=>setSupersets(prev=>{
    const n=JSON.parse(JSON.stringify(prev));
    const wasOff=!n[ssi].moves[mi].sets[si].done;
    n[ssi].moves[mi].sets[si].done=wasOff;
    if(wasOff){beep(660,0.08,0.2);setActiveTimer(`${ssi}-${mi}-${si}`);}
    else setActiveTimer(null);
    return n;
  });
  const updSet=(ssi,mi,si,f,v)=>setSupersets(prev=>{
    const n=JSON.parse(JSON.stringify(prev));n[ssi].moves[mi].sets[si][f]=v;return n;
  });

  if(phase==="warmup") return <WarmupScreen day={day} onDone={()=>setPhase("workout")}/>;
  if(!supersets||supersets.length===0) return <div style={{textAlign:"center",padding:60,color:C.muted}}>Loading...</div>;

  return (
    <div className="rcx-fu">
      {/* Header */}
      <div style={{marginBottom:18}}>
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
          <div style={{width:5,height:50,background:col,borderRadius:3}}/>
          <div>
            <div className="rcx-bb" style={{fontSize:36,lineHeight:1,color:col,letterSpacing:2}}>{day.name.toUpperCase()}</div>
            <div style={{fontSize:12,color:C.muted,letterSpacing:3}}>{day.tag}</div>
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:C.muted,marginBottom:4}}>
          <span>STRENGTH PROGRESS</span><span className="rcx-mn">{donSets}/{totSets} SETS</span>
        </div>
        <div style={{height:3,background:C.dim,borderRadius:2}}>
          <div style={{height:"100%",width:`${pct*100}%`,background:col,borderRadius:2,transition:"width .3s"}}/>
        </div>
      </div>

      {/* Supersets */}
      <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:14}}>
        {supersets.map((ss,ssi)=>(
          <Card key={ssi} style={{borderTop:`3px solid ${col}2a`}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
              <Tag ch={ss.label} col={col}/>
              <span style={{fontSize:12,color:C.muted}}>{ss.rounds} rounds · 90s rest</span>
            </div>
            {ss.moves.map((mv,mi)=>(
              <div key={mi} style={{marginBottom:mi<ss.moves.length-1?14:0}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div>
                    <div style={{fontSize:16,fontWeight:600}}>{mv.name}</div>
                    <div style={{fontSize:13,color:C.muted}}>
                      <span className="rcx-mn" style={{color:col}}>{mv.sets.length}×{mv.reps[0]}-{mv.reps[1]}</span>
                      {" · "}{fmtW(mv.sets[0]?.weight??mv.w0,mv.eq)}
                      {mv.eq!=="bodyweight"&&<span style={{fontSize:11}}> ({mv.eq})</span>}
                    </div>
                  </div>
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:7}}>
                  <div style={{display:"grid",gridTemplateColumns:"30px 1fr 1fr 36px",gap:6,
                    fontSize:10,color:C.muted,textTransform:"uppercase",letterSpacing:1}}>
                    <span>#</span><span>Reps</span><span>Wt kg</span><span/>
                  </div>
                  {mv.sets.map((s,si)=>(
                    <SetRow key={si} s={s} idx={si} col={col}
                      isBW={mv.eq==="bodyweight"||mv.eq==="pullbar"}
                      onUpd={(f,v)=>updSet(ssi,mi,si,f,v)}
                      onTog={()=>togSet(ssi,mi,si)}
                      showTimer={activeTimer===`${ssi}-${mi}-${si}`}
                      restDur={restDur}
                      onTimerDone={()=>setActiveTimer(null)}/>
                  ))}
                </div>
                {mi<ss.moves.length-1&&(
                  <div style={{margin:"10px 0",borderLeft:`2px dashed ${col}44`,paddingLeft:10,
                    fontSize:12,color:col+"88",fontStyle:"italic"}}>⚡ Superset — no rest, go straight</div>
                )}
              </div>
            ))}
          </Card>
        ))}
      </div>

      {/* WOD */}
      <Card style={{background:`linear-gradient(135deg,${C.card},${col}08)`,borderColor:`${col}40`,marginBottom:14}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
          <div>
            <div className="rcx-bb" style={{fontSize:22,letterSpacing:2,color:col}}>{day.wod.format}</div>
            {day.wod.duration&&<span className="rcx-mn" style={{fontSize:12,color:C.muted}}>{day.wod.duration} MIN  </span>}
            {day.wod.cap&&<span className="rcx-mn" style={{fontSize:12,color:C.muted}}>{day.wod.cap}</span>}
          </div>
          <Tag ch="WOD" col={col}/>
        </div>
        <div style={{fontSize:13,fontWeight:600,marginBottom:10}}>{day.wod.description}</div>
        {day.wod.rounds.map((r,i)=>(
          <div key={i} style={{background:C.surface,borderRadius:8,padding:"10px 12px",marginBottom:8}}>
            <div className="rcx-mn" style={{fontSize:11,color:col,marginBottom:4,letterSpacing:1}}>{r.min}</div>
            <div style={{fontSize:14,fontWeight:500}}>{r.work}</div>
          </div>
        ))}
        <div style={{fontSize:12,color:C.muted,fontStyle:"italic",marginTop:8}}>{day.wod.scaling}</div>
        <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
          <div style={{fontSize:13,fontWeight:600,marginBottom:6}}>LOG WOD SCORE</div>
          <input value={wodScore} onChange={e=>setWodScore(e.target.value)}
            placeholder={day.wod.format==="AMRAP"?"e.g. 7 rounds + 3 reps":"e.g. 12:34"}
            style={{width:"100%",background:C.surface,border:`1px solid ${col}`,borderRadius:8,
              padding:"9px 12px",color:C.text,fontFamily:"DM Mono",fontSize:14,outline:"none"}}/>
        </div>
      </Card>

      <Btn full col={col} ch="FINISH SESSION ✓" onClick={onFinish} off={donSets===0} s={{fontSize:18,padding:"14px"}}/>
    </div>
  );
}

// ─── Run Day ──────────────────────────────────────────────────────────────────
function RunDay({day,phase,setPhase,onFinish}) {
  const [going,setGoing]=useState(false);
  const [elapsed,setElapsed]=useState(0);
  const [stopped,setStopped]=useState(false);
  const ref=useRef(null);

  useEffect(()=>{
    if(going&&!stopped){
      ref.current=setInterval(()=>setElapsed(e=>e+1),1000);
      return()=>clearInterval(ref.current);
    }
  },[going,stopped]);

  const fmt=s=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  const pct=Math.min(elapsed/(35*60),1);

  if(phase==="warmup") return <WarmupScreen day={day} onDone={()=>setPhase("workout")}/>;

  return (
    <div className="rcx-fu">
      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
        <div style={{width:5,height:50,background:C.green,borderRadius:3}}/>
        <div>
          <div className="rcx-bb" style={{fontSize:36,lineHeight:1,color:C.green,letterSpacing:2}}>ZONE 2 RUN</div>
          <div style={{fontSize:12,color:C.muted,letterSpacing:3}}>AEROBIC BASE · EASY EFFORT</div>
        </div>
      </div>
      <Card style={{textAlign:"center",marginBottom:14,background:"linear-gradient(135deg,#070d08,#111118)"}}>
        <div className="rcx-bb" style={{fontSize:72,letterSpacing:4,color:C.green,lineHeight:1}}>{fmt(elapsed)}</div>
        <div style={{fontSize:13,color:C.muted,marginBottom:12}}>TARGET: 30–45 MIN</div>
        <div style={{height:5,background:C.dim,borderRadius:3,margin:"0 16px 16px"}}>
          <div style={{height:"100%",width:`${pct*100}%`,background:C.green,borderRadius:3,transition:"width 1s"}}/>
        </div>
        <div style={{display:"flex",gap:8,justifyContent:"center"}}>
          {!going&&!stopped&&<Btn col={C.green} ch="▶ START" onClick={()=>setGoing(true)}/>}
          {going&&!stopped&&<Btn ghost col={C.green} ch="⏸ PAUSE" onClick={()=>setGoing(false)}/>}
          {!going&&elapsed>0&&!stopped&&<Btn col={C.green} ch="▶ RESUME" onClick={()=>setGoing(true)}/>}
          {elapsed>0&&!stopped&&<Btn ghost col={C.red} ch="■ STOP" onClick={()=>{setStopped(true);setGoing(false);}}/>}
        </div>
      </Card>
      <Card style={{marginBottom:12}}>
        <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>SESSION STRUCTURE</div>
        {day.run.structure.map((p,i)=>(
          <div key={i} style={{display:"flex",gap:12,padding:"10px 0",
            borderBottom:i<day.run.structure.length-1?`1px solid ${C.border}`:"none"}}>
            <div style={{width:80,flexShrink:0,fontSize:12,fontWeight:600,color:C.green}}>{p.time}</div>
            <div>
              <div style={{fontSize:14,fontWeight:600}}>{p.phase}</div>
              <div style={{fontSize:13,color:C.muted}}>{p.effort}</div>
            </div>
          </div>
        ))}
      </Card>
      <Card style={{background:"#060e07",marginBottom:14}}>
        <div style={{fontSize:13,color:C.muted,marginBottom:4}}>ZONE 2 TARGET</div>
        <div style={{fontSize:15,fontWeight:600,color:C.green}}>{day.run.targetHR}</div>
        <div style={{fontSize:13,color:C.muted,marginTop:6}}>{day.run.pace}</div>
        <div style={{fontSize:13,color:C.muted,marginTop:6}}>{day.run.tip}</div>
      </Card>
      {(stopped||elapsed===0)&&(
        <Btn full col={C.green} ch={elapsed>0?`✓ LOG ${Math.round(elapsed/60)} MIN RUN`:"LOG REST DAY"}
          onClick={()=>onFinish(Math.round(elapsed/60))} s={{fontSize:18,padding:"14px"}}/>
      )}
    </div>
  );
}

// ─── Setup Screen ─────────────────────────────────────────────────────────────
function SetupScreen({onSave}) {
  const [wts,setWts]=useState(()=>{
    const w={};
    ALL_MOVES.forEach(m=>{if(m.eq!=="bodyweight"&&m.eq!=="pullbar")w[m.name]=m.w0;});
    return w;
  });
  const byEq={barbell:ALL_MOVES.filter(m=>m.eq==="barbell"),dumbbell:ALL_MOVES.filter(m=>m.eq==="dumbbell")};
  return (
    <div style={{minHeight:"100vh",background:C.bg,padding:"28px 16px 48px",maxWidth:480,margin:"0 auto"}}>
      <div style={{marginBottom:24}}>
        <div className="rcx-bb" style={{fontSize:40,letterSpacing:3,color:C.accent,lineHeight:1.1}}>
          SET YOUR<br/>STARTING WEIGHTS
        </div>
        <div style={{fontSize:14,color:C.muted,marginTop:8,lineHeight:1.5}}>
          Enter your current working weights. The app progressess from here automatically.
        </div>
      </div>
      {Object.entries(byEq).map(([eq,moves])=>(
        <div key={eq} style={{marginBottom:20}}>
          <div style={{fontSize:11,color:C.muted,letterSpacing:2,textTransform:"uppercase",marginBottom:10}}>
            {eq==="barbell"?"🏋️ BARBELL (total load inc. bar)":"💪 DUMBBELLS (weight per hand)"}
          </div>
          <Card>
            {moves.map((m,i)=>{
              const opts=eq==="barbell"?BB_LOADS:DB_LOADS;
              return (
                <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                  padding:"11px 0",borderBottom:i<moves.length-1?`1px solid ${C.border}`:"none"}}>
                  <div style={{fontSize:14,fontWeight:500,flex:1,paddingRight:12,color:C.text}}>{m.name}</div>
                  <select value={wts[m.name]??m.w0} onChange={e=>setWts(p=>({...p,[m.name]:+e.target.value}))}
                    style={{background:C.surface,border:`1px solid ${C.accent}55`,borderRadius:8,
                      padding:"7px 10px",color:C.accent,fontFamily:"DM Mono",fontSize:14,outline:"none",minWidth:82}}>
                    {opts.map(v=><option key={v} value={v}>{v}kg</option>)}
                  </select>
                </div>
              );
            })}
          </Card>
        </div>
      ))}
      <Btn full col={C.accent} ch="SAVE & START PROGRAM ▶" onClick={()=>onSave(wts)} s={{fontSize:18,padding:"14px"}}/>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({sessions,inbody,progState,dayIndex,onGoToday}) {
  const week=progState.currentWeek||1;
  const wkStart=(week-1)*5;
  const wkSessions=sessions.slice(wkStart,wkStart+5);
  const daysHit=wkSessions.length;
  const totalVol=wkSessions.filter(s=>s.type==="wod").reduce((a,s)=>
    a+(s.supersets?.reduce((b,ss)=>b+ss.moves.reduce((c,m)=>c+m.sets.filter(ls=>ls.done).reduce((d,ls)=>d+(ls.weight*ls.reps),0),0),0)||0),0);
  const runMin=wkSessions.filter(s=>s.type==="run").reduce((a,s)=>a+(s.runMin||0),0);

  let streak=0;
  for(let i=sessions.length-1;i>=0;i--){
    if(i===0){streak++;break;}
    const d1=new Date(sessions[i].date),d2=new Date(sessions[i-1].date);
    if((d1-d2)/(86400000)<=2)streak++;else break;
  }

  const latest=inbody[inbody.length-1];
  const prevIb=inbody[inbody.length-2];
  const nd=PROGRAM[dayIndex];

  const bestLifts=[];
  ALL_MOVES.filter(m=>m.eq==="barbell").slice(0,4).forEach(m=>{
    const p=progState.progressions?.[m.name];
    if(p?.w)bestLifts.push({name:m.name.replace("Barbell ",""),w:p.w,col:DAY_COLORS[0]});
  });

  return (
    <div className="rcx-fu">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:16}}>
        <div>
          <div style={{fontSize:11,color:C.muted,letterSpacing:3}}>WEEK {week}</div>
          <div className="rcx-bb" style={{fontSize:32,letterSpacing:2}}>DASHBOARD</div>
        </div>
        <Tag ch={`${daysHit}/5 DAYS`} col={C.accent}/>
      </div>

      {/* Week bar */}
      <Card style={{marginBottom:12,background:"linear-gradient(135deg,#0d0d1a,#111118)"}}>
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:C.muted,marginBottom:10}}>
          <span>WEEK {week} PROGRESS</span><span className="rcx-mn">{daysHit} of 5</span>
        </div>
        <div style={{display:"flex",gap:5,marginBottom:14}}>
          {PROGRAM.map((d,i)=>{
            const hit=wkSessions.some(s=>s.dayIndex===i);
            const next=i===dayIndex&&!hit;
            return(
              <div key={i} style={{flex:1,height:7,borderRadius:3,position:"relative",
                background:hit?DAY_COLORS[i]:next?DAY_COLORS[i]+"3a":C.dim}}>
                {next&&<div className="rcx-rp" style={{position:"absolute",inset:0,borderRadius:3,
                  border:`1px solid ${DAY_COLORS[i]}`}}/>}
              </div>
            );
          })}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10,textAlign:"center"}}>
          {[["Volume",totalVol>0?`${(totalVol/1000).toFixed(1)}t`:"—",C.accent],
            ["Run",runMin>0?`${runMin}m`:"—",C.green],
            ["Streak",streak>0?`${streak}🔥`:"0",C.orange]].map(([l,v,col])=>(
            <div key={l}>
              <div className="rcx-mn" style={{fontSize:20,fontWeight:600,color:col}}>{v}</div>
              <div style={{fontSize:11,color:C.muted,textTransform:"uppercase"}}>{l}</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Next session */}
      <div onClick={onGoToday} style={{background:`linear-gradient(135deg,${nd.color}12,${nd.color}06)`,
        border:`1px solid ${nd.color}45`,borderRadius:14,padding:14,marginBottom:12,cursor:"pointer"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:11,color:nd.color,letterSpacing:2,fontWeight:700}}>NEXT SESSION</div>
            <div style={{fontSize:20,fontWeight:700,marginTop:2}}>{DAY_ICONS[dayIndex]} {nd.name}</div>
            <div style={{fontSize:12,color:C.muted}}>{nd.tag}</div>
          </div>
          <div style={{fontSize:30,color:nd.color}}>▶</div>
        </div>
      </div>

      {/* InBody snapshot */}
      {latest&&(
        <Card style={{marginBottom:12}}>
          <div style={{fontSize:12,color:C.muted,letterSpacing:2,marginBottom:10}}>INBODY · {latest.date}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,textAlign:"center"}}>
            {[["Wt",latest.weight,"kg",C.text,"weight",false],
              ["Fat%",latest.bodyFat,"%",C.red,"bodyFat",true],
              ["SMM",latest.smm,"kg",C.blue,"smm",false],
              ["Visc",latest.visceralFat,"",C.purple,"visceralFat",true]].map(([l,v,u,col,k,inv])=>{
              const delta=prevIb?+(latest[k]-prevIb[k]).toFixed(1):null;
              const good=inv?delta<0:delta>0;
              return(
                <div key={k}>
                  <div className="rcx-mn" style={{fontSize:18,color:col}}>{v}<span style={{fontSize:9,color:C.muted}}>{u}</span></div>
                  <div style={{fontSize:10,color:C.muted,marginBottom:2}}>{l}</div>
                  {delta!==null&&<span className="rcx-mn" style={{fontSize:11,color:delta===0?C.muted:good?C.green:C.red}}>
                    {delta>0?"+":""}{delta}
                  </span>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Top weights */}
      {bestLifts.length>0&&(
        <Card style={{marginBottom:12}}>
          <div style={{fontSize:12,color:C.muted,letterSpacing:2,marginBottom:10}}>CURRENT WEIGHTS</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {bestLifts.map((l,i)=>(
              <div key={i} style={{background:C.surface,borderRadius:10,padding:"10px 12px"}}>
                <div className="rcx-mn" style={{fontSize:22,fontWeight:600,color:C.accent}}>{l.w}kg</div>
                <div style={{fontSize:12,color:C.muted,marginTop:2}}>{l.name}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* This week log */}
      {wkSessions.length>0&&(
        <Card>
          <div style={{fontSize:12,color:C.muted,letterSpacing:2,marginBottom:10}}>THIS WEEK</div>
          {wkSessions.map((s,i)=>{
            const col=DAY_COLORS[s.dayIndex];
            const vol=s.type==="wod"?(s.supersets?.reduce((a,ss)=>a+ss.moves.reduce((b,m)=>b+m.sets.filter(ls=>ls.done).reduce((c,ls)=>c+(ls.weight*ls.reps),0),0),0)||0):0;
            return(
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                padding:"8px 0",borderBottom:i<wkSessions.length-1?`1px solid ${C.border}`:"none"}}>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <div style={{width:6,height:6,borderRadius:"50%",background:col,flexShrink:0}}/>
                  <div>
                    <div style={{fontSize:13,fontWeight:600}}>{DAY_ICONS[s.dayIndex]} {s.dayName}</div>
                    <div style={{fontSize:11,color:C.muted}}>{s.date}</div>
                  </div>
                </div>
                <div className="rcx-mn" style={{fontSize:12,color:col}}>
                  {s.type==="run"?`${s.runMin}m run`:vol>0?`${vol.toLocaleString()}kg`:s.wodScore||"done"}
                </div>
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

// ─── History ──────────────────────────────────────────────────────────────────
function History({sessions}) {
  const [open,setOpen]=useState(null);
  if(!sessions.length) return(
    <div style={{textAlign:"center",padding:60,color:C.muted}}>
      <div style={{fontSize:48}}>📋</div>
      <div style={{fontSize:18,marginTop:12}}>No sessions yet</div>
    </div>
  );
  return(
    <div className="rcx-fu">
      <div className="rcx-bb" style={{fontSize:30,letterSpacing:2,marginBottom:16}}>HISTORY</div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {[...sessions].reverse().map((s,i)=>{
          const col=DAY_COLORS[s.dayIndex],isOpen=open===i;
          const vol=s.type==="wod"?(s.supersets?.reduce((a,ss)=>a+ss.moves.reduce((b,m)=>b+m.sets.filter(ls=>ls.done).reduce((c,ls)=>c+(ls.weight*ls.reps),0),0),0)||0):null;
          return(
            <Card key={i} onClick={()=>setOpen(isOpen?null:i)} style={{borderLeft:`4px solid ${col}`,cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:16,fontWeight:700}}>{DAY_ICONS[s.dayIndex]} {s.dayName}</div>
                  <div style={{fontSize:12,color:C.muted}}>{s.date}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  {s.type==="run"&&<div className="rcx-mn" style={{color:C.green,fontSize:13}}>{s.runMin} min</div>}
                  {vol!=null&&<div className="rcx-mn" style={{color:col,fontSize:13}}>{vol.toLocaleString()}kg</div>}
                  {s.wodScore&&<div style={{fontSize:11,color:col}}>{s.wodScore}</div>}
                  <div style={{fontSize:10,color:C.muted}}>{isOpen?"▲":"▼"}</div>
                </div>
              </div>
              {isOpen&&s.type==="wod"&&(
                <div style={{marginTop:12,borderTop:`1px solid ${C.border}`,paddingTop:12}}>
                  {s.supersets?.map((ss,ssi)=>ss.moves.map((m,mi)=>{
                    const done=m.sets.filter(ls=>ls.done);
                    return done.length>0&&(
                      <div key={`${ssi}-${mi}`} style={{marginBottom:8}}>
                        <div style={{fontWeight:600,fontSize:14,color:col}}>{m.name}</div>
                        <div className="rcx-mn" style={{fontSize:11,color:C.muted}}>
                          {done.map((ls,li)=><span key={li} style={{marginRight:8}}>S{ls.num}: {ls.reps}r×{ls.weight}kg</span>)}
                        </div>
                      </div>
                    );
                  }))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ─── InBody ───────────────────────────────────────────────────────────────────
function InBody({history,setHistory}) {
  const [form,setForm]=useState({date:today(),weight:"",bodyFat:"",smm:"",visceralFat:""});
  const [ok,setOk]=useState(false);
  const latest=history[history.length-1],prev=history[history.length-2];
  const save2=async()=>{
    if(!form.weight||!form.bodyFat||!form.smm||!form.visceralFat)return;
    const e={date:form.date,weight:+form.weight,bodyFat:+form.bodyFat,smm:+form.smm,visceralFat:+form.visceralFat};
    const next=[...history,e].sort((a,b)=>a.date.localeCompare(b.date));
    setHistory(next);await store.set(KEY.inbody,next);
    setForm({date:today(),weight:"",bodyFat:"",smm:"",visceralFat:""});
    setOk(true);setTimeout(()=>setOk(false),2000);
  };
  const cd=history.map(e=>({date:e.date.slice(5),...e}));
  return(
    <div className="rcx-fu">
      <div className="rcx-bb" style={{fontSize:30,letterSpacing:2,marginBottom:14}}>INBODY</div>
      {latest&&(
        <Card style={{marginBottom:14,background:"linear-gradient(135deg,#0c0c18,#0a1010)"}}>
          <div style={{fontSize:12,color:C.muted,letterSpacing:2,marginBottom:12}}>LATEST · {latest.date}</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,textAlign:"center"}}>
            {[["Weight",latest.weight,"kg",C.text],["Body Fat",latest.bodyFat,"%",C.red],
              ["Muscle",latest.smm,"kg",C.blue],["Visceral",latest.visceralFat,"",C.purple]].map(([l,v,u,col])=>(
              <div key={l}>
                <div className="rcx-mn" style={{fontSize:22,color:col}}>{v}<span style={{fontSize:10,color:C.muted}}>{u}</span></div>
                <div style={{fontSize:11,color:C.muted}}>{l}</div>
              </div>
            ))}
          </div>
          {prev&&(
            <div style={{marginTop:12,paddingTop:12,borderTop:`1px solid ${C.border}`,
              display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,textAlign:"center"}}>
              {[["Wt","weight",false],["Fat","bodyFat",true],["SMM","smm",false],["Visc","visceralFat",true]].map(([l,k,inv])=>{
                const v=+(latest[k]-prev[k]).toFixed(1);
                const good=inv?v<0:v>0;
                return(
                  <div key={k}>
                    <div style={{fontSize:10,color:C.muted,marginBottom:2}}>{l}</div>
                    <span className="rcx-mn" style={{fontSize:12,color:v===0?C.muted:good?C.green:C.red}}>{v>0?"+":""}{v}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
      {history.length>=2&&(
        <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:14}}>
          {[{k:"bodyFat",l:"Body Fat %",col:C.red},{k:"smm",l:"Muscle Mass (kg)",col:C.blue},{k:"weight",l:"Weight (kg)",col:C.accent}].map(({k,l,col})=>(
            <Card key={k}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:col}}>{l}</div>
              <ResponsiveContainer width="100%" height={110}>
                <AreaChart data={cd}>
                  <defs><linearGradient id={`ib_${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={col} stopOpacity={0.2}/><stop offset="95%" stopColor={col} stopOpacity={0}/>
                  </linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="date" stroke={C.muted} tick={{fontSize:9,fill:C.muted}}/>
                  <YAxis stroke={C.muted} tick={{fontSize:9,fill:C.muted}} domain={["auto","auto"]}/>
                  <Tooltip content={<CTip/>}/>
                  <Area type="monotone" dataKey={k} name={l} stroke={col} fill={`url(#ib_${k})`} strokeWidth={2} dot={{fill:col,r:3}}/>
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          ))}
        </div>
      )}
      <Card>
        <div style={{fontSize:15,fontWeight:700,marginBottom:12}}>ADD SCAN RESULT</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[{k:"date",l:"Date",t:"date",full:true},{k:"weight",l:"Weight (kg)",t:"number"},
            {k:"bodyFat",l:"Body Fat (%)",t:"number"},{k:"smm",l:"Muscle / SMM (kg)",t:"number"},
            {k:"visceralFat",l:"Visceral Fat Level",t:"number"}].map(({k,l,t,full})=>(
            <div key={k} style={{gridColumn:full?"1/-1":"auto"}}>
              <div style={{fontSize:11,color:C.muted,marginBottom:4,letterSpacing:1,textTransform:"uppercase"}}>{l}</div>
              <input type={t} value={form[k]} step={t==="number"?0.1:undefined}
                onChange={e=>setForm(p=>({...p,[k]:e.target.value}))}
                style={{width:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:8,
                  padding:"10px 12px",color:C.text,fontFamily:"DM Mono",fontSize:14,outline:"none"}}/>
            </div>
          ))}
        </div>
        <Btn full col={ok?C.green:C.blue} ch={ok?"✓ SAVED!":"SAVE SCAN"} onClick={save2} s={{marginTop:14,fontSize:16}}/>
      </Card>
    </div>
  );
}

// ─── Gains ────────────────────────────────────────────────────────────────────
function Gains({sessions,wodScores}) {
  const allMoves=[...new Set(sessions.filter(s=>s.type==="wod").flatMap(s=>s.supersets?.flatMap(ss=>ss.moves.map(m=>m.name))||[]))];
  const [sel,setSel]=useState(allMoves[0]||"");
  const totVol=sessions.filter(s=>s.type==="wod").reduce((a,s)=>a+(s.supersets?.reduce((b,ss)=>b+ss.moves.reduce((c,m)=>c+m.sets.filter(ls=>ls.done).reduce((d,ls)=>d+(ls.weight*ls.reps),0),0),0)||0),0);
  const data=sessions.filter(s=>s.type==="wod"&&s.supersets?.some(ss=>ss.moves.some(m=>m.name===sel))).map(s=>{
    const mv=s.supersets?.flatMap(ss=>ss.moves).find(m=>m.name===sel);
    const dn=mv?.sets.filter(ls=>ls.done)||[];
    return{date:s.date.slice(5),weight:dn.length?Math.max(...dn.map(ls=>ls.weight)):0,volume:dn.reduce((a,ls)=>a+(ls.weight*ls.reps),0)};
  });
  if(!sessions.length)return(
    <div style={{textAlign:"center",padding:60,color:C.muted}}><div style={{fontSize:48}}>📈</div><div style={{fontSize:18,marginTop:12}}>Complete workouts to see progress</div></div>
  );
  return(
    <div className="rcx-fu">
      <div className="rcx-bb" style={{fontSize:30,letterSpacing:2,marginBottom:14}}>GAINS</div>
      <Card style={{marginBottom:14,background:"linear-gradient(135deg,#0c0c18,#111118)"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,textAlign:"center"}}>
          {[["Sessions",sessions.length,C.accent],["Volume",`${(totVol/1000).toFixed(1)}t`,C.blue],
            ["Runs",sessions.filter(s=>s.type==="run").length,C.green]].map(([l,v,col])=>(
            <div key={l}>
              <div className="rcx-mn" style={{fontSize:24,color:col}}>{v}</div>
              <div style={{fontSize:11,color:C.muted,textTransform:"uppercase"}}>{l}</div>
            </div>
          ))}
        </div>
      </Card>
      {wodScores.filter(w=>w.dayIndex===4).length>0&&(
        <Card style={{marginBottom:14,borderColor:`${C.purple}44`}}>
          <div style={{fontSize:13,fontWeight:700,color:C.purple,marginBottom:10}}>🏆 BENCHMARK SCORES</div>
          {wodScores.filter(w=>w.dayIndex===4).map((w,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",padding:"8px 10px",
              background:C.surface,borderRadius:8,marginBottom:6}}>
              <span style={{fontSize:13,color:C.muted}}>{w.date}</span>
              <span className="rcx-mn" style={{fontSize:15,color:C.purple}}>{w.score}</span>
            </div>
          ))}
        </Card>
      )}
      {allMoves.length>0&&(
        <>
          <div style={{marginBottom:10}}>
            <div style={{fontSize:11,color:C.muted,letterSpacing:1,marginBottom:6,textTransform:"uppercase"}}>Track Exercise</div>
            <select value={sel} onChange={e=>setSel(e.target.value)} style={{width:"100%",background:C.surface,
              border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 12px",color:C.text,fontFamily:"Outfit",fontSize:15,outline:"none"}}>
              {allMoves.map(m=><option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          {data.length>=2?[{k:"weight",l:"Max Weight (kg)",col:C.accent},{k:"volume",l:"Volume (kg×reps)",col:C.blue}].map(({k,l,col})=>(
            <Card key={k} style={{marginBottom:10}}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:8,color:col}}>{l}</div>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={data}>
                  <defs><linearGradient id={`p_${k}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={col} stopOpacity={0.2}/><stop offset="95%" stopColor={col} stopOpacity={0}/>
                  </linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.border}/>
                  <XAxis dataKey="date" stroke={C.muted} tick={{fontSize:9,fill:C.muted}}/>
                  <YAxis stroke={C.muted} tick={{fontSize:9,fill:C.muted}} domain={["auto","auto"]}/>
                  <Tooltip content={<CTip/>}/>
                  <Area type="monotone" dataKey={k} name={l} stroke={col} fill={`url(#p_${k})`} strokeWidth={2} dot={{fill:col,r:3}}/>
                </AreaChart>
              </ResponsiveContainer>
            </Card>
          )):<Card style={{textAlign:"center",padding:24,color:C.muted}}>Need 2+ sessions to show chart</Card>}
        </>
      )}
    </div>
  );
}

// ─── Plan Tab ─────────────────────────────────────────────────────────────────
function Plan({dayIndex,setDayIndex,progState,setProgState}) {
  const [editing,setEditing]=useState(false);
  const [tmp,setTmp]=useState({});
  const week=progState.currentWeek||1;

  const openEdit=()=>{
    const w={};
    ALL_MOVES.forEach(m=>{
      if(m.eq!=="bodyweight"&&m.eq!=="pullbar")
        w[m.name]=progState.progressions?.[m.name]?.w??progState.startWeights?.[m.name]??m.w0;
    });
    setTmp(w);setEditing(true);
  };
  const saveEdit=async()=>{
    const np=JSON.parse(JSON.stringify(progState));
    np.startWeights={...np.startWeights,...tmp};
    Object.entries(tmp).forEach(([n,w])=>{
      if(!np.progressions[n])np.progressions[n]={w,wins:0,stalls:0};
      else np.progressions[n].w=w;
    });
    setProgState(np);await store.set(KEY.prog,np);setEditing(false);
  };

  if(editing){
    const byEq={barbell:ALL_MOVES.filter(m=>m.eq==="barbell"),dumbbell:ALL_MOVES.filter(m=>m.eq==="dumbbell")};
    return(
      <div className="rcx-fu">
        <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:20}}>
          <button onClick={()=>setEditing(false)} style={{background:"transparent",border:`1px solid ${C.border}`,
            borderRadius:8,padding:"8px 12px",color:C.muted,cursor:"pointer",fontFamily:"Outfit",fontSize:14}}>← Back</button>
          <div className="rcx-bb" style={{fontSize:28,letterSpacing:2}}>EDIT WEIGHTS</div>
        </div>
        {Object.entries(byEq).map(([eq,moves])=>(
          <div key={eq} style={{marginBottom:16}}>
            <div style={{fontSize:11,color:C.muted,letterSpacing:2,marginBottom:8,textTransform:"uppercase"}}>
              {eq==="barbell"?"Barbell (total load)":"Dumbbell (per hand)"}
            </div>
            <Card>
              {moves.map((m,i)=>{
                const opts=eq==="barbell"?BB_LOADS:DB_LOADS;
                return(
                  <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",
                    padding:"10px 0",borderBottom:i<moves.length-1?`1px solid ${C.border}`:"none"}}>
                    <div style={{fontSize:13,flex:1,paddingRight:12}}>{m.name}</div>
                    <select value={tmp[m.name]??m.w0} onChange={e=>setTmp(p=>({...p,[m.name]:+e.target.value}))}
                      style={{background:C.surface,border:`1px solid ${C.accent}55`,borderRadius:8,
                        padding:"6px 10px",color:C.accent,fontFamily:"DM Mono",fontSize:14,outline:"none",minWidth:80}}>
                      {opts.map(v=><option key={v} value={v}>{v}kg</option>)}
                    </select>
                  </div>
                );
              })}
            </Card>
          </div>
        ))}
        <Btn full col={C.accent} ch="SAVE WEIGHTS ✓" onClick={saveEdit} s={{fontSize:16,padding:"13px"}}/>
      </div>
    );
  }

  return(
    <div className="rcx-fu">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:16}}>
        <div>
          <div style={{fontSize:11,color:C.muted,letterSpacing:3}}>5-DAY CROSSFIT SPLIT</div>
          <div className="rcx-bb" style={{fontSize:30,letterSpacing:2}}>PROGRAM · WK {week}</div>
        </div>
        <Btn sm ghost col={C.accent} ch="✏ Weights" onClick={openEdit}/>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:20}}>
        {PROGRAM.map((d,i)=>{
          const col=d.color,active=i===dayIndex;
          return(
            <Card key={i} onClick={()=>setDayIndex(i)} style={{borderLeft:`4px solid ${active?col:C.dim}`,
              background:active?col+"0a":C.card,cursor:"pointer"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                <div>
                  <div style={{fontSize:16,fontWeight:700,color:active?col:C.text}}>{DAY_ICONS[i]} DAY {i+1} — {d.name.toUpperCase()}</div>
                  <div style={{fontSize:12,color:C.muted}}>{d.tag}</div>
                </div>
                <div style={{display:"flex",gap:6}}>
                  {active&&<Tag ch="NEXT" col={col}/>}
                  {d.type==="run"&&<Tag ch="ZONE 2" col={C.green}/>}
                  {d.type==="wod"&&d.wod?.format&&<Tag ch={d.wod.format} col={col}/>}
                </div>
              </div>
              {d.type==="wod"&&(
                <div style={{display:"flex",flexWrap:"wrap",gap:5}}>
                  {d.strength.flatMap(ss=>ss.moves).map((m,mi)=>{
                    const pw=progState.progressions?.[m.name]?.w??progState.startWeights?.[m.name]??m.w0;
                    return(
                      <div key={mi} style={{fontSize:11,background:C.surface,borderRadius:6,
                        padding:"3px 8px",border:`1px solid ${C.border}`,color:C.muted}}>
                        {m.name.split(" ").slice(0,2).join(" ")}
                        <span className="rcx-mn" style={{color:col,marginLeft:4}}>{fmtW(pw,m.eq)}</span>
                      </div>
                    );
                  })}
                </div>
              )}
              {d.type==="run"&&<div style={{fontSize:13,color:C.muted}}>30–45 min · 60–70% max HR · treadmill</div>}
            </Card>
          );
        })}
      </div>
      <Card style={{background:"#09090d",borderColor:`${C.accent}28`}}>
        <div style={{fontSize:13,fontWeight:700,color:C.accent,marginBottom:12}}>⚙ AUTO-PROGRESSION RULES</div>
        {[["Weight ↑","Hit top of rep range 2× → next available load"],
          ["Sets ↑","Wk1-2: 3 → Wk3-4: 4 → Wk5+: 5 sets per move"],
          ["Rest timer","Auto-starts after every ✓ set"],
          ["Plateau","3 stalls → swap movement"],
          ["InBody","Fat rising or muscle dropping → intensity adjusts"]].map(([r,d])=>(
          <div key={r} style={{marginBottom:8,paddingLeft:10,borderLeft:`2px solid ${C.accent}30`}}>
            <span style={{color:C.accent,fontWeight:700,fontSize:13}}>{r}: </span>
            <span style={{color:C.muted,fontSize:13}}>{d}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ─── Settings Modal ───────────────────────────────────────────────────────────
function Settings({restDur,setRestDur,onClose}) {
  return(
    <div style={{position:"fixed",inset:0,background:"#000b",zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div className="rcx-sd" style={{background:C.surface,borderTop:`1px solid ${C.border}`,borderRadius:"20px 20px 0 0",
        padding:24,width:"100%",maxWidth:480}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div className="rcx-bb" style={{fontSize:26,letterSpacing:2}}>SETTINGS</div>
          <button onClick={onClose} style={{background:"transparent",border:"none",color:C.muted,fontSize:22,cursor:"pointer"}}>✕</button>
        </div>
        <div style={{marginBottom:20}}>
          <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>Rest Timer</div>
          <div style={{fontSize:12,color:C.muted,marginBottom:12}}>Auto-starts after you mark a set done ✓</div>
          <div style={{display:"flex",gap:8}}>
            {[60,90,120,180].map(v=>(
              <button key={v} onClick={()=>setRestDur(v)} style={{flex:1,padding:"10px 0",borderRadius:10,
                border:`2px solid ${restDur===v?C.accent:C.border}`,
                background:restDur===v?C.accent+"18":"transparent",
                color:restDur===v?C.accent:C.muted,fontFamily:"DM Mono",fontSize:16,cursor:"pointer"}}>
                {v}s
              </button>
            ))}
          </div>
        </div>
        <Btn full col={C.accent} ch="DONE" onClick={onClose}/>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab,setTab]             = useState("dash");
  const [dayIndex,setDayIndex]   = useState(0);
  const [sessions,setSessions]   = useState([]);
  const [inbody,setInbody]       = useState([]);
  const [wodScores,setWodScores] = useState([]);
  const [progState,setProgState] = useState({currentWeek:1,totalSessions:0,progressions:{},startWeights:{}});
  const [supersets,setSupersets] = useState([]);
  const [wodScore,setWodScore]   = useState("");
  const [phase,setPhase]         = useState("warmup");
  const [loading,setLoading]     = useState(true);
  const [setupDone,setSetupDone] = useState(false);
  const [restDur,setRestDur]     = useState(90);
  const [showSettings,setShowSettings] = useState(false);

  const mkSupersets=useCallback((di,ps,wk)=>{
    const d=PROGRAM[di];
    if(d.type!=="wod")return[];
    return d.strength.map(ss=>({...ss,moves:ss.moves.map(m=>({...m,sets:buildSets(m,ps,wk)}))}));
  },[]);

  useEffect(()=>{
    (async()=>{
      const[s,ib,ps,ws,su,st]=await Promise.all([
        store.get(KEY.sessions),store.get(KEY.inbody),store.get(KEY.prog),
        store.get(KEY.wods),store.get(KEY.setup),store.get(KEY.settings)
      ]);
      const ls=s||[],lib=ib||[],lps=ps||{currentWeek:1,totalSessions:0,progressions:{},startWeights:{}},lws=ws||[];
      setSessions(ls);setInbody(lib);setProgState(lps);setWodScores(lws);
      setSetupDone(!!su);
      if(st?.restDur)setRestDur(st.restDur);
      const di=lps.totalSessions%5;
      setDayIndex(di);setSupersets(mkSupersets(di,lps,lps.currentWeek||1));
      setLoading(false);
    })();
  },[]);

  const saveRestDur=async(v)=>{setRestDur(v);await store.set(KEY.settings,{restDur:v});};

  const handleSetup=async(wts)=>{
    const np={...progState,startWeights:wts,progressions:{}};
    ALL_MOVES.forEach(m=>{np.progressions[m.name]={w:wts[m.name]??m.w0,wins:0,stalls:0};});
    setProgState(np);setSupersets(mkSupersets(dayIndex,np,1));
    setSetupDone(true);
    await Promise.all([store.set(KEY.prog,np),store.set(KEY.setup,true)]);
  };

  const handleFinish=async(runMin=null)=>{
    const day=PROGRAM[dayIndex];
    const np=JSON.parse(JSON.stringify(progState));
    np.totalSessions=(np.totalSessions||0)+1;
    np.currentWeek=Math.ceil(np.totalSessions/5);
    if(day.type==="wod"){
      supersets.forEach(ss=>ss.moves.forEach(m=>{
        np.progressions[m.name]=progressMove(m.name,m.eq,m.w0,m.sets,np.progressions);
      }));
      if(inbody.length>=2){
        const[pv,cu]=[inbody[inbody.length-2],inbody[inbody.length-1]];
        np.intensityFlag=cu.bodyFat-pv.bodyFat>1?"fat_rising":cu.smm-pv.smm<-0.3?"muscle_falling":null;
      }
    }
    const session={id:Date.now(),date:today(),dayIndex,dayName:day.name,type:day.type,
      ...(day.type==="wod"?{supersets:JSON.parse(JSON.stringify(supersets)),wodScore}:{}),
      ...(day.type==="run"?{runMin}:{})};
    const ns=[...sessions,session];
    const nws=wodScore?[...wodScores,{date:today(),dayIndex,score:wodScore}]:wodScores;
    const ndi=np.totalSessions%5;
    setSessions(ns);setProgState(np);setWodScores(nws);
    setDayIndex(ndi);setSupersets(mkSupersets(ndi,np,np.currentWeek));
    setWodScore("");setPhase("warmup");setTab("dash");
    await Promise.all([store.set(KEY.sessions,ns),store.set(KEY.prog,np),store.set(KEY.wods,nws)]);
  };

  const changeDayIndex=(di)=>{
    setDayIndex(di);setSupersets(mkSupersets(di,progState,progState.currentWeek||1));
    setPhase("warmup");setWodScore("");setTab("today");
  };

  const NAV=[
    {k:"dash",l:"HOME",ic:"🏠"},
    {k:"today",l:"TODAY",ic:"🔥"},
    {k:"history",l:"LOG",ic:"📋"},
    {k:"inbody",l:"INBODY",ic:"📊"},
    {k:"progress",l:"GAINS",ic:"📈"},
    {k:"plan",l:"PLAN",ic:"📅"},
  ];

  if(loading)return(
    <div style={{height:"100vh",display:"flex",alignItems:"center",justifyContent:"center",
      background:C.bg,flexDirection:"column",gap:12}}>
      <div className="rcx-bb" style={{fontSize:42,letterSpacing:4,color:C.accent}}>HECTOR</div>
      <div style={{color:C.muted,fontSize:13,letterSpacing:3}}>LOADING...</div>
    </div>
  );

  if(!setupDone)return <><style>{CSS}</style><SetupScreen onSave={handleSetup}/></>;

  const day=PROGRAM[dayIndex];

  return(
    <>
      <style>{CSS}</style>
      {showSettings&&<Settings restDur={restDur} setRestDur={saveRestDur} onClose={()=>setShowSettings(false)}/>}
      <div style={{background:C.bg,minHeight:"100vh",maxWidth:480,margin:"0 auto",padding:"16px 16px 84px"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div>
            <div style={{fontSize:11,color:C.muted,letterSpacing:4,textTransform:"uppercase"}}>Home · CrossFit</div>
            <div className="rcx-bb" style={{fontSize:32,letterSpacing:3,lineHeight:1}}>HECTOR</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{textAlign:"right"}}>
              <div className="rcx-mn" style={{fontSize:11,color:C.muted}}>{today()}</div>
              <div style={{fontSize:13,color:day.color,fontWeight:600}}>Wk {progState.currentWeek} · {DAY_ICONS[dayIndex]} Day {dayIndex+1}</div>
            </div>
            <button onClick={()=>setShowSettings(true)} style={{background:C.surface,border:`1px solid ${C.border}`,
              borderRadius:8,width:34,height:34,cursor:"pointer",color:C.muted,fontSize:16,
              display:"flex",alignItems:"center",justifyContent:"center"}}>⚙</button>
          </div>
        </div>

        {tab==="dash"&&<Dashboard sessions={sessions} inbody={inbody} progState={progState} dayIndex={dayIndex} onGoToday={()=>setTab("today")}/>}
        {tab==="today"&&day.type==="wod"&&<WodDay day={day} phase={phase} setPhase={setPhase} supersets={supersets} setSupersets={setSupersets} wodScore={wodScore} setWodScore={setWodScore} onFinish={()=>handleFinish()} restDur={restDur}/>}
        {tab==="today"&&day.type==="run"&&<RunDay day={day} phase={phase} setPhase={setPhase} onFinish={handleFinish}/>}
        {tab==="history"&&<History sessions={sessions}/>}
        {tab==="inbody"&&<InBody history={inbody} setHistory={setInbody}/>}
        {tab==="progress"&&<Gains sessions={sessions} wodScores={wodScores}/>}
        {tab==="plan"&&<Plan dayIndex={dayIndex} setDayIndex={changeDayIndex} progState={progState} setProgState={setProgState}/>}
      </div>

      {/* Nav */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:480,background:C.surface,borderTop:`1px solid ${C.border}`,
        display:"flex",zIndex:100}}>
        {NAV.map(n=>{
          const active=tab===n.k;
          return(
            <button key={n.k} onClick={()=>setTab(n.k)} style={{flex:1,padding:"9px 0",background:"transparent",
              border:"none",color:active?C.accent:C.muted,cursor:"pointer",display:"flex",
              flexDirection:"column",alignItems:"center",gap:2,transition:"color .15s"}}>
              <span style={{fontSize:17}}>{n.ic}</span>
              <span style={{fontSize:9,fontWeight:700,fontFamily:"Outfit",textTransform:"uppercase",letterSpacing:.8}}>{n.l}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
