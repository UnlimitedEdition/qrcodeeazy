# QRCodeEazy

QR etikete za servisere, montere i radionice. Na klimi, aparatu ili drugom uređaju ostaje etiketa koja vodi direktno do servisa. Serijska oznaka se automatski dodaje WhatsApp poruci ili, opciono, veb adresi.

## Šta radi

- Serije od 1 do 100 oznaka; tri stvarne veličine etikete (58 × 34, 85 × 40 i 90 × 50 mm).
- QR za telefonski poziv, WhatsApp ili HTTPS, sa četiri modula praznog ruba.
- Procena veličine modula i tačaka štampe za izabranu rezoluciju. Procena ne zamenjuje probni otisak.
- A4 štampa ili PDF iz dijaloga štampe; pojedinačni vektorski SVG.
- Lokalna obrada, bez naloga i serverskih evidencija. Statički kodovi i vidljive oznake uređaja, ne servisna baza ili praćenje skeniranja.
- Direktan upit Toške Programeru za brendirane etikete i pripremu serije po meri. Sam alat ne naplaćuje porudžbine.

## Pokretanje

```sh
npm ci
npm test
npm run build
npm start
```

Otvori `http://localhost:8080`. Produkcijski sadržaj je u `docs/`; statički hosting ne zahteva Node ni podatke za pristup. `npm run build` pravi i samostalni `release/QRCodeEazy.html` za lokalno otvaranje bez servera. U dijalogu za štampu izaberi A4, stvarnu veličinu (100%) i isključi podrazumevana zaglavlja i podnožja. Pre cele serije odštampaj i skeniraj jednu etiketu.

Kôd ne menja link koji je već odštampan. Koristi stabilnu adresu pod svojim domenom; ne stavljaj privatne brojeve ili identifikatore kupaca na javne etikete. Oznaka treba da identifikuje opremu, ne osobu.

## Provera i licence

Testovi rasterizuju stvarno generisane SVG etikete i čitaju kodove nezavisnim dekoderom. Proveravaju sve tri akcije, serijske oznake, mere, raspored A4 i nevažeće vrednosti. Komponente trećih strana i obaveštenja navedeni su u `docs/THIRD-PARTY-NOTICES.txt`.
