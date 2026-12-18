// Yojaq website. All content comes from data/catalogue.json; nothing is sent anywhere from this page.
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const KEY = 'sahayak-package-v1';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode: package lives for this visit only */ } },
  };
  const FEATURED = '*';
  const ALL = '';

  async function start() {
    const cat = await (await fetch('data/catalogue.json', { cache: 'no-cache' })).json();
    const byId = Object.fromEntries(cat.agents.map((a) => [a.id, a]));
    const groups = [...new Set(cat.agents.map((a) => a.group))];
    $('#nAgents').textContent = cat.agents.length;
    $$('[data-seller]').forEach((el) => (el.textContent = cat.seller));
    $$('[data-contact]').forEach((el) => (el.textContent = cat.contact));
    $$('[data-contact-link]').forEach((el) => (el.href = 'mailto:' + cat.contact));

    // package: kept in this browser; a shared link carries ?e=edition&a=id,id
    let pkg = { edition: '', agents: [], ...store.get() };
    const shared = new URLSearchParams(location.search);
    if (shared.get('a')) pkg.agents = shared.get('a').split(',');
    if (shared.get('e')) pkg.edition = shared.get('e');
    pkg.agents = [...new Set(pkg.agents)].filter((id) => byId[id]);
    if (!cat.editions.some((e) => e.id === pkg.edition)) pkg.edition = '';
    const save = () => { store.set(pkg); renderPackage(); sync(); };

    // filters
    const ind = $('#industry');
    ind.innerHTML = '<option value="">Any</option>' + Object.entries(cat.industries).filter(([k]) => k !== 'all')
      .map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join('');
    let group = FEATURED;
    const chips = $('#groups');
    const nFeat = cat.agents.filter((a) => a.featured).length;
    chips.innerHTML = [[FEATURED, `Start here (${nFeat})`], [ALL, `All ${cat.agents.length}`], ...groups.map((g) => [g, g])]
      .map(([v, label]) => `<button type="button" class="chip${v === FEATURED ? ' star' : ''}" aria-pressed="${v === group}" data-g="${esc(v)}">${esc(label)}</button>`).join('');
    const pick = (v) => {
      group = v;
      $$('.chip', chips).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.g === v)));
      renderGrid();
    };
    chips.addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) pick(b.dataset.g); });
    ['#q', '#industry', '#status'].forEach((s) => $(s).addEventListener('input', () => {
      if (group === FEATURED) pick(ALL); else renderGrid();   // searching means looking at everything
    }));

    const order = { Ready: 0, Pilot: 1, 'On request': 2 };
    const tpl = $('#rowTpl');
    function renderGrid() {
      const q = $('#q').value.trim().toLowerCase();
      const i = ind.value;
      const st = $('#status').value;
      const list = cat.agents
        .filter((a) => (group === FEATURED ? a.featured : !group || a.group === group) && (!st || a.status === st) &&
          (!i || a.industries.includes(i) || a.industries.includes('all')) &&
          (!q || `${a.name} ${a.does} ${a.group} ${a.input} ${a.output}`.toLowerCase().includes(q)))
        .sort((a, b) => order[a.status] - order[b.status]);
      $('#grid').replaceChildren(...list.map((a) => {
        const n = tpl.content.firstElementChild.cloneNode(true);
        $('h3', n).textContent = a.name;
        const bd = $('.badge', n);
        bd.textContent = a.status;
        bd.className = 'badge ' + a.status.replace(' ', '-');
        $('.does', n).textContent = a.does;
        $('.reads', n).textContent = a.input;
        $('.gives', n).textContent = a.output;
        const b = $('.add', n);
        b.dataset.id = a.id;
        b.setAttribute('aria-label', `Add ${a.name} to your package`);
        return n;
      }));
      $('#shown').textContent = group === FEATURED ? `The ${list.length} agents most firms start with. See all ${cat.agents.length} for more.`
        : list.length ? `${list.length} of ${cat.agents.length} agents, ready ones first`
        : 'No agent matches. Tell us what you need in the request below: we build agents on request.';
      sync();
    }
    $('#grid').addEventListener('click', (e) => {
      const b = e.target.closest('.add');
      if (!b) return;
      const id = b.dataset.id;
      pkg.agents = pkg.agents.includes(id) ? pkg.agents.filter((x) => x !== id) : [...pkg.agents, id];
      save();
    });

    // editions
    $('#editionCards').innerHTML = cat.editions.map((e) => `
      <article class="edition" data-id="${esc(e.id)}">
        <h3>${esc(e.name)}</h3>
        <p class="n">${esc(e.max)}<small>${esc(e.label || (e.max === 'Any' ? 'number of agents' : 'agents at most'))}</small></p>
        <ul><li>${esc(e.for_)}</li><li>${esc(e.hardware)}</li><li>${esc(e.model)}</li><li>${esc(e.alerts || 'Sandesh relay on your server; Quipara tracker as the connector ships')}</li></ul>
        <div class="row">${e.download ? `<a class="btn dl" href="${esc(e.download)}">Download</a>` : ''}<button class="btn" type="button">Choose ${esc(e.name)}</button></div>
      </article>`).join('');
    $('#editionCards').addEventListener('click', (e) => {
      const c = e.target.closest('.edition');
      if (!c || !e.target.closest('button')) return;
      pkg.edition = pkg.edition === c.dataset.id ? '' : c.dataset.id;
      save();
    });

    function sync() {
      $$('.add').forEach((b) => {
        const on = pkg.agents.includes(b.dataset.id);
        b.textContent = on ? 'Added' : 'Add';
        b.setAttribute('aria-pressed', String(on));
      });
      $('#cartCount').textContent = pkg.agents.length;
      $$('.edition').forEach((c) => {
        const on = c.dataset.id === pkg.edition;
        c.classList.toggle('chosen', on);
        $('button', c).textContent = on ? 'Chosen' : 'Choose ' + $('h3', c).textContent;
      });
    }

    function renderPackage() {
      const ed = cat.editions.find((e) => e.id === pkg.edition);
      const n = pkg.agents.length;
      const over = ed && ed.max !== 'Any' && n > Number(ed.max);
      $('#pkgEdition').textContent = (ed ? `${ed.name} edition, ` : '') + `${n} agent${n === 1 ? '' : 's'}.` +
        (over ? ` That is more than ${ed.max}: consider the next edition up.` : ed ? '' : ' Choose an edition above.');
      $('#pkgList').replaceChildren(...pkg.agents.map((id) => {
        const a = byId[id];
        const li = document.createElement('li');
        li.innerHTML = '<span class="nm"></span><span class="badge"></span><button type="button" class="x">Remove</button>';
        $('.nm', li).textContent = a.name;
        $('.badge', li).textContent = a.status;
        $('.badge', li).className = 'badge ' + a.status.replace(' ', '-');
        $('.x', li).setAttribute('aria-label', `Remove ${a.name}`);
        $('.x', li).addEventListener('click', () => { pkg.agents = pkg.agents.filter((x) => x !== id); save(); });
        return li;
      }));
      $('#pkgEmpty').hidden = n > 0;
      const pay = $('#payBox');
      pay.hidden = !(ed && ed.payLink);
      if (ed && ed.payLink) pay.innerHTML = `<p class="small">Ready to buy the ${esc(ed.name)} edition?</p><a class="btn go" rel="noopener" href="${esc(encodeURI(ed.payLink))}">Pay securely</a>`;
    }

    $('#shareLink').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      const url = `${location.origin}${location.pathname}?e=${encodeURIComponent(pkg.edition)}&a=${pkg.agents.join(',')}#package`;
      try { await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch { b.textContent = url; }
      setTimeout(() => (b.textContent = 'Copy a link to this package'), 5000);
    });

    $('#quote').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const err = $('#formError');
      const missing = ['name', 'org', 'email'].filter((k) => !String(f.get(k) || '').trim());
      const badMail = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(f.get('email')).trim());
      if (missing.length || badMail) {
        err.hidden = false;
        err.textContent = missing.length ? 'Please fill in your name, organisation and work email.' : 'Please check the email address.';
        $('#f-' + (missing[0] || 'email')).focus();
        return;
      }
      err.hidden = true;
      const ed = cat.editions.find((x) => x.id === pkg.edition);
      const text = [
        `Name: ${f.get('name')}`, `Organisation: ${f.get('org')}`, `Email: ${f.get('email')}`, `Phone: ${f.get('phone') || '-'}`, `Staff: ${f.get('size')}`,
        '', `Edition: ${ed ? ed.name : 'not chosen yet'}`, '', 'Agents:',
        ...(pkg.agents.length ? pkg.agents.map((id) => `- ${byId[id].name} (${byId[id].status})`) : ['- not chosen yet']),
        '', 'Notes:', String(f.get('notes') || '-'),
      ].join('\n');
      $('#outText').textContent = text;
      $('#mailLink').href = `mailto:${cat.contact}?subject=${encodeURIComponent('Yojaq pilot request: ' + f.get('org'))}&body=${encodeURIComponent(text)}`;
      $('#out').hidden = false;
      $('#out').scrollIntoView({ block: 'nearest' });
    });
    $('#copyOut').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText($('#outText').textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text above to copy'; }
    });

    renderGrid();
    renderPackage();
    sync();
  }

  // coming from another page to a section here: the list above it has just grown, so go to the section again
  start().then(() => { const t = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) requestAnimationFrame(() => t.scrollIntoView()); }).catch((e) => {
    $('#grid').textContent = 'The agent list could not be loaded. Please refresh the page.';
    console.error(e);
  });
}
