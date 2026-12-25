'use strict';
/* Kinderanästhesie-Rechner – Werte nach Kitteltaschenkarte; Abweichungen nach Leitlinie/Fachinfo sind als „Leitlinie“ markiert.
   max = Höchstdosis pro Einzelgabe (Erwachsenendosis), wird automatisch begrenzt. */

/* ---------- Utilities ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const de = (x, d) => Number(x).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });
function fmt(x) {
  if (x == null || !isFinite(x)) return '–';
  if (x >= 10) return de(Math.round(x), 0);
  if (x >= 1) return de(Math.round(x * 10) / 10, 1);
  if (x >= 0.1) return de(Math.round(x * 100) / 100, 2);
  return de(Math.round(x * 1000) / 1000, 3);
}
function fmtMl(x) {
  if (x == null || !isFinite(x)) return '–';
  if (x >= 1) return de(Math.round(x * 10) / 10, 1);
  return de(Math.round(x * 100) / 100, 2);
}
const rng = (a, b, f = fmt) => (Math.abs(a - b) < 1e-9 ? f(a) : `${f(a)}–${f(b)}`);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : NaN; };

/* ---------- Alterstabelle (Karte) ---------- */
// m = Alter in Monaten der Zeile
const TABLE = [
  { key: 'FG', label: 'FG', m: null, kg: '1,0–3,0', hf: '130–180', rr: '> 50', af: '40–60', ohne: '2,5–3,0', mit: '–', oral: '6 + kg KG', nasal: '8–10', lma: '(# 1*)', beat: '40–60' },
  { key: 'NG', label: 'NG', m: 0, kg: 3.5, hf: '120–170', rr: '60–80', af: '40–60', ohne: '3,0–3,5', mit: '–', oral: '9–10', nasal: '11–12', lma: '(# 1*)', beat: '30–40' },
  { key: '2m', label: '2 m', m: 2, kg: 4.5, hf: '120–170', rr: '60–80', af: '25–40', ohne: '3,0–3,5', mit: '3,0', oral: '10–11', nasal: '12–13', lma: '(# 1*)', beat: '30–40' },
  { key: '6m', label: '6 m', m: 6, kg: 7, hf: '100–150', rr: '70–110', af: '25–40', ohne: '3,5–4,0', mit: '3,5', oral: '11', nasal: '13', lma: '# 1½–2', beat: '25–30' },
  { key: '12m', label: '12 m', m: 12, kg: 10, hf: '100–150', rr: '70–110', af: '25–40', ohne: '4,0', mit: '3,5–4,0', oral: '12', nasal: '14', lma: '# 1½–2', beat: '25–30' },
  { key: '18m', label: '18 m', m: 18, kg: 12, hf: '100–150', rr: 'f', af: '25–40', ohne: '4,0–4,5', mit: '3,5–4,0', oral: '13', nasal: '15', lma: '# 2–2½', beat: '20–25' },
  { key: '2a', label: '2 a', m: 24, kg: 14, hf: '80–130', rr: 'f', af: '20–30', ohne: '4,0–4,5', mit: '4,0', oral: '13', nasal: '15', lma: '# 2–2½', beat: '20–25' },
  { key: '4a', label: '4 a', m: 48, kg: 17, hf: '80–130', rr: 'f', af: '20–30', ohne: '5,0', mit: '4,5', oral: '14', nasal: '17', lma: '# 2–2½', beat: '18–22' },
  { key: '6a', label: '6 a', m: 72, kg: 21, hf: '70–110', rr: 'f', af: '20–25', ohne: '5,5', mit: '5,0', oral: '15', nasal: '18', lma: '# 2½–3', beat: '18–22' },
  { key: '8a', label: '8 a', m: 96, kg: 25, hf: '70–110', rr: 'f', af: '20–25', ohne: '6,0', mit: '5,5', oral: '16', nasal: '20', lma: '# 2½–3', beat: '16–20' },
  { key: '10a', label: '10 a', m: 120, kg: 31, hf: '70–110', rr: 'f', af: '20–25', ohne: '6,5', mit: '6,0', oral: '18', nasal: '22', lma: '# 3–4', beat: '16–20' },
  { key: '12a', label: '12 a', m: 144, kg: 40, hf: '60–100', rr: 'f', af: '12–20', ohne: '7,0', mit: '6,5', oral: '20', nasal: '24', lma: '# 3–4', beat: '16–20' },
];
const rrText = (row, m) => row.rr !== 'f' ? row.rr : (m != null ? `> ${Math.round(90 + 2 * Math.floor(m / 12))}` : '> 90 + (Alter × 2)');

function rowFor(m, fg) {
  if (fg) return TABLE[0];
  if (m == null) return null;
  const rows = TABLE.slice(1);
  let best = rows[0];
  for (const r of rows) if (Math.abs(r.m - m) < Math.abs(best.m - m) || (Math.abs(r.m - m) === Math.abs(best.m - m) && r.m < best.m)) best = r;
  return best;
}
function estimateWeight(m) {
  if (m == null || m > 144) return null;
  const pts = TABLE.slice(1);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (m >= a.m && m <= b.m) return a.kg + (b.kg - a.kg) * (m - a.m) / (b.m - a.m);
  }
  return null;
}

/* ---------- Patient state (bewusst NICHT gespeichert) ---------- */
const state = { ageMonths: null, weight: null, weightEst: false, fg: false, tab: 'einleitung', cat: 'alle', q: '', indQ: '', be: '', kof: '' };

function readInputs() {
  const y = $('#ageY').value, mo = $('#ageM').value, w = $('#weight').value;
  const yy = y === '' ? null : Math.max(0, Math.min(18, parseInt(y, 10)));
  const mm = mo === '' ? null : Math.max(0, Math.min(11, parseInt(mo, 10)));
  state.ageMonths = (yy == null && mm == null) ? null : (yy || 0) * 12 + (mm || 0);
  if (state.ageMonths != null && state.ageMonths > 3) state.fg = false;
  const wv = num(w);
  if (isFinite(wv) && wv >= 0.4 && wv <= 150) { state.weight = wv; state.weightEst = false; }
  else if (!state.fg) { const e = estimateWeight(state.ageMonths); state.weight = e; state.weightEst = e != null; }
  else { state.weight = null; state.weightEst = false; }
}
function ageText(m) {
  if (m == null) return null;
  const y = Math.floor(m / 12), r = m % 12;
  if (y === 0) return r === 0 ? 'Neugeborenes' : `${r} Monat${r === 1 ? '' : 'e'}`;
  return r ? `${y} J ${r} Mon` : `${y} Jahr${y === 1 ? '' : 'e'}`;
}
function renderStatus() {
  const s = $('#status'), a = ageText(state.ageMonths), parts = [];
  if (state.fg) parts.push('<strong>Frühgeborenes</strong>');
  else if (a) parts.push(esc(a));
  if (state.weight == null) {
    if (state.ageMonths != null && state.ageMonths > 144) parts.push('Kein Tabellengewicht über 12 J – bitte Gewicht eingeben');
    else if (state.fg) parts.push('Bitte Gewicht eingeben');
    s.innerHTML = parts.length ? parts.join(' · ') : 'Alter und/oder Gewicht eingeben.';
    return;
  }
  // Eingegebene Werte stehen schon in den Feldern: hier nur Schätzung und Hinweise
  if (state.weightEst) parts.push(`<span class="est">≈ ${de(state.weight, 1)} kg (typisches KG lt. Tabelle)</span>`);
  else if (!state.fg) parts.length = 0;
  if (state.weight >= 40) parts.push('Erwachsenendosen als Obergrenze beachten');
  s.innerHTML = parts.join(' · ');
}

/* ---------- Konzentrationen (nur bis zum Schließen der App) ---------- */
const concOverrides = {};
const concOf = d => concOverrides[d.id] ?? d.conc;

/* ---------- Medikamente lt. Karte ----------
   lo/hi pro kg · unit · max · min · abs:[lo,hi] (fixe Dosis) · conc/cu (für ml) · minM (Mindestalter in Monaten)
   label: Dosistext wie auf der Karte · kgText: Dosis pro kg, auf die sich das Ergebnis bezieht (falls label mehrere Gaben nennt) · extra(ctx): Zusatzzeile
   warn: kurzer, immer sichtbarer Sicherheitshinweis · gl/card: Quelle, eingeklappt hinter dem i-Knopf
   note/extra liegen eingeklappt hinter dem i-Knopf, außer mit show: true (Notfall, LA-Volumina)
   perf: Dosisrate für den Perfusor (Text) · pump: Eintrag in PUMPS (Konzentration) · rates: Laufraten-Vorschläge, Zahl oder [Zahl, Hinweis] · perfAmt(ctx): ausgerechnete Rate, wenn keine Konzentration hinterlegt ist
*/
// Etikettgruppen nach DIVI-Standard / ISO 26825 (Farben in style.css, .lab-*)
const C = {
  ind: 'ind', benzo: 'benzo', opi: 'opi', rel: 'rel', succi: 'succi', adr: 'adr', dilat: 'dilat', la: 'la', anti: 'anti', pon: 'pon', oth: 'oth',
  benzoAnt: 'benzo-ant', opiAnt: 'opi-ant', relAnt: 'rel-ant', rhythm: 'rhythm', elec: 'elec', broncho: 'broncho', horm: 'horm'
};
const labHTML = (name, iso = C.oth) => `<span class="lab lab-${iso}">${esc(name)}</span>`;
const CATS = [
  ['alle', 'Alle'], ['praemed', 'Prämedikation'], ['sed', 'Sedativa / Antikonvulsiva'], ['hyp', 'Hypnotika'], ['opioid', 'Opioide'],
  ['relax', 'Muskelrelaxanzien'], ['antag', 'Antagonisten'], ['analg', 'Nicht-Opioidanalgetika'], ['sonst', 'Sonstige'], ['ab', 'Antibiotika'],
  ['notfall', 'Notfall'], ['vaso', 'Inotrope / Vasoaktiva'], ['la', 'Lokalanästhetika']
];
const W = (lo, hi, unit) => ({ lo, hi, unit });

