// Siftlanding interactive demo. Runs entirely in the browser on fictional sample data.
// Nothing here calls an API, an AI model or AWS. Explanations are scripted for the demo.
(function () {
  'use strict';

  var CONTRACTS = {
    'Sample Carrier A': { ref: 'Sample rate agreement A', free: '2 h', rate: 75, rules: [
      ['Detention', '2 h free time, then $75.00/h in 15-min increments, rounded up', '§4.2'],
      ['Missed appointment', 'No detention if carrier arrives more than 30 min late', '§4.4'],
      ['Fuel surcharge', 'Per-mile table keyed to weekly DOE diesel average', 'Sched. B'],
      ['Lumper', 'Pass-through at receipt amount; receipt required', '§5.1']] },
    'Sample Carrier B': { ref: 'Sample rate agreement B', free: '2 h', rate: 60, rules: [
      ['Detention', '2 h free time, then $60.00/h in 15-min increments, rounded up', '§3.1'],
      ['Missed appointment', 'No detention if carrier arrives more than 30 min late', '§3.3'],
      ['Lumper', 'Pass-through at receipt amount; receipt required', '§5.1'],
      ['Driver assist', 'Not billable when a lumper service unloads the trailer', '§5.4']] },
    'Sample Carrier C': { ref: 'Sample rate agreement C', free: '2 h', rate: 70, rules: [
      ['Detention', '2 h free time, then $70.00/h in 15-min increments, rounded up', '§2.5'],
      ['Lumper', 'Pass-through at receipt amount; receipt required', '§2.9']] }
  };

  var RECORDS = [
    {
      id: 'DEMO-INV-2041', carrier: 'Sample Carrier A', bol: 'DEMO-B101', origin: 'Demo Foods Co., Fresno CA', dest: 'Northfield Yard · DC-03',
      mode: 'Reefer · 34°F', miles: 742, date: 'Week 47',
      lines: [
        { id: 'LH', type: 'Linehaul', billed: 2180.00, billedCalc: 'Lane rate', payable: 2180.00, payableCalc: 'Lane rate, Sched. A', state: 'ok', clause: 'Sched. A',
          evidence: [['Rate agreement', 'Sched. A lane rate Fresno → Northfield: $2,180.00']] },
        { id: 'FSC', type: 'Fuel surcharge', billed: 437.78, billedCalc: '742 mi × $0.59', payable: 385.84, payableCalc: '742 mi × $0.52', state: 'over', clause: 'Sched. B',
          evidence: [['Invoice', 'Week 47 · 742 mi billed at $0.59/mi'], ['Fuel table', 'DOE avg $3.87 → bracket $3.85–$3.89 → $0.52/mi'], ['Fuel table', '$0.59/mi is the bracket for $4.25–$4.29']] },
        { id: 'DET', type: 'Detention', billed: 262.50, billedCalc: '3.5 h × $75.00', payable: 56.25, payableCalc: '0.75 h × $75.00', state: 'over', clause: '§4.2',
          evidence: [['Appointment', '08:00'], ['Gate log', 'In 08:02 · Out 10:41 · dwell 2 h 39 m'], ['BOL DEMO-B101', 'Handwritten "0802" in, "1041 · JR" out (conf. 0.97 / 0.94)'], ['Calculation', '2 h 39 m − 2 h free = 39 m → 0.75 h (15-min increments)']] },
        { id: 'LUM', type: 'Lumper', billed: 185.00, billedCalc: 'Receipt pass-through', payable: 185.00, payableCalc: 'Receipt DEMO-L-5512', state: 'ok', clause: '§5.1',
          evidence: [['Lumper receipt DEMO-L-5512', '$185.00 · 22 pallets (conf. 0.99)']] }
      ],
      explain: [
        ['Why was this invoice flagged?', 'Two charges don\'t reconcile. Detention was billed at 3.5 hours, but the gate log and the handwritten BOL times both show 2 h 39 m on site. After the 2-hour free time in §4.2, 39 minutes rounds up to 0.75 h, so $56.25 is payable. Fuel surcharge was billed at $0.59/mi; for the week\'s diesel average of $3.87, Schedule B gives $0.52/mi.', 'Gate log Northfield Yard · BOL DEMO-B101 · Agreement A §4.2, Sched. B'],
        ['What evidence was used?', 'The carrier invoice, BOL DEMO-B101 (handwritten in/out times), the Northfield Yard gate log export, lumper receipt DEMO-L-5512, and Sample rate agreement A sections 4.2, 5.1 and Schedules A and B.', 'Documents attached to shipment DEMO-B101'],
        ['What would change this result?', 'A gate log or signed BOL showing a later departure would raise payable detention. A different diesel average for the invoice week would change the fuel bracket. The amounts are recalculated by rules, not by the model, if the evidence changes.', 'Agreement A §4.2, Sched. B']
      ]
    },
    {
      id: 'DEMO-INV-2042', carrier: 'Sample Carrier B', bol: 'DEMO-B102', origin: 'Demo Beverage Co., Modesto CA', dest: 'Larkspur Cold DC',
      mode: 'Reefer · 36°F', miles: 268, date: 'Week 47',
      lines: [
        { id: 'LH', type: 'Linehaul', billed: 1640.00, billedCalc: 'Lane rate', payable: 1640.00, payableCalc: 'Lane rate, Sched. A', state: 'ok', clause: 'Sched. A',
          evidence: [['Rate agreement', 'Sched. A lane rate Modesto → Larkspur: $1,640.00']] },
        { id: 'DET', type: 'Detention', billed: 120.00, billedCalc: '2.0 h × $60.00', payable: 0, payableCalc: 'Not payable: late arrival', state: 'over', clause: '§3.3',
          evidence: [['Appointment', '11:00'], ['Gate log', 'In 13:47 · Out 16:30'], ['Calculation', 'Arrived 2 h 47 m after appointment; §3.3 excludes detention when more than 30 min late']] },
        { id: 'LUM', type: 'Lumper', billed: 240.00, billedCalc: 'Receipt pass-through', payable: 210.00, payableCalc: 'Corrected receipt amount', state: 'over', clause: '§5.1',
          evidence: [['Lumper receipt DEMO-L-5520', 'Printed $240.00, struck through'], ['Lumper receipt DEMO-L-5520', 'Handwritten correction $210.00 (conf. 0.88), confirmed by Demo Reviewer']] }
      ],
      explain: [
        ['Why was this invoice flagged?', 'Detention isn\'t payable on this load: the truck arrived at 13:47 for an 11:00 appointment, and §3.3 excludes detention when the carrier is more than 30 minutes late. The lumper charge used the printed $240.00, but the receipt was corrected by hand to $210.00.', 'Gate log Larkspur Cold DC · Receipt DEMO-L-5520 · Agreement B §3.3, §5.1'],
        ['What evidence was used?', 'The appointment record, the Larkspur Cold DC gate log, lumper receipt DEMO-L-5520 (printed and handwritten amounts), and Sample rate agreement B sections 3.3 and 5.1.', 'Documents attached to shipment DEMO-B102'],
        ['What would change this result?', 'A rescheduled appointment time agreed by the receiver would remove the late-arrival exclusion. If the $210.00 handwritten value is rejected on review, the lumper line would reconcile at $240.00.', 'Agreement B §3.3']
      ]
    },
    {
      id: 'DEMO-INV-2043', carrier: 'Sample Carrier A', bol: 'DEMO-B103', origin: 'Demo Foods Co., Fresno CA', dest: 'Eastgate Cross-dock',
      mode: 'Dry van', miles: 310, date: 'Week 47',
      lines: [
        { id: 'LH', type: 'Linehaul', billed: 980.00, billedCalc: 'Lane rate', payable: 980.00, payableCalc: 'Lane rate, Sched. A', state: 'ok', clause: 'Sched. A',
          evidence: [['Rate agreement', 'Sched. A lane rate Fresno → Eastgate: $980.00']] },
        { id: 'FSC', type: 'Fuel surcharge', billed: 161.20, billedCalc: '310 mi × $0.52', payable: 161.20, payableCalc: '310 mi × $0.52', state: 'ok', clause: 'Sched. B',
          evidence: [['Fuel table', 'DOE avg $3.87 → $0.52/mi']] },
        { id: 'DET', type: 'Detention', billed: 75.00, billedCalc: '1.0 h × $75.00', payable: 75.00, payableCalc: '1.0 h × $75.00', state: 'ok', clause: '§4.2',
          evidence: [['Appointment', '08:00'], ['Gate log', 'In 07:58 · Out 10:58 · dwell 3 h 00 m'], ['Calculation', '3 h 00 m − 2 h free = 1.0 h']] }
      ],
      explain: [
        ['Why was this invoice flagged?', 'It wasn\'t. Every charge reconciles with the evidence and Sample rate agreement A, including one hour of detention supported by the gate log. It can be cleared for payment.', 'Gate log Eastgate Cross-dock · Agreement A §4.2, Sched. A, Sched. B'],
        ['What evidence was used?', 'The carrier invoice, BOL DEMO-B103, the Eastgate Cross-dock gate log, and Sample rate agreement A.', 'Documents attached to shipment DEMO-B103'],
        ['What would change this result?', 'Nothing outstanding. If a corrected invoice arrives, it is audited again from the start.', 'n/a']
      ]
    },
    {
      id: 'DEMO-INV-2044', carrier: 'Sample Carrier C', bol: 'DEMO-B104', origin: 'Demo Pharma Supply, Reno NV', dest: 'Northfield Yard · DC-03',
      mode: 'Reefer · 41°F', miles: 455, date: 'Week 47',
      lines: [
        { id: 'LH', type: 'Linehaul', billed: 1320.00, billedCalc: 'Lane rate', payable: 1320.00, payableCalc: 'Lane rate', state: 'ok', clause: 'Sched. 1',
          evidence: [['Rate agreement', 'Sched. 1 lane rate Reno → Northfield: $1,320.00']] },
        { id: 'DET', type: 'Detention', billed: 140.00, billedCalc: '2.0 h × $70.00', payable: null, payableCalc: 'Cannot calculate: departure missing', state: 'review', clause: '§2.5',
          evidence: [['Appointment', '14:00'], ['Gate log', 'In 13:55 · Out: no entry'], ['BOL DEMO-B104', 'Departure field illegible (conf. 0.38)'], ['Calculation', 'Not performed. Missing departure time is not estimated']] }
      ],
      explain: [
        ['Why wasn\'t detention calculated?', 'The BOL departure time is illegible and the Northfield Yard gate log has no departure entry for this load. Without a departure time, dwell can\'t be calculated, so the charge is marked Needs review rather than estimated.', 'BOL DEMO-B104 (departure field, confidence 0.38) · Gate log DEMO-G-7712'],
        ['What evidence was used?', 'The carrier invoice, BOL DEMO-B104, the Northfield Yard gate log, and Sample rate agreement C §2.5.', 'Documents attached to shipment DEMO-B104'],
        ['What would change this result?', 'A legible signed POD, a corrected gate-log entry or the carrier\'s ELD departure record would let the rule calculate payable detention. Until then, the line stays on hold.', 'Agreement C §2.5']
      ]
    },
    {
      id: 'DEMO-INV-2045', carrier: 'Sample Carrier B', bol: 'DEMO-B105', origin: 'Demo Beverage Co., Modesto CA', dest: 'Larkspur Cold DC',
      mode: 'Reefer · 36°F', miles: 268, date: 'Week 47',
      lines: [
        { id: 'LH', type: 'Linehaul', billed: 1450.00, billedCalc: 'Lane rate', payable: 1450.00, payableCalc: 'Lane rate, Sched. A', state: 'ok', clause: 'Sched. A',
          evidence: [['Rate agreement', 'Sched. A lane rate Modesto → Larkspur (26 pallets): $1,450.00']] },
        { id: 'DA', type: 'Driver assist', billed: 150.00, billedCalc: 'Flat fee', payable: 0, payableCalc: 'Not payable: lumper unloaded', state: 'over', clause: '§5.4',
          evidence: [['Lumper receipt DEMO-L-5531', 'Facility lumper crew unloaded 26 pallets, paid by consignee'], ['BOL DEMO-B105', 'Stamp "LUMPER" at receiving (conf. 0.92)'], ['Rule', '§5.4: driver assist not billable when lumper service unloads']] }
      ],
      explain: [
        ['Why was this invoice flagged?', 'The carrier billed $150.00 for driver assist, but lumper receipt DEMO-L-5531 and the receiving stamp on the BOL show the facility\'s lumper crew unloaded the trailer. Under §5.4, driver assist isn\'t billable in that case.', 'Receipt DEMO-L-5531 · BOL DEMO-B105 stamp · Agreement B §5.4'],
        ['What evidence was used?', 'The carrier invoice, BOL DEMO-B105 (receiving stamp), lumper receipt DEMO-L-5531, and Sample rate agreement B §5.4.', 'Documents attached to shipment DEMO-B105'],
        ['What would change this result?', 'Evidence that the driver unloaded part of the trailer separately, such as a split receipt, would make part of the charge payable.', 'Agreement B §5.4']
      ]
    }
  ];

  // ---------- helpers ----------
  var money = function (n) { return n === null ? '—' : '$' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var byId = function (id) { for (var i = 0; i < RECORDS.length; i++) if (RECORDS[i].id === id) return RECORDS[i]; return null; };
  function totals(r) {
    var billed = 0, payable = 0, variance = 0, review = false;
    r.lines.forEach(function (l) {
      billed += l.billed;
      if (l.payable === null) { review = true; } else { payable += l.payable; if (l.state === 'over') variance += l.billed - l.payable; }
    });
    return { billed: billed, payable: payable, variance: Math.round(variance * 100) / 100, review: review };
  }
  function auditState(r) {
    if (r.lines.some(function (l) { return l.state === 'review'; })) return 'review';
    if (r.lines.some(function (l) { return l.state === 'over'; })) return 'over';
    return 'ok';
  }
  var STATE_LABEL = { over: ['flag-over', 'Variance'], review: ['flag-review', 'Needs review'], ok: ['flag-ok', 'Reconciled'] };
  var DECISION_LABEL = { disputed: 'Marked for dispute', cleared: 'Cleared for payment', evidence: 'Evidence requested' };
  function flag(state) { var s = STATE_LABEL[state]; return '<span class="flag ' + s[0] + '">' + s[1] + '</span>'; }
  function now() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }

  // ---------- state ----------
  var app = document.getElementById('demo-app');
  if (!app) return;
  var state = { view: 'queue', record: RECORDS[0].id, line: null, q: 0, decisions: {}, log: {} };

  function readUrl() {
    var p = new URLSearchParams(location.search);
    var rec = p.get('record');
    state.record = rec && byId(rec) ? rec : RECORDS[0].id;
    var v = p.get('view');
    state.view = v === 'packet' || v === 'leakage' ? v : 'queue';
    if (state.view === 'packet' && state.decisions[state.record] !== 'disputed') state.view = 'queue';
    state.line = null; state.q = 0;
  }
  function writeUrl(push) {
    var p = new URLSearchParams();
    if (state.view === 'leakage') p.set('view', 'leakage');
    else { p.set('record', state.record); if (state.view === 'packet') p.set('view', 'packet'); }
    var url = location.pathname + '?' + p.toString();
    if (push) history.pushState(null, '', url); else history.replaceState(null, '', url);
  }
  function addLog(id, text) { (state.log[id] = state.log[id] || []).push([now(), text]); }

  // ---------- views ----------
  function topbar() {
    return '<div class="demo-topbar"><div class="demo-tabs" role="tablist" aria-label="Demo views">' +
      '<button role="tab" type="button" data-view="queue" aria-selected="' + (state.view !== 'leakage') + '">Review queue</button>' +
      '<button role="tab" type="button" data-view="leakage" aria-selected="' + (state.view === 'leakage') + '">Leakage <span class="tag tag-roadmap">Roadmap preview</span></button>' +
      '</div><span class="tag tag-sample">Demo · Sample data</span></div>';
  }

  function queue() {
    return '<nav class="demo-queue" aria-label="Sample invoices"><h2 class="demo-h">Invoices <span class="muted">(' + RECORDS.length + ')</span></h2><ul>' +
      RECORDS.map(function (r) {
        var t = totals(r), st = auditState(r), dec = state.decisions[r.id];
        return '<li><button type="button" class="q-item' + (r.id === state.record ? ' is-active' : '') + '" data-record="' + r.id + '"' + (r.id === state.record ? ' aria-current="true"' : '') + '>' +
          '<span class="q-top"><span class="mono">' + r.id + '</span><span class="mono">' + money(t.billed) + '</span></span>' +
          '<span class="q-sub">' + esc(r.carrier) + ' → ' + esc(r.dest) + '</span>' +
          '<span class="q-flags">' + flag(st) + (dec ? '<span class="q-dec">' + DECISION_LABEL[dec] + '</span>' : '') + '</span>' +
          '</button></li>';
      }).join('') + '</ul></nav>';
  }

  function detail(r) {
    var t = totals(r), st = auditState(r), dec = state.decisions[r.id];
    var sel = state.line || (r.lines.filter(function (l) { return l.state !== 'ok'; })[0] || r.lines[0]).id;
    var line = r.lines.filter(function (l) { return l.id === sel; })[0];
    var c = CONTRACTS[r.carrier];
    var rows = r.lines.map(function (l) {
      var v = l.payable === null ? '—' : money(l.billed - l.payable);
      return '<tr class="' + (l.id === sel ? 'is-sel' : '') + '"><td><button type="button" class="line-btn" data-line="' + l.id + '" aria-pressed="' + (l.id === sel) + '">' + esc(l.type) + '</button><small>' + esc(l.billedCalc) + '</small></td>' +
        '<td class="num">' + money(l.billed) + '</td><td class="num">' + money(l.payable) + '</td><td class="num">' + v + '</td><td>' + flag(l.state) + '</td></tr>';
    }).join('');
    var actions = '';
    if (!dec) {
      if (st === 'over') actions = '<button type="button" class="btn btn-primary btn-sm" data-act="dispute">Mark variances for dispute</button>';
      else if (st === 'ok') actions = '<button type="button" class="btn btn-primary btn-sm" data-act="clear">Clear for payment</button>';
      else actions = '<button type="button" class="btn btn-primary btn-sm" data-act="evidence">Request missing evidence</button>';
    } else if (dec === 'disputed') {
      actions = '<button type="button" class="btn btn-primary btn-sm" data-act="packet">Build dispute packet →</button>';
    }
    if (dec) actions += '<button type="button" class="btn btn-ghost btn-sm" data-act="reset">Undo decision</button>';
    var log = (state.log[r.id] || []).map(function (e) { return '<div class="tl-item"><span>' + esc(e[1]) + '</span><span class="tl-time">' + e[0] + '</span></div>'; }).join('');

    return '<div class="demo-main">' +
      '<div class="rec-head"><div><p class="sample-label">Demo · Sample data</p><h2 class="demo-h2 mono">' + r.id + '</h2>' +
      '<p class="rec-meta">' + esc(r.carrier) + ' · BOL ' + r.bol + ' · ' + esc(r.mode) + ' · ' + r.miles + ' mi</p>' +
      '<p class="rec-meta">' + esc(r.origin) + ' → ' + esc(r.dest) + '</p></div>' +
      '<div class="rec-status">' + flag(st) + (dec ? '<span class="q-dec">' + DECISION_LABEL[dec] + '</span>' : '') + '</div></div>' +
      '<dl class="rec-sum"><div><dt>Billed</dt><dd>' + money(t.billed) + '</dd></div><div><dt>Payable' + (t.review ? ' (excl. held)' : '') + '</dt><dd>' + money(t.payable) + '</dd></div>' +
      '<div class="' + (t.variance > 0 ? 'is-var' : '') + '"><dt>Variance</dt><dd>' + money(t.variance) + '</dd></div></dl>' +
      '<div class="table-scroll"><table class="ledger demo-lines"><caption class="sr-only">Charges on ' + r.id + '</caption><thead><tr><th>Charge</th><th class="num">Billed</th><th class="num">Payable</th><th class="num">Variance</th><th>Result</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="evidence"><div class="ev-col"><h3 class="demo-h">Evidence · ' + esc(line.type) + '</h3><ul class="ev-list">' +
      line.evidence.map(function (e) { return '<li><span class="mono">' + esc(e[0]) + '</span><span>' + esc(e[1]) + '</span></li>'; }).join('') + '</ul>' +
      '<p class="ev-calc"><span class="mono">Payable:</span> ' + esc(line.payableCalc) + (line.payable !== null ? ' = <strong>' + money(line.payable) + '</strong>' : '') + '</p></div>' +
      '<div class="ev-col"><h3 class="demo-h">Contract rules · ' + esc(c.ref) + '</h3><table class="rule-table"><tbody>' +
      c.rules.map(function (ru) { return '<tr' + (ru[2] === line.clause ? ' class="is-sel"' : '') + '><td>' + esc(ru[0]) + '<small>' + esc(ru[1]) + '</small></td><td class="clause">' + esc(ru[2]) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div>' +
      '<div class="rec-actions">' + actions + '<span class="muted act-note">Decisions are made by a person. In this demo you are "Demo Approver".</span></div>' +
      (log ? '<div class="rec-log"><h3 class="demo-h">Decision log</h3><div class="timeline">' + log + '</div></div>' : '') +
      '</div>';
  }

  function explain(r) {
    var q = r.explain[state.q] || r.explain[0];
    return '<aside class="demo-explain" aria-label="Explanations"><h2 class="demo-h">Explain</h2>' +
      '<p class="ex-note">Scripted sample explanation, not live AI output. Amounts come from rules, never from the explainer.</p>' +
      '<div class="ex-qs">' + r.explain.map(function (e, i) { return '<button type="button" class="ex-q" data-q="' + i + '" aria-pressed="' + (i === state.q) + '">' + esc(e[0]) + '</button>'; }).join('') + '</div>' +
      '<div class="chat" aria-live="polite"><div class="msg msg-q">' + esc(q[0]) + '</div><div class="msg msg-a">' + esc(q[1]) + '<span class="cite">Sources: ' + esc(q[2]) + '</span></div></div>' +
      '</aside>';
  }

  function packet(r) {
    var c = CONTRACTS[r.carrier], t = totals(r);
    var disputed = r.lines.filter(function (l) { return l.state === 'over'; });
    var docs = {};
    disputed.forEach(function (l) { l.evidence.forEach(function (e) { docs[e[0]] = 1; }); });
    return '<div class="packet-view"><div class="packet-actions no-print"><button type="button" class="btn btn-ghost btn-sm" data-act="back">← Back to invoice</button><button type="button" class="btn btn-primary btn-sm" data-act="print">Print / save as PDF</button></div>' +
      '<article class="packet-page"><div class="packet-watermark">DEMO · SAMPLE DATA</div>' +
      '<header class="pk-head"><div><p class="sample-label">Dispute packet · Demo · Sample data</p><h2>Billing dispute: ' + r.id + '</h2>' +
      '<p>To: ' + esc(r.carrier) + ' billing · Re: BOL ' + r.bol + ', ' + esc(r.origin) + ' → ' + esc(r.dest) + '</p></div>' +
      '<div class="pk-total"><span>Amount disputed</span><strong>' + money(t.variance) + '</strong></div></header>' +
      '<h3>Itemised variance</h3><table class="ledger"><thead><tr><th>Charge</th><th>Basis</th><th class="num">Billed</th><th class="num">Payable</th><th class="num">Disputed</th></tr></thead><tbody>' +
      disputed.map(function (l) { return '<tr><td>' + esc(l.type) + '</td><td>' + esc(c.ref) + ' ' + esc(l.clause) + '<br><small>' + esc(l.payableCalc) + '</small></td><td class="num">' + money(l.billed) + '</td><td class="num">' + money(l.payable) + '</td><td class="num">' + money(l.billed - l.payable) + '</td></tr>'; }).join('') +
      '</tbody></table>' +
      '<h3>Justification (draft for approver to edit)</h3><p>' + esc(r.explain[0][1]) + ' We ask that the invoice be corrected to ' + money(t.payable) + '. The supporting documents are attached.</p>' +
      '<h3>Attached evidence</h3><ul class="pk-docs">' + Object.keys(docs).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '<li>' + esc(c.ref) + ' (relevant sections)</li></ul>' +
      '<footer class="pk-foot">Prepared in the Siftlanding demo by Demo Approver. Fictional sample data; not a real dispute.</footer></article></div>';
  }

  function leakage() {
    function group(keyFn) {
      var m = {};
      RECORDS.forEach(function (r) { r.lines.forEach(function (l) { if (l.state === 'over') { var k = keyFn(r, l); m[k] = (m[k] || 0) + (l.billed - l.payable); } }); });
      RECORDS.forEach(function (r) { r.lines.forEach(function (l) { var k = keyFn(r, l); if (!(k in m) && l.type !== 'Linehaul') m[k] = 0; }); });
      return Object.keys(m).map(function (k) { return [k, Math.round(m[k] * 100) / 100]; }).sort(function (a, b) { return b[1] - a[1]; });
    }
    function chart(title, rows) {
      var max = Math.max.apply(null, rows.map(function (r) { return r[1]; })) || 1;
      return '<div class="card"><h3 class="demo-h">' + title + '</h3><div class="bar-chart">' + rows.map(function (r) {
        return '<div class="bar-row"><span>' + esc(r[0]) + '</span><div class="bar-track"><div class="bar-fill signal" style="width:' + (r[1] / max * 100).toFixed(1) + '%"></div></div><span class="mono">' + money(r[1]) + '</span></div>';
      }).join('') + '</div></div>';
    }
    var total = 0; RECORDS.forEach(function (r) { total += totals(r).variance; });
    return '<div class="leak"><div class="leak-head"><div><p class="sample-label">Roadmap preview · Demo · Sample data</p><h2 class="demo-h2">Variance across the demo set: ' + money(total) + '</h2>' +
      '<p class="muted">Carrier billing leakage analytics are on the roadmap, not in the initial pilot. This preview groups the five sample invoices; a real view would cover months of audited invoices.</p></div></div>' +
      '<div class="grid grid-3">' + chart('By carrier', group(function (r) { return r.carrier; })) + chart('By charge type', group(function (r, l) { return l.type; })) + chart('By facility', group(function (r) { return r.dest; })) + '</div></div>';
  }

  function render(focusSel) {
    var r = byId(state.record);
    var body;
    if (state.view === 'leakage') body = leakage();
    else if (state.view === 'packet') body = packet(r);
    else body = '<div class="demo-grid">' + queue() + detail(r) + explain(r) + '</div>';
    app.innerHTML = topbar() + body;
    document.title = (state.view === 'leakage' ? 'Leakage preview' : r.id + (state.view === 'packet' ? ' dispute packet' : '')) + ' · Live demo · Siftlanding';
    if (focusSel) { var el = app.querySelector(focusSel); if (el) el.focus(); }
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var id = state.record;
    if (b.dataset.view) { state.view = b.dataset.view; writeUrl(true); render('[data-view="' + b.dataset.view + '"]'); return; }
    if (b.dataset.record) { state.record = b.dataset.record; state.line = null; state.q = 0; state.view = 'queue'; writeUrl(true); render('[data-record="' + b.dataset.record + '"]'); return; }
    if (b.dataset.line) { state.line = b.dataset.line; render('[data-line="' + b.dataset.line + '"]'); return; }
    if (b.dataset.q) { state.q = +b.dataset.q; render('[data-q="' + b.dataset.q + '"]'); return; }
    switch (b.dataset.act) {
      case 'dispute': state.decisions[id] = 'disputed'; addLog(id, 'Variances marked for dispute · Demo Approver'); render('[data-act="packet"]'); break;
      case 'clear': state.decisions[id] = 'cleared'; addLog(id, 'Cleared for payment · Demo Approver'); render('[data-act="reset"]'); break;
      case 'evidence': state.decisions[id] = 'evidence'; addLog(id, 'Missing departure evidence requested from carrier · Demo Approver'); render('[data-act="reset"]'); break;
      case 'reset': addLog(id, 'Decision undone · Demo Approver'); delete state.decisions[id]; render(); break;
      case 'packet': addLog(id, 'Dispute packet built'); state.view = 'packet'; writeUrl(true); render('[data-act="print"]'); window.scrollTo(0, app.offsetTop - 90); break;
      case 'back': state.view = 'queue'; writeUrl(true); render(); break;
      case 'print': window.print(); break;
    }
  });

  window.addEventListener('popstate', function () { readUrl(); render(); });
  readUrl(); writeUrl(false); render();
})();
