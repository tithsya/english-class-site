/* Class Wall, Ask the teacher, and the small helpers they share.
   Loaded by site.js on the pages that need it (wall.html, the grade pages, and when a student taps the 🙋 button). */
(function () {
  'use strict';
  var EC = window.EC;
  if (!EC || window.ECCommunity) return;
  var esc = EC.esc;
  function $(s, r) { return (r || document).querySelector(s); }
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  /* ---------- look ---------- */
  var css = [
    '.cw{padding-bottom:110px}.cw .card{margin:12px 0}.cw h2{margin:0 0 6px;font-size:18px;color:#1F4E8C}.cw .sub{color:#46506a;font-size:14px;margin:0 0 6px}',
    '.cw .kh{display:block;color:#46506a;font-size:13.5px;margin-top:1px}',
    '.cw .task{background:#fff8dc;border:2px solid #e6c34a;border-radius:12px;padding:10px 14px;margin:12px 0}.cw .task b{font-size:18px;display:block;line-height:1.3}.cw .task .ex{color:#46506a;font-size:15px;margin-top:3px}',
    '.cwsheet{position:fixed;inset:0;z-index:2147483400;background:rgba(20,30,50,.45);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}.cwsb{background:#fff;width:100%;max-width:520px;max-height:72vh;border-radius:20px 20px 0 0;display:flex;flex-direction:column;box-shadow:0 -8px 30px rgba(0,0,0,.25);animation:cwup .18s ease-out}@keyframes cwup{from{transform:translateY(30px);opacity:.4}to{transform:none;opacity:1}}.cwgrab{width:40px;height:4px;border-radius:2px;background:#d0d7e2;margin:8px auto 2px}.cwsh{display:flex;justify-content:space-between;align-items:center;padding:4px 16px 6px;color:#1F4E8C;font-size:17px}.cwx{border:0;background:#EEF2F8;color:#46506a;width:34px;height:34px;border-radius:50%;font-size:16px;cursor:pointer}.cwtabs{display:flex;gap:6px;overflow-x:auto;padding:4px 12px 8px;border-bottom:1px solid #e6ebf3;flex:none}.cwtab{flex:none;font:inherit;font-size:15px;font-weight:700;border:0;background:#EEF2F8;color:#46506a;border-radius:999px;padding:6px 12px;min-height:34px;cursor:pointer}.cwtab.on{background:#1F4E8C;color:#fff}.cwlist{overflow-y:auto;padding:4px 0 calc(14px + env(safe-area-inset-bottom));flex:1;min-height:80px}.cwrow{display:flex;align-items:center;gap:12px;padding:7px 16px}.cwrow b{flex:1;font-size:17px;color:#1d2433;min-width:0;overflow:hidden;text-overflow:ellipsis}.cwre{font-size:22px}',
    '.cwcrop{position:fixed;inset:0;z-index:2147483400;background:rgba(20,30,50,.6);display:flex;align-items:center;justify-content:center;padding:14px;font-family:inherit}.cwcb{background:#fff;border-radius:18px;padding:16px;max-width:360px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.35);text-align:center}.cwcb h3{margin:0 0 10px;font-size:18px;color:#1F4E8C}.cws{position:relative;overflow:hidden;margin:0 auto;border-radius:12px;background:#222;touch-action:none;cursor:grab;user-select:none}.cws img{position:absolute;left:0;top:0;max-width:none;pointer-events:none}.cwm{position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 999px rgba(255,255,255,.72);pointer-events:none;outline:2px solid #fff}.cwz{display:flex;align-items:center;gap:8px;margin:12px 0 6px}.cwz input{flex:1;min-width:0}.cwz button{width:40px;height:40px;border-radius:50%;border:1px solid #9DB7DD;background:#fff;color:#1F4E8C;font-size:22px;line-height:1;cursor:pointer}.cwcb .sub{font-size:13px;color:#46506a;margin:4px 0 10px}.cwa{display:flex;gap:10px;justify-content:center}.cwa .go{background:#1F4E8C;color:#fff;border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:700;min-height:44px;cursor:pointer}.cwa .ghost{font:inherit;border:1px solid #9DB7DD;background:#fff;color:#1F4E8C;border-radius:12px;padding:10px 16px;min-height:44px;cursor:pointer}',
    '.cw .seg{display:flex;gap:3px;background:#EEF2F8;border-radius:12px;padding:3px;margin:8px 0 4px}.cw .seg button{flex:1;font:inherit;font-weight:700;font-size:15px;border:0;background:transparent;color:#5b6577;border-radius:9px;padding:8px 6px;min-height:40px;cursor:pointer}.cw .seg button.on{background:#fff;color:#1F4E8C;box-shadow:0 1px 3px rgba(31,78,140,.2)}.cw .wp[hidden]{display:none}.cw .wp .task{margin:8px 0 6px}',
    '.cw .chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 2px}.cw .chip{font:inherit;font-size:15px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;border-radius:999px;padding:5px 11px;cursor:pointer;min-height:34px}',
    '.cw .chip.bank{border-color:#9DB7DD;background:#f2f6fc}.cw .chip.tool{background:#EAF1FB;border-color:#9DB7DD}.cw .chip:active{background:#dbe8fa}',
    '.cw textarea{width:100%;min-height:92px;font:inherit;font-size:17px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:10px;resize:vertical}',
    '.cw .row{display:flex;gap:10px;align-items:center;justify-content:space-between;margin-top:6px;flex-wrap:wrap}.cw .cnt{color:#46506a;font-size:13px}',
    '.cw .go{font:inherit;font-weight:700;font-size:17px;border:0;border-radius:12px;background:#1F4E8C;color:#fff;padding:10px 18px;cursor:pointer;min-height:44px}.cw .go:disabled{opacity:.5}',
    '.cw .ghost{font:inherit;border:1px solid #b7cdee;background:#fff;color:#1F4E8C;border-radius:12px;padding:8px 12px;cursor:pointer}',
    '.cw .msg{margin:6px 0;font-size:15px;min-height:20px}.cw .msg.ok{color:#1B7F4B;font-weight:700}.cw .msg.bad{color:#B3261E}',
    '.cw .post{background:#fff;border:1px solid #d0d7e2;border-radius:12px;padding:10px 12px;margin:10px 0}.cw .post.star{border:2px solid #e6c34a;background:#fffdf3}.cw .post .who{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:#46506a}.cw .post .who b{color:#1F4E8C;font-size:16px}',
    '.cw .post .tx{font-size:18px;line-height:1.4;margin:5px 0 8px;overflow-wrap:anywhere}.cw .post.mine .who b::after{content:" (you)";font-weight:400;color:#46506a}',
    '.cw .rx{display:flex;flex-wrap:wrap;gap:6px}.cw .rx button,.cw .rx span{font:inherit;font-size:16px;border:1px solid #cfdcf0;background:#f3f7fd;border-radius:999px;padding:4px 10px;min-height:38px;min-width:54px;cursor:pointer;color:#1d2433}',
    '.cw .rx button.ro{cursor:pointer;min-height:34px;min-width:0;font-size:15px;padding:2px 10px}.cw .whol{margin-top:6px}.cw .lk{font:inherit;font-size:14px;border:0;background:none;color:#1F4E8C;text-decoration:underline;padding:4px 0;cursor:pointer}.cw .wbox{background:#f7f9fd;border:1px solid #dbe5f5;border-radius:10px;padding:6px 10px;margin-top:4px;font-size:15px}.cw .wr{margin:3px 0;overflow-wrap:anywhere}',
    '.cw .rx button.me{background:#1F4E8C;color:#fff;border-color:#1F4E8C}.cw .rx span{cursor:default;min-height:30px;min-width:0;background:#f7f7f7;font-size:14px;padding:2px 9px}',
    '.cw .legend{font-size:13.5px;color:#46506a;margin:2px 0 6px}.cw .grp2{margin:14px 2px 2px;font-weight:700;color:#1F4E8C}',
    '.cw .stt{display:inline-block;font-size:13px;border-radius:8px;padding:1px 8px;margin-right:6px}.cw .stt.w{background:#fff3a0;color:#5a4a00}.cw .stt.f{background:#fde7e4;color:#B3261E}.cw .stt.h{background:#eee;color:#555}',
    '.cw .mine-row{border:1px dashed #b9c4d8;border-radius:10px;padding:8px 10px;margin:6px 0;background:#fbfcfe}.cw .mine-row .tx{margin:3px 0}',
    '.cw details{background:#fff;border:1px solid #d0d7e2;border-radius:12px;padding:8px 12px;margin:12px 0}.cw summary{cursor:pointer;font-weight:700;color:#1F4E8C}.cw details ul{margin:6px 0 2px;padding-left:20px}.cw details li{margin:4px 0}',
    '.cw .nick input{width:100%;font:inherit;font-size:19px;padding:9px 10px;border:1px solid #b9c4d8;border-radius:10px;margin:6px 0}',
    '.cw .warn{background:#fdecea;border:1px solid #f1b8b2;border-radius:10px;padding:8px 10px;margin:8px 0;font-size:15px}',
    '#ec-askp{position:fixed;left:0;right:0;bottom:0;max-height:88vh;z-index:2147483300;background:#fff;border-radius:16px 16px 0 0;box-shadow:0 -6px 30px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden;font-size:16px}',
    '@media(min-width:800px){#ec-askp{left:auto;right:16px;bottom:16px;width:440px;border-radius:16px;max-height:84vh}}',
    '#ec-askp .mh{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:#1F4E8C;color:#fff;font-size:16px}#ec-askp .mh button{border:0;background:rgba(255,255,255,.18);color:#fff;border-radius:8px;font-size:18px;padding:3px 11px;cursor:pointer}',
    '#ec-askp .bd{padding:10px 12px 14px;overflow:auto}#ec-askp .ctx{background:#EAF1FB;border-radius:10px;padding:6px 10px;font-size:14px;color:#1d2433;margin-bottom:8px;overflow-wrap:anywhere}',
    '#ec-askp .chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#ec-askp .chip{font:inherit;font-size:15px;border:1px solid #1F4E8C;background:#fff;color:#1F4E8C;border-radius:999px;padding:5px 11px;cursor:pointer;min-height:34px}#ec-askp .chip.on{background:#1F4E8C;color:#fff}',
    '#ec-askp textarea{width:100%;min-height:84px;font:inherit;font-size:17px;padding:8px 10px;border:1px solid #b9c4d8;border-radius:10px;resize:vertical}',
    '#ec-askp .go{font:inherit;font-weight:700;font-size:17px;border:0;border-radius:10px;background:#1F4E8C;color:#fff;padding:10px 18px;cursor:pointer;min-height:44px}#ec-askp .go:disabled{opacity:.5}',
    '#ec-askp .msg{margin:6px 0;font-size:15px;min-height:20px}#ec-askp .msg.ok{color:#1B7F4B;font-weight:700}#ec-askp .msg.bad{color:#B3261E}',
    '#ec-askp h3{margin:14px 0 4px;font-size:15px;color:#1F4E8C}#ec-askp .qa{border:1px solid #d0d7e2;border-radius:10px;padding:7px 10px;margin:6px 0;background:#fbfcfe;overflow-wrap:anywhere}#ec-askp .qa .a{margin-top:4px;padding:5px 8px;background:#e6f5ec;border-radius:8px;color:#14532d}#ec-askp .qa .w{color:#6f5200;font-size:14px;margin-top:3px}',
    '#ec-askp .sub{color:#46506a;font-size:14px}',
    '#ec-askp .flow{display:flex;align-items:center;justify-content:space-between;gap:4px;background:#f1f6fd;border:1px solid #cfdcf0;border-radius:12px;padding:8px 8px;margin:8px 0 2px;font-size:13.5px;color:#1F4E8C;font-weight:700}#ec-askp .flow span{display:flex;flex-direction:column;align-items:center;text-align:center;flex:1;line-height:1.25}#ec-askp .flow i{font-style:normal;font-size:22px}#ec-askp .flow b{color:#9DB7DD;font-size:22px}',
    '#ec-askp .cnt{background:#e3ecf9;color:#1F4E8C;border-radius:10px;padding:0 8px;font-size:13px}#ec-askp .qa.wait{border-left:5px solid #e6c34a}#ec-askp .qa.done{border-left:5px solid #1B7F4B}#ec-askp .qa.fresh{background:#f1fbf5;box-shadow:0 0 0 2px #bfe5cf}#ec-askp .qq{font-weight:600}',
    '#ec-askp .qa .a{display:flex;gap:8px;align-items:flex-start;margin-top:6px}#ec-askp .qa .w{display:flex;gap:8px;align-items:center;margin-top:5px;color:#6f5200;font-size:14px;background:#fff8dc;border-radius:8px;padding:4px 8px}#ec-askp .ic{font-size:20px;line-height:1}#ec-askp em{background:#B3261E;color:#fff;font-style:normal;font-size:11px;border-radius:6px;padding:1px 6px;margin-left:4px}',
    '#ec-askp details.fold{margin:8px 0;border:1px solid #d0d7e2;border-radius:10px;padding:6px 10px;background:#fff}#ec-askp details.fold summary{cursor:pointer;font-weight:700;color:#1F4E8C;font-size:14.5px}',
    '@media print{#ec-askp{display:none!important}}',
    '.cw .fr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;min-height:40px}.cw .rxw{position:relative}',
    '.cw .rxb{display:inline-flex;align-items:center;gap:6px;font:600 14px/1 Helvetica,Arial,sans-serif;color:#5b6780;background:none;border:0;border-radius:10px;padding:0 10px 0 4px;min-height:40px;cursor:pointer}.cw .rxb svg,.cw .fl svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.cw .rxb:active{background:#EAF1FB}.cw .rxb.on{padding:0 8px}.cw .rxb .e{font-size:22px;line-height:1}',
    '.cw .rxpop{position:absolute;left:0;bottom:46px;z-index:5;display:flex;gap:2px;background:#fff;border:1px solid #e1e7f1;border-radius:999px;padding:4px 6px;box-shadow:0 6px 20px rgba(20,40,80,.22)}.cw .rxpop[hidden]{display:none}.cw .rxpop button{font-size:26px;line-height:1;width:46px;height:46px;border:0;background:none;border-radius:50%;cursor:pointer;padding:0}.cw .rxpop button:active,.cw .rxpop button.sel{background:#EAF1FB}',
    '.cw .rxs{display:inline-flex;align-items:center;gap:6px;border:0;background:none;color:#5b6780;font:600 14px/1 Helvetica,Arial,sans-serif;min-height:40px;padding:0 4px 0 8px;cursor:pointer;border-radius:10px}.cw .rxs:active{background:#EAF1FB}.cw .rcs{display:inline-flex}.cw .rcs i{font-style:normal;font-size:14px;line-height:1;width:24px;height:24px;border-radius:50%;background:#fff;border:2px solid #fff;box-shadow:0 0 0 1px #dbe3f0;display:inline-flex;align-items:center;justify-content:center;margin-left:-7px;background:#f3f7fd}.cw .rcs i:first-child{margin-left:0}',
    '.cw .wbox{margin-top:6px;background:#f7f9fd;border:0;border-radius:10px}.cw .wr{display:flex;gap:8px;align-items:baseline}.cw .wr .we{font-size:17px}',
    '.cw .fl{display:flex;align-items:center;justify-content:center;gap:8px;color:#5b6780;font-size:13px;margin-top:10px;background:#f4f7fc;border-radius:12px;padding:8px 6px}.cw .fl span{display:inline-flex;align-items:center;gap:4px;font-weight:600}.cw .fl .wt{color:#a8680a}.cw .fl b{color:#b7c3d8;font-size:16px}',
    '.cw .msg:empty{display:none}',
    '.cw.nws{padding-bottom:0}.cw.nws .nwi{background:#f4f7fc;border-radius:12px;padding:10px 12px;color:#46506a;font-size:15px;margin:6px 0}.cw.nws .nwme{display:flex;align-items:center;gap:8px;margin:0 0 8px}.cw.nws .nwme b{color:#1F4E8C;font-size:16px}.cw.nws .nwbox{background:#EEF4FC;border:2px solid #9DB7DD;border-radius:14px;padding:12px;margin:10px 0 4px}.cw.nws .nwbox textarea{background:#fff;border-color:#9DB7DD}.cw.nws .nwbox .mine-row{background:#fff;border-style:solid;border-color:#cfdcf0;margin:0 0 8px}.cw.nws .nwbox .mine-row:last-child{margin-bottom:0}.cw.nws .nwsent{display:inline-block;color:#1B7F4B;font-weight:700;font-size:14px}.cw.nws .nwed{display:block;margin-top:6px;font-size:14px;padding:5px 12px}.cw.nws .nwlist{margin-top:10px}.cw.nws .nwlist .post{border-left:4px solid #b7cdee}.cw.nws a.go{display:inline-block;text-decoration:none;margin-top:6px}.cw.nws .grp2{margin-top:16px}.cw.nws .nwok{color:#1B7F4B;font-weight:700;margin:6px 0}',
    '.cw .post{border-color:#e6ebf3;border-radius:14px;box-shadow:0 1px 2px rgba(31,78,140,.05)}.cw .post.star{border:1px solid #e6ebf3;border-left:4px solid #e6c34a;background:#fffdf3}.cw .task{border:0;border-left:4px solid #e6c34a;border-radius:10px}',
    '.cw .post{padding:8px 12px;margin:8px 0}.cw .post .tx{font-size:17px;line-height:1.3;margin:2px 0 2px}.cw .post .who{line-height:1.2}.cw .fr{min-height:32px;margin-top:0}.cw .rxb,.cw .rxs{min-height:32px}.cw .rxb{padding:0 8px 0 0}.cw .rxb svg{width:18px;height:18px}.cw .rxb .e{font-size:20px}.cw .rcs i{width:22px;height:22px;font-size:13px;margin-left:-6px}.cw .rxpop{bottom:38px}.cw .rxpop button{width:44px;height:44px}',
    '.cw .msg.sent{display:flex;align-items:center;gap:8px;color:#8a5a00;font-weight:600;font-size:14px;background:#fff6dd;border-radius:10px;padding:8px 10px}.cw .msg.sent svg,.cw .stt.w svg{width:18px;height:18px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}.cw .stt.w{display:inline-flex;align-items:center;gap:5px}.cw .nkc{text-align:center;margin:6px 0 0}.cw .nkc a{color:#5b6780;font-size:13px}',
    '.cw .av,.cwsheet .av{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;font-size:18px;line-height:1;flex:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.07)}.cw .wn{display:flex;align-items:center;gap:8px;min-width:0}.cw .post .who{align-items:center}',
    '.cw .avp{display:flex;gap:12px;align-items:flex-start;margin:10px 0 4px}.cw .avprev{flex:none;padding-top:2px}.cw .avr{flex:1;min-width:0}.cw .avg{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}.cw .avb{font-size:22px;line-height:1;min-height:42px;border:1px solid #e1e7f1;background:#fff;border-radius:12px;cursor:pointer;padding:0}.cw .avb.on{border:2px solid #1F4E8C;background:#EAF1FB}',
    '.cw .avc{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:8px}.cw .avd{height:32px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #cfd8e6;cursor:pointer;padding:0}.cw .avd.on{box-shadow:0 0 0 3px #1F4E8C}',
    '.cw .me{display:flex;align-items:center;gap:12px;margin:2px 2px 4px}.cw .me b{font-size:18px;color:#1F4E8C;display:block}.cw .me .sub{margin:2px 0 0}.cw .me .sub a{color:#1F4E8C}.cw .meav{position:relative;border:0;background:none;padding:0;cursor:pointer;display:inline-flex;-webkit-tap-highlight-color:transparent}.cw .meav::after{content:"✎";position:absolute;right:-3px;bottom:-3px;width:20px;height:20px;border-radius:50%;background:#1F4E8C;color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #f4f6fa}',
    '.cw .avph{margin-top:10px}.cw .avup{display:inline-flex;align-items:center;gap:6px;border:1px solid #1F4E8C;color:#1F4E8C;background:#fff;border-radius:12px;padding:8px 12px;font-weight:600;font-size:15px;cursor:pointer}.cw .avph .sub{margin-top:6px;font-size:13px}.cw .phw{display:flex;align-items:center;gap:6px;color:#8a5a00;font-size:13px;font-weight:600;margin-top:4px}.cw .phw svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}.cw .phw.no{color:#B3261E}',
    '.cw .rxpop{padding:4px 4px 2px;border-radius:16px;gap:0;max-width:calc(100vw - 28px)}.cw .rxpop button{width:42px;height:50px;border-radius:12px;font-size:23px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.cw .rxpop button small{font:600 10px/1 Helvetica,Arial,sans-serif;color:#5b6780}',
    /* replies (Dec 2026): under a Class Wall post or a Teen News answer */
    '.cw .frl{display:flex;align-items:center;gap:2px;min-width:0}.cw .rpy{display:inline-flex;align-items:center;gap:6px;font:600 14px/1 Helvetica,Arial,sans-serif;color:#5b6780;background:none;border:0;border-radius:10px;padding:0 8px;min-height:32px;cursor:pointer}.cw .rpy svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}.cw .rpy:active{background:#EAF1FB}',
    '.cw .rps{margin:2px 0 4px 2px;padding-left:10px;border-left:2px solid #e6ebf3}.cw .rpl{position:relative;display:flex;gap:8px;align-items:flex-start;margin:6px 0}.cw .rpl>.av{margin-top:3px}.cw .rpb{flex:1;min-width:0}',
    '.cw .rpc{display:inline-block;max-width:100%;background:#f1f4f9;border-radius:14px;padding:6px 11px 7px;font-size:15.5px;line-height:1.3;color:#1d2433;overflow-wrap:anywhere}.cw .rpc b{display:block;color:#1F4E8C;font-size:13.5px;line-height:1.3}.cw .rpl.mine .rpc b::after{content:" (you)";font-weight:400;color:#5b6780}.cw .rpl.pend .rpc{background:#fff;border:1px dashed #c4cfe0}',
    '.cw .rpf{display:flex;align-items:center;flex-wrap:wrap;gap:0 12px;font:12.5px/1.2 Helvetica,Arial,sans-serif;color:#5b6780;padding:1px 0 0 10px}.cw .rpf .rxw{position:static}.cw .rpk{font:700 12.5px/1 Helvetica,Arial,sans-serif;color:#5b6780;background:none;border:0;padding:4px 2px;min-height:30px;cursor:pointer;border-radius:8px}.cw .rpk.on{color:#1F4E8C}.cw .rpk .e{font-size:16px}.cw .rpk:active{background:#EAF1FB}',
    '.cw .rpl .rxpop{left:-14px;bottom:30px}.cw .rpf .rxs{min-height:28px;padding:0 2px;font-size:12.5px}.cw .rpf .rcs i{width:20px;height:20px;font-size:12px}.cw .rpf .stt{margin:0}.cw .rpf .fixn{color:#B3261E;flex-basis:100%;padding:2px 0}',
    '.cw .rpmore{font:700 13.5px/1.2 Helvetica,Arial,sans-serif;color:#1F4E8C;background:none;border:0;padding:6px 0;min-height:32px;cursor:pointer}',
    '.cw .rpbox{margin:6px 0 4px;background:#f7f9fd;border:1px solid #dbe5f5;border-radius:12px;padding:8px}.cw .rpto{display:flex;align-items:center;gap:6px;font-size:13.5px;color:#46506a;margin-bottom:6px}.cw .rpto b{color:#1F4E8C}.cw .rpto .rpx{margin-left:auto;border:0;background:#EEF2F8;color:#46506a;width:30px;height:30px;border-radius:50%;font-size:14px;cursor:pointer;flex:none}',
    '.cw .rpbox textarea{min-height:58px;font-size:16px;background:#fff;padding:7px 9px}.cw .rpgo{display:flex;justify-content:space-between;align-items:center;margin-top:6px}.cw .go.sm{font-size:15px;padding:7px 18px;min-height:38px}.cw .rpbox .msg{margin:4px 0 0}'
  ].join('');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- small helpers ---------- */
  var WK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDay(ymd) { var p = String(ymd || '').split('-'); if (p.length < 3) return ''; var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); return WK[d.getUTCDay()] + ' ' + (+p[2]) + ' ' + MN[+p[1] - 1]; }
  function setMsg(el, text, kind) { if (!el) return; el.textContent = text || ''; el.className = 'msg' + (kind ? ' ' + kind : ''); }
  var ERR = {
    busy: 'The server is busy. Please try again in a moment.', server: 'Something went wrong. Please try again.', slow: 'Please wait a few seconds, then send again.',
    empty: 'Please write a little more.', off: 'This is not open for your class yet. Your teacher will open it soon.', gone: 'That post is not available any more.',
    link: 'Please do not write links or social media names.', phone: 'Please do not write phone numbers or ID numbers.', address: 'Please do not write your address.',
    full: 'You already have some waiting. Please wait for your teacher to read them.', nick: 'Choose your nickname first.', own: 'You cannot react to your own post.', locked: 'Your teacher already checked this, so it cannot change now.', once: 'You already answered this question. Your teacher reads it first.', bad: 'Something went wrong. Please reload the page.'
  };
  function errText(r) { return (r && (r.note || ERR[r.error])) || ERR.server; }
  function needLogin(r) { return r && (r.error === 'login' || r.error === 'expired'); }
  function loginBox(why) {
    var expired = why === 'expired';
    return '<div class="card"><b>' + (expired ? 'Please check in again.' : 'Check in with your class to use this.') + '</b><div class="sub" style="margin:4px 0 8px">You need your class, school ID and PIN. Guests can use the lessons, but not the Class Wall.</div><button type="button" class="go" data-act="login" style="background:#1F4E8C;color:#fff;border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:700;min-height:44px">Check in</button></div>';
  }
  function mayUse() {                                   // null = fine, otherwise the reason
    var p = EC.profile();
    if (!EC.configured) return 'demo';
    if (!p || p.guest) return 'guest';
    if (!p.tok || (p.exp && p.exp < Date.now())) return 'expired';
    return null;
  }

  /* ======================================================================
     ASK THE TEACHER
     ====================================================================== */
  function unitKey() {
    var m = EC.page.match(/^(g\d+)\/(?:unit-|practice\d+-unit|homework-unit)(\d+)[a-c]{0,2}\.html$/);
    return m ? m[1] + '|' + m[2] : '';
  }
  function pageLabel() {
    var t = (document.title || '').replace(/\s+/g, ' ').trim();
    if (!t) { var h = document.querySelector('h1'); t = h ? h.textContent.replace(/\s+/g, ' ').trim() : EC.page; }
    return t.replace(/[\u1780-\u17FF]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  function seenIds() { try { return JSON.parse(EC.lsGet('ec_askseen') || '[]'); } catch (e) { return []; } }
  function saveSeen(ids) { EC.lsSet('ec_askseen', JSON.stringify(ids.slice(-200))); }

  function openAsk(opt) {
    opt = opt || {};
    if (document.getElementById('ec-askp')) { var ex = $('#ec-askp textarea'); if (ex && opt.text) { ex.value = opt.text; ex.focus(); } return; }
    var panel = document.createElement('div'); panel.id = 'ec-askp';
    var kind = opt.kind || 'other', label = pageLabel(), selected = (opt.about !== undefined ? opt.about : (EC.sel() || '')).slice(0, 120), unit = unitKey();
    panel.innerHTML = '<div class="mh"><b><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" style="vertical-align:-4px;margin-right:6px"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2.9-1.2 1.8M12 17h.01"/></svg>Ask the teacher</b><button type="button" aria-label="Close" id="ask-x">✕</button></div><div class="bd" id="ask-bd"></div>';
    document.body.appendChild(panel);
    var bd = $('#ask-bd', panel);
    on($('#ask-x', panel), 'click', function () { panel.remove(); });
    var why = mayUse();
    if (why) { bd.innerHTML = why === 'demo' ? '<p>Asking is not set up yet.</p>' : loginBox(why); return; }
    bd.innerHTML = '<div class="ctx">About: <b>' + esc(label) + '</b>' + (selected ? '<br>“' + esc(selected) + '”' : '') + '</div>' +
            '<textarea id="ask-t" maxlength="400" placeholder="Type your question. You can write in English or Khmer."></textarea>' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px"><button type="button" class="go" id="ask-go">Send</button><span class="sub" id="ask-c">0 / 400</span></div>' +
      '<div class="msg" id="ask-m"></div><div class="flow"><span><i>✉️</i>You ask</span><b>›</b><span><i>⏳</i>Teacher reads</span><b>›</b><span><i>💬</i>Answer here</span></div>' +
      '<div id="ask-l"><p class="sub">Loading…</p></div>';
    var ta = $('#ask-t', panel), msg = $('#ask-m', panel), go = $('#ask-go', panel);
    if (opt.text) ta.value = opt.text;
    function count() { $('#ask-c', panel).textContent = ta.value.length + ' / 400'; }
    on(ta, 'input', count); count();
    function qHtml(q, seen) {
      var isNew = q.a && seen.indexOf(q.id) < 0;
      return '<div class="qa' + (q.a ? ' done' : ' wait') + (isNew ? ' fresh' : '') + '"><div class="qq">' + esc(q.t) + '</div>' +
        (q.a ? '<div class="a"><span class="ic">💬</span><div><b>Teacher' + (isNew ? ' <em>NEW</em>' : '') + '</b><br>' + esc(q.a) + '</div></div>'
             : '<div class="w"><span class="ic">⏳</span> Waiting for your teacher</div>') + '</div>';
    }
    function renderLists(r) {
      var h = '', seen = seenIds(), mine = r.mine || [], faq = r.faq || [], waiting = [], answered = [], shown = 0;
      mine.forEach(function (q) { (q.a ? answered : waiting).push(q); });
      h += '<h3>My questions' + (mine.length ? ' <span class="cnt">' + mine.length + '</span>' : '') + '</h3>';
      if (!mine.length) h += '<p class="sub">You have not asked anything yet.</p>';
      var fresh = answered.filter(function (q) { return seen.indexOf(q.id) < 0; }), old = answered.filter(function (q) { return seen.indexOf(q.id) >= 0; });
      fresh.concat(waiting).forEach(function (q) { h += qHtml(q, seen); shown++; });       // new answers and waiting questions first
      var rest = old.slice(0, 2), more = old.slice(2);                                     // two answered ones stay in view, the rest fold away
      rest.forEach(function (q) { h += qHtml(q, seen); });
      if (more.length) h += '<details class="fold"><summary>Earlier answers (' + more.length + ')</summary>' + more.map(function (q) { return qHtml(q, seen); }).join('') + '</details>';
      if (faq.length) {
        h += '<details class="fold"><summary>💡 Answers for the whole class (' + faq.length + ')</summary>' + faq.slice(0, 10).map(function (f) { return '<div class="qa done"><div class="qq">' + esc(f.q) + '</div><div class="a"><span class="ic">💬</span><div>' + esc(f.a) + '</div></div></div>'; }).join('') + '</details>';
      }
      answered.forEach(function (q) { if (seen.indexOf(q.id) < 0) seen.push(q.id); });
      saveSeen(seen);
      $('#ask-l', panel).innerHTML = h;
      EC.askDot && EC.askDot(0);
    }
    function load() {
      EC.api('ask_list', { unit: unit }).then(function (r) {
        if (!r || !r.ok) { $('#ask-l', panel).innerHTML = needLogin(r) ? loginBox(r.error) : '<p class="sub">' + esc(errText(r)) + '</p>'; if (r && r.error === 'off') { ta.disabled = true; go.disabled = true; setMsg(msg, ERR.off, 'bad'); } return; }
        renderLists(r);
      }).catch(function () { $('#ask-l', panel).innerHTML = '<p class="sub">Cannot reach the server. Check your internet.</p>'; });
    }
    load();
    on(go, 'click', function () {
      var t = ta.value.replace(/\s+/g, ' ').trim();
      if (t.length < 2) { setMsg(msg, 'Please write your question first.', 'bad'); return; }
      var full = (selected ? 'About “' + selected + '”: ' : '') + t;
      go.disabled = true; setMsg(msg, 'Sending…');
      EC.api('ask_send', { text: full.slice(0, 400), kind: kind, page: EC.page, rid: Math.random().toString(36).slice(2) + Date.now().toString(36) }).then(function (r) {
        go.disabled = false;
        if (r && r.ok) { ta.value = ''; count(); setMsg(msg, '✓ Sent to your teacher', 'ok'); load(); return; }
        if (needLogin(r)) { $('#ask-bd', panel).innerHTML = loginBox(r.error); return; }
        setMsg(msg, errText(r), 'bad');
      }).catch(function () { go.disabled = false; setMsg(msg, 'Cannot reach the server. Your question is still here. Try again.', 'bad'); });
    });
    setTimeout(function () { ta.focus(); }, 80);
  }

  /* the green 🙋 button on lesson pages, with a red number when the teacher has answered */
  function askBadge(then) {
    if (!EC.canAsk()) return;
    EC.api('ask_list', {}).then(function (r) {
      if (!r || !r.ok) return;
      var seen = seenIds(), n = (r.mine || []).filter(function (q) { return q.a && seen.indexOf(q.id) < 0; }).length;
      EC.askDot && EC.askDot(n);
      if (then) then(n);
    }).catch(function () {});
  }

  /* ======================================================================
     CLASS WALL
     ====================================================================== */
  var TOPICS = [['😀 My day', 'Today I '], ['👨‍👩‍👧 My family', 'In my family, '], ['⚽ My hobby', 'I like '], ['🍜 Food', 'My favourite food is '], ['🎵 Music', 'I like listening to '], ['📚 I learned', 'Today I learned '], ['🤝 Advice', 'Can you help me? '], ['🎉 Good news', 'I am happy because ']];
  var RX = [['clap', '👏', 'Great sentence', 'Clap', 'ទះដៃ'], ['star', '❤️', 'Love it', 'Love', 'ស្រលាញ់'], ['me', '😆', 'Fun!', 'Funny', 'សើច'], ['idea', '💡', 'Good idea!', 'Idea', 'គំនិតល្អ'], ['well', '🎉', 'Well done!', 'Party', 'អបអរ'], ['wow', '😮', 'Wow!', 'Wow', 'អស្ចារ្យ'], ['hug', '🤗', 'Sending a hug', 'Hug', 'ឱប']];   // [key, emoji, tooltip, word under the emoji]
  var ANIMALS = ['🐶','🐱','🐰','🐼','🦊','🐯','🐨','🐸','🐵','🦁','🐮','🐷','🐥','🦄','🐙','🐢','🐬','🦋','🐝','🐞','🦉','🐘','🦒','🐳'];
  var COLORS = ['#FFD0CC','#FFDDB8','#FFF0A8','#DDF0A8','#BFEBC6','#B3EADF','#BFE3F8','#BFD0F8','#D6C4F3','#F8C6E2','#E3CDB8','#D5DAE4'];
  function avParse(k) { var m = String(k || '').match(/^a(\d+)c(\d+)$/); return m ? { n: +m[1], c: +m[2] } : null; }
  var PHC = {}, PHTRY = {};
  function phKey(nick, ver) { var p = EC.profile(); return 'ec_ph_' + (p && p.cls || '') + '_' + nick + '_' + ver; }
  function phGet(nick, ver) { var k = nick + '|' + ver; if (!PHC[k]) { var v = EC.lsGet(phKey(nick, ver)); if (v) PHC[k] = v; } return PHC[k] || ''; }
  function avHtml(k, nick, size) {
    var a = avParse(k), pm = /^p(\d+)$/.exec(String(k || '')), sz = size ? 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * .58) + 'px;' : '';
    if (pm) { var d = phGet(nick, pm[1]); if (d) return '<span class="av" style="' + sz + 'background:#e8eef8 url(data:image/jpeg;base64,' + d + ') center/cover"></span>'; }
    if (a && ANIMALS[a.n - 1]) return '<span class="av" style="' + sz + 'background:' + (COLORS[a.c - 1] || COLORS[0]) + '">' + ANIMALS[a.n - 1] + '</span>';
    var h = 0, t = String(nick || '?'); for (var q = 0; q < t.length; q++) h = (h * 31 + t.charCodeAt(q)) % 12;      // no avatar yet: a coloured circle with the first letter
    return '<span class="av"' + (pm ? ' data-ph="' + esc(t) + '|' + pm[1] + '"' : '') + ' style="' + sz + 'background:' + COLORS[h] + ';font-weight:700;color:#1F4E8C">' + esc(Array.from(t)[0] || '?').toUpperCase() + '</span>';
  }
  var AVS = { n: 1, c: 1, set: false, photo: '', pv: '' };
  function avInit(force, key) { if (AVS.set && !force) return; AVS.photo = ''; AVS.pv = ''; var a = avParse(key); AVS.n = a ? a.n : 1 + Math.floor(Math.random() * 24); AVS.c = a ? a.c : 1 + Math.floor(Math.random() * 12); AVS.set = true; }
  function avKey() { return 'a' + AVS.n + 'c' + AVS.c; }
  function avPrev() { return AVS.pv ? '<span class="av" style="width:60px;height:60px;background:#e8eef8 url(' + AVS.pv + ') center/cover"></span>' : avHtml(avKey(), '', 60); }
  function avPicker() {
    return '<div class="avp"><div class="avprev" id="avprev">' + avPrev() + '</div><div class="avr"><div class="avg">' +
      ANIMALS.map(function (e, i) { return '<button type="button" class="avb' + (i + 1 === AVS.n ? ' on' : '') + '" data-act="avn" data-i="' + (i + 1) + '">' + e + '</button>'; }).join('') +
      '</div><div class="avc">' + COLORS.map(function (c, i) { return '<button type="button" class="avd' + (i + 1 === AVS.c ? ' on' : '') + '" style="background:' + c + '" data-act="avc" data-i="' + (i + 1) + '" aria-label="Colour ' + (i + 1) + '"></button>'; }).join('') + '</div>' +
      '<div class="avph"><label class="avup" for="av-file">📷 Use my own photo</label><input type="file" id="av-file" accept="image/*" hidden><div class="sub" id="av-phn">Any photo you like. Your teacher checks it first.</div></div></div></div>';
  }
  var NICK_MSG = {
    'unknown action': 'Avatars are not switched on yet. Please try again later.',
    avtaken: 'A classmate already has this avatar. Please choose another animal or colour.',
    space: 'Use one word with no spaces.', chars: 'Use English letters, Khmer letters and numbers only.', letters: 'Add at least one letter.', length: 'Use 2 to 12 letters or numbers.',
    reserved: 'Please choose a different nickname.', taken: 'This nickname is already used. Please choose another nickname.', locked: 'Your nickname is locked now. Ask your teacher if you need help.', bad: 'Please choose a kind, simple nickname.', real: 'Please use a nickname, not a real name.', off: ERR.off
  };
  /* classmates' approved avatar photos (Class Wall and Teen News answers) */
  function loadPhotos() {
    var need = {}; [].forEach.call(document.querySelectorAll('[data-ph]'), function (el) { var k = el.getAttribute('data-ph'); if (!PHTRY[k] && !phGet(k.split('|')[0], k.split('|')[1])) need[k] = 1; });
    var keys = Object.keys(need).slice(0, 60); if (!keys.length) { fillPhotos(); return; }
    keys.forEach(function (k) { PHTRY[k] = 1; });
    var names = keys.map(function (k) { return k.split('|')[0]; });
    for (var i = 0; i < names.length; i += 8) (function (part) {
      EC.api('photos', { n: part.join(',') }).then(function (r) {
        if (r && r.ok && r.ph) Object.keys(r.ph).forEach(function (nm) { var o = r.ph[nm]; PHC[nm + '|' + o.v] = o.d; try { EC.lsSet(phKey(nm, o.v), o.d); } catch (e) {} });
        fillPhotos();
      }).catch(function () {});
    })(names.slice(i, i + 8));
  }
  function fillPhotos() {
    [].forEach.call(document.querySelectorAll('[data-ph]'), function (el) {
      var k = el.getAttribute('data-ph').split('|'), d = phGet(k[0], k[1]);
      if (d) { el.removeAttribute('data-ph'); el.textContent = ''; el.style.background = '#e8eef8 url(data:image/jpeg;base64,' + d + ') center/cover'; }
    });
  }
  /* ---------- replies: one level under each post or Teen News answer; a reply to a reply goes under the same post ----------
     A = the click attribute of the page part ('act' on the Class Wall, 'nw' on Teen News), pop = id start of the reaction pop-ups, me() = {nick, av} */
  var RPLY_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5a2 2 0 0 1-2 2H9l-4.5 3.5V6a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2z"/></svg>';
  function kmw(en, km) { return '<span class="eno">' + en + '</span><span class="kmo">' + km + '</span>'; }
  function Replies(A, pop, me) {
    var R = { box: null, open: {} };
    function at(act, more) { return 'data-' + A + '="' + act + '"' + (more || ''); }
    function rxPart(q) {
      var total = 0, list = [], r0 = q.r || {}, h = '';
      RX.forEach(function (r) { var n = r0[r[0]] || 0; if (n) { total += n; list.push([r, n]); } });
      list.sort(function (x, y) { return y[1] - x[1]; });
      if (!q.own) {
        var cur = null; RX.forEach(function (r) { if (r[0] === q.my) cur = r; });
        h += '<span class="rxw"><button type="button" class="rpk' + (cur ? ' on' : '') + '" ' + at('rxopen', ' data-p="' + esc(q.id) + '"') + ' aria-label="React">' + (cur ? '<span class="e">' + cur[1] + '</span>' : 'React') + '</button>' +
          '<div class="rxpop" id="' + pop + esc(q.id) + '" hidden>' + RX.map(function (r) { return '<button type="button" class="' + (q.my === r[0] ? 'sel' : '') + '" ' + at('react', ' data-p="' + esc(q.id) + '" data-t="' + r[0] + '"') + ' aria-label="' + esc(r[2]) + '" title="' + esc(r[2]) + '">' + r[1] + '<small><span class="eno">' + r[3] + '</span><span class="kmo">' + r[4] + '</span></small></button>'; }).join('') + '</div></span>';
      }
      return { mine: h, sum: total ? '<button type="button" class="rxs" ' + at('who', ' data-p="' + esc(q.id) + '"') + ' aria-label="Who reacted"><span class="rcs">' + list.slice(0, 3).map(function (x) { return '<i>' + x[0][1] + '</i>'; }).join('') + '</span><b>' + total + '</b></button>' : '' };
    }
    function item(q, top) {
      var x = rxPart(q);
      return '<div class="rpl' + (q.own ? ' mine' : '') + '" id="ry-' + esc(q.id) + '">' + avHtml(q.a, q.n, 26) + '<div class="rpb"><div class="rpc"><b>' + esc(q.n) + '</b>' + esc(q.t) + '</div>' +
        '<div class="rpf"><span>' + esc(fmtDay(q.d)) + '</span>' + x.mine + '<button type="button" class="rpk" ' + at('ropen', ' data-p="' + esc(top) + '" data-to="' + esc(q.n) + '"' + (q.own ? '' : ' data-pre="1"')) + '>' + kmw('Reply', 'ឆ្លើយតប') + '</button>' + x.sum + '</div></div></div>';
    }
    function pend(m, top) {
      var u = me(), editing = R.box && R.box.fix === m.id;
      if (editing) return '';
      var s = m.st === 'Fix' ? '<span class="stt f">✏️ Please fix</span>' : '<span class="stt w"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>Waiting for your teacher</span>';
      return '<div class="rpl pend">' + avHtml(u.av, u.nick, 26) + '<div class="rpb"><div class="rpc"><b>' + esc(u.nick) + '</b>' + esc(m.t) + '</div>' +
        '<div class="rpf">' + s + (m.st === 'Fix' ? '<span class="fixn">' + esc(m.note || 'Please check your sentence and send it again.') + '</span>' : '') +
        '<button type="button" class="rpk" ' + at('redit', ' data-p="' + esc(top) + '" data-id="' + esc(m.id) + '"') + '>' + kmw('Edit', 'កែ') + '</button></div></div></div>';
    }
    function boxHtml(p) {
      var b = R.box, u = me();
      return '<div class="rpbox"><div class="rpto">' + avHtml(u.av, u.nick, 24) + '<span>' + (b.fix ? kmw('Edit your reply', 'កែការឆ្លើយតបរបស់អ្នក') : kmw('Replying to', 'ឆ្លើយតបទៅ') + ' <b>' + esc(b.to || p.n) + '</b>') + '</span><button type="button" class="rpx" ' + at('rcancel') + ' aria-label="Cancel">✕</button></div>' +
        '<textarea class="rptx" id="rptx" maxlength="240" placeholder="Write a reply in English…">' + esc(b.text || '') + '</textarea>' +
        '<div class="rpgo"><span class="cnt" id="rpcnt">' + (b.text || '').length + ' / 240</span><button type="button" class="go sm" ' + at('rsend') + ' id="rpsend">' + kmw(b.fix ? 'Send again' : 'Send', b.fix ? 'ផ្ញើម្តងទៀត' : 'ផ្ញើ') + '</button></div><div class="msg" id="rpmsg"></div></div>';
    }
    /* the reply button for the post's own footer */
    R.btn = function (p) { return '<button type="button" class="rpy" ' + at('ropen', ' data-p="' + esc(p.id) + '" data-to="' + esc(p.n) + '"') + '>' + RPLY_IC + kmw('Reply', 'ឆ្លើយតប') + '</button>'; };
    /* everything under the post: replies, my waiting replies, the reply box */
    R.html = function (p) {
      var rp = p.rp || [], rm = p.rm || [], h = '', show = rp;
      if (rp.length > 3 && !R.open[p.id]) { show = rp.slice(-2); h += '<button type="button" class="rpmore" ' + at('rmore', ' data-p="' + esc(p.id) + '"') + '>' + kmw('View ' + (rp.length - 2) + ' earlier replies', 'មើលការឆ្លើយតប ' + (rp.length - 2) + ' មុនៗ') + '</button>'; }
      show.forEach(function (q) { h += item(q, p.id); });
      rm.forEach(function (m) { h += pend(m, p.id); });
      if (R.box && R.box.top === p.id) h += boxHtml(p);
      return h ? '<div class="rps">' + h + '</div>' : '';
    };
    /* find a post or a reply by id in a list of posts: {p: the reply or post, top: its post} */
    R.find = function (posts, id) {
      var out = null;
      (posts || []).forEach(function (t) { if (t.id === id) out = { p: t, top: t }; (t.rp || []).forEach(function (q) { if (q.id === id) out = { p: q, top: t }; }); });
      return out;
    };
    R.openBox = function (b, posts) {
      var top = b.getAttribute('data-p'), act = b.getAttribute('data-' + A), t = R.find(posts, top);
      if (!t) return '';
      if (act === 'redit') { var id = b.getAttribute('data-id'), txt = ''; (t.top.rm || []).forEach(function (m) { if (m.id === id) txt = m.t; }); R.box = { top: top, fix: id, to: '', text: txt }; }
      else { var to = b.getAttribute('data-to') || '', u = me(); R.box = { top: top, fix: '', to: to, text: b.getAttribute('data-pre') && to && to !== u.nick ? to + ', ' : '' }; }
      return top;
    };
    R.focus = function (root) {
      var ta = $('#rptx', root); if (!ta) return;
      ta.focus(); var n = ta.value.length; try { ta.setSelectionRange(n, n); } catch (e) {}
      try { ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    };
    R.input = function (e, root) { if (e.target.id !== 'rptx' || !R.box) return; R.box.text = e.target.value; var c = $('#rpcnt', root); if (c) c.textContent = e.target.value.length + ' / 240'; };
    R.send = function (root, done, login) {
      var b = R.box, ta = $('#rptx', root), btn = $('#rpsend', root), msg = $('#rpmsg', root);
      if (!b || !ta) return;
      var t = ta.value.replace(/\s+/g, ' ').trim();
      if (t.length < 2) { setMsg(msg, 'Please write your reply first.', 'bad'); return; }
      btn.disabled = true; setMsg(msg, 'Sending…');
      EC.api('reply', { post: b.top, text: t, fix: b.fix, rid: Math.random().toString(36).slice(2) + Date.now().toString(36) }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { R.box = null; EC.toast(r.status === 'Fix' ? 'Please check your reply.' : 'Sent. Your teacher checks it first.'); done(); return; }
        if (needLogin(r)) { login(r.error); return; }
        if (r && r.error === 'unknown action') { setMsg(msg, 'Replies open soon. Your teacher is updating the site.', 'bad'); return; }
        if (r && (r.error === 'locked' || r.error === 'gone')) { R.box = null; EC.toast(errText(r)); setTimeout(done, 300); return; }
        if (r && r.error === 'full') { setMsg(msg, 'You already have 5 replies waiting. Please wait for your teacher.', 'bad'); return; }
        setMsg(msg, errText(r), 'bad');
      }).catch(function () { btn.disabled = false; setMsg(msg, 'Cannot reach the server. Your reply is still here. Try again.', 'bad'); });
    };
    return R;
  }

  function initWall(root) {
    var W = null, timer = null, nickOk = '';
    var RP = Replies('act', 'rp-', function () { return { nick: W && W.nick || '', av: W && W.av || '' }; });
    function draftKey() { var p = EC.profile(); return 'ec_wd_' + (p && p.id || ''); }
    function show(html) { root.innerHTML = html; }
    function rulesCard() {
      return '<details><summary>Wall rules <span class="kh" style="display:inline;margin-left:6px">ច្បាប់ក្តារថ្នាក់</span></summary><ul>' +
        '<li>Write in English. Be kind.<span class="kh">សរសេរជាភាសាអង់គ្លេស។ និយាយពាក្យសុភាព។</span></li>' +
        '<li>Never write your phone number, address or social media.<span class="kh">កុំសរសេរលេខទូរស័ព្ទ អាសយដ្ឋាន ឬគណនីបណ្តាញសង្គមរបស់អ្នក។</span></li>' +
        '<li>Your teacher reads every post and reply before your classmates can see it.<span class="kh">គ្រូអានរាល់សារ និងការឆ្លើយតបរបស់អ្នក មុនពេលមិត្តរួមថ្នាក់អាចមើលឃើញ។</span></li>' +
        '<li>Your avatar can be any photo you like. Your teacher checks it first.<span class="kh">អ្នកអាចប្រើរូបថតអ្វីក៏បាន ជារូបតំណាងរបស់អ្នក។ គ្រូនឹងពិនិត្យជាមុន។</span></li>' +
        '<li>Use your nickname, not your real name.<span class="kh">ប្រើឈ្មោះហៅក្រៅ មិនមែនឈ្មោះពិតរបស់អ្នកទេ។</span></li>' +
        '<li>You can write about anything: your day, family, hobbies, food, music, sport.<span class="kh">អ្នកអាចសរសេរអំពីអ្វីក៏បាន ដូចជា ថ្ងៃរបស់អ្នក គ្រួសារ ចំណូលចិត្ត អាហារ តន្ត្រី កីឡា។</span></li>' +
        '<li>Say something kind to a classmate.<span class="kh">និយាយពាក្យល្អៗជូនមិត្តរួមថ្នាក់។</span></li></ul></details>';
    }
    function cacheKey() { var p = EC.profile(); return 'ec_wallc_' + (p && p.id || ''); }
    function load(quiet) {
      var why = mayUse();
      if (why) { show(why === 'demo' ? '<div class="card">The Class Wall is not set up yet.</div>' : loginBox(why)); return; }
      if (!quiet && !W) {                                              // show the last wall we saw straight away, then refresh it
        var c = null; try { c = JSON.parse(EC.lsGet(cacheKey()) || 'null'); } catch (e) {}
        if (c && c.posts) { W = c; W.stale = true; render(); } else show('<div class="card sub"><b>Opening your wall…</b><br>The first time can take a few seconds.</div>');
      }
      EC.api('wall', {}).then(function (r) {
        if (!r || !r.ok) {
          if (needLogin(r)) { show(loginBox(r.error)); return; }
          if (r && r.error === 'off') { show('<div class="card"><b>Your class wall is not open yet.</b><div class="sub">Your teacher will open it soon. You can keep studying the lessons.</div></div>'); return; }
          if (W && W.stale) return;
          show('<div class="card"><b>' + esc(errText(r)) + '</b><br><button type="button" class="ghost" data-act="retry" style="margin-top:8px">Try again</button></div>'); return;
        }
        var typing = $('#cw-nick', root) && $('#cw-nick', root).value;
        W = r; try { EC.lsSet(cacheKey(), JSON.stringify(r)); } catch (e) {} if (window.ECTopAv) ECTopAv();
        if (!typing) render();
      }).catch(function () { if (W && W.stale) return; show('<div class="card"><b>Cannot reach the server.</b><div class="sub">Check your internet, then try again.</div><button type="button" class="ghost" data-act="retry" style="margin-top:8px">Try again</button></div>'); });
    }
    function untilText(ms) { var d = new Date(ms), h = d.getHours(), m = d.getMinutes(); return WK[d.getDay()] + ' ' + (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' am' : ' pm'); }
    function nickCard(change) {
      if (change === 'av') {
        avInit(true, W.av);
        return '<div class="card nick"><h2>Choose your avatar</h2><div class="sub">Pick an animal and a colour. Nobody else in your class has the same one.</div>' + avPicker() +
          '<div class="msg" id="cw-nm"></div><div class="row"><button type="button" class="go" data-act="avsave" id="cw-ns">Save</button><button type="button" class="ghost" data-act="nickno">Cancel</button></div></div>';
      }
      avInit(false, change ? W.av : '');
      var info = change ? '<div class="warn">You can change your nickname <b>' + W.nleft + ' more time' + (W.nleft > 1 ? 's' : '') + '</b>, until ' + esc(untilText(W.nuntil)) + '. Then it is locked.</div>'
        : '<div class="warn"><b>You can change your nickname 2 times in the first 24 hours.</b> After that it is locked.<span class="kh">អ្នកអាចប្តូរឈ្មោះហៅក្រៅបាន ២ដង ក្នុងរយៈពេល ២៤ម៉ោងដំបូង។ បន្ទាប់ពីនោះ វានឹងត្រូវចាក់សោ។</span></div>';
      return '<div class="card nick"><h2>' + (change ? 'Change your nickname' : 'Choose your nickname') + '</h2><div class="sub">Your classmates will see this name on your posts.</div>' + info +
        '<input id="cw-nick" maxlength="24" autocomplete="off" autocapitalize="off" value="' + (change ? esc(W.nick) : '') + '" placeholder="2 to 12 letters or numbers (English or Khmer)">' +
        avPicker() + '<div class="msg" id="cw-nm"></div><div class="row"><button type="button" class="go" data-act="nicksave" id="cw-ns">Save</button>' + (change ? '<button type="button" class="ghost" data-act="nickno">Cancel</button>' : '') + '</div></div>';
    }
    var IC = {
      smile: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>',
      pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1 11-11-3-3L5 16z"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3"/><path d="M3 20c0-3.5 3-5.5 6-5.5s6 2 6 5.5"/><circle cx="17" cy="10" r="2.3"/><path d="M17 14.5c2.5 0 4 1.7 4 4.5"/></svg>'
    };
    var justSent = false, sentTm = null, fixId = '', wmode = '';
    function sentHtml() { return IC.clock + '<span>Sent. Your teacher checks it first.</span>'; }
    function markSent() { justSent = true; clearTimeout(sentTm); sentTm = setTimeout(function () { justSent = false; var m = $('#cw-msg', root); if (m && m.classList.contains('sent')) { m.innerHTML = ''; m.className = 'msg'; } }, 12000); }
    function postHtml(p, isStar) {
      var id = esc(p.id), total = 0, list = [];
      RX.forEach(function (r) { var n = (p.r && p.r[r[0]]) || 0; if (n) { total += n; list.push([r, n]); } });
      list.sort(function (x, y) { return y[1] - x[1]; });
      var mine = '';
      if (!p.own) {
        var cur = null; RX.forEach(function (r) { if (r[0] === p.my) cur = r; });
        mine = '<div class="rxw"><button type="button" class="rxb' + (cur ? ' on' : '') + '" data-act="rxopen" data-p="' + id + '" aria-label="React" title="React">' + (cur ? '<span class="e">' + cur[1] + '</span>' : IC.smile + '<span>React</span>') + '</button>' +
          '<div class="rxpop" id="rp-' + id + '" hidden>' + RX.map(function (r) { return '<button type="button" class="' + (p.my === r[0] ? 'sel' : '') + '" data-act="react" data-p="' + id + '" data-t="' + r[0] + '" aria-label="' + esc(r[2]) + '" title="' + esc(r[2]) + '">' + r[1] + '<small><span class="eno">' + r[3] + '</span><span class="kmo">' + r[4] + '</span></small></button>'; }).join('') + '</div></div>';
      } else mine = '';
      var sum = total ? '<button type="button" class="rxs" data-act="who" data-p="' + id + '" aria-label="Who reacted" title="Who reacted"><span class="rcs">' + list.slice(0, 3).map(function (x) { return '<i>' + x[0][1] + '</i>'; }).join('') + '</span><b>' + total + '</b></button>' : '';
      var rep = W && W.rep;                                   // replies need the version 2.14 script; before that the post looks as it did
      return '<div class="post' + (isStar ? ' star' : '') + (p.own ? ' mine' : '') + '" id="p-' + id + '"><div class="who"><span class="wn">' + avHtml(p.a, p.n) + '<b>' + esc(p.n) + '</b></span><span>' + esc(fmtDay(p.d)) + '</span></div><div class="tx">' + esc(p.t) + '</div>' +
        ((!p.own || total || rep) ? '<div class="fr"><span class="frl">' + mine + (rep ? RP.btn(p) : '') + '</span>' + sum + '</div>' : '') + (rep ? RP.html(p) : '') + '</div>';
    }
    function render() {
      var h = '', pr = W.prompt, ta = $('#cw-text', root), keep = ta ? ta.value : (EC.lsGet(draftKey()) || '');
      if (!W.nick) { show(nickCard(false) + rulesCard()); return; }
      h += '<div class="me"><button type="button" class="meav" data-act="avchange" aria-label="Change avatar" title="Change avatar">' + avHtml(W.av, W.nick, 46) + '</button><div><b>' + esc(W.nick) + '</b><div class="sub"><a href="#" data-act="avchange">Change avatar</a>' + (W.nleft > 0 ? ' · <a href="#" data-act="nickchange">Change nickname (' + W.nleft + ' left)</a>' : '') + '</div>' +
        (W.ph === 'Waiting' ? '<div class="phw">' + IC.clock + 'Photo waiting for your teacher</div>' : W.ph === 'Hide' ? '<div class="phw no">Your last photo was not accepted. You can try another.</div>' : '') + '</div></div>';
      var hasTask = false, mode = 'own';   // teacher's choice (22 Dec 2026): no weekly task box on the wall; the topic comes from each Teen News issue (its Class Wall link fills the box)
      h += '<div class="card"><h2>Write a post</h2>';
      if (hasTask) h += '<div class="seg" role="tablist"><button type="button" role="tab" data-act="wmode" data-m="task" class="' + (mode === 'task' ? 'on' : '') + '" aria-selected="' + (mode === 'task') + '">This week\'s task</button><button type="button" role="tab" data-act="wmode" data-m="own" class="' + (mode === 'own' ? 'on' : '') + '" aria-selected="' + (mode === 'own') + '">My own topic</button></div>';
      if (hasTask) {
        h += '<div class="wp" id="wp-task"' + (mode === 'task' ? '' : ' hidden') + '><div class="task"><b>' + esc(pr.task) + '</b>' + (pr.ex ? '<div class="ex">Example: ' + esc(pr.ex) + '</div>' : '') + '</div>';
        if (pr.starters.length) h += '<div class="sub">Start with:</div><div class="chips">' + pr.starters.map(function (s, i) { return '<button type="button" class="chip" data-act="starter" data-i="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div>';
        if (pr.bank.length) h += '<div class="sub" style="margin-top:6px">Word bank:</div><div class="chips">' + pr.bank.map(function (s, i) { return '<button type="button" class="chip bank" data-act="bank" data-i="' + i + '">' + esc(s) + '</button>'; }).join('') + '</div>';
        h += '</div>';
      }
      h += '<div class="wp" id="wp-own"' + (mode === 'own' ? '' : ' hidden') + '><div class="sub">Write about anything you like. Pick a topic to start:</div><div class="chips">' + TOPICS.map(function (t, i) { return '<button type="button" class="chip tool" data-act="topic" data-i="' + i + '">' + t[0] + '</button>'; }).join('') +
        '<button type="button" class="chip tool" data-act="hello">👋 Say hello</button><button type="button" class="chip tool" data-act="thanks">🙏 Thank a classmate</button></div></div>';
      h += '<textarea id="cw-text" maxlength="240" placeholder="Write your sentence in English…">' + esc(keep) + '</textarea>' +
        '<div class="row"><span class="cnt" id="cw-cnt">0 / 240</span><button type="button" class="go" data-act="send" id="cw-send">Post</button></div>' +
        '<div class="msg' + (justSent ? ' sent' : '') + '" id="cw-msg">' + (justSent ? sentHtml() : '') + '</div></div>';
      var mine = (W.mine || []);
      if (mine.length) {
        h += '<div class="grp2">My posts</div>';
        mine.forEach(function (m) {
          var s = m.st === 'Fix' ? '<span class="stt f">✏️ Please fix</span>' : m.st === 'Hide' ? '<span class="stt h">Not shown</span>' : '<span class="stt w">' + IC.clock + 'Waiting for your teacher</span>';
          h += '<div class="mine-row">' + s + '<span class="sub">' + esc(fmtDay(m.d)) + '</span><div class="tx">' + esc(m.t) + '</div>' +
            (m.st === 'Fix' ? '<div class="sub" style="color:#B3261E">' + esc(m.note || 'Please check your sentence and send it again.') + '</div><button type="button" class="ghost" data-act="edit" data-id="' + esc(m.id) + '" style="margin-top:6px">Edit and send again</button>' : '') + '</div>';
        });
      }
      var stars = W.posts.filter(function (p) { return p.star && p.w === W.week; }), thisWeek = W.posts.filter(function (p) { return p.w === W.week && !(p.star); }), earlier = W.posts.filter(function (p) { return p.w !== W.week && !p.star || (p.star && p.w !== W.week); });
      h += '<div class="grp2" style="display:flex;justify-content:space-between;align-items:center"><span>Class posts</span><button type="button" class="ghost" data-act="retry" style="font-size:14px;padding:4px 10px">↻ Refresh</button></div>';
      if (stars.length) { h += '<div class="grp2" style="margin-top:6px">⭐ Star of the week</div>'; stars.forEach(function (p) { h += postHtml(p, true); }); }
      if (!W.posts.length) h += '<div class="card sub">No posts yet. Be the first to say hello! 👋</div>';
      thisWeek.forEach(function (p) { h += postHtml(p, false); });
      if (earlier.length) { h += '<div class="grp2">Earlier</div>'; earlier.forEach(function (p) { h += postHtml(p, p.star); }); }
      h += rulesCard();
      show(h); loadPhotos();
      var t = $('#cw-text', root); if (t) { updateCount(); }
    }
    function updateCount() { var t = $('#cw-text', root), c = $('#cw-cnt', root); if (justSent && t && t.value) { justSent = false; var sm = $('#cw-msg', root); if (sm && sm.classList.contains('sent')) { sm.innerHTML = ''; sm.className = 'msg'; } } if (t && c) c.textContent = t.value.length + ' / 240'; if (t) EC.lsSet(draftKey(), t.value); }
    function insert(txt, blank) {
      var ta = $('#cw-text', root); if (!ta) return;
      var s = ta.selectionStart || 0, e = ta.selectionEnd || 0, v = ta.value, pre = v.slice(0, s), post = v.slice(e), add = (pre && !/\s$/.test(pre) ? ' ' : '') + txt;
      ta.value = pre + add + post;
      var pos = pre.length + add.length, i = blank ? ta.value.indexOf('___', pre.length) : -1;
      ta.focus(); try { if (i >= 0) ta.setSelectionRange(i, i + 3); else ta.setSelectionRange(pos, pos); } catch (e2) {}
      updateCount();
    }
    function react(btn) {
      var pid = btn.getAttribute('data-p'), type = btn.getAttribute('data-t'), f = RP.find(W.posts, pid);
      if (!f) return;
      var p = f.p, top = f.top; p.r = p.r || {}; p.my = p.my || '';
      var before = JSON.stringify([p.my, p.r]);
      function dec(k) { if (k && p.r[k]) { p.r[k]--; if (!p.r[k]) delete p.r[k]; } }
      if (p.my === type) { dec(type); p.my = ''; } else { dec(p.my); p.r[type] = (p.r[type] || 0) + 1; p.my = type; }
      replacePost(top); delete whoMemo[pid];
      EC.api('react', { post: pid, type: type }).then(function (r) {
        if (!r || !r.ok) { var b = JSON.parse(before); p.my = b[0]; p.r = b[1]; replacePost(top); EC.toast(needLogin(r) ? 'Please check in again.' : errText(r)); }
      }).catch(function () { var b = JSON.parse(before); p.my = b[0]; p.r = b[1]; replacePost(top); EC.toast('Cannot reach the server.'); });
    }
    var whoMemo = {};
    function showWho(btn) {
      var pid = btn.getAttribute('data-p'), old = document.getElementById('cwsheet'); if (old) old.remove();
      var sh = document.createElement('div'); sh.id = 'cwsheet'; sh.className = 'cwsheet';
      sh.innerHTML = '<div class="cwsb" role="dialog" aria-label="Who reacted"><div class="cwgrab"></div><div class="cwsh"><b>Reactions</b><button type="button" class="cwx" aria-label="Close">✕</button></div><div class="cwtabs" id="cwtabs"></div><div class="cwlist" id="cwlist"><div class="sub" style="padding:14px">Loading…</div></div></div>';
      document.body.appendChild(sh);
      function close() { sh.remove(); document.removeEventListener('keydown', esc2); }
      function esc2(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', esc2);
      sh.addEventListener('click', function (e) { if (e.target === sh || e.target.className === 'cwx') close(); });
      function fill(w, av) {
        var rows = [], cnt = {}; RX.forEach(function (r) { (w[r[0]] || []).forEach(function (nm) { rows.push([nm, r[1], r[0]]); cnt[r[0]] = (cnt[r[0]] || 0) + 1; }); });
        var tabs = $('#cwtabs', sh), list = $('#cwlist', sh);
        if (!rows.length) { tabs.innerHTML = ''; list.innerHTML = '<div class="sub" style="padding:14px">Nobody yet.</div>'; return; }
        function draw(sel) {
          tabs.innerHTML = '<button type="button" class="cwtab' + (sel === 'all' ? ' on' : '') + '" data-t="all">All ' + rows.length + '</button>' + RX.filter(function (r) { return cnt[r[0]]; }).map(function (r) { return '<button type="button" class="cwtab' + (sel === r[0] ? ' on' : '') + '" data-t="' + r[0] + '">' + r[1] + ' ' + cnt[r[0]] + '</button>'; }).join('');
          list.innerHTML = rows.filter(function (r) { return sel === 'all' || r[2] === sel; }).map(function (r) {
            return '<div class="cwrow">' + avHtml(av && av[r[0]], r[0], 38) + '<b>' + esc(r[0]) + (r[0] === W.nick ? ' <span class="sub">(you)</span>' : '') + '</b><span class="cwre">' + r[1] + '</span></div>';
          }).join('');
          list.scrollTop = 0; loadPhotos();
        }
        tabs.onclick = function (e) { var t = e.target.closest && e.target.closest('.cwtab'); if (t) draw(t.getAttribute('data-t')); };
        draw('all');
      }
      if (whoMemo[pid] && Date.now() - whoMemo[pid].t < 30000) { fill(whoMemo[pid].w, whoMemo[pid].av); return; }
      EC.api('rx_who', { post: pid }).then(function (r) {
        if (r && r.ok) { whoMemo[pid] = { t: Date.now(), w: r.who, av: r.av || {} }; fill(r.who, r.av || {}); }
        else $('#cwlist', sh).innerHTML = '<div class="sub" style="padding:14px">' + esc(needLogin(r) ? 'Please check in again.' : errText(r)) + '</div>';
      }).catch(function () { $('#cwlist', sh).innerHTML = '<div class="sub" style="padding:14px">Cannot reach the server.</div>'; });
    }
    function replacePost(p) { var el = document.getElementById('p-' + p.id); if (el) { var d = document.createElement('div'); d.innerHTML = postHtml(p, !!p.star && p.w === W.week); el.replaceWith(d.firstChild); loadPhotos(); } }
    function send() {
      var ta = $('#cw-text', root), btn = $('#cw-send', root), msg = $('#cw-msg', root), t = ta.value.replace(/\s+/g, ' ').trim();
      if (t.length < 2) { setMsg(msg, 'Please write your sentence first.', 'bad'); return; }
      if (W.waiting >= W.maxWaiting) { setMsg(msg, 'You already have ' + W.waiting + ' posts waiting. Please wait for your teacher.', 'bad'); return; }
      btn.disabled = true; setMsg(msg, 'Sending…');
      var sendFix = fixId; EC.api('wall_post', { text: t, fix: sendFix, rid: Math.random().toString(36).slice(2) + Date.now().toString(36) }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { fixId = ''; ta.value = ''; EC.lsSet(draftKey(), ''); if (r.status !== 'Fix') { markSent(); msg.className = 'msg sent'; msg.innerHTML = sentHtml(); } load(true); return; }
        if (needLogin(r)) { show(loginBox(r.error)); return; }
        if (r && r.error === 'nick') { load(); return; }
        setMsg(msg, errText(r), 'bad');
      }).catch(function () { btn.disabled = false; setMsg(msg, 'Cannot reach the server. Your sentence is still here. Try again.', 'bad'); });
    }
    function avNoPhoto() { if (AVS.photo) { AVS.photo = ''; AVS.pv = ''; var n = $('#av-phn', root); if (n) n.textContent = 'Any photo you like. Your teacher checks it first.'; } }
    function photoPick(file) {
      var n = $('#av-phn', root); if (!file || !n) return;
      if (!/^image\//.test(file.type || 'image/')) { n.textContent = 'Please choose a photo.'; return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { cropOpen(img, url, n); };
      img.onerror = function () { URL.revokeObjectURL(url); n.textContent = 'This photo cannot be opened. Please choose a JPG or PNG photo.'; };
      img.src = url;
      var fi = $('#av-file', root); if (fi) fi.value = '';           // so the same photo can be chosen again
    }
    /* the move-and-zoom window: drag to move, pinch / slider / wheel to zoom; what is inside the circle becomes the avatar */
    function cropOpen(img, url, note) {
      var old = document.getElementById('cwcrop'); if (old) old.remove();
      var ST = Math.max(200, Math.min(300, window.innerWidth - 80)), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, base = ST / Math.min(w, h), z = 1, ox = 0, oy = 0;
      var ov = document.createElement('div'); ov.id = 'cwcrop'; ov.className = 'cwcrop';
      ov.innerHTML = '<div class="cwcb" role="dialog" aria-label="Move and zoom your photo"><h3>Move and zoom your photo</h3><div class="cws" id="cws" style="width:' + ST + 'px;height:' + ST + 'px"><img id="cwi" alt="" draggable="false"><div class="cwm"></div></div>' +
        '<div class="cwz"><button type="button" id="cwzo" aria-label="Zoom out">−</button><input type="range" id="cwr" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><button type="button" id="cwzi" aria-label="Zoom in">+</button></div>' +
        '<div class="sub">Drag the photo to move it. Pinch or use the slider to zoom. Classmates see what is inside the circle.</div><div class="cwa"><button type="button" class="go" id="cwok">Use this photo</button><button type="button" class="ghost" id="cwno">Cancel</button></div></div>';
      document.body.appendChild(ov);
      var im = ov.querySelector('#cwi'), st = ov.querySelector('#cws'), rg = ov.querySelector('#cwr'); im.src = url;
      function clamp() { var s = base * z, mx = Math.max(0, (w * s - ST) / 2), my = Math.max(0, (h * s - ST) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); }
      function draw() { clamp(); var s = base * z; im.style.width = (w * s) + 'px'; im.style.height = (h * s) + 'px'; im.style.transform = 'translate(' + (ST / 2 + ox - w * s / 2) + 'px,' + (ST / 2 + oy - h * s / 2) + 'px)'; rg.value = z; }
      function setZ(nz) { nz = Math.max(1, Math.min(4, nz)); var k = nz / z; ox *= k; oy *= k; z = nz; draw(); }
      draw();
      var pts = {}, last = null;
      function dist() { var k = Object.keys(pts); if (k.length < 2) return 0; var a = pts[k[0]], b = pts[k[1]]; return Math.hypot(a.x - b.x, a.y - b.y); }
      st.addEventListener('pointerdown', function (e) { try { st.setPointerCapture(e.pointerId); } catch (x) {} pts[e.pointerId] = { x: e.clientX, y: e.clientY }; last = dist(); e.preventDefault(); });
      st.addEventListener('pointermove', function (e) {
        var p = pts[e.pointerId]; if (!p) return; var n = Object.keys(pts).length;
        if (n >= 2) { var d = dist(); if (last && d) setZ(z * d / last); last = d; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; return; }
        ox += e.clientX - p.x; oy += e.clientY - p.y; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; draw();
      });
      function up(e) { delete pts[e.pointerId]; last = dist(); }
      st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
      st.addEventListener('wheel', function (e) { e.preventDefault(); setZ(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
      rg.addEventListener('input', function () { setZ(parseFloat(rg.value) || 1); });
      ov.querySelector('#cwzo').addEventListener('click', function () { setZ(z / 1.2); });
      ov.querySelector('#cwzi').addEventListener('click', function () { setZ(z * 1.2); });
      function close() { URL.revokeObjectURL(url); ov.remove(); }
      ov.querySelector('#cwno').addEventListener('click', close);
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      ov.querySelector('#cwok').addEventListener('click', function () {
        var S = 160, c = document.createElement('canvas'), x, s = base * z; c.width = c.height = S; x = c.getContext('2d');
        var ix = ST / 2 + ox - w * s / 2, iy = ST / 2 + oy - h * s / 2;
        x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.drawImage(img, -ix / s, -iy / s, ST / s, ST / s, 0, 0, S, S);
        var d = c.toDataURL('image/jpeg', 0.72); if (d.length > 30000) d = c.toDataURL('image/jpeg', 0.5);
        AVS.photo = d.split(',')[1]; AVS.pv = d; AVS.set = true; close(); avPick();
        var nn = $('#av-phn', root); if (nn) nn.textContent = 'Photo ready. Press Save. Your teacher checks it first.';
      });
    }
    function avSave() {
      if (AVS.photo) {
        var pm = $('#cw-nm', root), pb = $('#cw-ns', root); pb.disabled = true; setMsg(pm, 'Sending…');
        EC.api('ph_set', { img: AVS.photo }).then(function (r) {
          pb.disabled = false;
          if (r && r.ok) { W.ph = 'Waiting'; AVS.photo = ''; AVS.pv = ''; AVS.set = false; render(); load(true); return; }
          if (needLogin(r)) { show(loginBox(r.error)); return; }
          setMsg(pm, r && r.error === 'photo' ? 'This photo cannot be used. Please try another one.' : r && r.error === 'slow' ? 'Too many tries. Please wait one hour.' : (NICK_MSG[r && r.error] || errText(r)), 'bad');
        }).catch(function () { pb.disabled = false; setMsg(pm, 'Cannot reach the server. Try again.', 'bad'); });
        return;
      }
      var m = $('#cw-nm', root), btn = $('#cw-ns', root); btn.disabled = true; setMsg(m, 'Saving…');
      EC.api('av_set', { av: avKey() }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { W.av = r.av; AVS.set = false; (W.posts || []).forEach(function (p) { if (p.own) p.a = r.av; }); try { EC.lsSet(cacheKey(), JSON.stringify(W)); } catch (e) {} if (window.ECTopAv) ECTopAv(); render(); load(true); return; }
        if (needLogin(r)) { show(loginBox(r.error)); return; }
        setMsg(m, NICK_MSG[r && r.error] || errText(r), 'bad');
      }).catch(function () { btn.disabled = false; setMsg(m, 'Cannot reach the server. Try again.', 'bad'); });
    }
    function avPick() {
      var pv = $('#avprev', root); if (pv) pv.innerHTML = avPrev();
      [].forEach.call(root.querySelectorAll('.avb'), function (b) { b.classList.toggle('on', +b.getAttribute('data-i') === AVS.n); });
      [].forEach.call(root.querySelectorAll('.avd'), function (b) { b.classList.toggle('on', +b.getAttribute('data-i') === AVS.c); });
    }
    function nickSave() {
      var inp = $('#cw-nick', root), m = $('#cw-nm', root), btn = $('#cw-ns', root), v = inp.value.trim();
      if (!v) { setMsg(m, 'Type a nickname first.', 'bad'); return; }
      btn.disabled = true; setMsg(m, 'Saving…');
      EC.api('nick_set', { nick: v, av: avKey() }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) {
          W.nick = r.nick; W.av = r.av || avKey(); AVS.set = false; W.nleft = r.left || 0; W.nuntil = r.until || 0; try { EC.lsSet(cacheKey(), JSON.stringify(W)); } catch (e) {} if (window.ECTopAv) ECTopAv();
          if (AVS.photo) { var ph0 = AVS.photo; AVS.photo = ''; AVS.pv = ''; EC.api('ph_set', { img: ph0 }).then(function (rr) { if (rr && rr.ok) { W.ph = 'Waiting'; render(); } }).catch(function () {}); }
          render();                                                    // no waiting: show the wall with the new name, refresh quietly
          load(true); return;
        }
        if (needLogin(r)) { show(loginBox(r.error)); return; }
        if (r && r.error === 'locked') { W.nleft = 0; render(); return; }
        setMsg(m, NICK_MSG[r && r.error] || errText(r), 'bad');
      }).catch(function () { btn.disabled = false; setMsg(m, 'Cannot reach the server. Try again.', 'bad'); });
    }
    on(root, 'click', function (e) {
      var b = e.target.closest('[data-act]'), keep = b && b.getAttribute('data-act') === 'rxopen' ? b.getAttribute('data-p') : '';
      [].forEach.call(root.querySelectorAll('.rxpop:not([hidden])'), function (el) { if (el.id !== 'rp-' + keep) el.hidden = true; });
      if (!b) return; if (b.tagName === 'A') e.preventDefault();
      var a = b.getAttribute('data-act');
      if (a === 'login') EC.checkIn();
      else if (a === 'retry') load(a === 'retry' && !!W);
      else if (a === 'starter') insert(W.prompt.starters[+b.getAttribute('data-i')].replace(/\s*…\??\s*$/, ' ').replace(/\s*\.\.\.\??\s*$/, ' '));
      else if (a === 'wmode') { wmode = b.getAttribute('data-m'); [].forEach.call(root.querySelectorAll('.seg button'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); var wt = $('#wp-task', root), wo = $('#wp-own', root); if (wt) wt.hidden = wmode !== 'task'; if (wo) wo.hidden = wmode !== 'own'; }
      else if (a === 'topic') insert(TOPICS[+b.getAttribute('data-i')][1]);
      else if (a === 'bank') insert(W.prompt.bank[+b.getAttribute('data-i')]);
      else if (a === 'hello') insert('Hello! I am ' + W.nick + '. I like ___.', true);
      else if (a === 'thanks') insert('Thank you, ___, for helping me.', true);
      else if (a === 'send') send();
      else if (a === 'rxopen') { var pp = document.getElementById('rp-' + b.getAttribute('data-p')); if (pp) pp.hidden = !pp.hidden; }
      else if (a === 'react') react(b);
      else if (a === 'who') showWho(b);
      else if (a === 'edit') { var id = b.getAttribute('data-id'), t = ''; (W.mine || []).forEach(function (m) { if (m.id === id) t = m.t; }); var ta = $('#cw-text', root); if (ta) { fixId = id; ta.value = t; updateCount(); ta.focus(); ta.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
      else if (a === 'nicksave') nickSave();
      else if (a === 'nickchange') { show(nickCard(true) + rulesCard()); }
      else if (a === 'avchange') { show(nickCard('av')); }
      else if (a === 'avsave') avSave();
      else if (a === 'avn') { AVS.n = +b.getAttribute('data-i'); AVS.set = true; avNoPhoto(); avPick(); }
      else if (a === 'avc') { AVS.c = +b.getAttribute('data-i'); AVS.set = true; avNoPhoto(); avPick(); }
      else if (a === 'nickno') { AVS.set = false; render(); }
      else if (a === 'ropen' || a === 'redit') { var prevTop = RP.box && RP.box.top, tp = RP.openBox(b, W.posts); if (tp) { redrawById(prevTop); redrawById(tp); RP.focus(root); } }
      else if (a === 'rcancel') { var ct = RP.box && RP.box.top; RP.box = null; redrawById(ct); }
      else if (a === 'rmore') { RP.open[b.getAttribute('data-p')] = 1; redrawById(b.getAttribute('data-p')); }
      else if (a === 'rsend') RP.send(root, function () { load(true); }, function (why) { show(loginBox(why)); });
    });
    function redrawById(id) { if (!id) return; var f = RP.find(W.posts, id); if (f) replacePost(f.top); }
    on(root, 'input', function (e) { if (e.target.id === 'cw-text') updateCount(); else RP.input(e, root); });
    on(root, 'change', function (e) { if (e.target.id === 'av-file') photoPick(e.target.files && e.target.files[0]); });
    window.addEventListener('ec-checkin', function () { load(); });
    clearInterval(timer);
    timer = setInterval(function () { var t = $('#cw-text', root); if (document.visibilityState !== 'visible' || !W || !W.nick || RP.box || (t && (t === document.activeElement || t.value.trim()))) return; load(true); }, 60000);
    var say = (location.search.match(/[?&]say=([^&]*)/) || [])[1];
    var firstLoad = load;
    load();
    if (say) { try { say = decodeURIComponent(say.replace(/\+/g, ' ')).slice(0, 200); } catch (e) { say = ''; } if (say) EC.lsSet(draftKey(), say); }
  }


  /* ======================================================================
     TEEN NEWS ANSWERS: the issue's opinion question is answered on the news page itself.
     The teacher checks every answer first; approved answers show to the student's own class, on this page only (never on the Class Wall).
     ====================================================================== */
  function initNews(root) {
    var issue = +root.getAttribute('data-issue') || 0, start = root.getAttribute('data-say') || '', N = null, fixId = '';
    var CLK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
    var RP = Replies('nw', 'nrp-', function () { return { nick: N && N.nick || '', av: N && N.av || '' }; });
    root.classList.add('cw', 'nws');
    function dk() { var p = EC.profile(); return 'ec_nd_' + issue + '_' + (p && p.id || ''); }
    function show(h) { root.innerHTML = h; }
    function info(t) { return '<div class="nwi">' + t + '</div>'; }
    function load() {
      var why = mayUse();
      if (why) { show(why === 'demo' ? info('Answers are not set up yet.') : loginBox(why).replace('Guests can use the lessons, but not the Class Wall.', 'Then you can write your answer and read your classmates\u2019 answers.')); return; }
      if (!N) show(info('Loading your class\u2019s answers\u2026'));
      EC.api('news_list', { issue: issue }).then(function (r) {
        if (!r || !r.ok) {
          if (needLogin(r)) { show(loginBox(r.error)); return; }
          if (r && r.error === 'unknown action') { show(info('Writing your answer here opens soon. Your teacher is updating the site.')); return; }
          if (r && r.error === 'off') { show(info('Answers open when your teacher opens the Class Wall for your class.')); return; }
          show(info(esc(errText(r))) + '<button type="button" class="ghost" data-nw="retry">Try again</button>'); return;
        }
        N = r; render();
      }).catch(function () { if (!N) show(info('Cannot reach the server. Check your internet.') + '<button type="button" class="ghost" data-nw="retry">Try again</button>'); });
    }
    function render() {
      var h = '', ta = $('#nw-text', root), keep = ta ? ta.value : (EC.lsGet(dk()) || start);
      if (!N.nick) {
        show(info('Choose your nickname on the Class Wall first. Your classmates see your nickname, not your real name.') + '<a class="go" href="' + esc(EC.ROOT + 'wall.html') + '">Open the Class Wall</a>');
        return;
      }
      (N.mine || []).forEach(function (m) {
        if (fixId === m.id && m.st !== 'Fix') return;                    // the answer being edited shows in the box below instead
        h += '<div class="mine-row">' + (m.st === 'Fix' ? '<span class="stt f">\u270f\ufe0f Please fix</span>' : '<span class="nwsent">\u2713 Sent! Your teacher will check it.</span>') + '<div class="tx">' + esc(m.t) + '</div>' +
          (m.st === 'Waiting' ? '<button type="button" class="ghost nwed" data-nw="edit" data-id="' + esc(m.id) + '">\u270e Edit</button>' : '') +
          (m.st === 'Fix' ? '<div class="sub" style="color:#B3261E">' + esc(m.note || 'Please check your sentence and send it again.') + '</div>' + (fixId === m.id ? '' : '<button type="button" class="ghost" data-nw="edit" data-id="' + esc(m.id) + '" style="margin-top:6px">Edit and send again</button>') : '') + '</div>';
      });
      if (!N.done || fixId) {
        h += '<div class="nwme">' + avHtml(N.av, N.nick, 28) + '<b>' + esc(N.nick) + '</b></div>' +
          '<textarea id="nw-text" maxlength="240" placeholder="Write your sentence in English\u2026">' + esc(keep) + '</textarea>' +
          '<div class="row"><span class="cnt" id="nw-cnt">' + keep.length + ' / 240</span><span>' + (fixId ? '<button type="button" class="ghost" data-nw="cancel" style="margin-right:6px">Cancel</button>' : '') + '<button type="button" class="go" data-nw="send" id="nw-send">' + (fixId ? 'Send again' : 'Post my answer') + '</button></span></div><div class="msg" id="nw-msg"></div>';
      }
      h = h ? '<div class="nwbox">' + h + '</div>' : '';
      var posts = N.posts || [];
      if (posts.length) h += '<div class="nwlist">' + posts.map(postN).join('') + '</div>';
      show(h); loadPhotos();
    }
    /* reactions: the same five buttons as the Class Wall (tap React, pick one; tap the count to see who reacted) */
    var SMILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/></svg>';
    function postN(p) {
      var id = esc(p.id || ''), total = 0, list = [], r0 = p.r || {};
      RX.forEach(function (r) { var n = r0[r[0]] || 0; if (n) { total += n; list.push([r, n]); } });
      list.sort(function (x, y) { return y[1] - x[1]; });
      var mine = '';
      if (!p.own && p.id) {
        var cur = null; RX.forEach(function (r) { if (r[0] === p.my) cur = r; });
        mine = '<div class="rxw"><button type="button" class="rxb' + (cur ? ' on' : '') + '" data-nw="rxopen" data-p="' + id + '" aria-label="React" title="React">' + (cur ? '<span class="e">' + cur[1] + '</span>' : SMILE + '<span>React</span>') + '</button>' +
          '<div class="rxpop" id="nrp-' + id + '" hidden>' + RX.map(function (r) { return '<button type="button" class="' + (p.my === r[0] ? 'sel' : '') + '" data-nw="react" data-p="' + id + '" data-t="' + r[0] + '" aria-label="' + esc(r[2]) + '" title="' + esc(r[2]) + '">' + r[1] + '<small><span class="eno">' + r[3] + '</span><span class="kmo">' + r[4] + '</span></small></button>'; }).join('') + '</div></div>';
      }
      var sum = total ? '<button type="button" class="rxs" data-nw="who" data-p="' + id + '" aria-label="Who reacted" title="Who reacted"><span class="rcs">' + list.slice(0, 3).map(function (x) { return '<i>' + x[0][1] + '</i>'; }).join('') + '</span><b>' + total + '</b></button>' : '';
      var rep = N && N.rep && p.id;                            // replies need the version 2.14 script
      return '<div class="post' + (p.own ? ' mine' : '') + '" id="np-' + id + '"><div class="who"><span class="wn">' + avHtml(p.a, p.n) + '<b>' + esc(p.n) + '</b></span><span>' + esc(fmtDay(p.d)) + '</span></div><div class="tx">' + esc(p.t) + '</div>' +
        ((!p.own || total || rep) && p.id ? '<div class="fr"><span class="frl">' + mine + (rep ? RP.btn(p) : '') + '</span>' + sum + '</div>' : '') + (rep ? RP.html(p) : '') + '</div>';
    }
    function redraw(p) { var el = document.getElementById('np-' + p.id); if (el) { var d = document.createElement('div'); d.innerHTML = postN(p); el.replaceWith(d.firstChild); loadPhotos(); } }
    function react(btn) {
      var pid = btn.getAttribute('data-p'), type = btn.getAttribute('data-t'), f = RP.find(N.posts, pid);
      if (!f) return;
      var p = f.p, top = f.top;
      p.r = p.r || {};
      var before = JSON.stringify([p.my || '', p.r]);
      function dec(k) { if (k && p.r[k]) { p.r[k]--; if (!p.r[k]) delete p.r[k]; } }
      if (p.my === type) { dec(type); p.my = ''; } else { dec(p.my); p.r[type] = (p.r[type] || 0) + 1; p.my = type; }
      redraw(top); delete whoMemo[pid];
      EC.api('react', { post: pid, type: type }).then(function (r) {
        if (!r || !r.ok) { var b = JSON.parse(before); p.my = b[0]; p.r = b[1]; redraw(top); EC.toast(needLogin(r) ? 'Please check in again.' : errText(r)); }
      }).catch(function () { var b = JSON.parse(before); p.my = b[0]; p.r = b[1]; redraw(top); EC.toast('Cannot reach the server.'); });
    }
    var whoMemo = {};
    function showWho(btn) {
      var pid = btn.getAttribute('data-p'), old = document.getElementById('cwsheet'); if (old) old.remove();
      var sh = document.createElement('div'); sh.id = 'cwsheet'; sh.className = 'cwsheet';
      sh.innerHTML = '<div class="cwsb" role="dialog" aria-label="Who reacted"><div class="cwgrab"></div><div class="cwsh"><b>Reactions</b><button type="button" class="cwx" aria-label="Close">\u2715</button></div><div class="cwtabs" id="cwtabs"></div><div class="cwlist" id="cwlist"><div class="sub" style="padding:14px">Loading\u2026</div></div></div>';
      document.body.appendChild(sh);
      function close() { sh.remove(); document.removeEventListener('keydown', esc2); }
      function esc2(e) { if (e.key === 'Escape') close(); }
      document.addEventListener('keydown', esc2);
      sh.addEventListener('click', function (e) { if (e.target === sh || e.target.className === 'cwx') close(); });
      function fill(w, av) {
        var rows = [], cnt = {}; RX.forEach(function (r) { (w[r[0]] || []).forEach(function (nm) { rows.push([nm, r[1], r[0]]); cnt[r[0]] = (cnt[r[0]] || 0) + 1; }); });
        var tabs = $('#cwtabs', sh), list = $('#cwlist', sh);
        if (!rows.length) { tabs.innerHTML = ''; list.innerHTML = '<div class="sub" style="padding:14px">Nobody yet.</div>'; return; }
        function draw(sel) {
          tabs.innerHTML = '<button type="button" class="cwtab' + (sel === 'all' ? ' on' : '') + '" data-t="all">All ' + rows.length + '</button>' + RX.filter(function (r) { return cnt[r[0]]; }).map(function (r) { return '<button type="button" class="cwtab' + (sel === r[0] ? ' on' : '') + '" data-t="' + r[0] + '">' + r[1] + ' ' + cnt[r[0]] + '</button>'; }).join('');
          list.innerHTML = rows.filter(function (r) { return sel === 'all' || r[2] === sel; }).map(function (r) {
            return '<div class="cwrow">' + avHtml(av && av[r[0]], r[0], 38) + '<b>' + esc(r[0]) + (N && r[0] === N.nick ? ' <span class="sub">(you)</span>' : '') + '</b><span class="cwre">' + r[1] + '</span></div>';
          }).join('');
          list.scrollTop = 0; loadPhotos();
        }
        tabs.onclick = function (e) { var t = e.target.closest && e.target.closest('.cwtab'); if (t) draw(t.getAttribute('data-t')); };
        draw('all');
      }
      if (whoMemo[pid] && Date.now() - whoMemo[pid].t < 30000) { fill(whoMemo[pid].w, whoMemo[pid].av); return; }
      EC.api('rx_who', { post: pid }).then(function (r) {
        if (r && r.ok) { whoMemo[pid] = { t: Date.now(), w: r.who, av: r.av || {} }; fill(r.who, r.av || {}); }
        else $('#cwlist', sh).innerHTML = '<div class="sub" style="padding:14px">' + esc(needLogin(r) ? 'Please check in again.' : errText(r)) + '</div>';
      }).catch(function () { $('#cwlist', sh).innerHTML = '<div class="sub" style="padding:14px">Cannot reach the server.</div>'; });
    }
    function send() {
      var ta = $('#nw-text', root), btn = $('#nw-send', root), msg = $('#nw-msg', root), t = ta.value.replace(/\s+/g, ' ').trim();
      if (t.length < 2) { setMsg(msg, 'Please write your sentence first.', 'bad'); return; }
      if (/___/.test(t)) { setMsg(msg, 'Please fill in the ___ first.', 'bad'); ta.focus(); return; }
      btn.disabled = true; setMsg(msg, 'Sending\u2026');
      EC.api('news_post', { issue: issue, text: t, fix: fixId, rid: Math.random().toString(36).slice(2) + Date.now().toString(36) }).then(function (r) {
        btn.disabled = false;
        if (r && r.ok) { fixId = ''; EC.lsSet(dk(), ''); ta.value = ''; load(); return; }
        if (needLogin(r)) { show(loginBox(r.error)); return; }
        if (r && r.error === 'once' && fixId) { setMsg(msg, 'Editing opens soon. Please try again later.', 'bad'); return; }   // the sheet still has the script without Edit
        if (r && r.error === 'locked') { fixId = ''; EC.lsSet(dk(), ''); setMsg(msg, 'Your teacher already checked this answer, so it cannot change now.', 'bad'); setTimeout(load, 2500); return; }
        if (r && (r.error === 'nick' || r.error === 'once')) { setMsg(msg, errText(r), 'bad'); setTimeout(load, 1500); return; }
        setMsg(msg, errText(r), 'bad');
      }).catch(function () { btn.disabled = false; setMsg(msg, 'Cannot reach the server. Your sentence is still here. Try again.', 'bad'); });
    }
    on(root, 'click', function (e) {
      var b = e.target.closest('[data-nw],[data-act="login"]'), keep = b && b.getAttribute('data-nw') === 'rxopen' ? b.getAttribute('data-p') : '';
      [].forEach.call(root.querySelectorAll('.rxpop:not([hidden])'), function (el) { if (el.id !== 'nrp-' + keep) el.hidden = true; });
      if (!b) return;
      if (b.getAttribute('data-act') === 'login') { EC.checkIn(); return; }
      var a = b.getAttribute('data-nw');
      if (a === 'retry') load();
      else if (a === 'send') send();
      else if (a === 'cancel') { fixId = ''; EC.lsSet(dk(), ''); var ot = $('#nw-text', root); if (ot) ot.remove(); render(); }
      else if (a === 'rxopen') { var pp = document.getElementById('nrp-' + b.getAttribute('data-p')); if (pp) pp.hidden = !pp.hidden; }
      else if (a === 'react') react(b);
      else if (a === 'who') showWho(b);
      else if (a === 'edit') { var id = b.getAttribute('data-id'), t = ''; (N.mine || []).forEach(function (m) { if (m.id === id) t = m.t; }); fixId = id; EC.lsSet(dk(), t); var old = $('#nw-text', root); if (old) old.remove(); render(); var ta = $('#nw-text', root); if (ta) ta.focus(); }
      else if (a === 'ropen' || a === 'redit') { var prevTop = RP.box && RP.box.top, tp = RP.openBox(b, N.posts); if (tp) { redrawById(prevTop); redrawById(tp); RP.focus(root); } }
      else if (a === 'rcancel') { var ct = RP.box && RP.box.top; RP.box = null; redrawById(ct); }
      else if (a === 'rmore') { RP.open[b.getAttribute('data-p')] = 1; redrawById(b.getAttribute('data-p')); }
      else if (a === 'rsend') RP.send(root, function () { load(); }, function (why) { show(loginBox(why)); });
    });
    function redrawById(id) { if (!id) return; var f = RP.find(N.posts, id); if (f) redraw(f.top); }
    on(root, 'input', function (e) { RP.input(e, root); if (e.target.id === 'nw-text') { var c = $('#nw-cnt', root); if (c) c.textContent = e.target.value.length + ' / 240'; EC.lsSet(dk(), e.target.value); } });
    on(root, 'focusin', function (e) { var t = e.target; if (t.id === 'nw-text' && !t.getAttribute('data-f')) { t.setAttribute('data-f', '1'); var i = t.value.indexOf('___'); if (i >= 0) setTimeout(function () { try { t.setSelectionRange(i, i + 3); } catch (x) {} }, 0); } });
    window.addEventListener('ec-checkin', function () { N = null; load(); });
    load();
  }

  window.ECCommunity = { openAsk: openAsk, askBadge: askBadge, initWall: initWall, initNews: initNews };
  var wall = document.getElementById('cw-app');
  function boot() { var w = document.getElementById('cw-app'); if (w) initWall(w); }
  if (wall) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot(); }
  function bootNews() { var n = document.getElementById('nw-say'); if (n && !n.getAttribute('data-on')) { n.setAttribute('data-on', '1'); initNews(n); } }
  if (document.getElementById('nw-say')) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootNews); else bootNews(); }
})();
