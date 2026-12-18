// The package counter in the menu, on pages other than the front page (the front page keeps it up to date itself).
try {
  const p = JSON.parse(localStorage.getItem('sahayak-package-v1') || '{}');
  document.getElementById('cartCount').textContent = Array.isArray(p.agents) ? p.agents.length : 0;
} catch { /* private mode: no package kept */ }
