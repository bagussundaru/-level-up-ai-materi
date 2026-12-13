/*
 * dc-lite.js: runtime kecil untuk mockup Level Up AI.
 * Menggantikan runtime kanvas desain claude.ai supaya halaman berdiri sendiri.
 * Mendukung: {{ path }} di teks/atribut, <sc-if value>, <sc-for list as>,
 * atribut on*="{{ fungsi }}", dan class Component extends DCLogic dengan setState.
 */
(function () {
  'use strict';
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const p = typeof patch === 'function' ? patch(this.state) : patch;
      this.state = Object.assign({}, this.state, p);
      if (this.__rerender) this.__rerender();
    }
    renderVals() { return {}; }
  }

  const RE = /\{\{([^}]+)\}\}/g;
  function get(scope, expr) {
    expr = (expr || '').trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    return expr.split('.').reduce((o, k) => (o == null ? undefined : o[k]), scope);
  }
  function single(str) {
    const m = (str || '').match(/^\s*\{\{([^}]+)\}\}\s*$/);
    return m ? m[1] : null;
  }
  function interp(str, scope) {
    return str.replace(RE, (_, e) => { const v = get(scope, e); return v == null ? '' : String(v); });
  }

  function render(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'sc-if') {
      const e = single(node.getAttribute('value'));
      if (e && get(scope, e)) node.childNodes.forEach((c) => render(c, scope, out));
      return;
    }
    if (tag === 'sc-for') {
      const list = get(scope, single(node.getAttribute('list'))) || [];
      const as = node.getAttribute('as') || 'item';
      list.forEach((item, i) => {
        const s = Object.create(scope); s[as] = item; s.$index = i;
        node.childNodes.forEach((c) => render(c, s, out));
      });
      return;
    }
    const el = document.importNode(node, false);
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name;
      if (/^on/i.test(name)) {
        el.removeAttribute(name);
        const fn = get(scope, single(attr.value));
        if (typeof fn === 'function') el.addEventListener(name.slice(2).toLowerCase(), fn);
      } else if (attr.value.indexOf('{{') !== -1) {
        el.setAttribute(name, interp(attr.value, scope));
      }
    }
    node.childNodes.forEach((c) => render(c, scope, el));
    out.appendChild(el);
  }

  function mount(opts) {
    const tpl = document.getElementById(opts.template);
    const root = document.getElementById(opts.root);
    const logicEl = opts.logic && document.getElementById(opts.logic);
    let comp;
    if (logicEl) {
      const Component = new Function('DCLogic', logicEl.textContent + '\nreturn Component;')(DCLogic);
      comp = new Component({});
    } else {
      comp = new DCLogic({});
    }
    let lastScreen;
    const draw = () => {
      const screen = comp.state && comp.state.screen;
      const scrolls = Array.from(root.querySelectorAll('.lu-scroll')).map((n) => n.scrollTop);
      const focusables = Array.from(root.querySelectorAll('button, a'));
      const focusIdx = focusables.indexOf(document.activeElement);
      const frag = document.createDocumentFragment();
      const vals = comp.renderVals() || {};
      tpl.content.childNodes.forEach((c) => render(c, vals, frag));
      root.replaceChildren(frag);
      if (screen === lastScreen) {
        root.querySelectorAll('.lu-scroll').forEach((n, i) => { if (scrolls[i]) n.scrollTop = scrolls[i]; });
        if (focusIdx >= 0) { const f = root.querySelectorAll('button, a')[focusIdx]; if (f) f.focus(); }
      }
      lastScreen = screen;
    };
    comp.__rerender = draw;
    draw();
    return comp;
  }

  window.DCLite = { DCLogic, mount };
})();
