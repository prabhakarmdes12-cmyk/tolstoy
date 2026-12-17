const fs=require("fs");
function readJ(p){return JSON.parse(fs.readFileSync(p,"utf8"));}
const inv=readJ("content/inventory.json");
const canon=readJ("content/canonical/stories.canonical.json");
const demo=readJ("content/canonical/demo-retellings.canonical.json");
let errs=[];
if(inv.total!==104) errs.push("inventory total != 104");
if(canon.count!==104) errs.push("canonical count != 104");
const ids=new Set();
for(const s of canon.stories){
  if(ids.has(s.id)) errs.push("dup id "+s.id);
  ids.add(s.id);
  for(const k of ["id","title","language","source","text","rights","editorial","media","interactive"]) if(!(k in s)) errs.push(`${s.id} missing ${k}`);
  if(s.editorial.publishReady !== false) errs.push(`${s.id} publishReady should be false`);
  if(s.rights.publishCleared !== false) errs.push(`${s.id} rights.publishCleared should be false`);
  if(!s.text.ocrDraft || !s.text.ocrDraft.trim()) errs.push(`${s.id} empty ocrDraft`);
  if(s.text.approvedText !== null) errs.push(`${s.id} approvedText must be null`);
}
for(const d of demo.items){
  if(!ids.has(d.storyId)) errs.push("demo missing story "+d.storyId);
  if(!Array.isArray(d.scenes)||d.scenes.length<2) errs.push("demo scenes bad "+d.storyId);
  if(typeof d.correct!=="number") errs.push("demo correct bad "+d.storyId);
}
const manifest=readJ("content/production/manifest.json");
if(manifest.stories.length!==104) errs.push("manifest count != 104");
console.log("checks:", {stories:canon.stories.length, demos:demo.items.length, manifest:manifest.stories.length});
if(errs.length){ console.error("FAIL\n"+errs.join("\n")); process.exit(1); }
console.log("OK");
