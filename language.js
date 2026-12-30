(() => {
  const page = document.body.dataset.page;
  const original = page === 'form' ? 'ar' : 'en';
  const dictionary = window.FH_TRANSLATIONS[page];
  const normalize = value => value.trim().replace(/\s+/g, ' ');
  const textNodes = [], attributes = [];
  const button = document.getElementById('languageSwitch');
  const has = key => Object.prototype.hasOwnProperty.call(dictionary, key);
  const walk = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, parent = node.parentElement;
    if (!parent || parent.closest('script,style,#languageSwitch')) continue;
    const source = node.nodeValue, key = normalize(source);
    if (has(key)) textNodes.push({node, source, key});
  }
  for (const element of document.querySelectorAll('[placeholder],[alt],[aria-label],[title],meta[name="description"]')) {
    if (element === button) continue;
    for (const name of ['placeholder','alt','aria-label','title','content']) {
      const source = element.getAttribute(name);
      if (source !== null && has(normalize(source))) attributes.push({element,name,source,key:normalize(source)});
    }
  }
  let stored;
  try { stored = localStorage.getItem('fh-language'); } catch {}
  const urlLanguage = new URLSearchParams(location.search).get('lang');
  const valid = lang => lang === 'ar' || lang === 'en';
  let current = valid(urlLanguage) ? urlLanguage : valid(stored) ? stored : original;
  function translated(message) { return current === original ? message : (dictionary[message] || message); }
  window.fhTranslate = translated;
  window.fhLanguage = () => current;
  function apply(lang, notify) {
    current = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    for (const {node,source,key} of textNodes) {
      // Preserve the spacing around icons and adjacent inline elements.
      node.nodeValue = lang === original ? source : source.replace(/\S[\s\S]*\S|\S/,dictionary[key]);
    }
    for (const {element,name,source,key} of attributes) element.setAttribute(name,lang === original ? source : dictionary[key]);
    button.textContent = lang === 'ar' ? 'English' : 'العربية';
    button.lang = lang === 'ar' ? 'en' : 'ar';
    button.setAttribute('aria-label',lang === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic');
    for (const link of document.querySelectorAll('a[href^="registration.html"],a[href^="index.html"]')) {
      const target = link.getAttribute('href').split('?')[0];
      link.href = target + '?lang=' + lang;
    }
    // Persist only the language preference, never entered student/parent data.
    try { localStorage.setItem('fh-language', lang); } catch {}
    if (notify) {
      try {
        const url = new URL(location.href);
        url.searchParams.set('lang', lang);
        history.replaceState(null,'',url.href);
      } catch {}
      document.dispatchEvent(new CustomEvent('fh-language-change',{detail:lang}));
    }
  }
  button.addEventListener('click',()=>apply(current === 'ar' ? 'en' : 'ar',true));
  apply(current,false);
})();