const DRUGS = [
  // Prämedikation
  { id: 'mida_po', cat: 'praemed', iso: C.benzo, name: 'Midazolam', route: 'p.o./rekt.', ...W(0.5, 0.5, 'mg'), max: 15, label: '0,5 mg/kg (max. 15 mg)' },
  { id: 'clon_po', cat: 'praemed', iso: C.dilat, name: 'Clonidin', route: 'p.o.', ...W(4, 4, 'µg'), max: 150, label: '4 µg/kg (max. 150 µg)', gl: 'Orale Prämedikation 4 µg/kg, max. 150 µg (off-label).', glHead: 'Kinderformularium' },
  { id: 'dexmed_nas', warn: 'Off-Label', cat: 'praemed', iso: C.ind, name: 'Dexmedetomidin', alias: 'Dexdor', route: 'intranasal', ...W(1, 2, 'µg'), minM: 6, max: 200, conc: 100, cu: 'µg/ml', label: '1–2 µg/kg (≥ 6 m)',
    extra: c => `Proz. Sedierung 2–3 µg/kg: ${rng(Math.min(2 * c.weight, 200), Math.min(3 * c.weight, 200))} µg (= ${rng(Math.min(2 * c.weight, 200) / concOf(drugById('dexmed_nas')), Math.min(3 * c.weight, 200) / concOf(drugById('dexmed_nas')), fmtMl)} ml, max. 200 µg)`,
    note: 'unverdünnt per MAD, 30–45 min vorher',
    gl: 'Off-Label (< 18 J, Fachinfo Dexdor). Kinderformularium & AWMF S2e pädED (2026): Prämedikation 1–2 µg/kg (2 µg/kg beste pädED-Prophylaxe), prozedurale Sedierung 2–3 µg/kg, max. Gesamtdosis 200 µg.' },
  { id: 'clon_nas', warn: 'Off-Label, Dosis nur aus Studien', cat: 'praemed', iso: C.dilat, name: 'Clonidin', route: 'intranasal', ...W(4, 4, 'µg'), max: 150, conc: 150, cu: 'µg/ml', label: '4 µg/kg (max. 150 µg)',
    note: 'unverdünnt per MAD, mind. 45 min vorher',
    glHead: 'Studien', gl: 'Off-Label, nicht auf der Karte. Weder Kinderformularium noch AWMF S2e pädED (2026) nennen eine nasale Dosis; 4 µg/kg aus RCTs (Almenrader 2007, Mitra 2014, Keskes 2023), Höchstdosis von oral übernommen (Kinderformularium). Wirkbeginn langsam, Resorption als Tropfen unzuverlässig (Almenrader 2009).' },
  { id: 'lora_buc', cat: 'praemed', iso: C.benzo, name: 'Lorazepam', route: 'bukkal', ...W(0.1, 0.1, 'mg'), max: 2.5, label: '0,1 mg/kg (max. 2,5 mg)' },

  // (Analgo-)Sedativa / Antikonvulsiva
  { id: 'mida_nas', cat: 'sed', iso: C.benzo, name: 'Midazolam', route: 'nasal', ...W(0.2, 0.5, 'mg'), max: 10, conc: 5, cu: 'mg/ml', label: '(0,2–)0,5 mg/kg (max. 10 mg)', src: [['Kinderformularium', '0,2–0,5 mg/kg, max. 10 mg', true], ['Bisher', 'max. 15 mg']] },
  { id: 'mida_iv', warn: 'Besondere Vorsicht < 6 Monate', cat: 'sed', iso: C.benzo, name: 'Midazolam', route: 'i.v.', conc: 1, cu: 'mg/ml', card: '(0,2–)0,5 mg/kg i.v./nasal',
    dyn: c => c.ageMonths != null && c.ageMonths >= 72 ? { ...W(0.025, 0.05, 'mg'), max: 10, label: '0,025–0,05 mg/kg (6–12 a, gesamt < 10 mg)' } : { ...W(0.05, 0.1, 'mg'), max: 6, label: '0,05–0,1 mg/kg (6 m–5 a, gesamt < 6 mg)' },
    gl: 'Fachinfo Midazolam: Sedierung i.v. titrieren, 6 m–5 a 0,05–0,1 mg/kg, 6–12 a 0,025–0,05 mg/kg. Unter 6 Monaten nur mit besonderer Vorsicht. Die Kartendosis gilt für nasal.' },
  { id: 'esket_n', cat: 'sed', iso: C.ind, name: 'Esketamin', alias: 'Ketanest', route: 'nasal', ...W(0.5, 2, 'mg'), minM: 4, conc: 25, cu: 'mg/ml', label: '0,5–2 mg/kg (≥ 4 m)', src: [['Kinderformularium', '0,5–2 mg/kg ab 4 Monaten; niedrig zur Analgesie, hoch zur Sedierung', true], ['Taschenkarte', '(2–)4 mg/kg']] },
  { id: 'esket_analg', warn: 'Besondere Vorsicht < 3 Monate', cat: 'sed', iso: C.ind, name: 'Esketamin (Analgesie / Sedierung)', alias: 'Ketanest', route: 'i.v.', ...W(0.125, 0.5, 'mg'), conc: 5, cu: 'mg/ml', label: '0,125–0,5 mg/kg',
    perf: '0,125–0,5 mg/kg/h (Analgesie, beatmet bis 1,5 mg/kg/h)', pump: 'p_esket', rates: [0.125, 0.5, [1.5, 'nur beatmet']],
    gl: 'Kinderformularium & Fachinfo: 0,125–0,25 mg/kg zur Analgesie, bis 0,5 mg/kg zur prozeduralen Sedierung, langsam i.v. Unter 3 Monaten besondere Vorsicht.' },
  { id: 'dexmed_iv', warn: 'Off-Label · nur verdünnt · Cave Bradykardie/Hypotonie', cat: 'sed', iso: C.ind, name: 'Dexmedetomidin', alias: 'Dexdor', route: 'i.v.', conc: 4, cu: 'µg/ml',
    dyn: c => c.fg
      ? { ...W(0.2, 0.3, 'µg'), label: 'FG: 0,2–0,3 µg/kg über 10 min', perf: '0,2–0,3 µg/kg/h (max. 1)', pump: 'p_dexmed', rates: [0.2, 0.3], perfNote: 'Perfusor max. 1 µg/kg/h' }
      : (c.ageMonths === 0
        ? { ...W(0.3, 0.5, 'µg'), label: 'NG: 0,3–0,5 µg/kg über 10 min', perf: '0,3–0,5 µg/kg/h (max. 1,4)', pump: 'p_dexmed', rates: [0.3, 0.5], perfNote: 'Perfusor max. 1,4 µg/kg/h' }
        : { ...W(0.5, 1.0, 'µg'), label: '0,5–1 µg/kg über 10 min', perf: '0,5–1,4 µg/kg/h', pump: 'p_dexmed', rates: [0.5, 1, 1.4], extra: x => `Proz. Sedierung Bolus bis 2 µg/kg: ${fmt(2 * x.weight)} µg` }),
    note: '200 µg ad 50 ml NaCl 0,9 %',
    gl: 'Off-Label (< 18 J, Fachinfo Dexdor). AWMF S2e pädED (2026) & Kinderformularium: pädED-Prophylaxe 0,5–1 µg/kg über 10 min vor Narkoseende (oder Infusion ~0,5–0,74 µg/kg/h); Therapie 0,5 µg/kg. Cave Bradykardie/Hypotonie.' },
  { id: 'clon_iv', cat: 'sed', iso: C.dilat, name: 'Clonidin', route: 'i.v.', ...W(1, 2, 'µg'), conc: 15, cu: 'µg/ml', label: '1–2 µg/kg', note: '150 µg ad 10 ml, langsam', gl: 'Nicht auf der Karte, nach AWMF S2e pädED (2026).' },
  { id: 'metho_r', cat: 'sed', iso: C.ind, name: 'Methohexital', route: 'rektal', ...W(30, 30, 'mg'), label: '30 mg/kg' },
  { id: 'lora_iv', cat: 'sed', iso: C.benzo, name: 'Lorazepam', route: 'i.v.', ...W(0.05, 0.1, 'mg'), max: 4, conc: 2, cu: 'mg/ml', label: '0,05–0,1 mg/kg (max. 4 mg)' },
  { id: 'clonaz', cat: 'sed', iso: C.benzo, name: 'Clonazepam', route: 'i.v.', ...W(0.05, 0.05, 'mg'), label0: '0,05 mg/kg (max. 0,5 mg, ab 12 a 1 mg)', dyn: c => c.ageMonths >= 144 ? { max: 1, label: '0,05 mg/kg (max. 1 mg, wiederholbar)' } : { max: 0.5, label: '0,05 mg/kg (max. 0,5 mg, wiederholbar)' }, src: [['Kinderformularium / Fachinfo', '0,5 mg pro Gabe, Jugendliche 1 mg, wiederholbar (als Höchstdosis)', true], ['Taschenkarte', '0,05 mg/kg (bei kleinen Kindern vorsichtiger)', true], ['Bisher', 'max. 2 mg']] },
  { id: 'diaz', cat: 'sed', iso: C.benzo, name: 'Diazepam', route: 'i.v.', ...W(0.2, 0.5, 'mg'), max: 10, conc: 5, cu: 'mg/ml', label: '0,2–0,5 mg/kg (max. 10 mg)' },
  { id: 'chloral', cat: 'sed', iso: C.oth, name: 'Chloralhydrat', route: 'rekt./p.o.', ...W(30, 50, 'mg'), max: 1000, label: '30–50 mg/kg (max. 1 g)' },
  { id: 'prometh', cat: 'sed', iso: C.oth, name: 'Promethazin', route: 'p.o./i.v.', ...W(0.5, 0.5, 'mg'), max: 25, minM: 72, warn: 'Unter 6 Jahren kontraindiziert', label: '0,5 mg/kg 1× tgl. (max. 25 mg)', src: [['Kinderformularium / Fachinfo', 'ab 6 a, i.v. 12,5–25 mg/Tag, max. 0,5 mg/kg/Tag', true], ['Taschenkarte', '0,5–1,5 mg/kg']] },
  { id: 'levomep', cat: 'sed', iso: C.oth, name: 'Levomepromazin', route: 'p.o./i.v.', ...W(0.5, 1.0, 'mg'), label: '0,5–1,0 mg/kg' },

  // Hypnotika
  { id: 'thio', cat: 'hyp', iso: C.ind, name: 'Thiopental', route: 'i.v.', conc: 25, cu: 'mg/ml', dyn: c => isNeo(c) ? { ...W(3, 4, 'mg'), label: '3–4 mg/kg (NG)' } : under(c, 24) ? { ...W(5, 8, 'mg'), label: '5–8 mg/kg (1 m–2 a)' } : { ...W(3, 7, 'mg'), label: '3–7 mg/kg' },
    src: [['Kinderformularium', 'NG 3–4 · 1 m–2 a 5–8 · ab 2 a 2–8 mg/kg', true], ['Taschenkarte', '3–7 mg/kg (ab 2 Jahren verwendet)', true]] },
  { id: 'metho_iv', cat: 'hyp', iso: C.ind, name: 'Methohexital', route: 'i.v.', ...W(1, 3, 'mg'), conc: 10, cu: 'mg/ml', label: '1–3 mg/kg' },
  { id: 'propofol', cat: 'hyp', iso: C.ind, name: 'Propofol', route: 'i.v.', conc: 10, cu: 'mg/ml', dyn: c => c.fg ? { ...W(0.5, 2, 'mg'), label: '0,5–2 mg/kg (FG, erste 10 Tage max. 1)' } : isNeo(c) ? { ...W(1, 3, 'mg'), label: '1–3 mg/kg (NG)' } : { ...W(2.5, 4, 'mg'), label: '2,5–4 mg/kg' },
    perf: '4–8–10 mg/kg/h (10 mg/ml)', pump: 'p_prop', rates: [4, 6, [8, 'Standard'], 10],
    src: [['Kinderformularium', 'Bolus 2,5–4 mg/kg, unter 3 Jahren ggf. mehr · NG 1–3 · FG 0,5–2', true], ['Taschenkarte', 'Bolus 3–6 mg/kg · Perfusor 4–8–10 mg/kg/h (verwendet)'], ['Kinderformularium', 'Perfusor Narkose 9–15 mg/kg/h, Sedierung 1,5–9 mg/kg/h']] },
  { id: 'etomidat', cat: 'hyp', iso: C.ind, name: 'Etomidat', route: 'i.v.', conc: 2, cu: 'mg/ml', dyn: c => isNeo(c) || under(c, 6) ? { ...W(0.2, 0.4, 'mg'), label: '0,2–0,4 mg/kg (< 6 m off-label)' } : { ...W(0.3, 0.4, 'mg'), label: '0,3–0,4 mg/kg' },
    src: [['Kinderformularium', '0,3–0,4 mg/kg, unter 6 Monaten 0,2–0,4', true], ['Taschenkarte', '0,2–0,3 mg/kg']] },
  { id: 'esket_iv', warn: 'Besondere Vorsicht < 3 Monate', cat: 'hyp', iso: C.ind, name: 'Esketamin', alias: 'Ketanest', route: 'i.v.', ...W(0.5, 1, 'mg'), conc: 5, cu: 'mg/ml', label: '0,5–1 mg/kg', card: '1–2 mg/kg',
    extra: c => `Nachinjektion 0,25–0,5 mg/kg alle 10–15 min: ${rng(0.25 * c.weight, 0.5 * c.weight)} mg`, perf: '0,5–3 mg/kg/h', pump: 'p_esket', rates: [0.5, 1, 3],
    gl: 'Fachinfo Ketanest S & Kinderformularium: Einleitung 0,5–1 mg/kg langsam i.v. (über 60 s), Aufrechterhaltung halbe Dosis oder Perfusor 0,5–3 mg/kg/h. Unter 3 Monaten besondere Vorsicht.' },
  { id: 'esket_im', cat: 'hyp', iso: C.ind, name: 'Esketamin', alias: 'Ketanest', route: 'i.m.', ...W(2, 4, 'mg'), conc: 25, cu: 'mg/ml', label: '2–4 mg/kg' },

  // Opioide
  { id: 'fenta', cat: 'opioid', iso: C.opi, name: 'Fentanyl', route: 'i.v.', ...W(1, 5, 'µg'), max: 200, conc: 50, cu: 'µg/ml', label: '1–5 µg/kg (max. 200 µg)', extra: c => `„Kardiodosis“ (Taschenkarte) 10–50 µg/kg: ${rng(10 * c.weight, 50 * c.weight)} µg`, src: [['Kinderformularium', 'Einleitung 0,5–5 µg/kg, max. 200 µg, meist reichen 1–2', true], ['Fachinfo', 'hohe Dosis 20–50 µg/kg nur ab 12 Jahren'], ['Taschenkarte', '1–5 µg/kg, „Kardiodosis“ 10–50 µg/kg']] },
  { id: 'fenta_in', cat: 'opioid', iso: C.opi, name: 'Fentanyl', route: 'intranasal', ...W(2, 2, 'µg'), max: 100, conc: 50, cu: 'µg/ml', label: '2 µg/kg (max. 100 µg)' },
  { id: 'sufen', cat: 'opioid', iso: C.opi, name: 'Sufentanil', route: 'i.v.', ...W(0.1, 1.0, 'µg'), conc: 5, cu: 'µg/ml', label: '0,1–1,0 µg/kg', perf: '0,1–1,0 µg/kg/h', pump: 'p_sufen', rates: [0.1, 0.5, 1] },
  { id: 'alfen', cat: 'opioid', iso: C.opi, name: 'Alfentanil', route: 'i.v.', ...W(10, 20, 'µg'), conc: 500, cu: 'µg/ml', label: '10–20 µg/kg', perf: '30–120 µg/kg/h', pump: 'p_alfen', rates: [30, 60, 120], src: [['Kinderformularium', 'Bolus 10–20 µg/kg, Perfusor 0,5–2 µg/kg/min (= 30–120 µg/kg/h)', true], ['Taschenkarte', 'Bolus 5–50 µg/kg, Perfusor 10–100 µg/kg/h']] },
  { id: 'remi', cat: 'opioid', iso: C.opi, name: 'Remifentanil', route: 'i.v.', ...W(0.5, 1, 'µg'), conc: 20, cu: 'µg/ml', label: '0,5–1 µg/kg über mind. 30 s', perf: '0,1–1,0 µg/kg/min', pump: 'p_remi', rates: [0.1, 0.2, 0.5, 1], src: [['Kinderformularium', 'Bolus 1 µg/kg, NG 0,5–1 · Perfusor 0,05–1,3 µg/kg/min', true], ['Taschenkarte', 'Bolus 0,5–2 µg/kg · Perfusor 0,1–1 µg/kg/min']] },
  { id: 'piri', cat: 'opioid', iso: C.opi, name: 'Piritramid', route: 'i.v.', ...W(50, 100, 'µg'), conc: 1000, cu: 'µg/ml', label: '50–100 µg/kg Boli (titrieren)', extra: c => `PCA (≥ 5 a): Bolus 15–20 µg/kg = ${rng(15 * c.weight, 20 * c.weight)} µg · Sperrzeit 10 min · 4-h-Max. 0,4 mg/kg = ${fmt(0.4 * c.weight)} mg`, src: [['Kinderformularium', 'PCA ab 5 Jahren: Bolus 15–20 µg/kg, Sperrzeit 10 min', true], ['Taschenkarte', 'PCA: Bolus 30 µg/kg, Sperrzeit 10–15 min']] },
  { id: 'morph', cat: 'opioid', iso: C.opi, name: 'Morphin', route: 'i.v.', ...W(25, 50, 'µg'), conc: 1000, cu: 'µg/ml', label: '25–50 (–100) µg/kg', extra: c => `Bis 100 µg/kg: ${fmt(100 * c.weight)} µg` },
  { id: 'nalbu', cat: 'opioid', iso: C.opi, name: 'Nalbuphin', route: 'i.v.', ...W(0.1, 0.2, 'mg'), max: 20, conc: 10, cu: 'mg/ml', label: '0,1–0,2 mg/kg (max. 20 mg)', extra: c => `Intranasal 0,4 mg/kg: ${fmt(Math.min(0.4 * c.weight, 20))} mg (max. 20 mg)`, perf: '1 mg/kg/24 h', perfAmt: c => `${fmt(c.weight)} mg/24 h`, warn: 'Unter 18 Monaten nicht zugelassen' },
  { id: 'trama', warn: 'Cave eingeschränkte Atemfunktion, Z. n. TE/AT', cat: 'opioid', iso: C.opi, name: 'Tramadol', route: 'i.v.', ...W(1, 1, 'mg'), max: 100, conc: 50, cu: 'mg/ml', label: '1 mg/kg (max. 100 mg)', gl: 'EMA-Warnhinweis: Vorsicht bei Kindern mit eingeschränkter Atemfunktion und nach Tonsillektomie/Adenotomie (ultraschnelle CYP2D6-Metabolisierer). In den USA unter 12 Jahren kontraindiziert.', perf: '5 mg/kg/24 h (max. 400 mg/24 h)', perfAmt: c => `${fmt(Math.min(5 * c.weight, 400))} mg/24 h` },

  // Muskelrelaxanzien (Intubationsdosis)
  { id: 'miva', cat: 'relax', iso: C.rel, name: 'Mivacurium', route: 'i.v.', conc: 2, cu: 'mg/ml', dyn: c => isNeo(c) || under(c, 7) ? { ...W(0.15, 0.15, 'mg'), label: '0,15 mg/kg (2–6 m)' } : { ...W(0.2, 0.2, 'mg'), label: '0,2 mg/kg' }, minM: 2,
    src: [['Kinderformularium', '2–6 Monate 0,15 · ab 7 Monaten 0,2 mg/kg', true], ['Taschenkarte', '0,2 mg/kg für alle']] },
  { id: 'roc', cat: 'relax', iso: C.rel, name: 'Rocuronium', route: 'i.v.', ...W(0.6, 0.6, 'mg'), conc: 10, cu: 'mg/ml', label: '(0,3–) 0,6 (–0,9) mg/kg', extra: c => `Spanne 0,3–0,9 mg/kg: ${rng(0.3 * c.weight, 0.9 * c.weight)} mg` },
  { id: 'cis', cat: 'relax', iso: C.rel, name: 'Cisatracurium', route: 'i.v.', ...W(0.15, 0.15, 'mg'), conc: 2, cu: 'mg/ml', label: '0,15 mg/kg' },
  { id: 'vecu', warn: 'Unter 5 Monaten mit Testdosis beginnen', cat: 'relax', iso: C.rel, name: 'Vecuronium', route: 'i.v.', conc: 1, cu: 'mg/ml', dyn: c => isNeo(c) || under(c, 5) ? { ...W(0.01, 0.02, 'mg'), label: '0,01–0,02 mg/kg Testdosis, dann nach TOF bis max. 0,1 mg/kg' } : { ...W(0.1, 0.1, 'mg'), label: '0,1 mg/kg' },
    src: [['Kinderformularium / Fachinfo', 'unter 5 Monaten Testdosis 0,01–0,02 mg/kg, dann bis 0,1 · sonst 0,08–0,1', true], ['Taschenkarte', '0,1 mg/kg für alle']] },
  { id: 'pancu', cat: 'relax', iso: C.rel, name: 'Pancuronium', route: 'i.v.', ...W(0.1, 0.1, 'mg'), conc: 2, cu: 'mg/ml', label: '0,1 mg/kg' },
  { id: 'succi', cat: 'relax', iso: C.succi, name: 'Succinylcholin', route: 'i.v.', conc: 20, cu: 'mg/ml', dyn: c => isNeo(c) || under(c, 12) ? { ...W(2, 2, 'mg'), label: '2 mg/kg (< 1 a)' } : c.ageMonths >= 144 ? { ...W(1, 1, 'mg'), label: '1 mg/kg (≥ 12 a)' } : { ...W(1, 2, 'mg'), label: '1–2 mg/kg' },
    src: [['Kinderformularium', 'unter 1 a 2 · 1–12 a 1–2 · ab 12 a 1 mg/kg', true], ['Taschenkarte', '1–2 mg/kg für alle']] },

  // Antagonisten
  { id: 'neo', cat: 'antag', iso: C.relAnt, name: 'Neostigmin', route: 'i.v.', ...W(30, 30, 'µg'), max: 2000, conc: 500, cu: 'µg/ml', label: '30 µg/kg (max. 2 mg)', warn: 'Plus Atropin!', src: [['Kinderformularium', '30 µg/kg, max. 2 mg', true], ['Fachinfo', 'unter 20 kg 50 µg/kg, ab 20 kg 0,5–2 mg'], ['Taschenkarte', '40 µg/kg, bisher max. 2,5 mg']] },
  { id: 'nalox', cat: 'antag', iso: C.opiAnt, name: 'Naloxon', route: 'i.v.', ...W(1.5, 3, 'µg'), max: 200, conc: 40, cu: 'µg/ml', label: '1,5–3 µg/kg titrieren, alle 2–3 min', show: true, note: '0,4 mg ad 10 ml', extra: c => `Überdosierung 10 µg/kg: ${fmt(Math.min(10 * c.weight, 400))} µg (max. 0,4 mg)`, src: [['Kinderformularium', 'Opioidüberhang 1,5–3 µg/kg · Überdosierung 10 µg/kg, max. 0,4 mg', true], ['Taschenkarte', '5 µg/kg titrierend, max. 0,2 mg']] },
  { id: 'fluma', cat: 'antag', iso: C.benzoAnt, name: 'Flumazenil', route: 'i.v.', ...W(10, 10, 'µg'), max: 200, conc: 100, cu: 'µg/ml', label: '10 µg/kg (titrierend, max. 0,2 mg)' },

  // Nicht-Opioidanalgetika
  { id: 'metam', warn: 'Nicht < 3 Monaten bzw. < 5 kg · i.v. sehr langsam', cat: 'analg', iso: C.oth, name: 'Novaminsulfon (Metamizol)', route: 'i.v./p.o.', ...W(15, 15, 'mg'), max: 1000, conc: 500, cu: 'mg/ml', minM: 3, label: '15 mg/kg 6-stdl. (max. 1 g)', gl: 'Fachinfo: Injektion nicht bei Säuglingen < 3 Monaten bzw. < 5 kg; i.v. sehr langsam (≤ 1 ml/min). Einzeldosis 8–16 mg/kg.' },
  { id: 'ibu', cat: 'analg', iso: C.oth, name: 'Ibuprofen', route: 'rekt./p.o.', ...W(10, 10, 'mg'), max: 400, minM: 3, label: '10 mg/kg 8-stdl. (≥ 3 m, max. 400 mg)' },
  { id: 'para_r', warn: 'Off-Label · > 60 mg/kg/Tag max. 2–3 Tage', cat: 'analg', iso: C.oth, name: 'Paracetamol', route: 'rektal', max: 1000, minKg: 3, label0: 'initial 40 mg/kg, NG 30 (≥ 3 kg, max. 1 g)',
    dyn: c => isNeo(c)
      ? { ...W(30, 30, 'mg'), label: 'initial 30 mg/kg (NG, ≥ 3 kg)', extra: x => `Dann 20 mg/kg 8-stdl. = ${fmt(20 * x.weight)} mg · max. 60 mg/kg/24 h = ${fmt(60 * x.weight)} mg` }
      : { ...W(40, 40, 'mg'), label: 'initial 40 mg/kg (max. 1 g)', extra: x => `Dann 15 mg/kg 6-stdl. = ${fmt(Math.min(15 * x.weight, 1000))} mg · max. 60–90 mg/kg/24 h = ${rng(Math.min(60 * x.weight, 4000), Math.min(90 * x.weight, 4000))} mg (max. 4 g/24 h)` },
    gl: 'Kinderformularium: perioperativ off-label, Tagesdosis > 60 mg/kg nur für max. 2–3 Tage; Einzeldosis max. 1 g. Neugeborene initial 30 mg/kg, dann 60 mg/kg/Tag in 3 Dosen; Frühgeborene weniger.' },
  { id: 'perf', cat: 'analg', iso: C.oth, name: 'Perfalgan®', route: 'i.v.', label0: '≤ 10 kg: 7,5 · > 10 kg: 15 mg/kg', conc: 10, cu: 'mg/ml', dyn: c => c.weight <= 10 ? { ...W(7.5, 7.5, 'mg'), label: '≤ 10 kg: 7,5 mg/kg' } : { ...W(15, 15, 'mg'), max: 1000, label: '> 10 kg: 15 mg/kg 6-stdl. (max. 1 g)' } },
  { id: 'diclo', cat: 'analg', iso: C.oth, name: 'Diclofenac', route: 'rekt./p.o.', ...W(1, 1, 'mg'), max: 50, minM: 12, label: '1 mg/kg 8-stdl. (≥ 1 a, max. 50 mg)', src: [['Kinderformularium', '1–3 mg/kg/Tag in 2–4 Dosen', true], ['Taschenkarte', '1–1,5 mg/kg 8-stdl. (bis 4,5 mg/kg/Tag)']] },

  // Sonstige
  { id: 'adr_inh', cat: 'sonst', iso: C.adr, name: 'Adrenalin-Inhalation', route: 'inhal.', abs: [4, 8], unit: 'mg', conc: 4, cu: 'mg/ml', label: '4–8 mg (= 1–2 ml InfectoKrupp)', warn: 'Unter 6 Monaten off-label', src: [['Kinderformularium', '4–8 mg ab 6 Monaten', true], ['Taschenkarte', '2–8 mg']] },
  { id: 'salbu', cat: 'sonst', iso: C.broncho, name: 'Salbutamol-Inhalation', route: 'inhal.', abs: [2.5, 5], unit: 'mg', label: '2,5–5 mg in 2–4 ml NaCl 0,9 %' },
  { id: 'theo', cat: 'sonst', iso: C.broncho, name: 'Theophyllin', route: 'i.v.', ...W(5, 6, 'mg'), minM: 6, label: '5–6 mg/kg über 20–60 min (≥ 6 m)', src: [['Kinderformularium', '5–10 mg/kg, meist reichen 6 · unter 6 Monaten kontraindiziert', true], ['Taschenkarte', '5 mg/kg']] },
  { id: 'glyco', cat: 'sonst', iso: C.anti, name: 'Glycopyrrolat', route: 'i.v.', conc: 200, cu: 'µg/ml', dyn: c => c.ageMonths >= 144 ? { ...W(4, 5, 'µg'), max: 400, label: '4–5 µg/kg (max. 0,4 mg)' } : { ...W(4, 8, 'µg'), max: 200, label: '4–8 µg/kg (max. 0,2 mg)' },
    show: true, extra: c => `Mit Neostigmin 10 µg/kg: ${fmt(Math.min(10 * c.weight, 500))} µg`,
    src: [['Kinderformularium', 'allein 4–8 µg/kg, max. 0,2 mg (ab 12 a 4–5, max. 0,4 mg) · mit Neostigmin 10 µg/kg', true], ['Taschenkarte', '10 µg/kg, max. 0,5 mg']] },
  { id: 'dexa_p', cat: 'sonst', iso: C.horm, name: 'Dexamethason (PONV)', route: 'i.v.', ...W(0.15, 0.15, 'mg'), max: 4, conc: 4, cu: 'mg/ml', label: '0,15 mg/kg (max. 4 mg)', src: [['4. Konsensus PONV', '0,15 mg/kg, max. 5 mg', true], ['Kinderformularium', '0,1 mg/kg, max. 4 mg (Höchstdosis verwendet)']] },
  { id: 'dexa_a', cat: 'sonst', iso: C.horm, name: 'Dexamethason (Stridor)', route: 'i.v.', conc: 4, cu: 'mg/ml', max: 20, dyn: c => isNeo(c) ? { ...W(0.25, 0.25, 'mg'), label: '0,25 mg/kg (NG)' } : { ...W(0.5, 0.5, 'mg'), label: '0,5 mg/kg (max. 20 mg)' },
    extra: c => `Pseudokrupp p.o. 0,15–0,6 mg/kg: ${rng(Math.min(0.15 * c.weight, 16), Math.min(0.6 * c.weight, 16))} mg (max. 16 mg)`,
    src: [['Kinderformularium', 'nach Extubation 0,5 mg/kg, ab 40 kg 20 mg, NG 0,25 mg/kg · keine Dosis für Anaphylaxie', true], ['Taschenkarte', '„Anaphylaxie etc.“ 0,5 mg/kg, keine Höchstdosis']] },
  { id: 'dhb', cat: 'sonst', iso: C.pon, name: 'DHB (PONV)', route: 'i.v.', ...W(10, 10, 'µg'), max: 1250, conc: 2500, cu: 'µg/ml', label: '10 µg/kg (max. 1,25 mg)' },
  { id: 'hydro', cat: 'sonst', iso: C.horm, name: 'Hydrocortison (Stressdosis)', route: 'i.v.', ...W(2, 2, 'mg'), max: 100, label: '2 mg/kg (max. 100 mg)', card: '4 mg/kg', gl: 'BSPED-Konsensus 2023: 2 mg/kg i.v. (max. 100 mg) zur Einleitung, danach 1 mg/kg (max. 50 mg) 6-stdl.', extra: c => `Danach 1 mg/kg 6-stdl.: ${fmt(Math.min(c.weight, 50))} mg` },
  { id: 'pred', cat: 'sonst', iso: C.horm, name: 'Prednisolon (Anaphylaxie)', route: 'i.v.', unit: 'mg', label0: '< 15 kg 25 mg · 15–30 kg 50 mg · > 30–60 kg 100 mg · > 60 kg 250–1000 mg',
    dyn: c => c.weight < 15 ? { abs: [25, 25], label: '25 mg bei < 15 kg' } : c.weight <= 30 ? { abs: [50, 50], label: '50 mg bei 15–30 kg' } : c.weight <= 60 ? { abs: [100, 100], label: '100 mg bei > 30–60 kg' } : { abs: [250, 1000], label: '250–1000 mg bei > 60 kg' },
    src: [['AWMF S2k Anaphylaxie 2021', '25 / 50 / 100 / 250–1000 mg nach Gewicht', true], ['Kinderformularium', 'Allergie 1 mg/kg, max. 25 mg · schwerer Asthmaanfall 2 mg/kg'], ['Taschenkarte', '4 mg/kg, dann 1–2 mg/kg']] },
  { id: 'furo', cat: 'sonst', iso: C.oth, name: 'Furosemid', route: 'i.v.', ...W(0.5, 1.0, 'mg'), max: 40, conc: 10, cu: 'mg/ml', label: '0,5–1,0 mg/kg (max. 40 mg)' },
  { id: 'manni', cat: 'sonst', iso: C.oth, name: 'Mannitol 10 %', route: 'i.v.', ...W(5, 10, 'ml'), label: '5–10 ml/kg (= 0,5–1,0 g/kg)' },
  { id: 'ondan', cat: 'sonst', iso: C.pon, name: 'Ondansetron', route: 'i.v.', ...W(0.1, 0.1, 'mg'), max: 4, conc: 2, cu: 'mg/ml', label: '0,1 mg/kg (max. 4 mg)', note: 'Prophylaxe und Therapie, max. 3× tgl., Abstand mind. 4 h', src: [['Kinderformularium', 'Prophylaxe und Therapie 0,1 mg/kg, max. 4 mg', true], ['4. Konsensus PONV', '0,05–0,1 mg/kg, max. 4 mg'], ['Taschenkarte', 'Therapie 0,2 mg/kg, max. 8 mg']] },
  { id: 'omep', cat: 'sonst', iso: C.oth, name: 'Omeprazol', route: 'p.o./i.v.', ...W(1, 1, 'mg'), max: 40, label: '1 mg/kg (max. 40 mg)' },
  { id: 'dimet', warn: 'I.v. bei Kindern off-label', cat: 'sonst', iso: C.oth, name: 'Dimetinden', route: 'i.v.', ...W(0.1, 0.1, 'mg'), conc: 1, cu: 'mg/ml', dyn: c => ({ max: c.weight > 60 ? 8 : 4 }), label: '0,1 mg/kg (max. 4 mg, > 60 kg 8 mg)',
    extra: c => c.ageMonths != null && c.ageMonths < 12 ? 'P.o. unter 1 Jahr kontraindiziert' : `P.o. (≥ 1 a) 0,1 mg/kg/Tag in 3 Dosen: ${fmt(Math.min(0.1 * c.weight, 3))} mg/Tag (max. 3 mg/Tag)`,
    src: [['AWMF S2k Anaphylaxie 2021', 'i.v. 0,1 mg/kg', true], ['Kinderformularium', 'p.o. 0,1 mg/kg/Tag ab 1 Jahr · i.v. nur Erwachsene'], ['Taschenkarte', '0,5–3 mg']] },
  { id: 'rani', warn: 'Zulassung ruht (NDMA)', cat: 'sonst', iso: C.oth, name: 'Ranitidin', route: 'i.v.', ...W(1, 1, 'mg'), max: 50, label: '1 mg/kg (max. 50 mg)', gl: 'BfArM: Zulassung aller Ranitidin-Präparate ruht (NDMA), praktisch nicht verfügbar. Alternative z. B. Omeprazol.' },

  // Antibiotika (Initialdosis i.v.)
  { id: 'amox', cat: 'ab', iso: C.oth, name: 'Amoxicillin', route: 'i.v.', ...W(50, 50, 'mg'), max: 2000, label: '50 mg/kg (max. 2 g)', src: [['Taschenkarte', '50 mg/kg, max. 2 g', true], ['Kinderformularium', 'i.v. nur für Neugeborene, 50 mg/kg (max. 2 g) nur p.o.']] },
  { id: 'amoxc', cat: 'ab', iso: C.oth, name: 'Amoxicillin/Clavulansäure', route: 'i.v.', ...W(50, 50, 'mg'), max: 2000, label: '50 mg/kg (max. 2 g)', src: [['Taschenkarte', '50 mg/kg, max. 2 g', true], ['Kinderformularium', 'Therapie 100 mg/kg/Tag in 3 Dosen · Prophylaxe ab 40 kg 1–2 g']] },
  { id: 'ampis', cat: 'ab', iso: C.oth, name: 'Ampicillin/Sulbactam', route: 'i.v.', ...W(50, 50, 'mg'), max: 2000, label: '50 mg/kg (max. 2 g)' },
  { id: 'cefur', cat: 'ab', iso: C.oth, name: 'Cefuroxim', route: 'i.v.', ...W(50, 50, 'mg'), max: 1500, label: '50 mg/kg (max. 1,5 g)' },
  { id: 'cefot', cat: 'ab', iso: C.oth, name: 'Cefotaxim', route: 'i.v.', ...W(50, 50, 'mg'), max: 2000, label: '50 (–100) mg/kg (max. 2–4 g)', extra: c => `Bis 100 mg/kg: ${fmt(Math.min(100 * c.weight, 4000))} mg (max. 4 g)` },
  { id: 'ceftr', cat: 'ab', iso: C.oth, name: 'Ceftriaxon', route: 'i.v.', ...W(50, 50, 'mg'), max: 2000, label: '50 (–100) mg/kg (max. 2–4 g)', extra: c => `Bis 100 mg/kg: ${fmt(Math.min(100 * c.weight, 4000))} mg (max. 4 g)` },
  { id: 'clinda', cat: 'ab', iso: C.oth, name: 'Clindamycin', route: 'i.v.', ...W(10, 10, 'mg'), max: 600, label: '10 mg/kg (max. 600 mg)', src: [['Kinderformularium', 'Prophylaxe 10 mg/kg, ab 60 kg 600 mg', true], ['Bisher', 'max. 1,2 g']] },
  { id: 'metro', cat: 'ab', iso: C.oth, name: 'Metronidazol', route: 'i.v.', ...W(15, 15, 'mg'), max: 500, label: '15 mg/kg (max. 500 mg)', src: [['Kinderformularium', '15 mg/kg, max. 500 mg pro Gabe', true], ['Taschenkarte', '15–30 mg/kg, bisher max. 1 g']] },
  { id: 'genta', cat: 'ab', iso: C.oth, name: 'Gentamicin', route: 'i.v.', ...W(5, 5, 'mg'), label: '5 mg/kg', src: [['Taschenkarte', '5 mg/kg', true], ['Kinderformularium', 'Therapie 1 m–12 a 7 mg/kg, ab 12 a 5 mg/kg']] },
  { id: 'vanco', cat: 'ab', iso: C.oth, name: 'Vancomycin', route: 'i.v.', ...W(15, 15, 'mg'), max: 1000, label: '15 mg/kg (max. 1 g)', src: [['Kinderformularium', '15 mg/kg, max. 1 g', true], ['Taschenkarte', '10–20 mg/kg']] },
  { id: 'cotri', cat: 'ab', iso: C.oth, name: 'Cotrimoxazol (TMP-Anteil)', route: 'i.v.', ...W(3, 3, 'mg'), max: 160, label: '3 mg/kg TMP (max. 160 mg)', src: [['Kinderformularium', '6 mg/kg/Tag in 2 Dosen, max. 320 mg/Tag', true], ['Taschenkarte', '(2,5–)4 mg/kg, bisher max. 240 mg']] },
  { id: 'fosfo', cat: 'ab', iso: C.oth, name: 'Fosfomycin', route: 'i.v.', ...W(100, 100, 'mg'), max: 5000, label: '100 mg/kg (max. 5 g)' },
];

