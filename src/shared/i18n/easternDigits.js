// Display-only Arabic-Indic (Mashriqi) digits. Keep all API, form and route values ASCII.
export const EASTERN_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const asciiDigit = /[0-9]/g;
export function easternDigits(value) {
  return String(value ?? '').replace(asciiDigit, digit => EASTERN_DIGITS[digit.charCodeAt(0) - 48]);
}
// Format ISO dates as right-to-left day/month/year in display text only.
export function easternDisplay(value) {
  const text = String(value ?? '').replace(/\b((?:19|20|21)\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/g, (_, year, month, day) => `${day}/${month}/${year}`);
  return easternDigits(text);
}
export function westernDigits(value) {
  return String(value ?? '').replace(/[\u0660-\u0669\u06f0-\u06f9]/g, digit => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x6f0 ? code - 0x6f0 : code - 0x660);
  });
}
export const DISPLAY_LOCALE = 'ar-PS-u-nu-arab';

// This bridges old and new components, including lazily loaded admin, calendars,
// simulations, SVG labels, and third-party React widgets. Never mutate input values,
// URLs, dates in form fields, SVG geometry, datasets, IDs or API payloads.
const EXCLUDE = 'annotation,script,style,noscript,textarea,input,code,pre,[contenteditable="true"],[data-ascii-digits],.katex-mathml';
const ATTRIBUTES = ['aria-label', 'aria-description', 'title', 'placeholder', 'alt'];
function excluded(element) {
  return !element || Boolean(element.closest(EXCLUDE));
}
// Dialogs may be portalled outside .cms-root. Use the route as well.
function display(value, element) {
  if (element.closest('[data-math-digits], .wm-paper, .wm-word, .exam-preview, .exam-math-text, .wm-response')) return easternDigits(westernDigits(value));
  const admin = /(?:^|\/)admin(?:\/|$)/.test(location.pathname) || element.closest('.cms-root');
  return admin ? westernDigits(value) : easternDisplay(value);
}
function convertText(node) {
  if (!node.nodeValue || !/[0-9٠-٩۰-۹]/.test(node.nodeValue)) return;
  if (excluded(node.parentElement)) return;
  const converted = display(node.nodeValue, node.parentElement);
  if (converted !== node.nodeValue) node.nodeValue = converted;
}
function convertAttributes(element) {
  if (excluded(element)) return;
  for (const attr of ATTRIBUTES) {
    const value = element.getAttribute(attr);
    if (!value || !/[0-9٠-٩۰-۹]/.test(value)) continue;
    const formatted = display(value, element);
    if (formatted !== value) element.setAttribute(attr, formatted);
  }
}
function convertTree(root) {
  if (root.nodeType === Node.TEXT_NODE) { convertText(root); return; }
  if (root.nodeType !== Node.ELEMENT_NODE || excluded(root)) return;
  convertAttributes(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) convertText(node);
    else convertAttributes(node);
  }
}

export function installEasternDigits() {
  if (typeof document === 'undefined' || document.documentElement.dataset.easternDigits === 'on') return;
  document.documentElement.dataset.easternDigits = 'on';
  document.documentElement.lang = 'ar-PS';
  document.documentElement.dir = 'rtl';
  convertTree(document.body);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'characterData') convertText(record.target);
      else if (record.type === 'attributes') convertAttributes(record.target);
      else for (const node of record.addedNodes) convertTree(node);
    }
  });
  observer.observe(document.body, {
    subtree: true, childList: true, characterData: true,
    attributes: true, attributeFilter: ATTRIBUTES,
  });
  // Apps often set their own title after navigation.
  const title = document.querySelector('title');
  if (title) convertTree(title);
  return () => { observer.disconnect(); delete document.documentElement.dataset.easternDigits; };
}
