(function () {
  'use strict';

  const { PRACTICE_EXERCISES, ACID_SCENARIOS, PROJECT_SCHEMA, SCHEMA_FIXES } = window.DB_DATA;
  const { evaluatePractice, evaluateAcid, applySchemaFixes } = window.DB_LOGIC;

  const state = {
    lang: 'tr',
    mode: 'practice',
    exIndex: 0,
    answers: {},
    completed: new Set(),
    revealed: new Set(),
    lastResult: null,
    acidPicked: {},
    activeFixes: new Set(),
    selectedTable: 'OBSERVATION'
  };

  const t = (obj) => (typeof obj === 'string' ? obj : obj[state.lang] || obj.tr);
  const tr = (trText, enText) => (state.lang === 'tr' ? trText : enText);

  const staticTexts = Array.from(document.querySelectorAll('[data-en]')).map((el) => ({
    el,
    tr: el.textContent,
    en: el.dataset.en
  }));
  const staticLabels = Array.from(document.querySelectorAll('[data-en-label]')).map((el) => ({
    el,
    tr: el.getAttribute('aria-label'),
    en: el.dataset.enLabel
  }));

  function currentExercise() {
    return PRACTICE_EXERCISES[state.exIndex];
  }

  function getAnswer(exId) {
    if (!state.answers[exId]) {
      state.answers[exId] = { pks: [], norm: '', offenders: [], cardinality: '' };
    }
    return state.answers[exId];
  }

  function toggleInArray(arr, value) {
    const idx = arr.indexOf(value);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(value);
  }

  function setMode(mode) {
    state.mode = mode;
    const isPractice = mode === 'practice';
    document.getElementById('tab-practice').setAttribute('aria-selected', String(isPractice));
    document.getElementById('tab-project').setAttribute('aria-selected', String(!isPractice));
    document.getElementById('view-practice').hidden = !isPractice;
    document.getElementById('view-project').hidden = isPractice;
    if (!isPractice) renderProject();
  }

  function setLang(next) {
    state.lang = next;
    document.documentElement.lang = next;
    document.getElementById('lang-toggle').textContent = next === 'tr' ? 'EN' : 'TR';
    for (const item of staticTexts) item.el.textContent = next === 'tr' ? item.tr : item.en;
    for (const item of staticLabels) item.el.setAttribute('aria-label', next === 'tr' ? item.tr : item.en);
    renderPractice();
    renderAcid();
    renderProject();
  }

  function renderExStrip() {
    const strip = document.getElementById('ex-strip');
    strip.innerHTML = '';
    PRACTICE_EXERCISES.forEach((ex, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ex-btn' + (idx === state.exIndex ? ' active' : '') + (state.completed.has(ex.id) ? ' done' : '');
      if (state.completed.has(ex.id)) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        btn.appendChild(dot);
      }
      const label = document.createElement('span');
      label.textContent = `${idx + 1}. ${ex.table}`;
      btn.appendChild(label);
      btn.addEventListener('click', () => {
        state.exIndex = idx;
        state.lastResult = null;
        renderPractice();
      });
      strip.appendChild(btn);
    });
    document.getElementById('practice-meter').textContent = `${state.completed.size} / ${PRACTICE_EXERCISES.length}`;
  }

  function renderSampleTable(ex) {
    const table = document.getElementById('ex-table');
    table.innerHTML = '';
    const thead = document.createElement('thead');
    const hrow = document.createElement('tr');
    for (const col of ex.columns) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = col;
      hrow.appendChild(th);
    }
    thead.appendChild(hrow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const showBad = state.revealed.has(ex.id);
    for (const row of ex.rows) {
      const trEl = document.createElement('tr');
      row.forEach((cell, cIdx) => {
        const td = document.createElement('td');
        td.textContent = cell;
        if (showBad && ex.offenders.includes(ex.columns[cIdx])) {
          td.className = 'bad-cell';
        }
        trEl.appendChild(td);
      });
      tbody.appendChild(trEl);
    }
    table.appendChild(tbody);
  }

  function makeChip(text, className, active, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip' + (active ? ` ${className}` : '');
    btn.setAttribute('aria-pressed', String(active));
    btn.textContent = text;
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderMiniEr(ex) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const count = ex.decomposed.length;
    const width = 520;
    const boxW = 112;
    const boxH = 44;
    const gap = Math.max(12, Math.floor((width - count * boxW) / (count + 1)));
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} 120`);
    svg.setAttribute('class', 'mini-er');

    const centers = {};
    ex.decomposed.forEach((tbl, i) => {
      const x = gap + i * (boxW + gap);
      const y = 36;
      centers[tbl.name] = { x: x + boxW / 2, y: y + boxH / 2, left: x, right: x + boxW };
    });

    for (const rel of ex.miniRelations) {
      const a = centers[rel.from];
      const b = centers[rel.to];
      if (!a || !b) continue;
      const line = document.createElementNS(svgNS, 'path');
      const midY = a.y < b.y ? a.y - 26 : 16;
      const d = `M ${a.x} 36 L ${a.x} ${midY} L ${b.x} ${midY} L ${b.x} 36`;
      line.setAttribute('d', d);
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', '#122038');
      line.setAttribute('stroke-width', '2');
      svg.appendChild(line);

      const lbl = document.createElementNS(svgNS, 'text');
      lbl.setAttribute('x', String((a.x + b.x) / 2));
      lbl.setAttribute('y', String(midY - 4));
      lbl.setAttribute('text-anchor', 'middle');
      lbl.setAttribute('font-size', '10');
      lbl.setAttribute('font-weight', '700');
      lbl.setAttribute('fill', '#1f7a53');
      lbl.textContent = rel.label;
      svg.appendChild(lbl);
    }

    ex.decomposed.forEach((tbl, i) => {
      const x = gap + i * (boxW + gap);
      const g = document.createElementNS(svgNS, 'g');
      const rect = document.createElementNS(svgNS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', '36');
      rect.setAttribute('width', String(boxW));
      rect.setAttribute('height', String(boxH));
      rect.setAttribute('rx', '4');
      rect.setAttribute('fill', '#122038');
      g.appendChild(rect);

      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('x', String(x + boxW / 2));
      text.setAttribute('y', '62');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('font-size', '11');
      text.setAttribute('font-weight', '700');
      text.setAttribute('fill', '#f2b705');
      text.textContent = tbl.name;
      g.appendChild(text);
      svg.appendChild(g);
    });

    const cap = document.createElementNS(svgNS, 'text');
    cap.setAttribute('x', String(width / 2));
    cap.setAttribute('y', '104');
    cap.setAttribute('text-anchor', 'middle');
    cap.setAttribute('font-size', '11');
    cap.setAttribute('fill', '#4b5a73');
    cap.textContent = tr('Hedef 3NF ilişki diyagramı', 'Target 3NF relationship diagram');
    svg.appendChild(cap);

    return svg;
  }

  function renderFeedback(ex) {
    const box = document.getElementById('practice-feedback');
    if (!state.lastResult) {
      box.hidden = true;
      return;
    }
    const r = state.lastResult;
    box.hidden = false;
    box.className = 'feedback ' + (r.score === 4 ? 'ok' : 'warn');
    const header = document.createElement('strong');
    header.textContent = tr(
      `Sonuç: ${r.score} / 4 doğru`,
      `Score: ${r.score} / 4 correct`
    );
    box.innerHTML = '';
    box.appendChild(header);

    const ul = document.createElement('ul');
    ul.className = 'feedback-list';
    const items = [
      {
        ok: r.checks.pk,
        label: tr('PK', 'PK'),
        msg: r.checks.pk
          ? r.details.pk.expected.join(', ')
          : tr(`Beklenen: ${r.details.pk.expected.join(', ')}`, `Expected: ${r.details.pk.expected.join(', ')}`)
      },
      {
        ok: r.checks.norm,
        label: tr('Normal Form', 'Normal Form'),
        msg: r.checks.norm
          ? r.details.norm.expected
          : tr(`Beklenen: ${r.details.norm.expected}`, `Expected: ${r.details.norm.expected}`)
      },
      {
        ok: r.checks.offenders,
        label: tr('Sorunlu sütunlar', 'Offending columns'),
        msg: r.checks.offenders
          ? r.details.offenders.expected.join(', ')
          : tr(
              `Eksik: ${r.details.offenders.missed.join(', ') || '-'} | Fazla: ${r.details.offenders.extra.join(', ') || '-'}`,
              `Missed: ${r.details.offenders.missed.join(', ') || '-'} | Extra: ${r.details.offenders.extra.join(', ') || '-'}`
            )
      },
      {
        ok: r.checks.cardinality,
        label: tr('ER Kardinalite', 'ER Cardinality'),
        msg: r.checks.cardinality
          ? r.details.cardinality.expected
          : tr(`Beklenen: ${r.details.cardinality.expected}`, `Expected: ${r.details.cardinality.expected}`)
      }
    ];
    for (const item of items) {
      const li = document.createElement('li');
      const tag = document.createElement('span');
      tag.className = item.ok ? 'badge-ok' : 'badge-bad';
      tag.textContent = (item.ok ? '[OK] ' : '[X] ') + item.label + ': ';
      li.appendChild(tag);
      li.appendChild(document.createTextNode(item.msg));
      ul.appendChild(li);
    }
    box.appendChild(ul);
  }

  function renderSolution(ex) {
    const hint = document.getElementById('solution-hint');
    const body = document.getElementById('solution-body');
    if (!state.revealed.has(ex.id)) {
      hint.hidden = false;
      body.hidden = true;
      return;
    }
    hint.hidden = true;
    body.hidden = false;
    body.innerHTML = '';

    const p = document.createElement('p');
    p.textContent = t(ex.explanation);
    body.appendChild(p);

    const fdTitle = document.createElement('strong');
    fdTitle.style.display = 'block';
    fdTitle.style.marginTop = '14px';
    fdTitle.textContent = tr('Fonksiyonel Bağımlılıklar (FD):', 'Functional Dependencies (FD):');
    body.appendChild(fdTitle);

    const ul = document.createElement('ul');
    ul.className = 'fd-list';
    for (const fd of ex.fds) {
      const li = document.createElement('li');
      li.textContent = fd;
      ul.appendChild(li);
    }
    body.appendChild(ul);

    const grid = document.createElement('div');
    grid.className = 'decomp-grid';
    for (const tbl of ex.decomposed) {
      const box = document.createElement('div');
      box.className = 'decomp-box';
      const h4 = document.createElement('h4');
      h4.textContent = tbl.name;
      const cul = document.createElement('ul');
      for (const c of tbl.cols) {
        const cli = document.createElement('li');
        cli.textContent = c;
        cul.appendChild(cli);
      }
      box.appendChild(h4);
      box.appendChild(cul);
      grid.appendChild(box);
    }
    body.appendChild(grid);
    body.appendChild(renderMiniEr(ex));
  }

  function renderPractice() {
    renderExStrip();
    const ex = currentExercise();
    const ans = getAnswer(ex.id);
    document.getElementById('ex-title').textContent = t(ex.title);
    document.getElementById('ex-prompt').textContent = t(ex.prompt);
    renderSampleTable(ex);

    const pkWrap = document.getElementById('pk-chips');
    pkWrap.innerHTML = '';
    for (const col of ex.columns) {
      pkWrap.appendChild(
        makeChip(col, 'selected', ans.pks.includes(col), () => {
          toggleInArray(ans.pks, col);
          renderPractice();
        })
      );
    }

    const normWrap = document.getElementById('norm-chips');
    normWrap.innerHTML = '';
    for (const nf of ['1NF', '2NF', '3NF']) {
      normWrap.appendChild(
        makeChip(nf, 'norm-selected', ans.norm === nf, () => {
          ans.norm = ans.norm === nf ? '' : nf;
          renderPractice();
        })
      );
    }

    const offWrap = document.getElementById('off-chips');
    offWrap.innerHTML = '';
    for (const col of ex.columns) {
      offWrap.appendChild(
        makeChip(col, 'off-selected', ans.offenders.includes(col), () => {
          toggleInArray(ans.offenders, col);
          renderPractice();
        })
      );
    }

    const cardWrap = document.getElementById('card-chips');
    cardWrap.innerHTML = '';
    for (const c of ['1:1', 'M:1', 'M:N']) {
      cardWrap.appendChild(
        makeChip(c, 'card-selected', ans.cardinality === c, () => {
          ans.cardinality = ans.cardinality === c ? '' : c;
          renderPractice();
        })
      );
    }

    renderFeedback(ex);
    renderSolution(ex);
  }

  function renderAcid() {
    const grid = document.getElementById('acid-grid');
    grid.innerHTML = '';
    let solved = 0;

    for (const sc of ACID_SCENARIOS) {
      const card = document.createElement('article');
      card.className = 'acid-card';

      const h3 = document.createElement('h3');
      h3.textContent = t(sc.title);
      card.appendChild(h3);

      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = t(sc.story);
      card.appendChild(p);

      const opts = document.createElement('div');
      opts.className = 'acid-opts';
      const picked = state.acidPicked[sc.id];
      const evalRes = picked ? evaluateAcid(sc, picked) : null;
      if (evalRes && evalRes.ok) solved += 1;

      for (const letter of ['A', 'C', 'I', 'D']) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'acid-opt';
        btn.textContent = letter;
        if (picked === letter) {
          btn.classList.add(evalRes.ok ? 'correct' : 'wrong');
        }
        btn.addEventListener('click', () => {
          state.acidPicked[sc.id] = letter;
          renderAcid();
        });
        opts.appendChild(btn);
      }
      card.appendChild(opts);

      if (evalRes) {
        const fb = document.createElement('div');
        fb.className = 'feedback ' + (evalRes.ok ? 'ok' : 'warn');
        fb.style.marginTop = '6px';
        fb.style.fontSize = '0.86rem';
        const st = document.createElement('strong');
        st.textContent = evalRes.ok
          ? tr(`Doğru! (${sc.answer}) `, `Correct! (${sc.answer}) `)
          : tr(`Yanlış, doğrusu ${sc.answer}. `, `Not quite, answer is ${sc.answer}. `);
        fb.appendChild(st);
        fb.appendChild(document.createTextNode(t(sc.explanation)));

        const pre = document.createElement('pre');
        pre.style.cssText = 'margin-top:8px;padding:8px;background:#0f1b2e;color:#e8eef7;font:400 0.72rem/1.4 ui-monospace,monospace;overflow-x:auto;';
        pre.textContent = sc.sql;
        fb.appendChild(pre);
        card.appendChild(fb);
      }

      grid.appendChild(card);
    }
    document.getElementById('acid-meter').textContent = `${solved} / ${ACID_SCENARIOS.length}`;
  }

  function tableBoxHeight(tbl) {
    return 28 + tbl.columns.length * 18 + 8;
  }

  function anchorPoint(tbl, other) {
    const cx1 = tbl.x + tbl.w / 2;
    const cy1 = tbl.y + tableBoxHeight(tbl) / 2;
    const cx2 = other.x + other.w / 2;
    const cy2 = other.y + tableBoxHeight(other) / 2;
    const dx = cx2 - cx1;
    const dy = cy2 - cy1;
    if (Math.abs(dx) > Math.abs(dy)) {
      return { x: dx > 0 ? tbl.x + tbl.w : tbl.x, y: cy1 };
    }
    return { x: cx1, y: dy > 0 ? tbl.y + tableBoxHeight(tbl) : tbl.y };
  }

  function renderEer(result) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.getElementById('eer-svg');
    svg.innerHTML = '';

    const byName = {};
    for (const tbl of result.tables) byName[tbl.name] = tbl;

    for (const rel of result.relations) {
      const a = byName[rel.from];
      const b = byName[rel.to];
      if (!a || !b) continue;
      const p1 = anchorPoint(a, b);
      const p2 = anchorPoint(b, a);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;

      const path = document.createElementNS(svgNS, 'path');
      const d = Math.abs(p2.x - p1.x) > Math.abs(p2.y - p1.y)
        ? `M ${p1.x} ${p1.y} L ${mx} ${p1.y} L ${mx} ${p2.y} L ${p2.x} ${p2.y}`
        : `M ${p1.x} ${p1.y} L ${p1.x} ${my} L ${p2.x} ${my} L ${p2.x} ${p2.y}`;
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', rel.identifying ? '#122038' : '#4b5a73');
      path.setAttribute('stroke-width', '2');
      if (!rel.identifying) path.setAttribute('stroke-dasharray', '6 4');
      svg.appendChild(path);

      const badge = document.createElementNS(svgNS, 'rect');
      badge.setAttribute('x', String(mx - 22));
      badge.setAttribute('y', String(my - 10));
      badge.setAttribute('width', '44');
      badge.setAttribute('height', '18');
      badge.setAttribute('rx', '3');
      badge.setAttribute('fill', '#f2b705');
      svg.appendChild(badge);

      const txt = document.createElementNS(svgNS, 'text');
      txt.setAttribute('x', String(mx));
      txt.setAttribute('y', String(my + 3));
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '10');
      txt.setAttribute('font-weight', '700');
      txt.setAttribute('fill', '#122038');
      txt.textContent = rel.card;
      svg.appendChild(txt);
    }

    for (const tbl of result.tables) {
      const h = tableBoxHeight(tbl);
      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', 'eer-table' + (state.selectedTable === tbl.name ? ' selected' : '') + (tbl.added ? ' added' : ''));
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', tbl.name);
      g.addEventListener('click', () => {
        state.selectedTable = tbl.name;
        renderProject();
      });
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          state.selectedTable = tbl.name;
          renderProject();
        }
      });

      const frame = document.createElementNS(svgNS, 'rect');
      frame.setAttribute('class', 'eer-frame');
      frame.setAttribute('x', String(tbl.x));
      frame.setAttribute('y', String(tbl.y));
      frame.setAttribute('width', String(tbl.w));
      frame.setAttribute('height', String(h));
      frame.setAttribute('rx', '4');
      frame.setAttribute('fill', '#f7f4ec');
      frame.setAttribute('stroke', '#122038');
      frame.setAttribute('stroke-width', '2');
      g.appendChild(frame);

      const hdr = document.createElementNS(svgNS, 'rect');
      hdr.setAttribute('class', 'eer-hdr');
      hdr.setAttribute('x', String(tbl.x));
      hdr.setAttribute('y', String(tbl.y));
      hdr.setAttribute('width', String(tbl.w));
      hdr.setAttribute('height', '26');
      hdr.setAttribute('rx', '3');
      hdr.setAttribute('fill', tbl.added ? '#1f7a53' : '#122038');
      g.appendChild(hdr);

      const title = document.createElementNS(svgNS, 'text');
      title.setAttribute('x', String(tbl.x + 10));
      title.setAttribute('y', String(tbl.y + 17));
      title.setAttribute('font-size', '12');
      title.setAttribute('font-weight', '700');
      title.setAttribute('fill', '#f7f4ec');
      title.textContent = tbl.name;
      g.appendChild(title);

      tbl.columns.forEach((col, i) => {
        const y = tbl.y + 44 + i * 18;
        const marker = col.pk && col.fk ? 'PK/FK' : col.pk ? 'PK' : col.fk ? 'FK' : col.moved ? '3NF' : '';
        if (marker) {
          const mt = document.createElementNS(svgNS, 'text');
          mt.setAttribute('x', String(tbl.x + 8));
          mt.setAttribute('y', String(y));
          mt.setAttribute('font-size', '9');
          mt.setAttribute('font-weight', '700');
          mt.setAttribute('fill', col.pk ? '#b45309' : col.moved ? '#1f7a53' : '#d63a52');
          mt.textContent = marker;
          g.appendChild(mt);
        }

        const ct = document.createElementNS(svgNS, 'text');
        ct.setAttribute('x', String(tbl.x + 42));
        ct.setAttribute('y', String(y));
        ct.setAttribute('font-size', '10.5');
        ct.setAttribute('font-family', 'ui-monospace, Consolas, monospace');
        ct.setAttribute('fill', '#122038');
        ct.textContent = col.name + (col.unique ? ' [UQ]' : '');
        g.appendChild(ct);
      });

      svg.appendChild(g);
    }
  }

  function renderProject() {
    const result = applySchemaFixes(PROJECT_SCHEMA, Array.from(state.activeFixes));
    document.getElementById('schema-meter').textContent = `${result.appliedCount} / ${result.totalFixes}`;
    renderEer(result);

    const activeTbl = result.tables.find((tItem) => tItem.name === state.selectedTable) || result.tables[0];
    document.getElementById('insp-title').textContent = activeTbl.name;
    document.getElementById('insp-role').textContent = t(activeTbl.role);
    const wrap = document.getElementById('insp-table-wrap');
    wrap.hidden = false;
    const it = document.getElementById('insp-table');
    it.innerHTML = '';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    for (const h of [tr('Sütun', 'Column'), tr('Tip', 'Type'), tr('Anahtar', 'Key')]) {
      const th = document.createElement('th');
      th.textContent = h;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    it.appendChild(thead);
    const tbody = document.createElement('tbody');
    for (const col of activeTbl.columns) {
      const trEl = document.createElement('tr');
      const keyStr = [col.pk ? 'PK' : '', col.fk ? `FK -> ${col.fk}` : '', col.unique ? 'UNIQUE' : '']
        .filter(Boolean)
        .join(', ');
      for (const val of [col.name, col.type, keyStr || '-']) {
        const td = document.createElement('td');
        td.textContent = val;
        trEl.appendChild(td);
      }
      tbody.appendChild(trEl);
    }
    it.appendChild(tbody);

    const warnList = document.getElementById('warn-list');
    warnList.innerHTML = '';
    if (result.warnings.length === 0) {
      const li = document.createElement('li');
      li.className = 'all-ok';
      li.textContent = tr('Tüm 3NF ve ACID düzeltmeleri uygulandı.', 'All 3NF and ACID improvements applied.');
      warnList.appendChild(li);
    } else {
      for (const w of result.warnings) {
        const li = document.createElement('li');
        const st = document.createElement('strong');
        st.textContent = `${w.table}: `;
        li.appendChild(st);
        li.appendChild(document.createTextNode(t(w)));
        warnList.appendChild(li);
      }
    }

    const fixList = document.getElementById('fix-list');
    fixList.innerHTML = '';
    for (const fix of SCHEMA_FIXES) {
      const active = state.activeFixes.has(fix.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fix-item' + (active ? ' active' : '');
      btn.setAttribute('aria-pressed', String(active));

      const head = document.createElement('div');
      head.className = 'fix-head';
      const title = document.createElement('span');
      title.textContent = (active ? '[ON] ' : '[OFF] ') + t(fix.title);
      const tag = document.createElement('span');
      tag.className = 'fix-tag';
      tag.textContent = fix.tag;
      head.appendChild(title);
      head.appendChild(tag);

      const desc = document.createElement('p');
      desc.className = 'muted';
      desc.textContent = t(fix.desc);

      btn.appendChild(head);
      btn.appendChild(desc);
      btn.addEventListener('click', () => {
        if (state.activeFixes.has(fix.id)) state.activeFixes.delete(fix.id);
        else state.activeFixes.add(fix.id);
        renderProject();
      });
      fixList.appendChild(btn);
    }

    document.getElementById('sql-out').textContent = result.sql;
  }

  document.getElementById('tab-practice').addEventListener('click', () => setMode('practice'));
  document.getElementById('tab-project').addEventListener('click', () => setMode('project'));
  document.getElementById('lang-toggle').addEventListener('click', () => setLang(state.lang === 'tr' ? 'en' : 'tr'));

  document.getElementById('btn-check').addEventListener('click', () => {
    const ex = currentExercise();
    const res = evaluatePractice(ex, getAnswer(ex.id));
    state.lastResult = res;
    if (res.score === 4) {
      state.completed.add(ex.id);
      state.revealed.add(ex.id);
    }
    renderPractice();
  });

  document.getElementById('btn-reveal').addEventListener('click', () => {
    const ex = currentExercise();
    state.revealed.add(ex.id);
    renderPractice();
  });

  document.getElementById('btn-reset-ex').addEventListener('click', () => {
    const ex = currentExercise();
    state.answers[ex.id] = { pks: [], norm: '', offenders: [], cardinality: '' };
    state.lastResult = null;
    state.revealed.delete(ex.id);
    renderPractice();
  });

  document.getElementById('btn-apply-all').addEventListener('click', () => {
    for (const f of SCHEMA_FIXES) state.activeFixes.add(f.id);
    renderProject();
  });

  document.getElementById('btn-reset-fixes').addEventListener('click', () => {
    state.activeFixes.clear();
    state.selectedTable = 'OBSERVATION';
    renderProject();
  });

  document.getElementById('btn-copy-sql').addEventListener('click', async () => {
    const btn = document.getElementById('btn-copy-sql');
    const sql = document.getElementById('sql-out').textContent;
    try {
      await navigator.clipboard.writeText(sql);
      btn.textContent = tr('Kopyalandı', 'Copied');
      setTimeout(() => {
        btn.textContent = tr('SQL Kopyala', 'Copy SQL');
      }, 1400);
    } catch {
      btn.textContent = tr('Manuel seçip kopyala', 'Select & copy manually');
    }
  });

  renderPractice();
  renderAcid();
})();