const EMERGENCY = [
  { id: 'e_adr', show: true, iso: C.adr, name: 'Adrenalin (Reanimation)', route: 'i.v.', ...W(10, 10, 'µg'), conc: 100, cu: 'µg/ml', max: 1000, label: '10 µg/kg (max. 1 mg)', note: '1:10.000 = 0,1 ml/kg', gl: 'ERC 2025: max. 1 mg pro Gabe.' },
  { id: 'e_adr_im', iso: C.adr, name: 'Adrenalin (Anaphylaxie)', route: 'i.m.', ...W(10, 10, 'µg'), max: 500, conc: 1000, cu: 'µg/ml', label: '10 µg/kg (max. 0,5 mg)', extra: c => `Autoinjektor: ${c.weight < 7.5 ? 'unter 7,5 kg nicht zugelassen' : c.weight < 30 ? '150 µg' : c.weight < 60 ? '300 µg' : '300–500 µg'}`, src: [['AWMF S2k Anaphylaxie 2021', '10 µg/kg i.m.', true], ['Kinderformularium', '10 µg/kg, max. 0,5 mg', true], ['Taschenkarte', '150–500 µg für alle']] },
  { id: 'e_atro', warn: 'Nicht routinemäßig vor Intubation', iso: C.anti, name: 'Atropin', route: 'i.v.', ...W(20, 20, 'µg'), max: 500, conc: 500, cu: 'µg/ml', label: '20 µg/kg (max. 0,5 mg)', card: '20 µg/kg (mind. 100 µg)', gl: 'ERC 2025: keine Mindestdosis, max. 0,5 mg. Nur bei vagaler Bradykardie/Leitungsblock, nicht routinemäßig vor der Intubation.' },
  { id: 'e_ca', warn: 'Nicht routinemäßig bei Reanimation', iso: C.elec, name: 'Ca-Glukonat 10 %', route: 'i.v.', ...W(0.25, 0.5, 'ml'), max: 20, label: '0,25–0,5 ml/kg (max. 20 ml)', gl: 'ERC 2025: nicht routinemäßig bei Reanimation; bei Hyperkaliämie mit EKG-Veränderungen 0,5 ml/kg, max. 20 ml.' },
  { id: 'e_mg', iso: C.elec, name: 'Mg-Sulfat 10 %', route: 'i.v.', ...W(0.4, 0.5, 'ml'), max: 20, label: '0,4–0,5 ml/kg = 40–50 mg/kg (max. 2 g)', card: '0,5–1,0 ml/kg', gl: 'ERC 2025: Torsade de pointes 50 mg/kg, Asthma 40 mg/kg, jeweils max. 2 g (= 20 ml 10 %).' },
  { id: 'e_amio', warn: '2. Gabe max. 150 mg', iso: C.rhythm, name: 'Amiodaron', route: 'i.v.', ...W(5, 5, 'mg'), max: 300, conc: 50, cu: 'mg/ml', label: '5 mg/kg (max. 300 mg)', gl: 'ERC 2025: nach 3. und 5. Schock, max. 300 mg bzw. 150 mg bei 2. Gabe.' },
  { id: 'e_adeno', show: true, iso: C.rhythm, name: 'Adenosin', route: 'i.v.', ...W(100, 100, 'µg'), max: 6000, conc: 3000, cu: 'µg/ml', label: '100–200–300 µg/kg (max. 6/12 mg)', kgText: '1. Gabe 100 µg/kg', note: 'schnell mit Flush', gl: 'ERC 2025: 1. Gabe max. 6 mg, weitere Gaben max. 12 mg (bis 18 mg).', extra: c => `2. Gabe 200 µg/kg: ${fmt(Math.min(200 * c.weight, 12000))} µg · 3. Gabe 300 µg/kg: ${fmt(Math.min(300 * c.weight, 12000))} µg (je max. 12 mg)` },
];

