const fs=require('fs');
const aes=JSON.parse(fs.readFileSync('content/aesopFables.json','utf8'));
function titleCase(s){return s.toLowerCase().replace(/(^|[\s"'(])([a-z])/g,(m,p,c)=>p+c.toUpperCase()).replace(/\bAnd\b/g,'and').replace(/\bThe\b/g,(m,off)=>off===0?'The':'the').replace(/\bOf\b/g,'of').replace(/\bIn\b/g,'in').replace(/\bTo\b/g,'to').replace(/\bA\b(?=\s)/g,(m,off)=>off===0?'A':'a');}
const stories=aes.stories.slice(0,120).map((s,i)=>{
  const n=String(i+1).padStart(3,'0');
  const text = (s.story||[]).join('\n\n').trim();
  return {
    id: `WLD-${n}`,
    title: {native:s.title, display:titleCase(s.title)},
    author: "Aesop (traditional)",
    language: "en",
    collection: "World Fables (Public Domain)",
    source: {file:"itayniv/aesop-fables-stories (public domain text)", printedPageStart:0, printedPageEnd:0, pdfPages:[]},
    theme: "Moral fable",
    summary: null,
    ageRange: {min:5,max:10, note:"Traditional fable; some stories include predators/death. Parent review recommended."},
    readingMinutesEstimate: Math.max(1, Math.round(text.split(/\s+/).length/120)),
    text: {ocrDraft: text, status:"editorial_draft", approvedText: text},
    media: {audio:{status:"not_available", note:"No recorded audio provided; device read-aloud available in app."}, illustrations:{status:"not_available", note:"No illustrations provided."}},
    rights: {status:"public_domain_text", publishCleared:true, note:"Traditional Aesop fable text from public-domain collection; verify source edition before commercial use."},
    editorial: {status:"imported_public_domain_needs_review", publishReady:false, reviewedBy:null, reviewedAt:null},
    interactive: {status:"not_started", template:null},
    availability: "catalog_only"
  };
});
const out={schemaVersion:"1.0.0", generatedAt:new Date().toISOString(), project:"World Fables", sourceNote:"120 Aesop fables imported from public-domain collection (itayniv/aesop-fables-stories/public/aesopFables.json). Text treated as public-domain traditional material; still needs editorial/sensitivity review before featured publication.", count:stories.length, stories};
fs.mkdirSync('content/canonical',{recursive:true});
fs.writeFileSync('content/canonical/world-fables.canonical.json', JSON.stringify(out,null,2));
console.log(out.count, stories[0].id, stories[0].title.display);
