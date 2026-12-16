/* ===== UI kit · Design system dùng chung (chỉ giao diện) =====
 * Icon (bộ Lucide, nhúng sẵn dạng SVG, không cần tải thêm) + CSS: Card, Badge, Button, Toolbar, KPI, Empty/Loading state.
 * Không đụng dữ liệu hay công thức. Tải TRƯỚC m4.js:  <script src="ui-kit.js"></script> */
(function () {
  "use strict";
  var P = {
    dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    tags: '<path d="M9 5H2v7l6.29 6.29c.94.94 2.48.94 3.42 0l3.58-3.58c.94-.94.94-2.48 0-3.42L9 5Z"/><path d="M6 9.01V9"/><path d="m15 5 6.3 6.3a2.4 2.4 0 0 1 0 3.4L17 19"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
    store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>',
    milk: '<path d="M8 2h8"/><path d="M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2"/><path d="M7 15a6.472 6.472 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/>',
    pkg: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    cfg: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    dl: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    up: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    edit: '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    sync: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    cal: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
    pie: '<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>',
    pct: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    ok: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
    warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    bad: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'
  };
  function icon(n, cls) { return '<svg class="ic' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[n] || P.file) + "</svg>"; }
  window.UI = { icon: icon, has: function (n) { return !!P[n]; } };
  if (typeof document === "undefined") return;

  var css = document.createElement("style");
  css.textContent =
    ":root{--r-card:12px;--sh:0 1px 2px rgba(16,40,30,.05),0 1px 3px rgba(16,40,30,.04);--sh2:0 4px 14px rgba(16,40,30,.10);--accb:#e6f2ec}" +
    "@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--sh:0 1px 2px rgba(0,0,0,.3);--sh2:0 4px 14px rgba(0,0,0,.4);--accb:#1d3a2f}}" +
    ":root[data-theme=dark]{--sh:0 1px 2px rgba(0,0,0,.3);--sh2:0 4px 14px rgba(0,0,0,.4);--accb:#1d3a2f}" +
    ".ic{flex:none;vertical-align:-3px}button .ic,.btn .ic{margin-right:6px}button:not(.p):hover:not(:disabled){background:var(--accb);border-color:var(--acc)}" +
    "button{transition:background .15s,border-color .15s,box-shadow .15s}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid var(--acc);outline-offset:1px}" +
    "button.p:hover:not(:disabled){filter:brightness(1.1);box-shadow:var(--sh2)}button.dg{color:var(--r)}button.dg:hover:not(:disabled){background:var(--rb);border-color:var(--r)}" +
    /* menu chính */
    "#m5 .seg{gap:4px;padding:4px;border-radius:12px;box-shadow:var(--sh)}#m5 .seg button{display:inline-flex;align-items:center;gap:7px;border-radius:9px;padding:8px 13px;font-weight:500;color:var(--ink)}" +
    "#m5 .seg button .ic{margin:0;color:var(--acc)}#m5 .seg button:hover:not([aria-current=page]){background:var(--accb)}#m5 .seg button[aria-current=page],#m5 .seg button[aria-current=page] .ic{background:var(--acc);color:#fff}#m5 .seg button[aria-current=page] .ic{background:none}" +
    "#m5 .seg button .chv{margin-left:-2px;opacity:.7;width:14px;height:14px}#m5 .m5s button{font-size:13px;padding:6px 12px}#m5 .m5s button .ic{display:none}" +
    "@media(max-width:640px){#m5 .seg button{padding:7px 10px}#m5 .seg button .lb{font-size:12.5px}}" +
    /* card & kpi dùng chung */
    ".card{border-radius:var(--r-card);box-shadow:var(--sh)}.k{border-radius:var(--r-card);box-shadow:var(--sh);transition:box-shadow .15s,transform .15s}" +
    ".uih{display:flex;align-items:center;gap:10px;margin:0 0 12px}.uih h2{margin:0;font-size:17px}.uih .ico{width:34px;height:34px;border-radius:10px;background:var(--accb);color:var(--acc);display:inline-flex;align-items:center;justify-content:center}.uih .ico .ic{width:19px;height:19px;margin:0}" +
    ".bdg{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:99px;font-size:11.5px;font-weight:600;white-space:nowrap}.bdg .ic{width:12px;height:12px;margin:0}" +
    ".bdg.ok{background:var(--gb);color:var(--g)}.bdg.nf{background:var(--line);color:var(--mute)}.bdg.er{background:var(--rb);color:var(--r)}.bdg.mo{background:var(--accb);color:var(--acc)}" +
    ".tbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);padding:10px;margin-bottom:14px;box-shadow:var(--sh)}.tbar .sp{flex:1}" +
    ".tbar input[type=search]{padding-left:12px}" +
    /* lưới thẻ thông báo */
    ".tgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:12px}@media(max-width:1020px){.tgrid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.tgrid{grid-template-columns:minmax(0,1fr)}}" +
    ".tc{display:flex;flex-direction:column;background:var(--card);border:1px solid var(--line);border-radius:var(--r-card);box-shadow:var(--sh);padding:14px;transition:box-shadow .15s,transform .15s,border-color .15s;min-width:0}.tc:hover{box-shadow:var(--sh2);border-color:var(--acc);transform:translateY(-1px)}" +
    ".tc .th{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}.tc .no{font-weight:700;color:var(--acc);font-size:12.5px;word-break:break-all;flex:1 1 auto;min-width:0}" +
    ".tc h3{margin:0 0 4px;font-size:15px;line-height:1.35;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;min-height:2.7em}.tc .ct{color:var(--mute);font-size:12px;margin:0 0 8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".tc ul{list-style:none;margin:6px 0 10px;padding:0;display:grid;gap:5px;font-size:12.5px}.tc li{display:flex;gap:8px;align-items:flex-start}.tc li .ic{color:var(--acc);margin-top:2px}.tc li span{min-width:0;overflow-wrap:anywhere}" +
    ".tc .ft{margin-top:auto;border-top:1px solid var(--line);padding-top:10px}.tc .up2{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--mute);margin-bottom:8px;gap:6px;flex-wrap:wrap}" +
    ".tc .ac{display:flex;flex-wrap:wrap;gap:6px}.tc .ac button{padding:5px 9px;font-size:12.5px;display:inline-flex;align-items:center}.tc .ac .p{flex:1 1 100%;justify-content:center;padding:7px}" +
    ".estate{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;color:var(--mute);padding:36px 12px;background:var(--card);border:1px dashed var(--line);border-radius:var(--r-card);margin-bottom:12px}.estate .ic{width:34px;height:34px;color:var(--acc);opacity:.7}.estate b{color:var(--ink)}" +
    ".lstate{display:flex;gap:10px;align-items:center;justify-content:center;color:var(--mute);padding:36px}.skel{height:170px;border-radius:var(--r-card);background:linear-gradient(90deg,var(--line) 25%,var(--bg) 50%,var(--line) 75%);background-size:200% 100%;animation:uisk 1.2s infinite}@keyframes uisk{to{background-position:-200% 0}}" +
    "@media (prefers-reduced-motion:reduce){.skel{animation:none}.tc,.k,button{transition:none}.tc:hover{transform:none}}" +
    /* KPI có icon */
    "#m6 .kp .k.ki{position:relative;padding:12px 12px 12px 58px;min-height:64px}#m6 .kp .k.ki>.kic{position:absolute;left:12px;top:12px;width:34px;height:34px;border-radius:10px;background:var(--accb);color:var(--acc);display:inline-flex;align-items:center;justify-content:center}#m6 .kp .k.ki>.kic .ic{width:19px;height:19px;margin:0}" +
    "#m6 .kp .k.kg>.kic{background:var(--gb);color:var(--g)}#m6 .kp .k.ky>.kic{background:var(--yb);color:var(--y)}#m6 .kp .k.kr>.kic{background:var(--rb);color:var(--r)}";
  document.head.appendChild(css);

  /* Gắn icon vào tiêu đề chính của từng module (không đổi nội dung/logic; chạy lại khi màn hình vẽ lại) */
  var HD = [["#m4km", function (t) { return /Cận date/i.test(t) ? "clock" : "gift"; }], ["#m7", function (t) { return /sampling|PG|VPKM|hàng mẫu/i.test(t) ? "users" : "gift"; }], ["#m3", function () { return "pkg"; }], ["#m6", function () { return "dash"; }]];
  function decorate() {
    HD.forEach(function (x) {
      var h = document.querySelector(x[0] + " h2"); if (!h || h.getAttribute("data-uic")) return;
      var n = x[1](h.textContent || ""); h.setAttribute("data-uic", n); h.insertAdjacentHTML("afterbegin", '<span class="ico" style="display:inline-flex;width:30px;height:30px;margin-right:8px;border-radius:9px;background:var(--accb);color:var(--acc);align-items:center;justify-content:center;vertical-align:middle">' + icon(n) + "</span>");
      h.firstChild.firstChild.style.margin = "0";
    });
  }
  var pend = 0; function sched() { if (pend) return; pend = 1; setTimeout(function () { pend = 0; try { decorate(); } catch (e) {} }, 60); }
  if (window.MutationObserver) { new MutationObserver(sched).observe(document.body, { childList: true, subtree: true }); }
  sched();
})();