/* ---------- Dosisberechnung ---------- */
// Altersgruppen; ohne Altersangabe zählt das Gewicht (typisches KG lt. Tabelle), damit kleine Kinder nicht die Dosis der Großen bekommen
const under = (c, m) => c.ageMonths != null ? c.ageMonths < m : c.weight < estimateWeight(m);
const isNeo = c => c.fg || under(c, 1);
function resolve(d, ctx) { return d.dyn ? { ...d, ...d.dyn(ctx) } : d; }
function calc(d, ctx) {
  const r = resolve(d, ctx);
  if (r.minM != null && ctx.ageMonths != null && ctx.ageMonths < r.minM) return { ...r, na: `Erst ab ${r.minM >= 12 ? r.minM / 12 + (r.minM > 12 ? ' Jahren' : ' Jahr') : r.minM + ' Monaten'}` };
  if (r.minKg != null && ctx.weight < r.minKg) return { ...r, na: `Erst ab ${r.minKg} kg` };
  let lo, hi, flag = '';
  if (r.abs) { [lo, hi] = r.abs; }
  else {
    lo = r.lo * ctx.weight; hi = r.hi * ctx.weight;
    if (r.max != null && hi > r.max) { hi = r.max; if (lo > r.max) lo = r.max; flag = 'max'; }
    if (r.min != null && lo < r.min) { lo = r.min; if (hi < r.min) hi = r.min; flag = 'min'; }
  }
  return { ...r, aLo: lo, aHi: hi, flag };
}
const glHTML = d => (d.gl || d.card) ? `<div class="drug-gl"><span class="gl-badge">${d.glHead || 'Leitlinie'}</span>${d.gl ? esc(d.gl) : ''}${d.card ? `<span class="gl-card">Taschenkarte: ${esc(d.card)}</span>` : ''}</div>` : '';
// Quellenvergleich hinter dem i-Knopf: src = [[Quelle, Dosis, true = auf der Karte verwendet], …]
const srcHTML = d => d.src ? `<table class="src"><tbody>${d.src.map(([q, t, on]) => `<tr${on ? ' class="on"' : ''}><th scope="row">${esc(q)}</th><td>${esc(t)}${on ? ' <span class="src-on">verwendet</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '';
const modeTag = t => `<span class="mode">${t}:</span> `;
function perfHTML(r, ctx) {
  if (!r.perf) return '';
  if (!ctx.weight || !r.rates) return `<div class="drug-note">${modeTag('Perfusor')}${esc(r.perf)}${ctx.weight && r.perfAmt ? ` <span class="eq">entspricht <strong>${esc(r.perfAmt(ctx))}</strong></span>` : ''}</div>`;
  const p = pumpById(r.pump), conc = pumpSt(p).conc;
  const rows = r.rates.map(x => {
    const [rate, hint] = Array.isArray(x) ? x : [x], s = { rate, conc };
    return `<span class="rate-kg">${de(rate, 3)} ${esc(p.ru)}${hint ? ` <small>${esc(hint)}</small>` : ''}</span><span class="rate-dose">${pumpDose(p, s, ctx.weight)}</span><span class="rate-ml">${fmtMl(pumpMlh(p, s, ctx.weight))} ml/h</span>`;
  }).join('');
  return `<div class="rate-grid"><span class="dose-head"><strong>Perfusor</strong> pro kg</span><span class="dose-head">bei ${ctx.weight.toLocaleString('de-DE')} kg</span><button class="rate-conc dose-head" data-conc="${r.id}" data-pumpconc aria-label="Perfusor-Konzentration ${fmt(conc)} ${esc(p.cu)} ändern">bei ${fmt(conc)} ${esc(p.cu)}</button>${rows}</div>${r.perfNote ? `<div class="drug-note">${esc(r.perfNote)}</div>` : ''}`;
}
// Zusatznotizen und Quellen sind eingeklappt (i-Knopf); Sicherheitsrelevantes steht über das Feld warn immer auf der Karte
const openGl = {};
// Knopf oben rechts: Konzentration ändern; gefüllt, sobald sie vom Standard abweicht
function concBtn(d) {
  const pump = pumpById(d.pump);
  if (!d.conc && !pump) return '';
  const changed = d.id in concOverrides || (pump && pumpSt(pump).conc !== pump.conc);
  return `<button class="conc-btn${changed ? ' changed' : ''}" type="button" data-conc="${d.id}" aria-label="Konzentration ${esc(d.name)} ${esc(d.route)} ändern${changed ? ' (geändert)' : ''}"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>Konz.</span></button>`;
}
function drugHTML(d, ctx) {
  const note = t => t ? `<div class="drug-note">${esc(t)}</div>` : '';
  let r, main, more = '';
  if (!ctx.weight) {
    const c20 = { weight: 20, ageMonths: ctx.ageMonths, fg: ctx.fg };
    r = d.abs ? calc(d, c20) : resolve(d, c20);
    if (d.label0) r.label = d.label0;
    main = doseGrid(r, d, ctx) + perfHTML(r, ctx);
  } else {
    r = calc(d, ctx);
    const extra = r.na ? '' : note(r.extra && r.extra(ctx));
    main = doseGrid(r, d, ctx) + (r.na ? (/kontraindiziert/.test(d.warn) ? '' : `<div class="drug-result"><span class="na">${esc(r.na)}</span></div>`) : (r.show ? extra : '') + perfHTML(r, ctx));
    if (!r.show) more = extra;
  }
  if (!r.show) more = note(r.note) + more;
  more += srcHTML(d) + glHTML(d);
  const open = openGl[d.id] === true;
  const btn = more ? `<button class="gl-btn" type="button" data-gl="${d.id}" aria-expanded="${open}" aria-label="Hinweise zu ${esc(d.name)} ${esc(d.route)}${d.src ? ', Quellen weichen ab' : ''}"><span${d.src ? ' class="diff"' : ''}>${d.src ? '≠' : 'i'}</span></button>` : '';
  return `<div class="drug"><div class="drug-body"><div class="drug-head"><div class="drug-name">${d.iso ? labHTML(d.name, d.iso) : esc(d.name)}<span class="drug-route">${esc(d.route)}</span></div><div class="drug-tools">${concBtn(d)}${btn}</div></div>${main}${d.warn ? `<div class="drug-warn">${esc(d.warn)}</div>` : ''}${more ? `<div class="drug-more" data-glbox="${d.id}"${open ? '' : ' hidden'}>${more}</div>` : ''}</div></div>`;
}
// Dosistext teilen: „15 mg/kg“ | „6-stdl. (max. 1 g)“; bei fixer Dosis bleibt nur der Zusatz
function splitLabel(r) {
  const l = r.label || '';
  if (r.abs) return ['', l.replace(/^[\d,–]+ (mg|µg)\s*/, '')];
  const m = l.match(/^(.*?(?:mg|µg|ml)\/kg)\s*(.*)$/);
  return m ? [m[1], m[2]] : [l, ''];
}
// Rechenweg in Spalten: Dosis pro kg | Dosis beim Gewicht | Volumen bei der Konzentration
function doseGrid(r, d, ctx) {
  const info = t => t ? `<div class="drug-note">${esc(t)}</div>` : '';
  if (r.lo == null && !r.abs) return ''; // nur Perfusor
  const [perKg, zusatz] = splitLabel(r);
  const rest = zusatz === r.route ? '' : zusatz.replace(/^\(([^()]*)\)$/, '$1');
  const col = (head, val, cls = '') => `<div class="dose-col ${cls}"><span class="dose-head">${head}</span><span class="dose-val">${val}</span></div>`;
  let cols = r.abs ? '' : col(r.kgHead || (r.perf ? 'Bolus pro kg' : 'Dosis pro kg'), esc(r.aLo != null && r.kgText || perKg), 'per-kg');
  if (r.aLo != null) {
    const ug = r.unit === 'mg' && r.aHi < 0.1; // sehr kleine Dosen in µg statt 0,0x mg
    const amt = ug ? `${rng(r.aLo * 1000, r.aHi * 1000)} µg` : `${rng(r.aLo, r.aHi)} ${esc(r.unit)}`;
    const flag = r.flag === 'max' ? '<span class="flag max">Höchstdosis</span>' : r.flag === 'min' ? '<span class="flag">Mindestdosis</span>' : '';
    cols += col(r.abs ? 'Fixe Dosis' : `bei ${ctx.weight.toLocaleString('de-DE')} kg`, amt, amt.length > 9 && d.conc ? `amount long${amt.length > 12 ? ' xlong' : ''}` : 'amount').replace(/<\/div>$/, `${flag}</div>`);
    if (d.conc) {
      const c = concOf(d);
      cols += `<button class="dose-col drug-ml" data-conc="${d.id}" aria-label="${rng(r.aLo / c, r.aHi / c, fmtMl)} ml bei ${fmt(c)} ${esc(d.cu)}, Konzentration ändern"><span class="dose-head">bei ${fmt(c)} ${esc(d.cu)}</span><span class="dose-val">${rng(r.aLo / c, r.aHi / c, fmtMl)} ml</span></button>`;
    }
  }
  return `<div class="dose-grid">${cols}</div>${info([rest, r.show && r.note].filter(Boolean).join(' · '))}`;
}
const ctx = () => ({ weight: state.weight, ageMonths: state.ageMonths, fg: state.fg });
const needWeight = () => `<div class="card empty"><div class="empty-title">Noch kein Gewicht</div>Gib oben Alter oder Gewicht ein – die Werte werden dann berechnet.</div>`;

/* ---------- Atemweg ---------- */
function halfRange(x) {
  const lo = Math.floor(x * 2) / 2, hi = Math.ceil(x * 2) / 2;
  const f = v => v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return lo === hi ? f(lo) : `${f(lo)}–${f(hi)}`;
}
// ≥ 1 a: Formeln der Karte; < 1 a / FG: Tabellenzeile
function airwayVals(row, m, w) {
  let ohne, mit, oral, nasal, src;
  if (row && m != null && m >= 12 && !state.fg) {
    const y = m / 12;
    ohne = halfRange(y / 4 + 4); mit = halfRange(y / 4 + 3.5);
    const o = y / 2 + 12; oral = de(Math.round(o * 2) / 2, 1); nasal = de(Math.round(o * 1.2), 0);
    src = 'Formel ≥ 1 a';
  } else if (row) {
    ohne = row.ohne; mit = row.mit; oral = row.oral; nasal = row.nasal; src = `Tabelle ${row.label}`;
    if (row.key === 'FG' && w) oral = de(Math.round((6 + w) * 2) / 2, 1);
  }
  return { ohne, mit, oral, nasal, src };
}
function airway() {
  const m = state.ageMonths, w = state.weight, row = rowFor(m, state.fg);
  const showFg = m == null || m <= 3;
  let html = showFg ? `<div class="seg" role="group" aria-label="Reife"><button data-fg="0" class="${state.fg ? '' : 'active'}">Reifes Kind</button><button data-fg="1" class="${state.fg ? 'active' : ''}">Frühgeborenes (FG)</button></div>` : '';
  if (!row && w == null) return html + needWeight() + tableHTML(null);

  const { ohne, mit, oral, nasal, src } = airwayVals(row, m, w);
  const t = (label, val, sub, unit = '') => `<div class="tile"><div class="tile-label">${label}</div><div class="tile-value">${val != null ? esc(val) : '<span class="na">–</span>'}${val != null && val !== '–' && unit ? `<small>${unit}</small>` : ''}</div>${sub ? `<div class="tile-sub">${sub}</div>` : ''}</div>`;
  const ah = 'Alter eingeben';

  html += `<h2>Tubus & Atemweg${row ? ` · ${esc(src)}` : ''}</h2><div class="grid2">
    ${t('Tubus-ID ohne Cuff', ohne, row ? (m >= 12 ? 'Alter/4 + 4' : '') : ah, 'mm')}
    ${t('Tubus-ID mit Cuff', mit, row ? (m >= 12 ? 'Alter/4 + 3,5' : '') : ah, 'mm')}
    ${t('Tubuslänge oral', oral, row ? (row.key === 'FG' ? '6 + kg KG · Zahnleiste' : m >= 12 ? 'Alter/2 + 12 · Zahnleiste' : 'Zahnleiste') : ah, 'cm')}
    ${t('Tubuslänge nasal', nasal, row ? (m >= 12 ? 'oral + 20 % · Nasenloch' : 'Nasenloch') : ah, 'cm')}
    ${t('Larynxmaske', row ? row.lma : null, row && row.lma.includes('*') ? '* LMA 1 als Routineatemweg selten (Komplikationen)' : (row ? '' : ah))}
    ${t('Beatmungsfrequenz', row ? row.beat : null, row ? '' : ah, '/min')}
  </div>`;

  html += `<div class="drug-gl standalone"><span class="gl-badge">Leitlinie</span>ERC 2025: gecuffte Tuben für alle Kinder (Formel Alter/4 + 3,5 bis 8 Jahre), Cuffdruck kontrollieren.</div>`;
  html += `<h2>Beatmung</h2><div class="card">
    ${w ? `<div class="row"><span class="row-label">Tidalvolumen 6–8 ml/kg</span><span class="row-value">${fmt(6 * w)}–${fmt(8 * w)} ml</span></div>
    <div class="drug-gl"><span class="gl-badge">Leitlinie</span>ERC 2025: 6–8 ml/kg ideales KG, PEEP 5.<span class="gl-card">Taschenkarte: 6–8–10 ml/kg</span></div>` : ''}
    <div class="row"><span class="row-label">Paw</span><span class="row-value">13–20 mbar</span></div>
    <div class="row"><span class="row-label">PEEP</span><span class="row-value">3–5 mbar</span></div>
    <div class="row"><span class="row-label">I : E</span><span class="row-value">1 : 1,5–3,0</span></div>
  </div>`;

  if (row) {
    html += `<h2>Normwerte · ${esc(row.label)}</h2><div class="card">
      <div class="row"><span class="row-label">Herzfrequenz</span><span class="row-value">${row.hf} /min</span></div>
      <div class="row"><span class="row-label">Systolischer Blutdruck</span><span class="row-value">${rrText(row, m)} mmHg</span></div>
      <div class="row"><span class="row-label">Atemfrequenz</span><span class="row-value">${row.af} /min</span></div>
      <div class="row"><span class="row-label">Typisches KG</span><span class="row-value">${typeof row.kg === 'number' ? de(row.kg, 1) : row.kg} kg</span></div>
    </div>`;
  }
  return html + tableHTML(row);
}
function tableHTML(active) {
  const head = ['Alter', 'KG', 'HF', 'RR sys', 'AF', 'ohne Cuff', 'mit Cuff', 'oral', 'nasal', 'LMA', 'Beatm.'];
  const rows = TABLE.map(r => `<tr class="${active && active.key === r.key ? 'active' : ''}"><th>${r.label}</th><td>${typeof r.kg === 'number' ? de(r.kg, 1) : r.kg}</td><td>${r.hf}</td><td>${r.rr === 'f' ? '> 90 + 2×A' : r.rr}</td><td>${r.af}</td><td>${r.ohne}</td><td>${r.mit}</td><td>${r.oral}</td><td>${r.nasal}</td><td>${r.lma}</td><td>${r.beat}</td></tr>`).join('');
  return `<h2>Gesamte Tabelle <span class="swipe">seitlich wischen →</span></h2><div class="table-wrap"><table class="age-table"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="disclaimer">Typisches KG ≥ 1 a: (Alter + 4) × 2.</p>`;
}

/* ---------- Medikamente ---------- */
const matchDrug = (d, q) => (`${d.name} ${d.alias || ''} ${d.route || ''}`).toLowerCase().includes(q);
const searchHTML = (id, val) => `<div class="search-wrap"><input class="search" id="${id}" type="search" placeholder="Suche" value="${esc(val)}" autocomplete="off"><button class="search-x" type="button" data-clear="${id}" aria-label="Suche löschen"><span>×</span></button></div>`;
function meds() {
  const q = state.q.trim().toLowerCase();
  const list = ALL.filter(d => (state.cat === 'alle' || d.cat === state.cat) && (!q || matchDrug(d, q)));
  const chips = CATS.map(([k, l]) => `<button class="chip ${state.cat === k ? 'active' : ''}" data-cat="${k}">${l}</button>`).join('');
  let body = '';
  if (!list.length) body = `<div class="card empty"><div class="empty-title">Nichts gefunden</div>Suchbegriff oder Kategorie ändern.</div>`;
  else if (state.cat === 'alle' && !q) {
    for (const [k, l] of CATS.slice(1)) {
      const g = list.filter(d => d.cat === k);
      if (g.length) body += `<h2>${l}${k === 'relax' ? ' · Intubationsdosis' : k === 'ab' ? ' · Initialdosis i.v.' : k === 'la' ? ' · Maximaldosis' : ''}</h2><div class="card">${g.map(d => drugHTML(d, ctx())).join('')}</div>`;
    }
  } else body = `<h2>${list.length} Treffer</h2><div class="card">${list.map(d => drugHTML(d, ctx())).join('')}</div>`;
  return `${searchHTML('search', state.q)}
    <div class="chips">${chips}</div><div id="medList">${body}</div>
    <p class="disclaimer">ml-Werte antippen, um die Konzentration anzupassen.</p>`;
}

/* ---------- Notfall ---------- */
const bicTxt = x => `${fmtMl(x)} ml 4,2 % (= ${fmtMl(x / 2)} ml 8,4 %)`;
function emergency() {
  const w = state.weight, m = state.ageMonths;
  if (!w) return needWeight() + `<h2>Notfallmedikamente</h2><div class="card">${EMERGENCY.map(d => drugHTML(d, ctx())).join('')}</div>`;
  const young = m != null && m < 3;
  const be = num(state.be);
  const bic = isFinite(be) ? Math.abs(be) * w * 0.3 : NaN;
  return `<h2>Defibrillation</h2><div class="grid2">
      <div class="tile wide"><div class="tile-label">Defibrillation 4 J/kg</div><div class="tile-value">${fmt(Math.min(4 * w, 200))}<small>J</small>${4 * w > 120 ? `<span class="flag max">${4 * w > 200 ? 'Höchstdosis' : 'Max. 120–200 J beachten'}</span>` : ''}</div><div class="tile-sub"><span class="gl-badge">Leitlinie</span>ERC 2025: max. 120–200 J (Erwachsenendosis), bei refraktärem VF bis 8 J/kg (max. 360 J).</div></div>
    </div>
    <h2>Notfallmedikamente</h2><div class="card">${EMERGENCY.map(d => drugHTML(d, ctx())).join('')}</div>
    <h2>Na-HCO₃ 8,4 % (verdünnt auf 4,2 %)</h2><div class="card">
      <div class="row"><span class="row-label">Base Excess</span><span class="inline-input"><input id="beInput" type="number" inputmode="decimal" step="any" value="${esc(state.be)}" placeholder="−10"> mmol/l</span></div>
      <div class="row"><span class="row-label">½-Korrektur: BE × kg × 0,3 = ml 4,2 %</span><span class="row-value" id="bicOut">${isFinite(bic) ? bicTxt(bic) : '–'}</span></div>
      <div class="drug-gl"><span class="gl-badge">Leitlinie</span>ERC 2025: nicht routinemäßig bei Reanimation. Fachinfo: bei Kindern initial bis 1 mmol/kg (= ${fmt(w)} ml 8,4 %), unter 2 Jahren nur 4,2 %, max. 5 mmol/kg/Tag.</div>
    </div>
    <h2>Stoffwechsel & Volumen</h2><div class="card">
      <div class="row"><span class="row-label">Hyperkaliämie: 500 ml G10 % + 10 IE Insulin, 5 ml/kg über 10 min</span><span class="row-value">${fmt(5 * w)} ml</span></div>
      <div class="row"><span class="row-label">Hypoglykämie: 2 ml/kg Glukose 10 % (= 0,2 g/kg)</span><span class="row-value">${fmt(2 * w)} ml</span></div>
      <div class="drug-gl"><span class="gl-badge">Leitlinie</span>ERC 2025: 0,2 g/kg, BZ nach 5–10 min kontrollieren, ggf. wiederholen.<span class="gl-card">Taschenkarte: 2–5 ml/kg Glukose 20 % = ${rng(2 * w, 5 * w)} ml</span></div>
      <div class="row"><span class="row-label">Akute Hypovolämie: RAC 10 ml/kg, wiederholen</span><span class="row-value">${fmt(10 * w)} ml</span></div>
      <div class="drug-gl"><span class="gl-badge">Leitlinie</span>ERC 2025: Boli à 10 ml/kg, nach jedem Bolus neu beurteilen; kardiogener Schock 5 ml/kg; hämorrhagischer Schock Kristalloide max. 20 ml/kg, früh Blutprodukte.<span class="gl-card">Taschenkarte: ${young ? '10 ml/kg (NG/SG < 3 m)' : `20 ml/kg = ${fmt(20 * w)} ml`}</span></div>
    </div>
    <p class="disclaimer">Ggf. wiederholen, Kolloide oder EK.</p>`;
}

/* ---------- Infusion ---------- */
const PUMPS = [
  { grp: 'Anästhesie', id: 'p_prop', name: 'Propofol', rate: 8, ru: 'mg/kg/h', conc: 10, cu: 'mg/ml', range: '4–8–10' },
  { grp: 'Anästhesie', id: 'p_remi', name: 'Remifentanil', rate: 0.2, ru: 'µg/kg/min', conc: 20, cu: 'µg/ml', range: '0,1–1,0' },
  { grp: 'Anästhesie', id: 'p_sufen', name: 'Sufentanil', rate: 0.5, ru: 'µg/kg/h', conc: 1, cu: 'µg/ml', range: '0,1–1,0' },
  { grp: 'Anästhesie', id: 'p_alfen', name: 'Alfentanil', rate: 60, ru: 'µg/kg/h', conc: 100, cu: 'µg/ml', range: '30–120' },
  { grp: 'Anästhesie', id: 'p_esket', name: 'Esketamin', rate: 1, ru: 'mg/kg/h', conc: 5, cu: 'mg/ml', range: '0,5–3 (Analg. 0,125–0,5)' },
  { grp: 'Anästhesie', id: 'p_dexmed', name: 'Dexmedetomidin (off-label)', rate: 0.5, ru: 'µg/kg/h', conc: 4, cu: 'µg/ml', range: '0,2–1,4' },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_adr', name: 'Adrenalin', rate: 0.1, ru: 'µg/kg/min', conc: 20, cu: 'µg/ml', range: '0,1–1', src: [['Taschenkarte', '0,1–1 µg/kg/min', true], ['Kinderformularium', 'nur FG/NG: 0,02–0,5 µg/kg/min']] },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_nor', name: 'Noradrenalin', rate: 0.1, ru: 'µg/kg/min', conc: 20, cu: 'µg/ml', range: '0,05–1', src: [['Kinderformularium', 'Start 0,05–0,1, max. 2 µg/kg/min (FG max. 1)', true], ['Taschenkarte', '0,1–1 µg/kg/min']] },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_dopa', name: 'Dopamin', rate: 5, ru: 'µg/kg/min', conc: 4000, cu: 'µg/ml', range: '5–15' },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_dobu', name: 'Dobutamin', rate: 5, ru: 'µg/kg/min', conc: 5000, cu: 'µg/ml', range: '3–20' },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_enox', name: 'Enoximon', rate: 5, ru: 'µg/kg/min', conc: 1000, cu: 'µg/ml', range: '2,5–20' },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_milr', name: 'Milrinon', rate: 0.5, ru: 'µg/kg/min', conc: 200, cu: 'µg/ml', range: '0,25–0,75', src: [['Kinderformularium', '0,25–0,75 µg/kg/min, FG 0,15–0,2', true], ['Taschenkarte', '0,5–2 µg/kg/min']] },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_alpro', name: 'Alprostadil', rate: 50, ru: 'ng/kg/min', conc: 10, cu: 'µg/ml', range: '5–100', src: [['Kinderformularium', '5–100 ng/kg/min, darüber off-label', true], ['Taschenkarte', '50–400 ng/kg/min']] },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_prost', name: 'Prostazyklin (Epoprostenol)', rate: 3, ru: 'ng/kg/min', conc: 10, cu: 'µg/ml', range: '0,5–40', src: [['Kinderformularium', 'Start 0,5–3, langsam steigern, max. 20–40 ng/kg/min', true], ['Taschenkarte', '50–200 ng/kg/min']] },
  { grp: 'Inotrope & vasoaktive Med.', id: 'p_ntg', name: 'Nitroglycerin', rate: 1, ru: 'µg/kg/min', conc: 1000, cu: 'µg/ml', range: '1–20' },
];
const pumpState = {};
const pumpById = id => PUMPS.find(p => p.id === id);
const pumpSt = p => pumpState[p.id] || (pumpState[p.id] = { rate: p.rate, conc: p.conc });
let hbStart = 12, hbMin = 7;
const pumpMlh = (p, s, w) => { const perH = (p.ru.endsWith('/min') ? s.rate * w * 60 : s.rate * w) / (p.ru.startsWith('ng') ? 1000 : 1); return s.conc > 0 ? perH / s.conc : NaN; };
const pumpDose = (p, s, w) => p.ru.endsWith('/min') ? `${fmt(s.rate * w)} ${p.ru.split('/')[0]}/min` : `${fmt(s.rate * w)} ${p.ru.split('/')[0]}/h`;

