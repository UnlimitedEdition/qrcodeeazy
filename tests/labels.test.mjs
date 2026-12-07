import assert from 'node:assert/strict';
import test from 'node:test';
import {Resvg} from '@resvg/resvg-js';
import jsQR from 'jsqr';
import {buildBatch, DEMO, labelSvg, sheetSvgs, sheetLayout, FORMATS, validate, xml} from '../src/core.mjs';

function decode(svg) {
  const f=new Resvg(svg,{fitTo:{mode:'zoom',value:2.5},font:{loadSystemFonts:false}}).render();
  return jsQR(new Uint8ClampedArray(f.pixels),f.width,f.height,{inversionAttempts:'dontInvert'})?.data;
}

for (const [name, config, expect] of [
 ['HTTPS sa jedinstvenom oznakom',DEMO, (b)=>'https://example.com/servis?uredjaj=KL-0001'],
 ['WhatsApp sa unapred popunjenom porukom',{...DEMO,mode:'wa',target:'+381 61 111 2222'},()=> 'https://wa.me/381611112222?text='+encodeURIComponent('Zdravo, potreban mi je servis za uređaj KL-0001.')],
 ['Poziv sa međunarodnim telefonom',{...DEMO,mode:'tel',target:'00381 (61) 111-2222'},()=> 'tel:+381611112222'],
 ['HTTPS bez dodatog parametra',{...DEMO,target:'https://example.com/path?q=original',trackCode:false},()=> 'https://example.com/path?q=original'],
]) {
  test('Čita se iz rasterizovanog SVG-a: '+name,()=>{
    const b=buildBatch(config);
    assert.equal(decode(labelSvg(b)),expect(b));
    assert.equal(b.labels.at(-1).id,'KL-0012');
  });
}
test('Izvoz stvarnih mera i pravilan raspored za svaku veličinu',()=>{
  for (const format of Object.keys(FORMATS)) {
    const b=buildBatch({...DEMO,count:99,format});
    const {capacity}=sheetLayout(b.format);
    const sheets=sheetSvgs(b);
    assert.equal(sheets.length,Math.ceil(99/capacity));
    assert.equal(sheets.reduce((n,s)=>n+(s.match(/stroke-width="\.24"/g)||[]).length,0),99);
    assert.match(sheets[0],/width="210mm" height="297mm"/);
    assert.equal(decode(labelSvg(b,b.labels[98])),b.labels[98].payload);
  }
});
test('Meri fizičku veličinu modula sa četiri modula praznog ruba',()=>{
  const b=buildBatch({...DEMO,format:'compact',dpi:203});
  assert.equal(b.minModule,b.format.qr/(b.labels[0].matrix.size+8));
  assert.equal(b.dots,b.minModule*203/25.4);
});
test('Odbija nevažeće URL-ove i vrednosti, a tekst bezbedno štiti u XML-u',()=>{
  for (const bad of [
    {target:'javascript:alert(1)'},{target:'https://user:secret@example.com'},{target:'http://example.com'},
    {mode:'tel',target:'064 123'},{mode:'invalid'},{format:'constructor'},{prefix:'Č01'},
    {start:999999},{count:101},{count:0},{start:'1.4'},{brand:''},
  ]) assert.throws(()=>validate({...DEMO,...bad}));
  const s=labelSvg(buildBatch({...DEMO,brand:'A < B & C',equipment:'Uređaj'}));
  assert.ok(s.includes('A &lt; B &amp; C'));
  assert.equal(xml('<"\'&>'),'&lt;&quot;&apos;&amp;&gt;');
});
test('Fiksni URL se ne pretvara u praćenje, a svaka etiketa ima svoj vidljiv ID',()=>{
  const b=buildBatch({...DEMO,count:2,trackCode:false});
  assert.equal(b.labels[0].payload,b.labels[1].payload);
  assert.notEqual(b.labels[0].id,b.labels[1].id);
});
