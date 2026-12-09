const root = document.documentElement;
const menuToggle = document.getElementById('menu-toggle');
const navigation = document.getElementById('main-nav');
const languageToggle = document.getElementById('language-toggle');
const languageLabel = document.getElementById('language-label');

let language = root.lang === 'zh-CN' ? 'zh' : 'en';
if (languageToggle && languageLabel && !(languageToggle.dataset.alternateZh && languageToggle.dataset.alternateEn)) {
  try {
    const requested = new URLSearchParams(location.search).get('lang');
    const saved = localStorage.getItem('julian-journal-language');
    language = ['zh', 'en'].includes(requested) ? requested : (saved === 'zh' ? 'zh' : 'en');
  } catch (_) {}
}

function closeMenu() {
  if (!menuToggle || !navigation) return;
  navigation.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', language === 'zh' ? '打开导航' : 'Open navigation');
}

if (menuToggle && navigation) {
  menuToggle.addEventListener('click', () => {
    const open = navigation.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open
      ? (language === 'zh' ? '关闭导航' : 'Close navigation')
      : (language === 'zh' ? '打开导航' : 'Open navigation'));
  });
  navigation.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeMenu();
      menuToggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!navigation.contains(event.target) && !menuToggle.contains(event.target)) closeMenu();
  });
}

function setLanguage(nextLanguage, updateUrl = false) {
  language = nextLanguage;
  root.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-zh][data-en]').forEach((element) => {
    element.textContent = element.dataset[language];
  });
  document.querySelectorAll('[data-label-zh][data-label-en]').forEach((element) => {
    element.setAttribute('aria-label', element.dataset[`label${language === 'zh' ? 'Zh' : 'En'}`]);
  });
  document.querySelectorAll('[data-href-zh][data-href-en]').forEach((element) => {
    element.setAttribute('href', element.dataset[`href${language === 'zh' ? 'Zh' : 'En'}`]);
  });
  languageLabel.textContent = language === 'zh' ? 'EN' : 'ZH';
  languageToggle.setAttribute('aria-label', language === 'zh' ? 'Switch to English' : 'Switch to Chinese');
  document.title = document.body.dataset[`title${language === 'zh' ? 'Zh' : 'En'}`]
    || (language === 'zh' ? '工作笔记 · Julian Zhang' : 'Field notes · Julian Zhang');
  const description = document.querySelector('meta[name="description"]');
  description.setAttribute('content', document.body.dataset[`description${language === 'zh' ? 'Zh' : 'En'}`]
    || (language === 'zh'
      ? 'Julian Zhang 的技术博客：记录金融数据、轻量模型与 Agent 项目中的真实实验、失败方案和复现路径。'
      : 'Julian Zhang’s field notes on financial data, small models and agents: real experiments, failed attempts and reproducible paths.'));
  try { localStorage.setItem('julian-journal-language', language); } catch (_) {}
  if (updateUrl) {
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState(null, '', url);
  }
  closeMenu();
}

if (languageToggle && languageLabel) {
  if (languageToggle.dataset.alternateZh && languageToggle.dataset.alternateEn) {
    languageLabel.textContent = language === 'zh' ? 'EN' : 'ZH';
    languageToggle.addEventListener('click', () => {
      const nextLanguage = language === 'zh' ? 'en' : 'zh';
      try { localStorage.setItem('julian-journal-language', nextLanguage); } catch (_) {}
      const target = languageToggle.dataset[`alternate${nextLanguage === 'zh' ? 'Zh' : 'En'}`];
      const url = new URL(target, location.href);
      url.searchParams.set('lang', nextLanguage);
      location.href = url.href;
    });
  } else {
    languageToggle.addEventListener('click', () => {
      setLanguage(language === 'zh' ? 'en' : 'zh', true);
    });
    setLanguage(language);
  }
}

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const revealElements = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  revealElements.forEach((element) => observer.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

async function copyCode(pre) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      let timeout;
      await Promise.race([
        navigator.clipboard.writeText(pre.textContent),
        new Promise((_, reject) => { timeout = setTimeout(reject, 800); }),
      ]);
      clearTimeout(timeout);
      return true;
    } catch (_) {}
  }
  const range = document.createRange();
  range.selectNodeContents(pre);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  const copied = document.execCommand('copy');
  selection.removeAllRanges();
  return copied;
}

document.querySelectorAll('.article-body pre').forEach((pre) => {
  const wrapper = document.createElement('div');
  wrapper.className = 'code-wrap';
  pre.parentNode.insertBefore(wrapper, pre);
  wrapper.appendChild(pre);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-code';
  button.textContent = document.body.dataset.copyLabel || 'Copy';
  button.addEventListener('click', async () => {
    const copied = await copyCode(pre);
    button.textContent = copied
      ? (document.body.dataset.copiedLabel || 'Copied')
      : (document.body.dataset.copyErrorLabel || 'Select manually');
    setTimeout(() => { button.textContent = document.body.dataset.copyLabel || 'Copy'; }, 1600);
  });
  wrapper.appendChild(button);
});

const progress = document.querySelector('.reading-progress');
if (progress) {
  const updateProgress = () => {
    const available = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = available > 0 ? Math.min(1, window.scrollY / available) : 1;
    progress.style.width = `${ratio * 100}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();
}

const tocLinks = [...document.querySelectorAll('.article-toc a[href^="#"]')];
if (tocLinks.length && 'IntersectionObserver' in window) {
  const headings = tocLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      tocLinks.forEach((link) => link.classList.toggle('is-current', link.getAttribute('href') === `#${entry.target.id}`));
    });
  }, { rootMargin: '-15% 0px -70%', threshold: 0 });
  headings.forEach((heading) => observer.observe(heading));
}