function infusion() {
  const w = state.weight, m = state.ageMonths;
  if (!w) return needWeight();
  const hs = w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20);
  const ebv = 80 * w;
  const mabl = hbStart > hbMin ? ebv * (hbStart - hbMin) / hbStart : NaN;
  const sol = m == null ? 'Neonaten: ggf. Glukose 5–10 % & E´lyte von Station, sonst E 148 G1 o. E 153/G5 · Säuglinge: E 148 G1-Päd · Kinder ≥ 1 a: RAC'
    : m < 1 ? 'Neonat: ggf. Glukose 5–10 % & E´lyte von Station, sonst E 148 G1- o. E 153/G5-Lösung'
    : m < 12 ? 'Säugling: E 148 G1-Päd-Lösung' : 'Kind ≥ 1 a: Ringer-Acetat (RAC)';
  const kof = num(state.kof);
  const bp = isFinite(kof) ? 4 * w * kof : NaN;

  let groups = '';
  for (const g of [...new Set(PUMPS.map(p => p.grp))]) groups += `<h2>Perfusor · ${g}</h2><div class="card">${PUMPS.filter(p => p.grp === g).map(p => pumpRow(p, w)).join('')}</div>`;

  return `<h2>Flüssigkeiten & Blut</h2><div class="grid2">
    <div class="tile"><div class="tile-label">Erhaltungsbedarf 4-2-1</div><div class="tile-value">${fmt(hs)}<small>ml/h</small></div><div class="tile-sub">4 ml/kg/h 1–10 kg · +2 ml 11–20 kg · +1 ml &gt; 20 kg</div></div>
    <div class="tile"><div class="tile-label">Intraoperativ (Anhalt)</div><div class="tile-value">${fmt(10 * w)}<small>ml/h</small></div><div class="tile-sub">RAC 10 ml/kg/h plus Blutverluste</div></div>
    <div class="tile wide"><div class="tile-label">Lösung</div><div class="tile-sub" style="font-size:14px;color:var(--text)">${sol}</div></div>
    <div class="tile"><div class="tile-label">Blutvolumen</div><div class="tile-value">${fmt(ebv)}<small>ml</small></div><div class="tile-sub">ca. 80 ml/kg</div></div>
    <div class="tile"><div class="tile-label">EK 15 ml/kg</div><div class="tile-value">${fmt(15 * w)}<small>ml</small></div><div class="tile-sub">Hb ↑ um 3–4 g/dl</div></div>
    <div class="tile"><div class="tile-label">FFP 10 ml/kg</div><div class="tile-value">${fmt(10 * w)}<small>ml</small></div></div>
    <div class="tile"><div class="tile-label">TK 10 ml/kg</div><div class="tile-value">${fmt(10 * w)}<small>ml</small></div></div>
  </div>

  <h2>Tolerabler Blutverlust</h2><div class="card">
    <div class="row"><span class="row-label">Hb Ausgang</span><span class="inline-input"><input id="hbStart" type="number" inputmode="decimal" step="0.1" value="${hbStart}"> g/dl</span></div>
    <div class="row"><span class="row-label">Hb minimal toleriert</span><span class="inline-input"><input id="hbMin" type="number" inputmode="decimal" step="0.1" value="${hbMin}"> g/dl</span></div>
    <div class="row"><span class="row-label">Max. Blutverlust (BV × ΔHb / Hb)</span><span class="row-value" id="mabl">${isFinite(mabl) ? fmt(mabl) + ' ml' : '–'}</span></div>
  </div>

  <h2>Baxter-Parkland (erste 24 h)</h2><div class="card">
    <div class="row"><span class="row-label">Verbrannte KOF</span><span class="inline-input"><input id="kofInput" type="number" inputmode="decimal" step="any" value="${esc(state.kof)}" placeholder="–"> %</span></div>
    <div id="bpOut">${bpRows(bp)}</div>
  </div>
  ${groups}
  <p class="disclaimer">Konzentrationen immer mit dem Spritzenetikett abgleichen.</p>`;
}
function bpRows(bp) {
  if (!isFinite(bp)) return `<div class="row"><span class="row-label">VEL 4 ml × kg × % KOF</span><span class="row-value">–</span></div>`;
  return `<div class="row"><span class="row-label">VEL 4 ml × kg × % KOF</span><span class="row-value">${fmt(bp)} ml</span></div>
    <div class="row"><span class="row-label">½ über erste 8 h</span><span class="row-value">${fmt(bp / 2)} ml · ${fmt(bp / 16)} ml/h</span></div>
    <div class="row"><span class="row-label">½ über nächste 16 h</span><span class="row-value">${fmt(bp / 2)} ml · ${fmt(bp / 32)} ml/h</span></div>`;
}
function pumpRow(p, w) {
  const s = pumpSt(p);
  return `<div class="drug"><div class="drug-body">
    <div class="drug-head"><div class="drug-name">${esc(p.name)}</div><div class="drug-dose">${p.range} ${esc(p.ru)}</div></div>
    <div class="pump-grid">
      <label class="inline-input"><input data-pump="${p.id}" data-k="rate" type="number" inputmode="decimal" step="any" value="${s.rate}" aria-label="Dosis ${esc(p.name)}"><span class="unit">${esc(p.ru)}</span></label>
      <label class="inline-input"><input data-pump="${p.id}" data-k="conc" type="number" inputmode="decimal" step="any" value="${s.conc}" aria-label="Konzentration ${esc(p.name)}"><span class="unit">${esc(p.cu)}</span></label>
    </div>
    <div class="drug-result"><span class="drug-amount" data-pumpout="${p.id}">${fmtMl(pumpMlh(p, s, w))} ml/h</span><span class="drug-dose" data-pumpdose="${p.id}">${pumpDose(p, s, w)}</span></div>
  </div></div>`;
}

