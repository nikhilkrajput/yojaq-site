// The version, the file and the plans come from data/download.json, which is written when the program is built.
(async () => {
  const d = await (await fetch('data/download.json', { cache: 'no-cache' })).json();
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  $('file').href = d.file;
  $('about').textContent = `Version ${d.version}, ${new Date(d.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, ${Math.round(d.size / 1024)} KB. The AI model is loaded during the installation.`;
  $('sha').textContent = d.sha256;
  $('planCards').replaceChildren(...d.plans.map((p) => {
    const year = p.days >= 360 && p.days <= 370;
    const buy = el('a', 'btn go', p.pay_link ? 'Pay securely' : 'Ask for this plan');
    buy.href = p.pay_link || `mailto:contact@qcore.io?subject=${encodeURIComponent('Yojaq subscription: ' + p.name)}&body=${encodeURIComponent(`Please send me the payment details for the plan "${p.name}".\n\nCompany:\nGSTIN (if any):\nPhone:\n`)}`;
    if (p.pay_link) buy.rel = 'noopener';
    return el('article', '', el('h3', '', p.name), el('p', 'price', p.price ? 'Rs ' + Number(p.price).toLocaleString('en-IN') : 'Price on request', el('small', '', year ? 'for a year' : `for ${p.days} days`)), el('p', 'mute', p.about), buy);
  }));
})().catch((e) => console.error(e));
