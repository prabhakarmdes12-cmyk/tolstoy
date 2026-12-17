import { useState } from "react";
import type { DemoRetelling } from "../lib/types";

export function DemoExperience({ demo }: { demo: DemoRetelling }) {
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [, setActivityDone] = useState(false);
  const progress = Math.round(( (scene + 1) / demo.scenes.length) * 100);

  return (
    <div className="demo">
      <div className="notice notice-info" style={{marginBottom:16}}>
        <strong>Demo adaptation.</strong> This is an editorial child-friendly retelling for demonstration. It is not a verified translation and is not publication-cleared. {demo.status === "demo_editorial_draft" ? "Status: demo editorial draft." : ""}
      </div>

      <div className="progress-bar" aria-label="Reading progress"><div className="progress-fill" style={{width:`${progress}%`}} /></div>
      <p className="small">Scene {scene + 1} of {demo.scenes.length}</p>

      <div className="scene-card" aria-live="polite">
        <div className="scene-num">Scene {scene + 1}</div>
        <p className="scene-text">{demo.scenes[scene]}</p>
      </div>
      <div className="scene-nav">
        <button className="btn btn-secondary" onClick={()=>setScene(s=>Math.max(0,s-1))} disabled={scene===0}>Back</button>
        <button className="btn" onClick={()=>setScene(s=>Math.min(demo.scenes.length-1,s+1))} disabled={scene===demo.scenes.length-1}>Next scene</button>
        <span className="counter">{scene===demo.scenes.length-1 ? "You reached the last scene." : "Keep reading"}</span>
      </div>

      <div className="card" style={{marginTop:20}}>
        <h3>Think and answer</h3>
        <p style={{fontSize:"1.05rem"}}>{demo.question}</p>
        <div className="choice-list" role="radiogroup" aria-label="Answer choices">
          {demo.choices.map((c, i) => {
            let cls = "choice";
            if (selected === i) cls += " selected";
            if (answered && i === demo.correct) cls += " correct";
            if (answered && selected === i && i !== demo.correct) cls += " incorrect";
            return (
              <label key={i} className={cls}>
                <input type="radio" name="q" checked={selected===i} onChange={()=>{ setSelected(i); setAnswered(false); }} />
                <span>{c}</span>
              </label>
            );
          })}
        </div>
        <div className="btn-row">
          <button className="btn" onClick={()=>setAnswered(true)} disabled={selected===null}>Check answer</button>
          {answered && <button className="btn btn-secondary" onClick={()=>{setSelected(null); setAnswered(false);}}>Try again</button>}
        </div>
        {answered && selected === demo.correct && <div className="feedback good" role="status">Yes. {demo.lesson}</div>}
        {answered && selected !== null && selected !== demo.correct && <div className="feedback try" role="status">Not quite. Read the scenes again and try once more.</div>}
      </div>

      <div className="card" style={{marginTop:20}}>
        <h3>Activity</h3>
        <Activity demo={demo} onDone={()=>setActivityDone(true)} />
      </div>

      <div className="notice" style={{marginTop:20}}>
        <strong>Lesson:</strong> {demo.lesson}
      </div>
    </div>
  );
}

function Activity({ demo, onDone }: { demo: DemoRetelling; onDone: () => void }) {
  if (demo.activity === "drop_pebbles") return <PebbleActivity onDone={onDone} />;
  if (demo.activity === "free_the_lion") return <FreeLionActivity onDone={onDone} />;
  if (demo.activity === "sequence_the_race") return <SequenceRaceActivity onDone={onDone} />;
  return <p className="small">Activity type “{demo.activity}” is not implemented yet.</p>;
}