/* ---------- Regionalanästhesie ---------- */
const LAS = [['Ropivacain', 2.5, [0.2, 0.375, 0.75], { neo: 2, src: [['Kinderformularium', '2,5 mg/kg, NG 2 · epidural/kaudal ab 1 a max. 40 mg', true], ['Taschenkarte', '3 mg/kg']] }], ['Bupivacain', 2.5, [0.25, 0.5], { abs: 150 }], ['Lidocain', 5, [1, 2], { abs: 200, inf: 3, src: [['Kinderformularium', 'ohne Adrenalin 5 mg/kg, unter 1 Jahr 3 mg/kg', true], ['Kinderformularium', 'mit Adrenalin 7 mg/kg, unter 1 Jahr 5 mg/kg · max. 400 mg'], ['Taschenkarte', '5 mg/kg, max. 200 mg (Höchstdosis verwendet)']] }], ['Mepivacain', 5, [1, 2], { abs: 400, minM: 2, src: [['Kinderformularium / Fachinfo', '5 mg/kg, kaudal bis 10 mg/kg (off-label) · max. 400 mg · nicht unter 6 Wochen', true], ['Taschenkarte', '7 mg/kg, max. 500 mg']] }], ['Prilocain', 5, [1], { abs: 500, gl: 'Fachinfo Xylonest: unter 6 Monaten kontraindiziert (Methämoglobinämie), Kinder max. 5 mg/kg, nicht für kontinuierliche Verfahren.', card: '6 mg/kg', minM: 6 }]];
// Maximaldosis pro kg nach Alter: neo = NG/FG, inf = unter 1 Jahr
const laKg = (mx, o, c) => o.neo && isNeo(c) ? o.neo : o.inf && (isNeo(c) || under(c, 12)) ? o.inf : mx;
const laMax = (mx, w, o) => o.abs ? Math.min(mx * w, o.abs) : mx * w;
function regional() {
  const w = state.weight, m = state.ageMonths;
  if (!w) return needWeight();
  const r = (label, lo, hi, opts = {}) => {
    const conc = opts.conc ?? 2, cap = opts.cap ?? Infinity; // conc in mg/ml (Ropi 0,2 %), cap in ml
    const a = Math.min(lo * w, cap), b = Math.min(hi * w, cap);
    return `<div class="row"><span class="row-label">${label}</span><span class="row-value">${rng(a, b, fmtMl)} ml${opts.x2 ? ' je Seite' : ''}<br><span class="drug-dose">${rng(a * conc * (opts.x2 ? 2 : 1), b * conc * (opts.x2 ? 2 : 1))} mg${opts.x2 ? ' gesamt' : ''}</span></span></div>`;
  };
  // Kinderformularium: Ropivacain max. 2,5 mg/kg (NG 2), epidural/kaudal ab 1 Jahr max. 40 mg = 20 ml
  const neo = isNeo(ctx()), ropi = neo ? 1 : 1.25, cap = m == null || m >= 12 ? 20 : Infinity;
  const pdk = neo || (m != null && m < 3) ? 0.1 : m != null && m < 12 ? 0.15 : 0.2;
  const clon = m == null ? `<span class="drug-dose">nur ≥ 6 m</span>` : m >= 6 ? '' : '<span class="flag">erst ab 6 m</span>';
  return `<h2>Ropivacain 0,2 %</h2><div class="card">
    ${r(`Kaudalanästhesie ${neo ? '1,0' : '1,0–1,25'} ml/kg${cap === 20 ? ' (max. 20 ml)' : ''}`, 1.0, ropi, { cap })}
    ${r('PDK Bolus 0,2–0,5 ml/kg', 0.2, 0.5, { cap })}
    <div class="row"><span class="row-label">PDK kontinuierlich ${rng(0.1, pdk, x => de(x, 2))} ml/kg/h</span><span class="row-value">${rng(0.1 * w, pdk * w, fmtMl)} ml/h</span></div>
    ${r('Ilioinguinalisblock 0,5 ml/kg', 0.5, 0.5)}
    ${r('TAP-Block 2 × 0,5 ml/kg', 0.5, 0.5, { x2: true })}
    ${r('Extremitätenblöcke 0,3–0,5 ml/kg', 0.3, 0.5)}
    <div class="row"><span class="row-label">Wundrandinfiltration</span><span class="row-value">max. ${fmtMl(ropi * w)} ml</span></div>
  </div>
  <p class="disclaimer">Extremitätenblöcke: ax. Plexus, dist. Ischiadicus, Femoralis etc.</p>
  <h2>Peniswurzelblock · Bupivacain 0,5 %</h2><div class="card">
    <div class="row"><span class="row-label">2 × 0,2 ml/kg (OHNE Adrenalin!)</span><span class="row-value">2 × ${fmtMl(0.2 * w)} ml<br><span class="drug-dose">${fmt(0.4 * w * 5)} mg gesamt</span></span></div>
  </div>
  <h2>Adjuvans</h2><div class="card">
    <div class="row"><span class="row-label">Alle Blöcke ≥ 6 m: ± Clonidin 0,5–1 µg/kg</span><span class="row-value">${clon || rng(0.5 * w, w) + ' µg'}</span></div>
  </div>
  <h2>Lokalanästhetika · Maximaldosis</h2>
  <div class="card">${LAS.map(([n, mx, cs, o = {}]) => `<div class="drug"><div class="drug-body">
      <div class="drug-head"><div class="drug-name">${labHTML(n, C.la)}</div><div class="drug-tools"><span class="drug-dose">${de(laKg(mx, o, ctx()), 1)} mg/kg</span>${srcHTML(o) + glHTML(o) ? `<button class="gl-btn" type="button" data-gl="la_${n}" aria-expanded="${openGl[`la_${n}`] === true}" aria-label="Hinweise zu ${n}${o.src ? ', Quellen weichen ab' : ''}"><span${o.src ? ' class="diff"' : ''}>${o.src ? '≠' : 'i'}</span></button>` : ''}</div></div>
      ${o.minM && m != null && m < o.minM ? `<div class="drug-result"><span class="na">Nicht unter ${o.minM} Monaten</span></div>` : `<div class="drug-result"><span class="drug-amount">${fmt(laMax(laKg(mx, o, ctx()), w, o))} mg${o.abs && laKg(mx, o, ctx()) * w > o.abs ? '<span class="flag max">Höchstdosis</span>' : ''}</span></div>
      <div class="drug-note">${cs.map(c => `${fmtMl(laMax(laKg(mx, o, ctx()), w, o) / (c * 10))} ml ${de(c, 3)} %`).join(' · ')}${o.abs ? ` · absolut max. ${o.abs} mg` : ''}</div>`}${srcHTML(o) + glHTML(o) ? `<div class="drug-more" data-glbox="la_${n}"${openGl[`la_${n}`] === true ? '' : ' hidden'}>${srcHTML(o)}${glHTML(o)}</div>` : ''}</div></div>`).join('')}</div>
  <p class="disclaimer">Maximaldosis für Einzelgabe bzw. in 6 h. Bei FG, NG und kritisch kranken SG ggf. geringere Maximaldosis kalkulieren! Mehrere Lokalanästhetika addieren.</p>`;
}

