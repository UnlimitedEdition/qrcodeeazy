import QRCode from 'qrcode';

export const FORMATS = {
  compact: { w:58, h:34, qr:26, label:'58 × 34 mm' },
  standard: { w:85, h:40, qr:32, label:'85 × 40 mm' },
  large: { w:90, h:50, qr:40, label:'90 × 50 mm' },
};
export const DEMO = { brand:'Servis Primer', equipment:'Klima uređaj', mode:'web', target:'https://example.com/servis', prefix:'KL-', start:1, count:12, format:'standard', dpi:300, trackCode:true };
const XML = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'};
export const xml = (s) => String(s).replace(/[&<>"']/g, c => XML[c]);
const round = (n) => Number(n.toFixed(5));
const clean = (s,n) => String(s||'').trim().replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,n);
function integer(v, lo, hi, error) {
  if (!/^\d+$/.test(String(v))) throw new Error(error);
  const n=Number(v); if(!Number.isSafeInteger(n)||n<lo||n>hi) throw new Error(error);
  return n;
}
export function validate(input) {
  const brand=clean(input.brand,32), equipment=clean(input.equipment,28);
  const prefix=clean(input.prefix,12).toUpperCase();
  const format=Object.hasOwn(FORMATS,input.format)?input.format:null;
  const mode=['web','wa','tel'].includes(input.mode)?input.mode:null;
  if (!brand) throw new Error('Unesite naziv servisa ili radnje.');
  if (!/^[A-Z0-9_-]{0,12}$/.test(prefix)) throw new Error('Prefiks može da sadrži slova A–Z, brojeve, crticu i donju crtu.');
  if (!format||!mode) throw new Error('Izaberite format i akciju.');
  const count=integer(input.count,1,100,'Serija mora imati od 1 do 100 etiketa.');
  const start=integer(input.start,0,999999,'Početni broj mora biti od 0 do 999999.');
  if (start+count-1>999999) throw new Error('Poslednji broj u seriji mora biti do 999999.');
  const dpi=integer(input.dpi,150,600,'Izaberite gustinu od 150 do 600 dpi.');
  let target=String(input.target||'').trim();
  if(mode==='web') {
    try {
      if (target.length>350) throw new Error();
      const u=new URL(target);
      if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')) throw new Error();
      target=u.href;
    } catch { throw new Error('Unesite javnu HTTPS adresu bez korisničkog imena ili lozinke (do 350 znakova).'); }
  } else {
    target=target.replace(/[\s()\-]/g,'').replace(/^00/,'+');
    if (!/^\+[1-9]\d{7,14}$/.test(target)) throw new Error('Unesite telefon sa pozivnim brojem države, na primer +381 6…');
  }
  return {brand,equipment,prefix,format,mode,count,start,dpi,target,trackCode:Boolean(input.trackCode)};
}
export function payloadFor(data,id) {
  if(data.mode==='tel') return 'tel:'+data.target;
  if(data.mode==='wa') return 'https://wa.me/'+data.target.slice(1)+'?text='+encodeURIComponent('Zdravo, potreban mi je servis za uređaj '+id+'.');
  const url=new URL(data.target);
  if(data.trackCode) url.searchParams.set('uredjaj',id);
  return url.href;
}
export function buildBatch(input) {
  const data=validate(input), format=FORMATS[data.format], cache=new Map();
  const labels=Array.from({length:data.count},(_,i)=>{
    const id=data.prefix+String(data.start+i).padStart(4,'0');
    const payload=payloadFor(data,id);
    if (!cache.has(payload)) cache.set(payload,QRCode.create(payload,{errorCorrectionLevel:'M'}).modules);
    return {id,payload,matrix:cache.get(payload)};
  });
  const minModule=Math.min(...labels.map(l=>format.qr/(l.matrix.size+8)));
  return {data,format,labels,minModule,dots:minModule*data.dpi/25.4};
}
function qrPath(matrix) {
  let path='';
  for(let y=0;y<matrix.size;y++){
    let x=0;
    while(x<matrix.size){
      if(!matrix.get(y,x)){x++;continue;}
      const first=x; while(x<matrix.size&&matrix.get(y,x)) x++;
      path += 'M'+(first+4)+' '+(y+4)+'h'+(x-first)+'v1h-'+(x-first)+'z';
    }
  }
  return path;
}
const shorten=(v,max)=>String(v).length>max?String(v).slice(0,max-1)+'…':String(v);
function labelBody(batch,label,x=0,y=0) {
  const {data,format:f}=batch, total=label.matrix.size+8;
  const module=f.qr/total, qx=f.w-f.qr-1.8, qy=(f.h-f.qr)/2;
  const max=a=>Math.floor((qx-5)/(a*.63));
  const idFont=Math.min(2.7, (qx-5)/(label.id.length*.78));
  const action={web:'Otvori stranicu',tel:'Pozovi servis',wa:'Piši servisu'}[data.mode];
  const brand=shorten(data.brand,max(3.6)), desc=shorten(data.equipment||'Servisna etiketa',max(2.8));
  return `<g transform="translate(${x} ${y})"><rect x=".2" y=".2" width="${f.w-.4}" height="${f.h-.4}" rx="1.8" fill="#fff" stroke="#171717" stroke-width=".24"/><g fill="#111" font-family="Arial,DejaVu Sans,sans-serif"><text x="3" y="${f.h/2-5}" font-weight="700" font-size="3.6">${xml(brand)}</text><text x="3" y="${f.h/2-.6}" font-size="2.8">${xml(desc)}</text><text x="3" y="${f.h/2+5}" font-size="${round(idFont)}" font-weight="700">${xml(label.id)}</text><text x="3" y="${f.h/2+9}" font-size="2.45">${action}</text></g><g transform="translate(${round(qx)} ${round(qy)}) scale(${round(module)})" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path fill="#000" d="${qrPath(label.matrix)}"/></g></g>`;
}
function svg(w,h,inner){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}
export function labelSvg(batch,label=batch.labels[0]) {
  return svg(batch.format.w,batch.format.h,labelBody(batch,label));
}
export function sheetLayout(f) {
  const columns=Math.floor((190+4)/(f.w+4)), rows=Math.floor((277+4)/(f.h+4));
  return {columns,rows,capacity:columns*rows};
}
export function sheetSvgs(batch) {
  const {columns,capacity}=sheetLayout(batch.format);
  const span=columns*batch.format.w+(columns-1)*4;
  const left=(210-span)/2;
  const out=[];
  for(let i=0;i<batch.labels.length;i+=capacity) {
    const page=batch.labels.slice(i,i+capacity).map((l,idx)=>{
      const x=left+(idx%columns)*(batch.format.w+4), y=10+Math.floor(idx/columns)*(batch.format.h+4);
      return labelBody(batch,l,round(x),y);
    });
    out.push(svg(210,297,'<rect width="210" height="297" fill="#fff"/>'+page.join('')));
  }
  return out;
}
