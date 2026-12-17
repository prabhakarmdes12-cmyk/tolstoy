const fs=require("fs");
const cat=fs.readFileSync("catalog.csv","utf8").replace(/^\uFEFF/,"");
function parseCSV(s){const out=[];let row=[],cur="",q=false;for(let i=0;i<s.length;i++){const c=s[i],n=s[i+1];if(q){if(c=='"'&&n=='"'){cur+='"';i++;}else if(c=='"'){q=false;}else cur+=c;}else{if(c=='"')q=true;else if(c==','){row.push(cur);cur="";}else if(c=='\n'){row.push(cur);out.push(row);row=[];cur="";}else if(c=='\r'){}else cur+=c;}} if(cur.length||row.length){row.push(cur);out.push(row);} return out;}
const parsed=parseCSV(cat); const h=parsed[0]; const recs=parsed.slice(1).filter(r=>r.length>1).map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]||"").trim()])));
const d=JSON.parse(fs.readFileSync("stories.json","utf8"));
const byId=Object.fromEntries(d.stories.map(s=>[s.id,s]));
const demo=JSON.parse(fs.readFileSync("demo-retellings.json","utf8"));
const inv=recs.map(r=>{
  const s=byId[r.id]||{};
  const text=(s.text_ocr_draft||"").trim();
  const rawPages=(s.source_pages||[]).map(p=>p.ocr_raw||"").join("\n");
  const issues=[];
  if(!s.id) issues.push("missing_in_stories_json");
  if(!text) issues.push("empty_text");
  if(text.length<40) issues.push("very_short_text");
  if(text.includes("\uFFFD") || text.includes("\u000f") || rawPages.includes("???")) issues.push("encoding_corruption_marker");
  if(/[ÃÂÐÑ]/.test(text)) issues.push("latin_mojibake");
  if(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text)) issues.push("control_chars");
  const lineBreakArtifacts=(text.match(/-\n/g)||[]).length;
  if(lineBreakArtifacts>0) issues.push("hyphen_linebreak_artifacts");
  if(r.language==="hi" && /[A-Za-z]{4,}/.test(text)) issues.push("mixed_latin_in_hindi");
  if(r.title!==s.title) issues.push("title_mismatch_catalog_vs_json");
  const hasDemo=!!demo[r.id];
  return {id:r.id,title_catalog:r.title,title_json:s.title||"",language:r.language,author_credit:r.author_credit,collection:r.collection,
    source_file:r.source_file,printed_page_start:+r.printed_page_start,printed_page_end:+r.printed_page_end,pdf_pages:r.pdf_pages,
    theme_suggested:r.theme_suggested,editorial_status:r.editorial_status,rights_status:r.rights_status,publish_ready:r.publish_ready==="True",
    ocr_char_count:text.length,ocr_word_count:text?text.split(/\s+/).length:0,source_page_count:(s.source_pages||[]).length,
    has_demo_retelling:hasDemo,issues,availability:"ocr_draft_only_unpublished"};
});
const issueCounts={}; inv.forEach(s=>s.issues.forEach(i=>issueCounts[i]=(issueCounts[i]||0)+1));
const out={generated_at:new Date().toISOString(),total:inv.length,counts:{
  by_language:inv.reduce((m,x)=>(m[x.language]=(m[x.language]||0)+1,m),{}),
  with_issues:inv.filter(x=>x.issues.length).length,
  with_demo:inv.filter(x=>x.has_demo_retelling).length,
  publish_ready:inv.filter(x=>x.publish_ready).length,
  issue_counts:issueCounts
},stories:inv};
fs.writeFileSync("content/inventory.json", JSON.stringify(out,null,2));
console.log("inventory written", inv.length);
console.log("with issues", inv.filter(x=>x.issues.length).length);
console.log(issueCounts);