/* ---------- Einleitung ---------- */
const IND_SLOTS = [
  { k: 'opi', title: '1. Opioid', opts: ['sufen', 'fenta', 'remi', 'alfen'] },
  { k: 'hyp', title: '2. Hypnotikum', opts: ['propofol', 'esket_iv', 'thio', 'etomidat'] },
  { k: 'rel', title: '3. Relaxans', opts: ['roc', 'cis', 'miva', 'succi', 'none'] },
];
const indSel = { hyp: 'propofol', opi: 'sufen', rel: 'roc' };
const SHORT = { propofol: 'Propofol', esket_iv: 'Esketamin', thio: 'Thiopental', etomidat: 'Etomidat', sufen: 'Sufentanil', fenta: 'Fentanyl', remi: 'Remifentanil', alfen: 'Alfentanil', roc: 'Rocuronium', cis: 'Cisatracurium', miva: 'Mivacurium', succi: 'Succinylcholin', none: 'Keins' };
// Weitere Karten nur für Suche und Reiter Medikamente (Werte wie in den Reitern Notfall und Regional)
const EXTRA = [
  { id: 'x_gluc', cat: 'notfall', iso: C.oth, name: 'Glukose 10 % (Hypoglykämie)', route: 'i.v.', ...W(2, 2, 'ml'), label: '2 ml/kg (= 0,2 g/kg)', card: '2–5 ml/kg Glukose 20 %', gl: 'ERC 2025: 0,2 g/kg, BZ nach 5–10 min kontrollieren, ggf. wiederholen.' },
  { id: 'x_insglu', show: true, cat: 'notfall', iso: C.oth, name: 'Glukose-Insulin (Hyperkaliämie)', route: 'i.v.', ...W(5, 5, 'ml'), label: '5 ml/kg über 10 min', note: '500 ml G10 % + 10 IE Insulin' },
  { id: 'x_bic', warn: 'Nicht routinemäßig bei Reanimation · < 2 Jahre nur 4,2 % · max. 5 mmol/kg/Tag', cat: 'notfall', iso: C.oth, name: 'Na-HCO₃ 8,4 %', route: 'i.v.', ...W(1, 1, 'mmol'), conc: 1, cu: 'mmol/ml', label: 'initial bis 1 mmol/kg', note: '½-Korrektur: BE × kg × 0,3 = ml 4,2 %', gl: 'ERC 2025: nicht routinemäßig bei Reanimation. Fachinfo: unter 2 Jahren nur 4,2 % (1:1 verdünnt, doppeltes Volumen), max. 5 mmol/kg/Tag.' },
  ...LAS.map(([n, mx, cs, o = {}]) => ({ id: `la_${n}`, cat: 'la', show: true, iso: C.la, name: n, route: 'regional', unit: 'mg', max: o.abs, minM: o.minM, warn: `Mehrere LA addieren${o.minM ? ` · Nicht < ${o.minM} Monaten` : ''}`, card: o.card, src: o.src,
    dyn: c => { const k = laKg(mx, o, c); return { ...W(k, k, 'mg'), label: `${de(k, 1)} mg/kg` }; },
    glHead: 'Hinweis', gl: `Maximaldosis für Einzelgabe bzw. in 6 h. Bei FG, NG und kritisch kranken SG ggf. weniger.${o.gl ? ` ${o.gl}` : ''}`, kgHead: 'Maximal pro kg',
    extra: c => cs.map(p => `${fmtMl(laMax(laKg(mx, o, c), c.weight, o) / (p * 10))} ml ${de(p, 3)} %`).join(' · ') + (o.abs ? ` · absolut max. ${o.abs} mg` : '') })),
  { id: 'clon_reg', cat: 'la', iso: C.dilat, name: 'Clonidin (Adjuvans Regional)', route: 'regional', ...W(0.5, 1, 'µg'), minM: 6, label: '0,5–1 µg/kg (≥ 6 m)', src: [['Kinderformularium', '0,5–1 µg/kg, 2 µg/kg nur wenn Sedierung erwünscht', true], ['Taschenkarte', '2 µg/kg']] },
];
// Katecholamine & Co.: nur Perfusor, Stufen = Bereich und Voreinstellung aus PUMPS
const VASO = PUMPS.filter(p => p.grp !== 'Anästhesie').map(p => {
  const ends = p.range.split('–').map(num);
  return { id: `v_${p.id}`, cat: 'vaso', iso: p.id === 'p_adr' ? C.adr : null, name: p.name, route: 'i.v.', perf: `${p.range} ${p.ru}`, pump: p.id, src: p.src, rates: [...new Set([ends[0], p.rate, ends[1]])].sort((a, b) => a - b) };
});
const ALL = [...DRUGS, ...EMERGENCY.map(d => ({ ...d, cat: 'notfall' })), ...EXTRA, ...VASO];
const drugById = id => ALL.find(d => d.id === id);
function indBodyHTML() {
  const m = state.ageMonths, w = state.weight, row = rowFor(m, state.fg);
  const c = ctx();
  const q = state.indQ.trim().toLowerCase();
  if (q) {
    const hits = ALL.filter(d => matchDrug(d, q));
    if (!hits.length) return `<div class="card empty"><div class="empty-title">Nichts gefunden</div>Suchbegriff ändern oder leeren.</div>`;
    return `<h2>${hits.length} Treffer</h2><div class="card">${hits.map(d => drugHTML(d, c)).join('')}</div>`;
  }
  let html = '';

  // Atemweg kompakt
  const t = (label, val, unit = '') => `<div class="tile"><div class="tile-label">${label}</div><div class="tile-value">${val != null ? esc(val) : '<span class="na">–</span>'}${val != null && unit ? `<small>${unit}</small>` : ''}</div></div>`;
  if (row) {
    const a = airwayVals(row, m, w);
    html += `<h2>Atemweg · ${esc(a.src)}</h2><div class="grid2">
      ${t('Tubus mit Cuff', a.mit, 'mm')}${t('Tubus ohne Cuff', a.ohne, 'mm')}
      ${t('Länge oral', a.oral, 'cm')}${t('Larynxmaske', row.lma)}
    </div>`;
  }

  // Einleitung mit Auswahl
  html += `<h2>Einleitung i.v.</h2>`;
  for (const sl of IND_SLOTS) {
    const chips = sl.opts.map(o => `<button class="chip ${indSel[sl.k] === o ? 'active' : ''}" data-ind="${sl.k}" data-opt="${o}">${SHORT[o]}</button>`).join('');
    const sel = indSel[sl.k];
    const body = sel === 'none' ? `<div class="drug"><div class="drug-body"><div class="drug-head"><div class="drug-name">Kein Relaxans</div></div><div class="drug-note">z. B. Larynxmaske oder Intubation ohne Relaxierung</div></div></div>` : drugHTML(drugById(sel), c);
    html += `<div class="ind-slot"><div class="ind-title">${sl.title}</div><div class="chips">${chips}</div><div class="card">${body}</div></div>`;
  }

  // Prophylaxe & Analgesie
  html += `<h2>PONV-Prophylaxe & Analgesie</h2><div class="card">${['dexa_p', 'ondan', 'metam'].map(id => drugHTML(drugById(id), c)).join('')}</div>`;

  // Bereithalten
  html += `<h2>Bereithalten</h2><div class="card">${['e_atro', 'succi', 'e_adr'].filter(id => !(id === 'succi' && indSel.rel === 'succi')).map(id => drugHTML(drugById(id), c)).join('')}</div>`;

  // Beatmung & Infusion
  html += `<h2>Beatmung & Infusion</h2><div class="card">
    ${w ? `<div class="row"><span class="row-label">Tidalvolumen 6–8 ml/kg</span><span class="row-value">${fmt(6 * w)}–${fmt(8 * w)} ml</span></div>` : ''}
    ${row ? `<div class="row"><span class="row-label">Beatmungsfrequenz</span><span class="row-value">${esc(row.beat)} /min</span></div>` : ''}
    <div class="row"><span class="row-label">PEEP · Paw</span><span class="row-value">3–5 · 13–20 mbar</span></div>
    ${w ? `<div class="row"><span class="row-label">Intraop. Infusion 10 ml/kg/h</span><span class="row-value">${fmt(10 * w)} ml/h</span></div>
    <div class="row"><span class="row-label">Erhaltung 4-2-1</span><span class="row-value">${fmt(w <= 10 ? 4 * w : w <= 20 ? 40 + 2 * (w - 10) : 60 + (w - 20))} ml/h</span></div>` : ''}
  </div>`;
  if (row) html += `<h2>Normwerte · ${esc(row.label)}</h2><div class="card">
      <div class="row"><span class="row-label">HF · RR sys · AF</span><span class="row-value">${row.hf} · ${rrText(row, m)} · ${row.af}</span></div></div>`;
  // Ausleitung
  html += `<h2>Ausleitung</h2><div class="card">${['piri', 'ibu', 'clon_iv', 'dexmed_iv'].map(drugById).map(d => drugHTML(d, c)).join('')}</div>`;
  return html;
}
function induction() {
  return `${searchHTML('indSearch', state.indQ)}<div id="indBody">${indBodyHTML()}</div>`;
}