function PebbleActivity({ onDone }: { onDone: () => void }) {
  const [pebbles, setPebbles] = useState(0);
  const needed = 7;
  const level = Math.min(100, Math.round((pebbles/needed)*100));
  const done = pebbles >= needed;
  return (
    <div>
      <p>Help the crow. Drop pebbles into the pot until the water rises to the top.</p>
      <div style={{maxWidth:260, margin:"16px 0"}}>
        <div style={{border:"2px solid #8B7355", borderRadius:"0 0 24px 24px", height:180, position:"relative", background:"#F7F1E6", overflow:"hidden"}}>
          <div style={{position:"absolute", bottom:0, left:0, right:0, height:`${20 + level*0.7}%`, background:"linear-gradient(180deg,#8FC5D8,#5A9DB5)", transition:"height .3s ease"}} aria-hidden="true" />
          <div style={{position:"absolute", bottom:8, left:0, right:0, display:"flex", flexWrap:"wrap", gap:4, justifyContent:"center", padding:"0 10px"}} aria-hidden="true">
            {Array.from({length:pebbles}).map((_,i)=>(<span key={i} style={{width:14,height:12,background:"#8A7A68",borderRadius:"50%"}} />))}
          </div>
          {done && <div style={{position:"absolute", top:12, left:0,right:0,textAlign:"center",fontWeight:700,color:"#2F5D50"}}>The crow can drink!</div>}
        </div>
      </div>
      <p className="small" aria-live="polite">Pebbles: {pebbles} / {needed}. Water level: {level}%.</p>
      <div className="btn-row">
        <button className="btn" onClick={()=>{ const n=Math.min(needed, pebbles+1); setPebbles(n); if(n>=needed) onDone(); }} disabled={done}>Drop a pebble</button>
        <button className="btn btn-secondary" onClick={()=>setPebbles(0)}>Start over</button>
      </div>
      {done && <div className="feedback good" role="status">You solved it with patience, one small step at a time.</div>}
    </div>
  );
}

function FreeLionActivity({ onDone }: { onDone: () => void }) {
  const steps = [
    { id:"find", label:"The lion is caught in the net." },
    { id:"gnaw", label:"The mouse gnaws the ropes." },
    { id:"free", label:"The lion is free." },
  ];
  const [order, setOrder] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle"|"good"|"bad">("idle");
  const done = status === "good";
  function pick(id:string){
    if (done || order.includes(id)) return;
    const next=[...order, id];
    setOrder(next);
    if (next.length === steps.length) {
      const ok = next.every((v,i)=>v===steps[i].id);
      setStatus(ok?"good":"bad");
      if (ok) onDone();
    }
  }
  return (
    <div>
      <p>Put the kindness story in the right order. Tap each card in the order it happened.</p>
      <div className="choice-list">
        {steps.map(s => {
          const pos = order.indexOf(s.id);
          return (
            <button key={s.id} className={"choice" + (pos>-1?" selected":"")} onClick={()=>pick(s.id)} disabled={done}>
              <span style={{minWidth:28,fontWeight:700,color:"var(--forest)"}}>{pos>-1?pos+1:"•"}</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={()=>{setOrder([]); setStatus("idle");}}>Reset</button>
      </div>
      {status==="good" && <div className="feedback good" role="status">Right order. A small friend can do a big kindness.</div>}
      {status==="bad" && <div className="feedback try" role="status">That order is mixed up. Press Reset and try again.</div>}
    </div>
  );
}

function SequenceRaceActivity({ onDone }: { onDone: () => void }) {
  const steps = [
    { id:"start", label:"The hare runs fast and stops to rest." },
    { id:"steady", label:"The tortoise keeps walking slowly." },
    { id:"finish", label:"The tortoise reaches the finish line." },
  ];
  const [order, setOrder] = useState<string[]>([]);
  const [status, setStatus] = useState<"idle"|"good"|"bad">("idle");
  const done = status === "good";
  function pick(id:string){
    if (done || order.includes(id)) return;
    const next=[...order, id];
    setOrder(next);
    if (next.length === steps.length) {
      const ok = next.every((v,i)=>v===steps[i].id);
      setStatus(ok?"good":"bad");
      if (ok) onDone();
    }
  }
  return (
    <div>
      <p>Put the race in order. What happened first, next, and last?</p>
      <div className="choice-list">
        {steps.map(s => {
          const pos = order.indexOf(s.id);
          return (
            <button key={s.id} className={"choice" + (pos>-1?" selected":"")} onClick={()=>pick(s.id)} disabled={done}>
              <span style={{minWidth:28,fontWeight:700,color:"var(--forest)"}}>{pos>-1?pos+1:"•"}</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>
      <div className="btn-row">
        <button className="btn btn-secondary" onClick={()=>{setOrder([]); setStatus("idle");}}>Reset</button>
      </div>
      {status==="good" && <div className="feedback good" role="status">That’s it. Slow and steady won the race.</div>}
      {status==="bad" && <div className="feedback try" role="status">Not quite. Try the order again.</div>}
    </div>
  );
}
