const tabs = [...document.querySelectorAll('[role="tab"][aria-controls]')];
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    for (const candidate of tabs) {
      const active = candidate === tab;
      candidate.setAttribute('aria-selected', String(active));
      candidate.classList.toggle('is-active', active);
      document.getElementById(candidate.getAttribute('aria-controls')).hidden = !active;
    }
  });
}

// A copy button on every code block (commands and BibTeX).
for (const pre of document.querySelectorAll('.content pre')) {
  const wrap = document.createElement('div');
  wrap.className = 'code-block';
  pre.replaceWith(wrap);
  wrap.append(pre);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-button';
  button.textContent = 'Copy';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText.trimEnd());
      button.textContent = 'Copied';
    } catch {
      button.textContent = 'Select and copy';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 1800);
  });
  wrap.append(button);
}