/* ---------- Render ---------- */
const VIEWS = { einleitung: induction, atemweg: airway, medikamente: meds, notfall: emergency, infusion, regional };
function render(only) {
  renderStatus();
  for (const k of Object.keys(VIEWS)) if (!only || only === k) $(`#view-${k}`).innerHTML = VIEWS[k]();
}
function renderMedList() {
  const tmp = document.createElement('div');
  tmp.innerHTML = meds();
  $('#medList').innerHTML = tmp.querySelector('#medList').innerHTML;
  $$('.chip').forEach(c => c.classList.toggle('active', c.dataset.cat === state.cat));
}

/* ---------- Events ---------- */
['ageY', 'ageM', 'weight'].forEach(id => $('#' + id).addEventListener('input', () => { readInputs(); render(); }));
$('#reset').addEventListener('click', () => {
  ['ageY', 'ageM', 'weight'].forEach(id => $('#' + id).value = '');
  state.fg = false; state.be = ''; state.kof = '';
  readInputs(); render(); $('#ageY').focus();
});
$('.tabbar').addEventListener('click', e => {
  const b = e.target.closest('button[data-tab]'); if (!b) return;
  state.tab = b.dataset.tab;
  $$('.tabbar button').forEach(x => { const on = x === b; x.classList.toggle('active', on); on ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current'); });
  $$('.view').forEach(v => v.hidden = v.dataset.view !== state.tab);
  window.scrollTo({ top: 0 });
});
$('#main').addEventListener('click', e => {
  const ic = e.target.closest('[data-ind]');
  if (ic) { indSel[ic.dataset.ind] = ic.dataset.opt; render('einleitung'); return; }
  const chip = e.target.closest('.chip');
  if (chip) { state.cat = chip.dataset.cat; renderMedList(); return; }
  const fg = e.target.closest('[data-fg]');
  if (fg) { state.fg = fg.dataset.fg === '1'; readInputs(); render(); return; }
  const gl = e.target.closest('[data-gl]');
  if (gl) {
    const id = gl.dataset.gl, on = openGl[id] = !openGl[id];
    $$(`[data-gl="${id}"]`).forEach(b => b.setAttribute('aria-expanded', on));
    $$(`[data-glbox="${id}"]`).forEach(b => { b.hidden = !on; });
    return;
  }
  const clr = e.target.closest('[data-clear]');
  if (clr) { const i = $('#' + clr.dataset.clear); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); return; }
  const ml = e.target.closest('[data-conc]');
  if (ml) openConc(ml.dataset.conc, 'pumpconc' in ml.dataset);
});
$('#main').addEventListener('input', e => {
  const t = e.target, w = state.weight;
  if (t.id === 'search') { state.q = t.value; renderMedList(); return; }
  if (t.id === 'indSearch') { state.indQ = t.value; $('#indBody').innerHTML = indBodyHTML(); return; }
  if (t.id === 'beInput') {
    state.be = t.value; const be = num(t.value);
    $('#bicOut').textContent = isFinite(be) ? bicTxt(Math.abs(be) * w * 0.3) : '–'; return;
  }
  if (t.id === 'kofInput') { state.kof = t.value; $('#bpOut').innerHTML = bpRows(4 * w * num(t.value)); return; }
  if (t.id === 'hbStart' || t.id === 'hbMin') {
    const v = num(t.value); if (t.id === 'hbStart') hbStart = v; else hbMin = v;
    const mabl = hbStart > hbMin && hbStart > 0 ? 80 * w * (hbStart - hbMin) / hbStart : NaN;
    $('#mabl').textContent = isFinite(mabl) ? `${fmt(mabl)} ml` : '–'; return;
  }
  if (t.dataset.pump) {
    const p = pumpById(t.dataset.pump), s = pumpSt(p);
    s[t.dataset.k] = num(t.value);
    $(`[data-pumpout="${p.id}"]`).textContent = `${fmtMl(pumpMlh(p, s, w))} ml/h`;
    $(`[data-pumpdose="${p.id}"]`).textContent = pumpDose(p, s, w);
    if (t.dataset.k === 'conc') { render('medikamente'); render('einleitung'); }
  }
});

/* Konzentrations-Dialog: Bolus und, falls vorhanden, Perfusor einer Karte */
let concTarget = null;
function openConc(id, focusPump) {
  const d = drugById(id);
  if (!d) return;
  const pump = pumpById(d.pump);
  concTarget = d;
  $('#concTitle').textContent = `${d.name} ${d.route}`;
  $('#concSub').textContent = `Standard: ${[d.conc && `${pump ? 'Bolus ' : ''}${fmt(d.conc)} ${d.cu}`, pump && `Perfusor ${fmt(pump.conc)} ${pump.cu}`].filter(Boolean).join(', ')}. Gilt bis zum Schließen der App.`;
  $('#concBolus').hidden = !d.conc;
  $('#concPerf').hidden = !pump;
  $('#concBolusName').textContent = pump ? 'Bolus' : 'Konzentration';
  if (d.conc) { $('#concInput').value = concOf(d); $('#concUnit').textContent = d.cu; }
  if (pump) { $('#concPerfInput').value = pumpSt(pump).conc; $('#concPerfUnit').textContent = pump.cu; }
  $('#concDialog').showModal();
  setTimeout(() => $(focusPump || !d.conc ? '#concPerfInput' : '#concInput').select(), 50);
}
// Enter speichert (sonst löst der Browser den ersten Knopf „Standard“ aus)
$('#concDialog').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#concDialog').close('ok'); }
});
$('#concDialog').addEventListener('close', () => {
  const v = $('#concDialog').returnValue, d = concTarget;
  if (!d) return;
  const pump = pumpById(d.pump), n = num($('#concInput').value), np = num($('#concPerfInput').value);
  if (v === 'ok') {
    if (d.conc && n > 0) { if (n === d.conc) delete concOverrides[d.id]; else concOverrides[d.id] = n; }
    if (pump && np > 0) pumpSt(pump).conc = np;
  } else if (v === 'default') {
    delete concOverrides[d.id];
    if (pump) pumpSt(pump).conc = pump.conc;
  }
  concTarget = null;
  render('medikamente'); render('notfall'); render('einleitung'); render('infusion');
});

readInputs(); render();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {}
}
