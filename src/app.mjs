import { buildBatch, DEMO, labelSvg, sheetLayout, sheetSvgs } from './core.mjs';
const byId=id=>document.getElementById(id);
const form=byId('settings'), pick=byId('pick'), img=byId('preview'), error=byId('error');
const printBtn=byId('print'), dlBtn=byId('download'), printPages=byId('print-pages');
const target=form.elements.target, mode=form.elements.mode;
const targets={web:DEMO.target,wa:'',tel:''};
let targetMode=mode.value, batch, previewUrl, printing=false, pageUrls=[];
const messages={
  web:['HTTPS adresa','Statički QR. Link se ne može promeniti na već odštampanoj etiketi.','https://moj-servis.rs/kontakt'],
  wa:['WhatsApp broj servisa','Poruka sadrži oznaku uređaja. Kupac je vidi pre slanja.','+381 6…'],
  tel:['Telefon servisa','Telefon otvara aplikaciju za pozive. Oznaka uređaja ostaje odštampana na etiketi.','+381 6…'],
};
const asSvgUrl=s=>URL.createObjectURL(new Blob([s],{type:'image/svg+xml;charset=utf-8'}));
const decimal=(n,k)=>n.toLocaleString('sr-Latn-RS',{minimumFractionDigits:k,maximumFractionDigits:k});
function updateMode() {
  if(targetMode!==mode.value){targets[targetMode]=target.value;targetMode=mode.value;target.value=targets[targetMode];}
  const [label,tip,placeholder]=messages[targetMode];
  byId('target-label').textContent=label;
  byId('target-tip').textContent=tip;
  target.placeholder=placeholder;
  target.inputMode=targetMode==='web'?'url':'tel';
  byId('track-wrap').hidden=targetMode!=='web';
}
function currentLabel(){return batch?.labels[Number(pick.value)]??batch?.labels[0];}
function renderLabel() {
  const l=currentLabel();
  if(!l) return;
  const url=asSvgUrl(labelSvg(batch,l));
  if(previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl=url; img.src=url; img.hidden=false; img.alt='Pregled etikete '+l.id;
}
function toggleButtons(ready){
  dlBtn.disabled=!ready||printing;
  printBtn.disabled=!ready||printing;
  pick.disabled=!ready;
}
function updateQuote() {
  const b=batch;
  const lines=['Zdravo, želim ponudu za izradu servisnih QR etiketa.','','Naziv firme:','Količina: '+(b?.data.count??''),'Format: '+(b?.format.label??''),'Materijal:','Dodatne napomene:',''];
  byId('quote').href='mailto:mtosic0450@gmail.com?subject='+encodeURIComponent('Upit za QRCodeEazy etikete')+'&body='+encodeURIComponent(lines.join('\n'));
}
function refresh() {
  const selected=Number(pick.value)||0;
  try {
    const data=Object.fromEntries(new FormData(form));
    data.trackCode=form.elements.trackCode.checked && mode.value==='web';
    batch=buildBatch(data);
    const choices=batch.labels.map((l,i)=>new Option(l.id,String(i)));
    pick.replaceChildren(...choices);
    pick.value=String(Math.min(selected,choices.length-1));
    byId('shape').textContent=batch.format.label;
    const {capacity}=sheetLayout(batch.format),pages=Math.ceil(batch.labels.length/capacity);
    const readout=byId('readout'),warn=batch.dots<4;
    readout.classList.toggle('warn',warn);
    readout.querySelector('strong').textContent=warn?'Sitno za izabranu štampu':'Mere spremne za probni otisak';
    byId('metrics').textContent=batch.labels.length+' etiketa · '+pages+' A4 · najmanji modul '+decimal(batch.minModule,2)+' mm ('+decimal(batch.dots,1)+' tačaka štampe).'+(warn?' Probajte veći format, kraću adresu ili veću rezoluciju.':'');
    error.hidden=true;readout.hidden=false;
    renderLabel();toggleButtons(true);
  } catch(e) {
    batch=null;img.hidden=true;img.removeAttribute('src'); if(previewUrl) {URL.revokeObjectURL(previewUrl);previewUrl=null;}
    pick.replaceChildren();byId('readout').hidden=true;
    error.textContent=e instanceof Error?e.message:'Izvoz trenutno nije moguć.';
    error.hidden=false;toggleButtons(false);
  }
  updateQuote();
}
function reset() {
  for(const [k,v] of Object.entries(DEMO)){
    if(k==='trackCode') form.elements[k].checked=v;
    else form.elements[k].value=String(v);
  }
  targets.web=DEMO.target;targets.wa='';targets.tel='';
  targetMode=DEMO.mode;updateMode();refresh();
}
function download() {
  const l=currentLabel();
  if(!l) return;
  const url=asSvgUrl(labelSvg(batch,l));
  const a=document.createElement('a');a.href=url;a.download='etiketa-'+l.id.toLowerCase()+'.svg';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function clearPrint() {
  for(const url of pageUrls) URL.revokeObjectURL(url);
  pageUrls=[];printPages.replaceChildren();printing=false;toggleButtons(Boolean(batch));
}
async function printA4() {
  if(!batch||printing) return;
  printing=true;toggleButtons(true);
  try {
    const sheets=sheetSvgs(batch);
    pageUrls=sheets.map(asSvgUrl);
    const nodes=pageUrls.map((url,i)=>{const el=new Image();el.alt='Strana '+(i+1);el.src=url;return el;});
    printPages.replaceChildren(...nodes);
    await Promise.all(nodes.map(n=>n.decode()));
    window.print();
  } catch {
    clearPrint();
    error.hidden=false;error.textContent='Pregledač nije mogao da pripremi A4. Pokušajte ponovo ili sačuvajte SVG.';
  }
}
form.addEventListener('submit',e=>e.preventDefault());
form.addEventListener('input',()=>{updateMode();refresh();});
pick.addEventListener('change',renderLabel);
byId('demo').addEventListener('click',reset);
dlBtn.addEventListener('click',download);
printBtn.addEventListener('click',printA4);
window.addEventListener('afterprint',clearPrint);
reset();
