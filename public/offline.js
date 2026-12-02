(() => {
  const key = 'eduselect-offline-shortlist';
  const status = document.getElementById('status');
  const list = document.getElementById('colleges');
  function render() {
    list.replaceChildren();
    try {
      const data = JSON.parse(localStorage.getItem(key) || 'null');
      if (!data || data.version !== 1 || !Array.isArray(data.colleges)) { status.textContent = 'No offline copy saved. When online, open your saved colleges and choose “Save current shortlist offline”.'; return; }
      status.textContent = `Saved ${new Date(data.savedAt).toLocaleString('en-IN')}. This is a device copy, not a live list.`;
      for (const college of data.colleges.slice(0, 100)) {
        if (typeof college.name !== 'string' || typeof college.slug !== 'string' || !/^[a-z0-9-]+$/i.test(college.slug)) continue;
        const item = document.createElement('li'); const link = document.createElement('a');
        link.href = '/colleges/' + encodeURIComponent(college.slug); link.textContent = college.name.slice(0, 200); item.append(link);
        const city = document.createElement('small'); city.textContent = typeof college.city === 'string' ? college.city.slice(0, 100) : ''; item.append(city); list.append(item);
      }
      if (!list.children.length) status.textContent += ' No colleges in this copy.';
    } catch { status.textContent = 'Offline storage is unavailable or unreadable. You can delete the copy and save it again when online.'; }
  }
  document.getElementById('delete').addEventListener('click', () => { try { localStorage.removeItem(key); render(); } catch { status.textContent = 'Unable to delete. Clear this site’s storage in browser settings.'; } });
  render();
})();
