// Server Builder v2 — single-file Vercel app (dashboard + Discord REST proxy)
const crypto = require('crypto');
const API = 'https://discord.com/api/v10';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ALLOWED = [
  ['GET', /^\/users\/@me\/guilds$/],
  ['GET', /^\/guilds\/\d+(\?[\w=&]*)?$/], ['PATCH', /^\/guilds\/\d+$/],
  ['GET', /^\/guilds\/\d+\/roles$/], ['POST', /^\/guilds\/\d+\/roles$/],
  ['PATCH', /^\/guilds\/\d+\/roles\/\d+$/], ['DELETE', /^\/guilds\/\d+\/roles\/\d+$/],
  ['GET', /^\/guilds\/\d+\/channels$/], ['POST', /^\/guilds\/\d+\/channels$/],
  ['PATCH', /^\/guilds\/\d+\/channels$/],
  ['PATCH', /^\/channels\/\d+$/], ['DELETE', /^\/channels\/\d+$/],
  ['POST', /^\/channels\/\d+\/messages$/],
];

async function dc(path, method, body) {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(API + path, {
      method,
      headers: {
        Authorization: 'Bot ' + process.env.DISCORD_BOT_TOKEN,
        'Content-Type': 'application/json',
        'X-Audit-Log-Reason': 'Server Builder dashboard',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await r.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    if (r.status === 429) { await sleep(Math.min(((data && data.retry_after) || 1) * 1000 + 150, 8000)); continue; }
    return { status: r.status, data };
  }
  return { status: 429, data: { message: 'Rate limited, try again in a moment.' } };
}
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

module.exports = async (req, res) => {
  if (req.method === 'GET') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(HTML); }
  if (req.method !== 'POST') return res.status(405).end();
  const pw = process.env.DASHBOARD_PASSWORD;
  if (!pw || !process.env.DISCORD_BOT_TOKEN)
    return res.status(500).json({ error: 'Set DASHBOARD_PASSWORD and DISCORD_BOT_TOKEN in Vercel env vars.' });
  if (!crypto.timingSafeEqual(sha(req.headers['x-password'] || ''), sha(pw)))
    return res.status(401).json({ error: 'Wrong password' });
  const { method = 'GET', path = '', body } = req.body || {};
  if (!ALLOWED.some((a) => a[0] === method && a[1].test(path))) return res.status(403).json({ error: 'Endpoint not allowed' });
  return res.status(200).json(await dc(path, method, body));
};

const HTML = String.raw`<!doctype html>
<html lang="en" data-theme="dark"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Server Builder</title>
<style>
:root{--bg:#0f1117;--card:#181b24;--line:#2a2f3d;--txt:#e8eaf0;--mut:#8b92a5;--acc:#7c5cff;--acc2:#ff5c9d;--inp:#0f1117}
[data-theme=light]{--bg:#f3f4f8;--card:#fff;--line:#d9dce6;--txt:#1b1e28;--mut:#667085;--inp:#f6f7fb}
[data-theme=midnight]{--bg:#05070d;--card:#0c1020;--line:#1c2442;--txt:#dfe6ff;--mut:#7a86b3;--acc:#2f8bff;--acc2:#00e0c6;--inp:#070a15}
[data-theme=rose]{--bg:#1a0f15;--card:#241520;--line:#3a2232;--txt:#ffe8f1;--mut:#c08aa4;--acc:#ff4f8b;--acc2:#ffb347;--inp:#150c11}
[data-theme=forest]{--bg:#0c150f;--card:#13211a;--line:#223a2c;--txt:#e4f5ea;--mut:#86b098;--acc:#2fd37a;--acc2:#c6e03a;--inp:#0a120d}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:14px/1.45 system-ui,Segoe UI,sans-serif}
header{display:flex;gap:8px;align-items:center;padding:12px 20px;border-bottom:1px solid var(--line);flex-wrap:wrap}
header input,header select{width:auto}
h1{margin:0;font-size:18px;background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}
.tabs{display:flex;gap:6px;padding:12px 20px 0;flex-wrap:wrap}.tab{border-radius:8px 8px 0 0;background:transparent;border:1px solid transparent;color:var(--mut)}
.tab.on{background:var(--card);border-color:var(--line);border-bottom-color:var(--card);color:var(--txt)}
main{padding:0 20px 20px}.pane{display:none;background:var(--card);border:1px solid var(--line);border-radius:0 12px 12px 12px;padding:18px}.pane.on{display:block}
.grid{display:grid;grid-template-columns:1.2fr 1fr;gap:18px}@media(max-width:900px){.grid{grid-template-columns:1fr}}
label{display:block;color:var(--mut);font-size:12px;margin:10px 0 4px}
textarea,input[type=text],input[type=password],input[type=number],select{width:100%;background:var(--inp);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:8px;font:inherit}
textarea{min-height:190px;font-family:ui-monospace,Consolas,monospace}
input[type=color]{width:60px;height:36px;border:1px solid var(--line);background:var(--inp);border-radius:8px;padding:2px}
.row{display:flex;gap:10px;align-items:end;flex-wrap:wrap}.row>div{flex:1;min-width:120px}
.chk{display:flex;gap:8px;align-items:center;margin:6px 0}.chk input{width:auto}.chk label{margin:0;color:var(--txt);font-size:13px}
button{background:var(--card);color:var(--txt);border:1px solid var(--line);border-radius:8px;padding:8px 13px;cursor:pointer;font:inherit}
button:hover{border-color:var(--acc)}button.pri{background:linear-gradient(90deg,var(--acc),var(--acc2));border:0;font-weight:600;color:#fff}
button.dng{border-color:#ff6b6b;color:#ff6b6b}button:disabled{opacity:.5;cursor:wait}.btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.preview,.list{background:var(--inp);border:1px solid var(--line);border-radius:10px;padding:12px;min-height:120px;max-height:440px;overflow:auto}
.role{font-weight:700;margin:3px 0;font-size:15px}.cat{color:var(--mut);font-size:12px;font-weight:700;margin:10px 0 3px}.ch{margin:2px 0 2px 10px}
.perms{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 10px;background:var(--inp);border:1px solid var(--line);border-radius:8px;padding:8px;max-height:170px;overflow:auto}
.perms .chk{margin:1px 0}.perms label{font-size:12px}
.mrow{display:flex;gap:6px;align-items:center;margin:3px 0}.mrow input[type=text]{flex:1;min-width:80px}.mrow select{width:auto}.mrow button{padding:4px 8px}
.dot{width:12px;height:12px;border-radius:50%;flex:none}.ind{margin-left:22px}
#log{margin-top:14px;background:var(--inp);border:1px solid var(--line);border-radius:10px;padding:10px;height:150px;overflow:auto;font:12px ui-monospace,Consolas,monospace}
.ok{color:#2fbf6a}.err{color:#ff6b6b}.inf{color:var(--mut)}
#login{position:fixed;inset:0;background:var(--bg);display:flex;align-items:center;justify-content:center;z-index:9}
#login div{background:var(--card);border:1px solid var(--line);padding:26px;border-radius:14px;width:320px}
.badge{font-size:12px;padding:3px 9px;border-radius:99px;border:1px solid var(--line);color:var(--mut)}
code{background:var(--inp);padding:1px 5px;border-radius:4px}

body{display:grid;grid-template-columns:230px 1fr;grid-template-rows:auto 1fr;min-height:100vh;background:radial-gradient(900px 500px at 8% -10%,color-mix(in srgb,var(--acc) 28%,transparent),transparent),radial-gradient(800px 500px at 100% 0,color-mix(in srgb,var(--acc2) 20%,transparent),transparent),var(--bg);background-attachment:fixed}
header{grid-column:1/-1;position:sticky;top:0;z-index:5;backdrop-filter:blur(14px);background:color-mix(in srgb,var(--card) 82%,transparent)}
h1{font-size:20px;letter-spacing:.3px}
.tabs{grid-column:1;grid-row:2;flex-direction:column;flex-wrap:nowrap;padding:16px 12px;position:sticky;top:64px;align-self:start;gap:4px}
.tab{text-align:left;border-radius:10px;padding:11px 14px;transition:.15s}
.tab:hover{background:color-mix(in srgb,var(--acc) 12%,transparent);border-color:transparent}
.tab.on{background:linear-gradient(90deg,color-mix(in srgb,var(--acc) 30%,transparent),transparent);border-color:transparent;border-left:3px solid var(--acc);color:var(--txt);font-weight:600}
main{grid-column:2;grid-row:2;padding:16px 22px 28px;min-width:0}
.pane{border-radius:16px;box-shadow:0 10px 40px rgba(0,0,0,.25);animation:fade .25s;backdrop-filter:blur(6px)}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
button{transition:.15s}button:hover{transform:translateY(-1px)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.chips button{padding:5px 11px;border-radius:99px;font-size:12px}
.dry{display:flex!important;gap:5px;align-items:center;margin:0!important;color:var(--txt)!important;font-size:12px!important;border:1px solid var(--line);padding:6px 10px;border-radius:8px}.dry input{width:auto}
.hero{display:flex;gap:16px;align-items:center;margin-bottom:16px}.hero img{width:72px;height:72px;border-radius:18px;display:none}.hero h2{margin:0;font-size:24px}
.stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;margin-bottom:14px}
.stat{background:var(--inp);border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:2px}
.stat b{font-size:26px;background:linear-gradient(90deg,var(--acc),var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent}.stat span{color:var(--mut);font-size:12px}
#toasts{position:fixed;right:16px;bottom:16px;display:flex;flex-direction:column;gap:8px;z-index:20}
.toast{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--acc);padding:10px 14px;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.35);max-width:320px;animation:fade .2s}
.toast.err{border-left-color:#ff6b6b}.toast.ok{border-left-color:#2fbf6a}
@media(max-width:800px){body{grid-template-columns:1fr}.tabs{grid-column:1;grid-row:auto;flex-direction:row;overflow:auto;position:static;padding:10px 14px}main{grid-column:1;grid-row:auto;padding:12px}}

/* ===== v3 polish ===== */
:root{color-scheme:dark;--ring:color-mix(in srgb,var(--acc) 40%,transparent)}
[data-theme=light]{color-scheme:light}
body{font:14px/1.5 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-thumb{background:var(--line);border-radius:10px;border:2px solid transparent;background-clip:padding-box}
::-webkit-scrollbar-thumb:hover{background:var(--mut);background-clip:padding-box;border:2px solid transparent}
input[type=checkbox]{accent-color:var(--acc)}
.i{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}

header{padding:10px 22px;gap:10px}
header h1{display:flex;align-items:center;gap:10px;font-size:18px;background:none;color:var(--txt);-webkit-text-fill-color:initial;margin-right:6px}
.logo{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:linear-gradient(135deg,var(--acc),var(--acc2));color:#fff;font-size:15px}
header .grp{display:flex;gap:6px;align-items:center}
header button{padding:6px 11px}
header .dd-btn{min-height:34px;padding:6px 10px}
.badge{padding:4px 10px}

.tabs{gap:2px}
.tab{display:flex;align-items:center;gap:11px;padding:10px 14px;font-weight:500}
.tab .i{opacity:.8}
.tab.on .i{opacity:1;color:var(--acc)}

.pane{padding:22px;border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.22)}
.ph{margin:0 0 16px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.ph h2{margin:0;font-size:21px;letter-spacing:-.2px}
.ph p{margin:3px 0 0;color:var(--mut)}
h3.sh{margin:20px 0 10px;font-size:15px}

label{font-weight:500;margin:12px 0 5px}
textarea,input[type=text],input[type=password],input[type=number]{border-radius:10px;padding:9px 11px;transition:border-color .15s,box-shadow .15s}
textarea:focus,input:focus{outline:0;border-color:var(--acc);box-shadow:0 0 0 3px var(--ring)}
button{border-radius:10px;padding:8px 14px;font-weight:500}
button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
button.pri{box-shadow:0 6px 18px color-mix(in srgb,var(--acc) 35%,transparent)}
button.pri:hover{filter:brightness(1.08)}
button.dng:hover{background:color-mix(in srgb,#ff6b6b 14%,transparent)}
.dry{border-radius:10px}
.preview,.list{border-radius:12px}

/* overview */
.hero{padding:18px;border:1px solid var(--line);border-radius:16px;background:linear-gradient(135deg,color-mix(in srgb,var(--acc) 16%,var(--inp)),var(--inp) 70%)}
.hero .av{width:72px;height:72px;border-radius:20px;display:grid;place-items:center;font-size:30px;font-weight:800;background:linear-gradient(135deg,var(--acc),var(--acc2));color:#fff;flex:none}
.hero h2{font-size:26px;letter-spacing:-.3px}
.hero small{color:var(--mut)}
.stat{flex-direction:row;align-items:center;gap:12px;padding:14px}
.stat>div:last-child{display:flex;flex-direction:column;line-height:1.2;min-width:0}
.stat b{font-size:24px;background:none;color:var(--txt);-webkit-text-fill-color:initial}
.stat .ib{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;flex:none;background:color-mix(in srgb,var(--acc) 16%,transparent);color:var(--acc)}
.qs{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
.qcard{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:14px;border-radius:14px;background:var(--inp)}
.qcard .i{width:22px;height:22px;color:var(--acc);margin-bottom:4px}
.qcard b{font-size:15px}.qcard span{color:var(--mut);font-size:12.5px}
.qcard:hover{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 8%,var(--inp))}
.tip{color:var(--mut);margin-top:18px}

/* previews + manage */
.cat{margin:12px 0 4px;font-size:13px}
.ch{display:flex;align-items:center;gap:8px;margin:3px 0 3px 10px}
.tl{font-size:11px;font-weight:600;padding:1px 7px;border-radius:6px;background:color-mix(in srgb,var(--acc) 14%,transparent);color:var(--mut);flex:none;min-width:52px;text-align:center}
.pill{margin-left:6px;font-size:11px;padding:1px 8px;border-radius:99px;border:1px solid var(--line);color:var(--mut)}
.pill.staff{color:#ffb347;border-color:color-mix(in srgb,#ffb347 45%,transparent)}
.pill.readonly{color:#4fc3ff;border-color:color-mix(in srgb,#4fc3ff 45%,transparent)}
.pill.nsfw{color:#ff6b6b;border-color:color-mix(in srgb,#ff6b6b 45%,transparent)}
.mrow{padding:3px 4px;border-radius:10px}
.mrow:hover{background:color-mix(in srgb,var(--acc) 7%,transparent)}
.mrow button{padding:4px 8px}.mrow .i{width:15px;height:15px}
.mrow input[type=text]{padding:6px 9px}

/* activity log */
.logwrap{margin-top:16px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--inp)}
.loghead{display:flex;justify-content:space-between;align-items:center;padding:6px 8px 6px 14px;border-bottom:1px solid var(--line);color:var(--mut);font-size:12px;font-weight:600}
.loghead button{padding:3px 10px;font-size:12px}
#log{margin:0;border:0;border-radius:0;background:transparent;height:150px}
#log:empty::before{content:"Nothing yet. Actions you run will show up here.";color:var(--mut)}

/* login */
#login>div{box-shadow:0 20px 60px rgba(0,0,0,.4);width:340px}
#login h1{display:flex;align-items:center;gap:10px;font-size:20px;margin:0 0 6px;background:none;color:var(--txt);-webkit-text-fill-color:initial}

/* dropdowns */
.dd{position:relative;display:block;width:100%}
header .dd,.mrow .dd{display:inline-block;width:auto}
.mrow .dd{flex:none}
.dd>select{display:none}
.dd-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;text-align:left;background:var(--inp);color:var(--txt);border:1px solid var(--line);border-radius:10px;padding:9px 11px;min-height:38px;font-weight:400;transform:none!important}
.dd-btn:hover{border-color:color-mix(in srgb,var(--acc) 60%,var(--line))}
.dd.open .dd-btn,.dd-btn:focus-visible{border-color:var(--acc);box-shadow:0 0 0 3px var(--ring);outline:0}
.dd-btn .lbl{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dd-btn.ph .lbl{color:var(--mut)}
.dd-btn svg{width:16px;height:16px;stroke:var(--mut);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none;transition:transform .15s}
.dd.open .dd-btn svg{transform:rotate(180deg)}
.dd.dis .dd-btn{opacity:.5;cursor:not-allowed}
.mrow .dd-btn{padding:5px 9px;min-height:30px;font-size:13px}
.dd-menu{position:fixed;z-index:100;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 48px rgba(0,0,0,.45);padding:5px;overflow:auto;max-width:min(420px,92vw);animation:pop .12s ease-out}
@keyframes pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.dd-search{margin:2px 0 6px!important;padding:7px 10px!important}
.dd-item{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:8px;cursor:pointer;color:var(--txt);white-space:nowrap}
.dd-item .t{overflow:hidden;text-overflow:ellipsis;flex:1}
.dd-item.act{background:color-mix(in srgb,var(--acc) 16%,transparent)}
.dd-item.sel{color:var(--acc);font-weight:600}
.dd-item.muted{color:var(--mut)}
.dd-item svg{width:15px;height:15px;stroke:var(--acc);fill:none;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none}
.dd-dot{width:10px;height:10px;border-radius:50%;flex:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--txt) 15%,transparent)}
.dd-empty{padding:10px;color:var(--mut)}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

/* mobile dropdown sheet + touch */
.dd-bd{position:fixed;inset:0;z-index:99;background:rgba(0,0,0,.5);animation:fade .15s}
body.dd-lock{overflow:hidden}
.dd-menu.sheet{left:0!important;right:0;bottom:0!important;top:auto!important;max-width:none;min-width:0!important;max-height:72vh!important;border-radius:20px 20px 0 0;padding:8px 8px calc(12px + env(safe-area-inset-bottom,0px));animation:sheet .18s ease-out}
.dd-menu.sheet::before{content:"";display:block;width:40px;height:4px;border-radius:4px;background:var(--line);margin:2px auto 10px}
.dd-menu.sheet .dd-item{padding:14px 12px;font-size:15px}
.dd-menu.sheet .dd-search{font-size:16px!important}
.dd-item{-webkit-tap-highlight-color:transparent}
@keyframes sheet{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
@media(max-width:800px){input,textarea,.dd-btn{font-size:16px}header{padding:10px 14px}}
.perms{max-height:230px}
.mrow input.cdot{width:26px;height:26px;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;flex:none}
.cdot::-webkit-color-swatch-wrapper{padding:0}.cdot::-webkit-color-swatch{border:0;border-radius:50%}.cdot::-moz-color-swatch{border:0;border-radius:50%}
#h_built{min-height:60px}
</style></head><body>

<div id="login"><div><h1><span class="logo">✦</span>Server Builder</h1><label>Dashboard password</label>
<input type="password" id="pw"><div class="btns"><button class="pri" id="loginBtn">Log in</button></div><p id="loginErr" class="err"></p></div></div>

<header>
<h1><span class="logo">✦</span>Server Builder</h1>
<select id="guild" style="min-width:170px"></select><span class="badge" id="feat">pick a server</span>
<span style="flex:1"></span>
<div class="grp"><input type="text" id="pn" placeholder="preset name" style="width:130px"><select id="ps" style="min-width:120px"></select>
<button id="pSave">Save</button><button id="pLoad">Load</button><button id="pDel">Delete</button></div>
<select id="theme"><option value="dark" data-dot="#7c5cff">Dark</option><option value="light" data-dot="#d9dce6">Light</option><option value="midnight" data-dot="#2f8bff">Midnight</option><option value="rose" data-dot="#ff4f8b">Rose</option><option value="forest" data-dot="#2fd37a">Forest</option></select>
<label class="dry" title="Simulate everything, change nothing"><input type="checkbox" id="dry"> Dry run</label><button id="logout">Log out</button>
</header>

<div class="tabs"><button class="tab on" data-t="home" data-ico="home">Overview</button><button class="tab" data-t="roles" data-ico="roles">Roles</button><button class="tab" data-t="chan" data-ico="chan">Channels</button><button class="tab" data-t="manage" data-ico="manage">Manage existing</button><button class="tab" data-t="srv" data-ico="srv">Server</button><button class="tab" data-t="help" data-ico="help">Help</button></div>
<main>

<section class="pane on" id="p-home"><div class="hero"><div class="av" id="h_av">?</div><img id="h_icon" alt=""><div><h2 id="h_name">Pick a server</h2><small id="h_sub"></small></div></div>
<div class="stats" id="h_stats"></div><h3 class="sh">Quick start</h3>
<div class="qs">
<button class="qcard" data-go="roles" data-ico="roles"><b>Build roles</b><span>Gradients, icons and permission presets</span></button>
<button class="qcard" data-go="chan" data-ico="chan"><b>Build channels</b><span>Categories and channels from a plain text layout</span></button>
<button class="qcard" data-go="manage" data-ico="manage"><b>Manage existing</b><span>Rename, reorder, re-permission or delete</span></button>
<button class="qcard" data-go="srv" data-ico="srv"><b>Server settings</b><span>Verification, notifications, welcome message</span></button>
</div>
<h3 class="sh">Recent builds</h3><div class="list" id="h_built"></div>
<p class="tip"><small>Tip: turn on <b>Dry run</b> in the top bar to preview every action in the log without changing your server.</small></p></section>
<section class="pane" id="p-roles"><div class="ph"><h2>Roles</h2><p>Create styled roles in bulk, one per line.</p></div><div class="grid"><div>
<label>Quick templates</label><div class="chips" id="r_tpl"></div><label>Gradient palettes</label><div class="chips" id="r_sw"></div><label>Name frames</label><div class="chips" id="r_fr"></div><label>One role per line. Extras after <code>|</code> in any order: <code>#hex #hex hoist nohoist mention nomention perm:mod icon:🔥</code></label>
<textarea id="r_text" data-g="roles" placeholder="Owner | perm:admin icon:👑&#10;Moderator | perm:mod&#10;Member | #00ffa3 | #0066ff | perm:member&#10;Muted | perm:muted nohoist"></textarea>
<div class="row">
<div><label>Gradient mode</label><select id="r_mode" data-g="roles"><option value="all">Same gradient on every role</option><option value="spread">Flow gradient across list</option><option value="solid">Solid (color 1)</option><option value="rainbow">Rainbow (solid colors)</option><option value="rainbowgrad">Rainbow (gradients)</option><option value="random">Random colors</option></select></div>
<div style="flex:0"><label>Color 1</label><input type="color" id="r_c1" data-g="roles" value="#7c5cff"></div>
<div style="flex:0"><label>Color 2</label><input type="color" id="r_c2" data-g="roles" value="#ff5c9d"></div></div>
<div class="row">
<div><label>Font</label><select id="r_font" data-g="roles"></select></div>
<div><label>Prefix</label><input type="text" id="r_prefix" data-g="roles"></div>
<div><label>Suffix</label><input type="text" id="r_suffix" data-g="roles"></div>
<div><label>Default icon</label><input type="text" id="r_icon" data-g="roles" placeholder="🔥"></div></div>
<label>Default permissions (applies to lines without <code>perm:</code>)</label>
<select id="r_preset" data-g="roles"><option value="custom">Custom (use boxes below)</option><option value="none">None</option><option value="guest">Guest (view/read)</option><option value="member">Member</option><option value="mod">Moderator</option><option value="helper">Helper</option><option value="support">Support</option><option value="manager">Manager</option><option value="vip">VIP</option><option value="admin">Administrator</option><option value="muted">Muted</option></select>
<div class="perms" id="r_perms" style="margin-top:6px"></div>
<div class="chk"><input type="checkbox" id="r_hoist" data-g="roles" checked><label>Hoist (show separately in member list)</label></div>
<div class="chk"><input type="checkbox" id="r_ment" data-g="roles"><label>Mentionable by default</label></div>
<div class="chk"><input type="checkbox" id="r_top" data-g="roles" checked><label>First line = highest rank</label></div>
<div class="btns"><button class="pri" id="r_go">Create roles</button><button id="r_pull">Load from server</button><button id="r_exp">Export JSON</button><button id="r_imp">Import JSON</button><button class="dng" id="r_undo">Undo this tool's builds</button></div>
</div><div><label>Live preview</label><div class="preview" id="r_prev"></div></div></div></section>

<section class="pane" id="p-chan"><div class="ph"><h2>Channels</h2><p>Describe your categories and channels, then create them in one go.</p></div><div class="grid"><div>
<label>Quick templates</label><div class="chips" id="c_tpl"></div><label>Style packs (one click sets fonts, separators and frames)</label><div class="chips" id="c_pk"></div><label><code># Category [staff]</code> then <code>type: name | topic or limit [nsfw] [staff] [readonly]</code> — types: text, voice, announce, stage, forum</label>
<textarea id="c_text" data-g="chan"></textarea>
<div class="row"><div><label>Channel font</label><select id="c_font" data-g="chan"></select></div><div><label>Category font</label><select id="c_catfont" data-g="chan"></select></div></div>
<div class="row"><div><label>Category style</label><select id="c_catstyle" data-g="chan"><option value="{n}">Plain</option><option value="━━ {n} ━━">━━ NAME ━━</option><option value="═══ {n} ═══">═══ NAME ═══</option><option value="▬▬ {n} ▬▬">▬▬ NAME ▬▬</option><option value="✦ {n} ✦">✦ NAME ✦</option><option value="❖ {n} ❖">❖ NAME ❖</option><option value="◆ {n} ◆">◆ NAME ◆</option><option value="⋆｡°✩ {n} ✩°｡⋆">⋆｡°✩ NAME ✩°｡⋆</option><option value="✧･ﾟ: {n} :･ﾟ✧">✧･ﾟ: NAME :･ﾟ✧</option><option value="∘₊✧ {n} ✧₊∘">∘₊✧ NAME ✧₊∘</option><option value="⊹ {n} ⊹">⊹ NAME ⊹</option><option value="╭──── {n} ────╮">╭──── NAME ────╮</option><option value="╔═ {n} ═╗">╔═ NAME ═╗</option><option value="┏━ {n} ━┓">┏━ NAME ━┓</option><option value="・{n}">・NAME</option><option value="• {n} •">• NAME •</option><option value="【 {n} 】">【 NAME 】</option><option value="『 {n} 』">『 NAME 』</option><option value="〔 {n} 〕">〔 NAME 〕</option><option value="⟦ {n} ⟧">⟦ NAME ⟧</option><option value="⌜ {n} ⌟">⌜ NAME ⌟</option><option value="» {n} «">» NAME «</option><option value="▸ {n}">▸ NAME</option><option value="◤ {n} ◢">◤ NAME ◢</option><option value="༺ {n} ༻">༺ NAME ༻</option><option value="☾ {n} ☽">☾ NAME ☽</option><option value="[ {n} ]">[ NAME ]</option><option value="&lt; {n} &gt;">&lt; NAME &gt;</option><option value="--- {n} ---">--- NAME ---</option><option value="⊰ {n} ⊱">⊰ NAME ⊱</option><option value="⟪ {n} ⟫">⟪ NAME ⟫</option><option value="⦅ {n} ⦆">⦅ NAME ⦆</option><option value="❮ {n} ❯">❮ NAME ❯</option><option value="◖ {n} ◗">◖ NAME ◗</option><option value="▰▰ {n} ▰▰">▰▰ NAME ▰▰</option><option value="▌{n}▐">▌NAME▐</option><option value="░▒▓ {n} ▓▒░">░▒▓ NAME ▓▒░</option><option value="⫷ {n} ⫸">⫷ NAME ⫸</option><option value="⟅ {n} ⟆">⟅ NAME ⟆</option><option value="♢ {n} ♢">♢ NAME ♢</option><option value="✿ {n} ✿">✿ NAME ✿</option><option value="☆ {n} ☆">☆ NAME ☆</option><option value="♡ {n} ♡">♡ NAME ♡</option><option value="⋘ {n} ⋙">⋘ NAME ⋙</option><option value="⌬ {n} ⌬">⌬ NAME ⌬</option><option value="⏤⏤ {n} ⏤⏤">⏤⏤ NAME ⏤⏤</option><option value="┈┈ {n} ┈┈">┈┈ NAME ┈┈</option><option value="┄┄ {n} ┄┄">┄┄ NAME ┄┄</option><option value="˗ˏˋ {n} ˎˊ˗">˗ˏˋ NAME ˎˊ˗</option><option value="▓▓ {n} ▓▓">▓▓ NAME ▓▓</option><option value="✶ {n} ✶">✶ NAME ✶</option><option value="✺ {n} ✺">✺ NAME ✺</option><option value="❝ {n} ❞">❝ NAME ❞</option><option value="꒰ {n} ꒱">꒰ NAME ꒱</option><option value="╰ {n} ╯">╰ NAME ╯</option><option value="▏{n}▕">▏NAME▕</option><option value="⟡ {n} ⟡">⟡ NAME ⟡</option><option value="⚝ {n} ⚝">⚝ NAME ⚝</option><option value="≪ {n} ≫">≪ NAME ≫</option><option value="⌈ {n} ⌋">⌈ NAME ⌋</option><option value="∙∙∙ {n} ∙∙∙">∙∙∙ NAME ∙∙∙</option><option value="custom">Custom pattern…</option></select></div><div><label>Custom category pattern (<code>{n}</code> = name)</label><input type="text" id="c_catcustom" data-g="chan" placeholder="⟡ {n} ⟡"></div></div>
<div class="row"><div><label>Channel style</label><select id="c_chstyle" data-g="chan"><option value="{s}{n}">Separator before name</option><option value="{n}">Name only</option><option value="{n}{s}">Separator after name</option><option value="{s}{n}{s}">Separator both sides</option><option value="{n}{s}{m}">Name, separator, mark</option><option value="「{n}」">「name」</option><option value="『{n}』">『name』</option><option value="【{n}】">【name】</option><option value="〔{n}〕">〔name〕</option><option value="《{n}》">《name》</option><option value="⟦{n}⟧">⟦name⟧</option><option value="‹{n}›">‹name›</option><option value="✦{n}✦">✦name✦</option><option value="⋆{n}⋆">⋆name⋆</option><option value="↳{n}">↳name</option><option value="⟪{n}⟫">⟪name⟫</option><option value="⦅{n}⦆">⦅name⦆</option><option value="❮{n}❯">❮name❯</option><option value="⌈{n}⌋">⌈name⌋</option><option value="〈{n}〉">〈name〉</option><option value="｢{n}｣">｢name｣</option><option value="⟨{n}⟩">⟨name⟩</option><option value="꒰{n}꒱">꒰name꒱</option><option value="✿{n}">✿name</option><option value="♡{n}">♡name</option><option value="☆{n}">☆name</option><option value="•{n}">•name</option><option value="▸{n}">▸name</option><option value="◈{n}◈">◈name◈</option><option value="╰{n}">╰name</option><option value="❖{n}❖">❖name❖</option><option value="{s}{n}{m}">Separator, name, mark</option><option value="custom">Custom pattern…</option></select></div><div><label>Custom channel pattern (<code>{n}</code> name, <code>{s}</code> separator, <code>{m}</code> mark)</label><input type="text" id="c_chcustom" data-g="chan" placeholder="{m}{s}{n}"></div></div>
<div class="row"><div><label>Separator</label><select id="c_sep" data-g="chan"><option value="┃">┃</option><option value="・">・</option><option value="│">│</option><option value="｜">｜</option><option value="»">»</option><option value="✦">✦</option><option value="╏">╏</option><option value="┆">┆</option><option value="┊">┊</option><option value="║">║</option><option value="▏">▏</option><option value="⟡">⟡</option><option value="✧">✧</option><option value="⋆">⋆</option><option value="•">•</option><option value="∙">∙</option><option value="⁝">⁝</option><option value="›">›</option><option value="▸">▸</option><option value="◦">◦</option><option value="↳">↳</option><option value="⋮">⋮</option><option value="╎">╎</option><option value="┇">┇</option><option value="▕">▕</option><option value="⫶">⫶</option><option value="˙">˙</option><option value="·">·</option><option value="‣">‣</option><option value="⁃">⁃</option><option value="⟩">⟩</option><option value="⟫">⟫</option><option value="→">→</option><option value="⇢">⇢</option><option value="⌁">⌁</option><option value="✩">✩</option><option value="✶">✶</option><option value="❖">❖</option><option value="◈">◈</option><option value="◇">◇</option><option value="♪">♪</option><option value="☆">☆</option><option value="♡">♡</option><option value="✿">✿</option><option value="none">None</option><option value="custom">Custom…</option></select></div><div><label>Custom separator</label><input type="text" id="c_sepcustom" data-g="chan" placeholder="❥"></div><div><label>Type marks</label><select id="c_mark" data-g="chan"><option value="none">None (clean)</option><option value="sym">Symbols  # ♪ ◈ ✦ ❖</option><option value="geo">Geometric  ◇ ◆ ▲ ● ■</option><option value="arrow">Arrows  › » ⟫ ⟩⟩ ↳</option><option value="dots">Dots  • ◦ ∙ ⁘ ⁙</option><option value="stars">Stars  ✧ ✦ ✶ ✺ ❖</option><option value="soft">Soft  ♡ ♢ ☆ ✿ ❖</option><option value="tech">Tech  ⌗ ⌁ ⎔ ◬ ▤</option><option value="small">Small caps  ᴛ ᴠ ᴀ ꜱ ꜰ</option><option value="waves">Waves  ~ ≈ ≋ ∿ ≀</option></select></div><div><label>Word divider (text channels)</label><select id="c_space" data-g="chan"><option value="-">Hyphen  ( - )</option><option value="_">Underscore  ( _ )</option><option value="・">Dot  ( ・ )</option><option value="·">Middle dot  ( · )</option><option value="˗">Small dash  ( ˗ )</option><option value="—">Em dash  ( — )</option></select></div></div>
<div class="row">
<div><label>Slowmode (sec)</label><input type="number" id="c_slow" data-g="chan" value="0" min="0" max="21600"></div>
<div><label>Voice user limit (default)</label><input type="number" id="c_ulimit" data-g="chan" value="0" min="0" max="99"></div>
<div><label>Default access</label><select id="c_def" data-g="chan"><option value="public">Public</option><option value="readonly">Read-only</option><option value="staff">Staff-only</option></select></div>
<div><label>Staff roles (comma separated)</label><input type="text" id="c_roles" data-g="chan" placeholder="Admin, Moderator"></div></div>
<div class="row">
<div><label>Thread auto-archive</label><select id="c_arch" data-g="chan"><option value="0">Discord default</option><option value="60">1 hour</option><option value="1440">24 hours</option><option value="4320">3 days</option><option value="10080">7 days</option></select></div>
<div><label>Forum tags (comma separated)</label><input type="text" id="c_tags" data-g="chan" placeholder="Help, Bug, Idea"></div>
<div><label>Forum default reaction</label><input type="text" id="c_react" data-g="chan" placeholder="👍"></div></div>
<div class="chk"><input type="checkbox" id="c_upper" data-g="chan" checked><label>UPPERCASE category names</label></div>
<div class="btns"><button class="pri" id="c_go">Create channels</button><button id="c_exp">Export JSON</button><button id="c_imp">Import JSON</button><button class="dng" id="c_undo">Undo this tool's builds</button></div>
</div><div><label>Live preview</label><div class="preview" id="c_prev"></div></div></div></section>

<section class="pane" id="p-manage"><div class="ph"><h2>Manage existing</h2><p>Edit what is already on the server.</p></div><div class="grid" style="grid-template-columns:1fr 1fr">
<div><div class="btns" style="margin:0 0 8px"><button id="m_rl">Load roles</button><button id="m_ra">Select all</button><button class="dng" id="m_rd">Delete selected</button></div><input type="text" id="m_rf" placeholder="Filter roles…" style="margin-bottom:6px"><div class="list" id="m_roles"></div></div>
<div><div class="btns" style="margin:0 0 8px"><button id="m_cl">Load channels</button><button id="m_ca">Select all</button><button class="dng" id="m_cd">Delete selected</button></div><input type="text" id="m_cf" placeholder="Filter channels…" style="margin-bottom:6px"><div class="list" id="m_chans"></div></div></div>
<p><small>Rename by editing a name and leaving the box. ▲▼ reorder within the same category. Dropdowns apply permission presets or channel access immediately.</small></p></section>

<section class="pane" id="p-srv"><div class="ph"><h2>Server</h2><p>Core settings and a welcome message.</p></div><div class="grid" style="grid-template-columns:1fr 1fr"><div>
<h3>Server settings</h3><button id="s_load">Load current</button>
<label>Server name</label><input type="text" id="s_name">
<label>Verification level</label><select id="s_ver"><option value="0">None</option><option value="1">Low (verified email)</option><option value="2">Medium (5 min)</option><option value="3">High (10 min)</option><option value="4">Highest (phone)</option></select>
<label>Default notifications</label><select id="s_not"><option value="0">All messages</option><option value="1">Only mentions</option></select>
<label>Explicit content filter</label><select id="s_flt"><option value="0">Off</option><option value="1">Members without roles</option><option value="2">All members</option></select>
<label>Inactive (AFK) timeout</label><select id="s_afkt"><option value="60">1 minute</option><option value="300">5 minutes</option><option value="900">15 minutes</option><option value="1800">30 minutes</option><option value="3600">1 hour</option></select>
<label>AFK voice channel</label><select id="s_afk"></select>
<label>System messages channel</label><select id="s_sys"></select>
<div class="btns"><button class="pri" id="s_save">Save settings</button></div></div>
<div><h3>Welcome message</h3><label>Channel</label><select id="s_chan"></select>
<label>Message templates</label><div class="chips" id="s_tpl"></div>
<label>Message (<code>{server}</code> = server name)</label><textarea id="s_msg" data-g="srv" style="min-height:120px">Welcome to {server}! 🎉 Read the rules and say hi.</textarea>
<div class="chk"><input type="checkbox" id="s_embed" data-g="srv"><label>Send as embed</label></div>
<div class="row"><div><label>Embed title</label><input type="text" id="s_etitle" data-g="srv" value="Welcome to {server}"></div><div style="flex:0"><label>Color</label><input type="color" id="s_ecolor" data-g="srv" value="#7c5cff"></div></div>
<div class="btns"><button id="s_lc">Load channels</button><button class="pri" id="s_send">Send message</button></div></div></div></section>

<section class="pane" id="p-help"><div class="ph"><h2>Help</h2><p>Things worth knowing before you build.</p></div>
<p><b>Gradient roles</b> need Boost Level 3 (enhanced role colors); <b>role icons</b> need Boost Level 2. The tool retries without them if Discord refuses.</p>
<p><b>Role position:</b> drag the bot's role high in Server Settings → Roles so it can edit/delete roles below it.</p>
<p><b>Style packs</b> set the channel fonts, category style, separator and frame together. Tweak anything afterwards, and use <b>Custom pattern</b> for your own look: <code>{n}</code> is the name, <code>{s}</code> the separator, <code>{m}</code> the type mark.</p>
<p><b>Role modes:</b> pick Rainbow, Rainbow gradients or Random colors in Gradient mode. In Manage existing you can change role colors with the color dot and select everything at once.</p>
<p><b>Undo</b> deletes everything this dashboard created (tracked in this browser) for the selected server.</p>
<p><b>Presets</b> (header) save your whole Roles + Channels + Welcome setup under a name, in this browser. Use Export JSON to move them.</p>
<p><b>Forum / stage / announcement</b> channels need Community enabled. Welcome message needs the bot to have Send Messages there.</p></section>

<div class="logwrap"><div class="loghead"><span>Activity log</span><button id="logClear">Clear</button></div><div id="log"></div></div></main><div id="toasts"></div>

<script>
const $=i=>document.getElementById(i);
const h=(t,p,...c)=>{const e=document.createElement(t);Object.assign(e,p||{});c.forEach(x=>e.append(x));return e};
const ICON={
home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
roles:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
chan:'<path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/>',
manage:'<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
srv:'<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7h.01M7 17h.01"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
members:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 3-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.4 3.5 6"/>',
online:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
boost:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'};
const ico=n=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+(ICON[n]||'')+'</svg>';
let pw=sessionStorage.getItem('sb_pw')||'',solidOnly=false;
async function api(method,path,body){
  if($('dry')&&$('dry').checked&&method!=='GET'){log('[dry run] '+method+' '+path+(body&&body.name?' — '+body.name:''));return{status:200,data:{id:'dry'}}}
  const r=await fetch('/api/index',{method:'POST',headers:{'Content-Type':'application/json','x-password':pw},body:JSON.stringify({method,path,body})});
  const j=await r.json();
  if(r.status===401){logout();throw new Error('Wrong password')}
  if(r.status!==200)throw new Error(j.error||'Server error');
  return j}
function log(m,c){const d=h('div',{className:c||'inf',textContent:m});$('log').append(d);$('log').scrollTop=1e9;if(c==='err'||/^Done/.test(m))toast(m,c)}
function toast(m,c){const t=h('div',{className:'toast '+(c||''),textContent:m});$('toasts').append(t);while($('toasts').children.length>4)$('toasts').firstChild.remove();setTimeout(()=>t.remove(),3800)}
const gid=()=>$('guild').value, gname=()=>$('guild').selectedOptions[0]?.textContent||'';
const msg=r=>r.data&&r.data.message?r.data.message:JSON.stringify(r.data);
const note=(r,okm)=>log(r.status<300?'✓ '+okm:'✗ '+msg(r),r.status<300?'ok':'err');

/* fonts */
const FONTS={'Normal':null,
'Bold':[0x1D5D4,0x1D5EE,0x1D7EC],'Bold Serif':[0x1D400,0x1D41A,0x1D7CE],
'Sans':[0x1D5A0,0x1D5BA,0x1D7E2],'Italic':[0x1D608,0x1D622,null],'Bold Italic':[0x1D63C,0x1D656,null],
'Italic Serif':[0x1D434,0x1D44E,null,{h:'\u210E'}],
'Script':[0x1D4D0,0x1D4EA,null],
'Script Light':[0x1D49C,0x1D4B6,null,{B:'\u212C',E:'\u2130',F:'\u2131',H:'\u210B',I:'\u2110',L:'\u2112',M:'\u2133',R:'\u211B',e:'\u212F',g:'\u210A',o:'\u2134'}],
'Fraktur':[0x1D56C,0x1D586,null],
'Fraktur Light':[0x1D504,0x1D51E,null,{C:'\u212D',H:'\u210C',I:'\u2111',R:'\u211C',Z:'\u2128'}],
'Double-struck':[0x1D538,0x1D552,0x1D7D8,{C:'\u2102',H:'\u210D',N:'\u2115',P:'\u2119',Q:'\u211A',R:'\u211D',Z:'\u2124'}],
'Monospace':[0x1D670,0x1D68A,0x1D7F6],'Fullwidth':[0xFF21,0xFF41,0xFF10],
'Circled':[0x24B6,0x24D0,null],
'Circled Filled':[0x1F150,0x1F150,0x2775,{'0':'\u24FF'}],
'Squared':[0x1F130,0x1F130,null],
'Parenthesized':[0x249C,0x249C,null],
'Small Caps':'SC','Superscript':'SUP','Upside Down':'FLIP','Leet':'LEET','Alternating':'ALT','UPPERCASE':'UP','lowercase':'LOW','Title Case':'TITLE','Strikethrough':'STRIKE','Underline':'UNDER'};
const SC={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ꜰ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
const SUP={a:'ᵃ',b:'ᵇ',c:'ᶜ',d:'ᵈ',e:'ᵉ',f:'ᶠ',g:'ᵍ',h:'ʰ',i:'ⁱ',j:'ʲ',k:'ᵏ',l:'ˡ',m:'ᵐ',n:'ⁿ',o:'ᵒ',p:'ᵖ',q:'ᑫ',r:'ʳ',s:'ˢ',t:'ᵗ',u:'ᵘ',v:'ᵛ',w:'ʷ',x:'ˣ',y:'ʸ',z:'ᶻ','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const FLIP={a:'ɐ',b:'q',c:'ɔ',d:'p',e:'ǝ',f:'ɟ',g:'ƃ',h:'ɥ',i:'ᴉ',j:'ɾ',k:'ʞ',l:'l',m:'ɯ',n:'u',o:'o',p:'d',q:'b',r:'ɹ',s:'s',t:'ʇ',u:'n',v:'ʌ',w:'ʍ',x:'x',y:'ʎ',z:'z','0':'0','1':'Ɩ','2':'ᄅ','3':'Ɛ','4':'ㄣ','5':'ϛ','6':'9','7':'ㄥ','8':'8','9':'6'};
const LEET={a:'4',e:'3',i:'1',o:'0',s:'5',t:'7',b:'8',g:'9'};
const MAPS={SC,SUP};
function stylize(s,f){const m=FONTS[f];if(!m)return s;
  if(m==='UP')return s.toUpperCase();if(m==='LOW')return s.toLowerCase();
  if(m==='TITLE')return s.toLowerCase().replace(/(^|[\s-])(\S)/g,(x,a,b)=>a+b.toUpperCase());
  if(m==='ALT'){let k=0;return Array.from(s).map(ch=>/[a-z]/i.test(ch)?(k++%2?ch.toLowerCase():ch.toUpperCase()):ch).join('')}
  if(m==='STRIKE')return Array.from(s).map(ch=>ch===' '?ch:ch+'\u0336').join('');
  if(m==='UNDER')return Array.from(s).map(ch=>ch===' '?ch:ch+'\u0332').join('');
  if(m==='FLIP')return Array.from(s.toLowerCase()).reverse().map(ch=>FLIP[ch]||ch).join('');
  if(m==='LEET')return Array.from(s).map(ch=>LEET[ch.toLowerCase()]||ch).join('');
  return Array.from(s).map(ch=>{
    if(typeof m==='string'){const mp=MAPS[m];return mp[ch.toLowerCase()]||ch}
    if(m[3]&&m[3][ch])return m[3][ch];
    const c=ch.charCodeAt(0);
    if(c>=65&&c<=90)return String.fromCodePoint(m[0]+c-65);
    if(c>=97&&c<=122)return String.fromCodePoint(m[1]+c-97);
    if(m[2]!=null&&c>=48&&c<=57)return String.fromCodePoint(m[2]+c-48);
    return ch}).join('')}
['r_font','c_font','c_catfont'].forEach(id=>Object.keys(FONTS).forEach(k=>$(id).append(h('option',{value:k,textContent:k==='Normal'?'Normal':stylize('Abc 123',k)+'  ('+k+')'}))));

/* colors */
const h2rgb=x=>{x=x.replace('#','');return[0,2,4].map(i=>parseInt(x.substr(i,2),16))};
const rgb2h=a=>'#'+a.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
const lerp=(a,b,t)=>{const x=h2rgb(a),y=h2rgb(b);return rgb2h(x.map((v,i)=>v+(y[i]-v)*t))};
const hashStr=s=>{let x=0;for(const c of s)x=(x*31+c.charCodeAt(0))>>>0;return x};
const hsl=(hu,sat=72,l=62)=>{hu=((hu%360)+360)%360;const k=n=>(n+hu/30)%12,a=sat/100*Math.min(l/100,1-l/100),f=n=>l/100-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));return rgb2h([f(0),f(8),f(4)].map(v=>v*255))};
const h2int=x=>parseInt(x.replace('#',''),16), HEX=/^#?[0-9a-fA-F]{6}$/;

/* permissions */
const bit=n=>1n<<BigInt(n);
const PL=[['Administrator',3],['View Channels',10],['Send Messages',11],['Embed Links',14],['Attach Files',15],['Add Reactions',6],['External Emojis',18],['Mention Everyone',17],['Read History',16],['Connect',20],['Speak',21],['Manage Messages',13],['Manage Threads',34],['Create Threads',35],['Send in Threads',38],['Kick',1],['Ban',2],['Manage Channels',4],['Manage Server',5],['Manage Roles',28],['Mute Members',22],['Move Members',24],['Timeout Members',40],['Create Invite',0],['Change Nickname',26],['View Audit Log',7],['Priority Speaker',8],['Stream',9],['Use Voice Activity',25],['Deafen Members',23],['Manage Nicknames',27],['Manage Webhooks',29],['Manage Emojis',30],['Use App Commands',31],['Manage Events',33],['Send Voice Messages',46]];
const PRE={none:[],guest:[10,16,20,6],member:[10,11,14,15,6,18,16,20,21,0,26,35,38],admin:[3],muted:[10,16]};
PRE.mod=PRE.member.concat([13,34,1,22,24,40]);
PRE.helper=PRE.member.concat([13,22,40]);PRE.support=PRE.member.concat([13,34,40]);PRE.vip=PRE.member.concat([17]);PRE.manager=PRE.mod.concat([17,4,33,27]);
const permOf=l=>l.reduce((a,n)=>a|bit(n),0n).toString();
PL.forEach(p=>{const c=h('input',{type:'checkbox',id:'p'+p[1]});c.dataset.g='roles';
  c.addEventListener('input',()=>{$('r_preset').value='custom'});
  $('r_perms').append(h('div',{className:'chk'},c,h('label',{textContent:p[0],htmlFor:'p'+p[1]})))});
$('r_preset').addEventListener('change',()=>{const v=$('r_preset').value;if(PRE[v])PL.forEach(p=>$('p'+p[1]).checked=PRE[v].includes(p[0]===0?0:p[1]))});
const customPerm=s=>permOf(PL.filter(p=>s['p'+p[1]]).map(p=>p[1]));

/* state */
const GROUPS=['roles','chan','srv'];
const getState=g=>{const s={};document.querySelectorAll('[data-g="'+g+'"]').forEach(e=>s[e.id]=e.type==='checkbox'?e.checked:e.value);return s};
const setState=(g,s)=>document.querySelectorAll('[data-g="'+g+'"]').forEach(e=>{if(s&&s[e.id]!==undefined){if(e.type==='checkbox')e.checked=!!s[e.id];else e.value=s[e.id]}});
const persist=()=>{try{GROUPS.forEach(g=>localStorage.setItem('sb_'+g,JSON.stringify(getState(g))))}catch(e){}};
const store=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function dl(name,obj){const a=h('a',{href:URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'})),download:name});a.click()}
function imp(type,cb){const i=h('input',{type:'file',accept:'.json'});
  i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();
    r.onload=()=>{try{const j=JSON.parse(r.result);if(j.type!==type)throw new Error('File is for "'+j.type+'", not "'+type+'"');cb(j.state);log('Imported '+f.name,'ok')}catch(e){log('Import failed: '+e.message,'err')}};r.readAsText(f)};i.click()}

/* created-items registry (for undo) */
let CR=store('sb_created',[]);
const track=(t,id,name)=>{if(id==='dry')return;CR.push({g:gid(),t,id,name});save('sb_created',CR)};
async function undo(){
  const mine=CR.filter(x=>x.g===gid());if(!mine.length)return log('Nothing tracked to undo for this server.','err');
  if(!confirm('Delete '+mine.length+' roles/channels this tool created on this server?'))return;
  for(const x of mine.slice().reverse()){
    const r=await api('DELETE',x.t==='role'?'/guilds/'+x.g+'/roles/'+x.id:'/channels/'+x.id);
    if(r.status<300||r.status===404){log('✓ deleted '+x.name,'ok');CR=CR.filter(y=>y!==x)}else log('✗ '+x.name+' — '+msg(r),'err')}
  save('sb_created',CR);loadHome()}

/* roles */
function buildRoles(){
  const s=getState('roles'),lines=s.r_text.split('\n').map(l=>l.trim()).filter(Boolean),n=lines.length;
  return lines.map((line,i)=>{
    const p=line.split('|').map(x=>x.trim()),name=p[0];
    const o={cols:[],hoist:s.r_hoist,ment:s.r_ment,perm:null,icon:s.r_icon.trim()};
    p.slice(1).join(' ').split(/\s+/).filter(Boolean).forEach(t=>{const l=t.toLowerCase();
      if(HEX.test(t))o.cols.push(t[0]==='#'?t:'#'+t);
      else if(l==='hoist')o.hoist=true;else if(l==='nohoist')o.hoist=false;
      else if(l==='mention')o.ment=true;else if(l==='nomention')o.ment=false;
      else if(l.startsWith('perm:'))o.perm=l.slice(5);
      else if(l.startsWith('icon:'))o.icon=t.slice(5)});
    let a,b=null;
    if(o.cols.length){a=o.cols[0];b=o.cols[1]||null}
    else if(s.r_mode==='rainbow')a=hsl(i/n*330);else if(s.r_mode==='rainbowgrad'){a=hsl(i/n*330);b=hsl((i+1)/n*330)}else if(s.r_mode==='random')a=hsl(hashStr(name)%360);else if(s.r_mode==='solid')a=s.r_c1;
    else if(s.r_mode==='spread'){a=lerp(s.r_c1,s.r_c2,n>1?i/n:0);b=lerp(s.r_c1,s.r_c2,n>1?(i+1)/n:1)}
    else{a=s.r_c1;b=s.r_c2}
    let perm=PRE[o.perm]?permOf(PRE[o.perm]):(s.r_preset!=='custom'&&PRE[s.r_preset]?permOf(PRE[s.r_preset]):customPerm(s));
    return{name:(s.r_prefix+stylize(name,s.r_font)+s.r_suffix).slice(0,100),a,b,hoist:o.hoist,ment:o.ment,perm,icon:o.icon}})}
function renderRoles(){const el=$('r_prev');el.innerHTML='';
  buildRoles().forEach(r=>{const d=h('div',{className:'role',textContent:(r.icon?r.icon+' ':'')+r.name+(r.hoist?'':'  (not hoisted)')});
    if(r.b){d.style.background='linear-gradient(90deg,'+r.a+','+r.b+')';d.style.webkitBackgroundClip='text';d.style.backgroundClip='text';d.style.color='transparent'}else d.style.color=r.a;
    el.append(d)})}
async function createRoles(){
  let list=buildRoles();if(!list.length)return log('Paste at least one role.','err');if(!gid())return log('Pick a server.','err');
  if(getState('roles').r_top)list.reverse();
  $('r_go').disabled=true;log('Creating '+list.length+' roles…');let ok=0;
  try{for(const r of list){
    const p={name:r.name,hoist:r.hoist,mentionable:r.ment,permissions:r.perm};
    if(!solidOnly&&r.b)p.colors={primary_color:h2int(r.a),secondary_color:h2int(r.b)};else p.color=h2int(r.a);
    if(r.icon)p.unicode_emoji=r.icon;
    let res=await api('POST','/guilds/'+gid()+'/roles',p);
    if(res.status===400&&p.colors){solidOnly=true;log('Gradients refused (needs Boost L3) — using solid color.','err');delete p.colors;p.color=h2int(r.a);res=await api('POST','/guilds/'+gid()+'/roles',p)}
    if(res.status===400&&p.unicode_emoji){log('Role icons refused (needs Boost L2) — skipping icons.','err');delete p.unicode_emoji;res=await api('POST','/guilds/'+gid()+'/roles',p)}
    if(res.status<300){ok++;track('role',res.data.id,r.name);log('✓ '+r.name,'ok')}else log('✗ '+r.name+' — '+msg(res),'err')}
  }catch(e){log('✗ '+e.message,'err')}
  log('Done: '+ok+'/'+list.length+' roles.','ok');$('r_go').disabled=false;loadHome()}
async function pullRoles(){
  if(!gid())return log('Pick a server.','err');
  const res=await api('GET','/guilds/'+gid()+'/roles');if(res.status!==200)return log(msg(res),'err');
  const hex=n=>'#'+n.toString(16).padStart(6,'0');
  $('r_text').value=res.data.filter(r=>r.name!=='@everyone'&&!r.managed).sort((a,b)=>b.position-a.position).map(r=>{
    const c=r.colors||{},a=c.primary_color||r.color,b=c.secondary_color;
    return r.name+(a?' | '+hex(a)+(b?' | '+hex(b):''):'')+(r.hoist?'':' nohoist')+(r.mentionable?' mention':'')}).join('\n');
  ['r_prefix','r_suffix'].forEach(i=>$(i).value='');$('r_font').value='Normal';renderRoles();persist();log('Loaded roles from server.','ok')}

/* channels */
const TYPES={text:0,voice:2,announce:5,news:5,stage:13,forum:15},TL={0:'text',2:'voice',5:'announce',13:'stage',15:'forum'};
const TAGS=/\[(nsfw|private|staff|readonly)\]/ig;
function tagInfo(str){const t={};(str.match(TAGS)||[]).forEach(x=>t[x.slice(1,-1).toLowerCase()]=1);return{nsfw:!!t.nsfw,mode:(t.private||t.staff)?'staff':t.readonly?'readonly':null}}
function parseChan(text){
  let cur={name:null,mode:null,ch:[]};const cats=[cur];
  text.split('\n').forEach(raw=>{const line=raw.trim();if(!line)return;
    if(line[0]==='#'){const nm=line.replace(/^#+\s*/,'');cur={name:nm.replace(TAGS,'').trim(),mode:tagInfo(nm).mode,ch:[]};cats.push(cur);return}
    const m=line.match(/^(text|voice|announce|news|stage|forum)\s*:\s*(.*)$/i),type=m?TYPES[m[1].toLowerCase()]:0,rest=m?m[2]:line;
    const parts=rest.split('|'),ti=tagInfo(rest),name=parts[0].replace(TAGS,'').trim(),extra=parts.slice(1).join('|').replace(TAGS,'').trim();
    if(name)cur.ch.push({name,type,extra,nsfw:ti.nsfw,mode:ti.mode})});
  return cats.filter(c=>c.name||c.ch.length)}
const MARKS={none:{},sym:{0:'#',2:'♪',5:'◈',13:'✦',15:'❖'},geo:{0:'◇',2:'◆',5:'▲',13:'●',15:'■'},arrow:{0:'›',2:'»',5:'⟫',13:'⟩⟩',15:'↳'},dots:{0:'•',2:'◦',5:'∙',13:'⁘',15:'⁙'},stars:{0:'✧',2:'✦',5:'✶',13:'✺',15:'❖'},soft:{0:'♡',2:'♢',5:'☆',13:'✿',15:'❖'},tech:{0:'⌗',2:'⌁',5:'⎔',13:'◬',15:'▤'},small:{0:'ᴛ',2:'ᴠ',5:'ᴀ',13:'ꜱ',15:'ꜰ'},waves:{0:'~',2:'≈',5:'≋',13:'∿',15:'≀'}};
const fmtCat=(n,s)=>{const pat=s.c_catstyle==='custom'?(s.c_catcustom.trim()||'{n}'):s.c_catstyle,p=pat.includes('{n}')?pat:pat+' {n}';
  return p.split('{n}').join(stylize(s.c_upper?n.toUpperCase():n,s.c_catfont)).slice(0,100)};
function fmtChan(c,s){
  const word=s.c_space||'-',
    base=stylize((c.type===0||c.type===5)?c.name.toLowerCase().replace(/\s+/g,word):c.name,s.c_font),
    sep=s.c_sep==='none'?'':(s.c_sep==='custom'?s.c_sepcustom.trim():s.c_sep),
    mark=(MARKS[s.c_mark]||{})[c.type]||'';
  let pat=s.c_chstyle==='custom'?(s.c_chcustom.trim()||'{s}{n}'):(s.c_chstyle||'{s}{n}');
  if(!pat.includes('{n}'))pat+='{n}';
  if(mark&&!pat.includes('{m}'))pat='{m}'+pat;
  return pat.split('{m}').join(mark).split('{s}').join(sep).split('{n}').join(base).slice(0,100)}
const LOCK={staff:'staff only',readonly:'read-only'};
function renderChan(){const s=getState('chan'),el=$('c_prev');el.innerHTML='';
  const pill=(t,c)=>h('span',{className:'pill '+c,textContent:t});
  parseChan(s.c_text).forEach(c=>{
    if(c.name){const d=h('div',{className:'cat',textContent:fmtCat(c.name,s)});if(LOCK[c.mode])d.append(pill(LOCK[c.mode],c.mode));el.append(d)}
    c.ch.forEach(x=>{const m=x.mode||(c.mode?null:(s.c_def!=='public'?s.c_def:null));
      const d=h('div',{className:'ch'},h('span',{className:'tl',textContent:TL[x.type]||'text'}),fmtChan(x,s));
      if(LOCK[m])d.append(pill(LOCK[m],m));if(x.nsfw)d.append(pill('nsfw','nsfw'));el.append(d)})})}
function ow(mode,type,ids){
  if(!mode||mode==='public')return[];
  const V=bit(10),S=bit(11)|bit(35)|bit(36)|bit(38),Sp=bit(21),o=[];
  if(mode==='staff'){o.push({id:gid(),type:0,allow:'0',deny:V.toString()});ids.forEach(id=>o.push({id,type:0,allow:V.toString(),deny:'0'}))}
  else{const d=((type===2||type===13)?Sp:S).toString();o.push({id:gid(),type:0,allow:'0',deny:d});ids.forEach(id=>o.push({id,type:0,allow:d,deny:'0'}))}
  return o}
async function roleIds(){
  const want=getState('chan').c_roles.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean),ids=[];
  if(!want.length)return ids;const res=await api('GET','/guilds/'+gid()+'/roles');
  if(res.status===200)want.forEach(w=>{const r=res.data.find(x=>x.name.toLowerCase()===w)||res.data.find(x=>x.name.toLowerCase().includes(w));if(r)ids.push(r.id);else log('Staff role "'+w+'" not found.','err')});
  return ids}
async function createChan(){
  const s=getState('chan'),cats=parseChan(s.c_text);
  if(!cats.length)return log('Add a layout first.','err');if(!gid())return log('Pick a server.','err');
  $('c_go').disabled=true;log('Preparing…');let ok=0,fail=0;
  try{const ids=await roleIds(),tags=s.c_tags.split(',').map(x=>x.trim()).filter(Boolean),sl=parseInt(s.c_slow)||0,arch=parseInt(s.c_arch)||0;
    for(const c of cats){let pid=null;
      if(c.name){const label=fmtCat(c.name,s),p={name:label,type:4};
        if(c.mode)p.permission_overwrites=ow(c.mode,4,ids);
        const r=await api('POST','/guilds/'+gid()+'/channels',p);
        if(r.status<300){pid=r.data.id;ok++;track('ch',pid,label);log('✓ category '+label,'ok')}else{fail++;log('✗ '+label+' — '+msg(r),'err')}}
      for(const x of c.ch){const label=fmtChan(x,s),p={name:label,type:x.type};if(pid)p.parent_id=pid;
        if([0,5,15].includes(x.type)){if(x.extra)p.topic=x.extra.slice(0,1024);if(x.nsfw)p.nsfw=true}
        if((x.type===0||x.type===15)&&sl>0)p.rate_limit_per_user=sl;
        if([0,5,15].includes(x.type)&&arch)p.default_auto_archive_duration=arch;
        if(x.type===15){if(tags.length)p.available_tags=tags.map(n=>({name:n.slice(0,20)}));if(s.c_react.trim())p.default_reaction_emoji={emoji_name:s.c_react.trim()}}
        if(x.type===2||x.type===13){const ul=parseInt(x.extra)||parseInt(s.c_ulimit)||0;if(ul>0)p.user_limit=Math.min(ul,99)}
        const mode=x.mode||(c.mode?null:(s.c_def!=='public'?s.c_def:null));
        if(mode)p.permission_overwrites=ow(mode,x.type,ids);
        const r=await api('POST','/guilds/'+gid()+'/channels',p);
        if(r.status<300){ok++;track('ch',r.data.id,label);log('✓ '+label,'ok')}else{fail++;log('✗ '+label+' — '+msg(r),'err')}}}
  }catch(e){log('✗ '+e.message,'err')}
  log('Done: '+ok+' created, '+fail+' failed.',fail?'err':'ok');$('c_go').disabled=false;loadHome()}

/* manage existing */
let ROLES=[],CH=[];
async function bulk(box,pathFn,reload){
  const ids=[...box.querySelectorAll('.sel:checked')].map(c=>c.dataset.id);if(!ids.length)return log('Tick something first.','err');
  if(!confirm('Delete '+ids.length+' item(s)? This cannot be undone.'))return;
  for(const id of ids)note(await api('DELETE',pathFn(id)),'deleted '+id);reload()}
async function loadRoles(){
  if(!gid())return;const r=await api('GET','/guilds/'+gid()+'/roles');if(r.status!==200)return log(msg(r),'err');
  ROLES=r.data.filter(x=>x.name!=='@everyone').sort((a,b)=>b.position-a.position);
  const box=$('m_roles');box.innerHTML='';
  ROLES.forEach(r=>{
    const dot=h('input',{type:'color',className:'cdot',value:r.color?'#'+r.color.toString(16).padStart(6,'0'):'#99aab5',disabled:r.managed,title:'Role color'});
    dot.onchange=async()=>{const sec=r.colors&&r.colors.secondary_color,body=sec?{colors:{primary_color:h2int(dot.value),secondary_color:sec}}:{color:h2int(dot.value)};note(await api('PATCH','/guilds/'+gid()+'/roles/'+r.id,body),r.name+' color updated')};
    const chk=h('input',{type:'checkbox',className:'sel',disabled:r.managed});chk.dataset.id=r.id;
    const name=h('input',{type:'text',value:r.name,disabled:r.managed});
    name.onchange=async()=>note(await api('PATCH','/guilds/'+gid()+'/roles/'+r.id,{name:name.value}),'renamed → '+name.value);
    const pp=h('select',{disabled:r.managed});['perms…','none','guest','member','helper','support','mod','manager','vip','admin','muted'].forEach(k=>pp.append(h('option',{value:k,textContent:k})));
    pp.onchange=async()=>{if(!PRE[pp.value])return;note(await api('PATCH','/guilds/'+gid()+'/roles/'+r.id,{permissions:permOf(PRE[pp.value])}),r.name+' → '+pp.value+' permissions');pp.selectedIndex=0};
    const del=h('button',{innerHTML:ico('trash'),title:'Delete',disabled:r.managed,onclick:async()=>{if(!confirm('Delete role '+r.name+'?'))return;note(await api('DELETE','/guilds/'+gid()+'/roles/'+r.id),'deleted '+r.name);loadRoles()}});
    box.append(h('div',{className:'mrow'},chk,dot,name,pp,del))})}
async function loadChans(){
  if(!gid())return;const r=await api('GET','/guilds/'+gid()+'/channels');if(r.status!==200)return log(msg(r),'err');
  CH=r.data;const box=$('m_chans');box.innerHTML='';
  const byPos=(a,b)=>a.position-b.position,cats=CH.filter(c=>c.type===4).sort(byPos);
  const order=CH.filter(c=>!c.parent_id&&c.type!==4).sort(byPos);
  cats.forEach(c=>{order.push(c);CH.filter(x=>x.parent_id===c.id).sort(byPos).forEach(x=>order.push(x))});
  order.forEach(c=>{
    const chk=h('input',{type:'checkbox',className:'sel'});chk.dataset.id=c.id;
    const name=h('input',{type:'text',value:c.name});
    name.onchange=async()=>note(await api('PATCH','/channels/'+c.id,{name:name.value}),'renamed → '+name.value);
    const acc=h('select',{});['access…','public','readonly','staff'].forEach(k=>acc.append(h('option',{value:k,textContent:k})));
    acc.onchange=async()=>{if(acc.selectedIndex===0)return;const ids=acc.value==='public'?[]:await roleIds();
      note(await api('PATCH','/channels/'+c.id,{permission_overwrites:ow(acc.value,c.type,ids)}),c.name+' → '+acc.value);acc.selectedIndex=0};
    const mv=d=>async()=>{
      const sib=CH.filter(x=>(x.parent_id||null)===(c.parent_id||null)&&(x.type===4)===(c.type===4)).sort(byPos),i=sib.findIndex(x=>x.id===c.id),j=i+d;
      if(j<0||j>=sib.length)return;[sib[i],sib[j]]=[sib[j],sib[i]];
      note(await api('PATCH','/guilds/'+gid()+'/channels',sib.map((x,k)=>({id:x.id,position:k}))),'moved '+c.name);loadChans()};
    const del=h('button',{innerHTML:ico('trash'),title:'Delete',onclick:async()=>{if(!confirm('Delete '+c.name+'?'))return;note(await api('DELETE','/channels/'+c.id),'deleted '+c.name);loadChans()}});
    const row=h('div',{className:'mrow'+(c.parent_id?' ind':'')},chk,h('span',{className:'tl',textContent:c.type===4?'category':(TL[c.type]||'text')}),name,h('button',{textContent:'▲',onclick:mv(-1)}),h('button',{textContent:'▼',onclick:mv(1)}),acc,del);
    box.append(row)});
  ['s_afk','s_sys'].forEach(id=>{const sl=$(id);sl.innerHTML='';sl.append(h('option',{value:'',textContent:'None'}));CH.filter(c=>id==='s_afk'?c.type===2:[0,5].includes(c.type)).sort(byPos).forEach(c=>sl.append(h('option',{value:c.id,textContent:(c.type===2?'':'# ')+c.name})))});
  $('s_chan').innerHTML='';CH.filter(c=>[0,5].includes(c.type)).sort(byPos).forEach(c=>$('s_chan').append(h('option',{value:c.id,textContent:'# '+c.name})))}

/* server */
let SRV_LOADED=false;
async function loadSrv(){
  if(!gid())return;const r=await api('GET','/guilds/'+gid());if(r.status!==200)return log(msg(r),'err');
  const d=r.data;$('s_name').value=d.name;$('s_ver').value=d.verification_level;$('s_not').value=d.default_message_notifications;$('s_flt').value=d.explicit_content_filter;
  await loadChans();
  $('s_afkt').value=String(d.afk_timeout||300);$('s_afk').value=d.afk_channel_id||'';$('s_sys').value=d.system_channel_id||'';SRV_LOADED=true;log('Loaded server settings.','ok')}
async function saveSrv(){
  const b={name:$('s_name').value,verification_level:+$('s_ver').value,default_message_notifications:+$('s_not').value,explicit_content_filter:+$('s_flt').value};
  if(SRV_LOADED){b.afk_timeout=+$('s_afkt').value;b.afk_channel_id=$('s_afk').value||null;b.system_channel_id=$('s_sys').value||null}
  note(await api('PATCH','/guilds/'+gid(),b),'server settings saved')}
async function sendWelcome(){
  if(!$('s_chan').value)return log('Load channels and pick one first.','err');
  const t=$('s_msg').value.replace(/\{server\}/g,gname()).slice(0,2000);
  const body=$('s_embed').checked?{embeds:[{title:$('s_etitle').value.replace(/\{server\}/g,gname()).slice(0,256),description:t,color:h2int($('s_ecolor').value)}]}:{content:t};
  note(await api('POST','/channels/'+$('s_chan').value+'/messages',body),'message sent')}

/* presets + theme */
function drawPresets(){const p=store('sb_presets',{});$('ps').innerHTML='';Object.keys(p).forEach(k=>$('ps').append(h('option',{value:k,textContent:k})))}
$('pSave').onclick=()=>{const n=$('pn').value.trim();if(!n)return log('Type a preset name first.','err');const p=store('sb_presets',{});p[n]={roles:getState('roles'),chan:getState('chan'),srv:getState('srv')};save('sb_presets',p);drawPresets();$('ps').value=n;log('Saved preset "'+n+'".','ok')};
$('pLoad').onclick=()=>{const p=store('sb_presets',{})[$('ps').value];if(!p)return;GROUPS.forEach(g=>setState(g,p[g]));renderRoles();renderChan();persist();log('Loaded preset "'+$('ps').value+'".','ok')};
$('pDel').onclick=()=>{const p=store('sb_presets',{});delete p[$('ps').value];save('sb_presets',p);drawPresets()};
$('theme').onchange=()=>{document.documentElement.dataset.theme=$('theme').value;try{localStorage.setItem('sb_theme',$('theme').value)}catch(e){}};

/* login / guilds */
function logout(){sessionStorage.removeItem('sb_pw');pw='';$('login').style.display='flex'}
async function loadGuilds(){
  const res=await api('GET','/users/@me/guilds');if(res.status!==200)throw new Error(msg(res));
  $('login').style.display='none';$('guild').innerHTML='';
  res.data.forEach(g=>$('guild').append(h('option',{value:g.id,textContent:g.name})));
  if(!res.data.length)log('The bot is not in any server yet. Invite it first.','err');checkFeat();loadHome()}
async function checkFeat(){
  if(!gid())return;try{const r=await api('GET','/guilds/'+gid()),f=(r.data&&r.data.features)||[];solidOnly=!f.includes('ENHANCED_ROLE_COLORS');
    $('feat').textContent=solidOnly?'Gradients: need Boost L3 (solid fallback)':'Gradients: supported ✓'}catch(e){}}
function doLogin(){pw=$('pw').value;sessionStorage.setItem('sb_pw',pw);$('loginErr').textContent='';loadGuilds().catch(e=>$('loginErr').textContent=e.message)}

/* custom dropdowns */
(function(){
  const CHEV='<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',TICK='<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
  let cur=null;
  const isPh=o=>!!o&&/…$/.test(o.textContent);
  function closeMenu(){if(!cur)return;cur.menu.remove();if(cur.bd)cur.bd.remove();document.body.classList.remove('dd-lock');cur.wrap.classList.remove('open');cur.btn.setAttribute('aria-expanded','false');document.removeEventListener('keydown',cur.key,true);document.removeEventListener('mousedown',cur.out,true);document.removeEventListener('scroll',cur.scr,true);window.removeEventListener('resize',cur.rs);cur=null}
  function enhance(sel){
    if(sel._dd||sel.multiple)return;
    const wrap=h('div',{className:'dd'}),btn=h('button',{type:'button',className:'dd-btn'}),lbl=h('span',{className:'lbl'});
    btn.setAttribute('aria-haspopup','listbox');btn.setAttribute('aria-expanded','false');
    btn.append(lbl);btn.insertAdjacentHTML('beforeend',CHEV);
    if(sel.style.minWidth)wrap.style.minWidth=sel.style.minWidth;
    sel.parentNode.insertBefore(wrap,sel);wrap.append(btn,sel);
    const dd={wrap,btn,sel,refresh(){
      const o=sel.options[sel.selectedIndex];lbl.textContent=o?o.textContent:'Nothing to pick yet';
      btn.classList.toggle('ph',!o||isPh(o));wrap.classList.toggle('dis',sel.disabled);btn.disabled=sel.disabled}};
    sel._dd=dd;dd.refresh();
    function open(){
      if(cur&&cur.sel===sel)return closeMenu();closeMenu();
      const opts=[...sel.options];if(!opts.length)return;
      const menu=h('div',{className:'dd-menu',role:'listbox'});let search=null,act=sel.selectedIndex;
      if(opts.length>8){search=h('input',{type:'text',className:'dd-search',placeholder:'Search…'});menu.append(search)}
      const items=opts.map((o,i)=>{
        const it=h('div',{className:'dd-item'+(i===sel.selectedIndex?' sel':'')+(isPh(o)?' muted':''),role:'option'});
        if(o.dataset.dot){const d=h('span',{className:'dd-dot'});d.style.background=o.dataset.dot;it.append(d)}
        it.append(h('span',{className:'t',textContent:o.textContent}));
        if(i===sel.selectedIndex)it.insertAdjacentHTML('beforeend',TICK);
        it.onmousedown=e=>e.preventDefault();
        it.onmouseenter=()=>{act=i;mark()};
        it.onclick=()=>choose(i);menu.append(it);return it});
      const empty=h('div',{className:'dd-empty',textContent:'No matches'});empty.style.display='none';menu.append(empty);
      const vis=()=>items.map((_,i)=>i).filter(i=>items[i].style.display!=='none');
      function mark(){items.forEach((it,i)=>it.classList.toggle('act',i===act));if(items[act])items[act].scrollIntoView({block:'nearest'})}
      function choose(i){closeMenu();btn.focus();if(i===sel.selectedIndex)return;sel.selectedIndex=i;sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}
      if(search)search.oninput=()=>{const q=search.value.toLowerCase();items.forEach((it,i)=>it.style.display=opts[i].textContent.toLowerCase().includes(q)?'':'none');
        const v=vis();empty.style.display=v.length?'none':'block';if(v.length&&!v.includes(act))act=v[0];mark()};
      const key=e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();btn.focus();return}
        if(e.key==='Tab'){closeMenu();return}
        const v=vis();
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!v.length)return;const p=v.indexOf(act),n=e.key==='ArrowDown'?Math.min(v.length-1,p+1):Math.max(0,p<0?0:p-1);act=v[n];mark()}
        else if(e.key==='Enter'){e.preventDefault();if(v.includes(act))choose(act)}};
      const out=e=>{if(!menu.contains(e.target)&&!btn.contains(e.target))closeMenu()};
      const sheet=matchMedia('(pointer:coarse), (max-width:800px)').matches;
      const scr=e=>{if(!sheet&&!menu.contains(e.target))closeMenu()};
      const rs=()=>{if(!sheet)closeMenu()};
      let bd=null;document.body.append(menu);
      if(sheet){bd=h('div',{className:'dd-bd'});bd.onclick=closeMenu;document.body.insertBefore(bd,menu);menu.classList.add('sheet');document.body.classList.add('dd-lock')}
      else{const r=btn.getBoundingClientRect(),below=innerHeight-r.bottom-14,above=r.top-14,up=below<220&&above>below;
        menu.style.maxHeight=Math.min(320,up?above:below)+'px';menu.style.minWidth=r.width+'px';
        if(up)menu.style.bottom=(innerHeight-r.top+6)+'px';else menu.style.top=(r.bottom+6)+'px';
        menu.style.left=Math.max(8,Math.min(r.left,innerWidth-menu.offsetWidth-8))+'px'}
      wrap.classList.add('open');btn.setAttribute('aria-expanded','true');
      cur={sel,wrap,btn,menu,key,out,scr,rs,bd};
      document.addEventListener('keydown',key,true);document.addEventListener('mousedown',out,true);document.addEventListener('scroll',scr,true);window.addEventListener('resize',rs);
      mark();if(search&&!sheet)search.focus()}
    btn.onclick=open;
    btn.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!(cur&&cur.sel===sel))open()}});
  }
  ['value','selectedIndex'].forEach(k=>{const d=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,k);
    Object.defineProperty(HTMLSelectElement.prototype,k,{configurable:true,enumerable:d.enumerable,get(){return d.get.call(this)},set(v){d.set.call(this,v);if(this._dd)this._dd.refresh()}})});
  new MutationObserver(ms=>ms.forEach(m=>{
    if(m.type==='childList'){m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.tagName==='SELECT')enhance(n);else if(n.querySelectorAll)n.querySelectorAll('select').forEach(enhance)});if(m.target._dd)m.target._dd.refresh()}
    else if(m.target._dd)m.target._dd.refresh()
  })).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
  document.querySelectorAll('select').forEach(enhance);
})();
document.querySelectorAll('[data-ico]').forEach(b=>b.insertAdjacentHTML('afterbegin',ico(b.dataset.ico)));
$('logClear').onclick=()=>{$('log').innerHTML=''};

/* wire up */
$('c_text').value='# Welcome\nannounce: announcements [readonly]\ntext: rules | Read before chatting [readonly]\ntext: introductions\n\n# Community\ntext: general | Say hi!\ntext: media\nforum: help-desk\n\n# Voice\nvoice: Lounge\nvoice: Gaming | 5\nvoice: Staff Room [staff]';
try{GROUPS.forEach(g=>{const s=localStorage.getItem('sb_'+g);if(s)setState(g,JSON.parse(s))});const t=localStorage.getItem('sb_theme');if(t){$('theme').value=t;document.documentElement.dataset.theme=t}}catch(e){}
document.querySelectorAll('[data-g]').forEach(e=>['input','change'].forEach(ev=>e.addEventListener(ev,()=>{renderRoles();renderChan();persist()})));
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab,.pane').forEach(x=>x.classList.remove('on'));t.classList.add('on');$('p-'+t.dataset.t).classList.add('on')});
$('loginBtn').onclick=doLogin;$('pw').onkeydown=e=>{if(e.key==='Enter')doLogin()};
$('logout').onclick=logout;$('guild').onchange=()=>{SRV_LOADED=false;checkFeat();loadHome()};
$('r_go').onclick=createRoles;$('r_pull').onclick=pullRoles;$('r_undo').onclick=undo;$('c_undo').onclick=undo;
$('r_exp').onclick=()=>dl('roles.json',{type:'roles',version:2,state:getState('roles')});
$('r_imp').onclick=()=>imp('roles',s=>{setState('roles',s);renderRoles();persist()});
$('c_go').onclick=createChan;
$('c_exp').onclick=()=>dl('channels.json',{type:'channels',version:2,state:getState('chan')});
$('c_imp').onclick=()=>imp('channels',s=>{setState('chan',s);renderChan();persist()});
const selAll=box=>{const bs=[...box.querySelectorAll('.sel:not(:disabled)')].filter(b=>b.closest('.mrow').style.display!=='none'),on=bs.some(b=>!b.checked);bs.forEach(b=>b.checked=on)};
$('m_ra').onclick=()=>selAll($('m_roles'));$('m_ca').onclick=()=>selAll($('m_chans'));
$('m_rl').onclick=loadRoles;$('m_cl').onclick=loadChans;
$('m_rd').onclick=()=>bulk($('m_roles'),id=>'/guilds/'+gid()+'/roles/'+id,loadRoles);
$('m_cd').onclick=()=>bulk($('m_chans'),id=>'/channels/'+id,loadChans);
$('s_load').onclick=loadSrv;$('s_save').onclick=saveSrv;$('s_lc').onclick=loadChans;$('s_send').onclick=sendWelcome;

const fire=el=>el.dispatchEvent(new Event('input',{bubbles:true}));
const RT={'Staff ladder':'Owner | perm:admin icon:👑\nAdmin | perm:admin\nModerator | perm:mod\nHelper | perm:mod\nMember | perm:member nohoist',
'Gaming':'Founder | perm:admin\nCaptain | perm:mod\nPro Player | perm:member\nCasual | perm:member nohoist\nStreamer | #9146ff | #ff5c9d',
'Colors':'Red | #ff4d4d\nOrange | #ff9f43\nYellow | #feca57\nGreen | #2fd37a\nBlue | #2f8bff\nPurple | #7c5cff\nPink | #ff5c9d',
'Levels':'Level 50 | perm:member\nLevel 25 | perm:member\nLevel 10 | perm:member\nLevel 1 | perm:member nohoist',
'Utility':'Muted | perm:muted nohoist\nVerified | perm:member nohoist\nBooster | #ff73fa nohoist',
'Creator':'Owner | perm:admin\nManager | perm:mod\nContent Team | perm:member\nSubscriber | #ff5c9d perm:member\nMember | perm:member nohoist',
'Esports':'Owner | perm:admin\nCoach | perm:mod\nCaptain | perm:mod\nPlayer | #2f8bff perm:member\nSub | perm:member\nFan | perm:member nohoist',
'Ranks':'Radiant | #ff4d6d\nDiamond | #4cc9f0\nPlatinum | #5eead4\nGold | #fbbf24\nSilver | #cbd5e1\nBronze | #c2410c',
'Pronouns':'He/Him | #4fa3ff nohoist perm:none\nShe/Her | #ff6fae nohoist perm:none\nThey/Them | #b27cff nohoist perm:none\nAsk Me | #aaaaaa nohoist perm:none',
'Pastel':'Pastel Pink | #ffb3c8\nPastel Peach | #ffd6a5\nPastel Yellow | #fdffb6\nPastel Mint | #caffbf\nPastel Sky | #9bf6ff\nPastel Blue | #a0c4ff\nPastel Lilac | #bdb2ff',
'Pings':'Announcements | #ffcc4d nohoist perm:none\nEvents | #ff7eb6 nohoist perm:none\nGiveaways | #2fd37a nohoist perm:none\nStream Live | #9146ff nohoist perm:none\nNews | #4fa3ff nohoist perm:none',
'Dividers':'──── STAFF ──── | nohoist perm:none\nOwner | perm:admin\nAdmin | perm:admin\nModerator | perm:mod\n──── MEMBERS ──── | nohoist perm:none\nVIP | perm:vip\nMember | perm:member\n──── PINGS ──── | nohoist perm:none\nAnnouncements | nohoist perm:none',
'Platforms':'PC | #4fa3ff nohoist perm:none\nPlayStation | #2f6bff nohoist perm:none\nXbox | #2fd37a nohoist perm:none\nSwitch | #ff4d4d nohoist perm:none\nMobile | #ffb347 nohoist perm:none',
'Regions':'North America | #4fa3ff nohoist perm:none\nSouth America | #2fd37a nohoist perm:none\nEurope | #b27cff nohoist perm:none\nAfrica | #ffb347 nohoist perm:none\nAsia | #ff6fae nohoist perm:none\nOceania | #4cc9f0 nohoist perm:none',
'Hobbies':'Artist | #ff7eb6 nohoist perm:none\nGamer | #7c5cff nohoist perm:none\nMusician | #ffb347 nohoist perm:none\nWriter | #4fa3ff nohoist perm:none\nCoder | #2fd37a nohoist perm:none\nReader | #c0a080 nohoist perm:none',
'Team':'Owner | perm:admin\nCommunity Manager | perm:manager\nModerator | perm:mod\nTrial Mod | perm:helper\nEvent Host | perm:support\nDeveloper | perm:support\nDesigner | perm:support\nPartner | perm:vip\nBooster | #ff73fa nohoist'};
const CT={'Gaming':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: roles\n\n# Chat\ntext: general\ntext: clips\ntext: looking for group\nforum: strategy\n\n# Voice\nvoice: Lobby\nvoice: Squad 1 | 4\nvoice: Squad 2 | 4\nvoice: AFK\n\n# Staff [staff]\ntext: staff chat\nvoice: Staff Room',
'Community':'# Welcome\nannounce: announcements [readonly]\ntext: rules | Read before chatting [readonly]\ntext: introductions\n\n# Community\ntext: general | Say hi!\ntext: media\ntext: memes\nforum: suggestions\n\n# Voice\nvoice: Lounge\nvoice: Music | 10\nstage: Events',
'Support':'# Start Here\nannounce: updates [readonly]\ntext: faq [readonly]\n\n# Help\nforum: tickets\ntext: general help\n\n# Staff [staff]\ntext: staff chat\ntext: logs [readonly]',
'Study':'# Info\ntext: rules [readonly]\nannounce: announcements [readonly]\n\n# Study\ntext: general\nforum: homework help\ntext: resources\n\n# Focus Rooms\nvoice: Silent Study | 10\nvoice: Group Study | 8\nstage: Study Talks',
'Creator':'# Welcome\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: introductions\n\n# Content\nannounce: new uploads [readonly]\ntext: chat\ntext: clips and highlights\ntext: fan art\nforum: suggestions\n\n# Live\nstage: Stream Hangout\nvoice: Watch Party\nvoice: Chill',
'Esports':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: schedule [readonly]\n\n# Team\ntext: team chat\ntext: strategy\ntext: vod review\nforum: scrims\n\n# Voice\nvoice: Comms 1 | 5\nvoice: Comms 2 | 5\nvoice: Scrims | 10\n\n# Staff [staff]\ntext: staff chat\nvoice: Staff Room',
'Roleplay':'# Out of Character\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: lore and world [readonly]\ntext: ooc chat\ntext: character sheets\n\n# In Character\ntext: tavern\ntext: marketplace\ntext: wilderness\nforum: quests\n\n# Voice\nvoice: Campfire\nstage: Story Night',
'Business':'# Company\nannounce: announcements [readonly]\ntext: general\ntext: introductions\n\n# Teams\ntext: engineering\ntext: design\ntext: marketing\ntext: sales\n\n# Meetings\nvoice: Standup | 10\nvoice: Meeting Room 1 | 8\nstage: All Hands\n\n# Leadership [staff]\ntext: leads chat',
'Minecraft':'# Info\nannounce: server news [readonly]\ntext: rules [readonly]\ntext: server info [readonly]\n\n# Chat\ntext: general\ntext: builds\ntext: screenshots\ntext: trading\nforum: suggestions\n\n# Voice\nvoice: Lounge\nvoice: Build Team | 6',
'Anime':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: introductions\n\n# Anime\ntext: general\ntext: seasonal chat\ntext: recommendations\ntext: spoilers\ntext: fan art\nforum: watch club\n\n# Manga\ntext: manga talk\ntext: new chapters\n\n# Voice\nvoice: Lounge\nvoice: Watch Party\nstage: Movie Night',
'Music':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\n\n# Chat\ntext: general\ntext: now playing\ntext: recommendations\ntext: share your music\nforum: feedback\n\n# Voice\nvoice: Listening Room | 25\nvoice: Jam Session | 6\nstage: Live Sets',
'Art':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: commissions info [readonly]\n\n# Gallery\ntext: showcase\ntext: work in progress\ntext: references\nforum: critique\n\n# Chat\ntext: general\ntext: off topic\n\n# Voice\nvoice: Draw Together\nstage: Art Talks',
'Dev':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: resources [readonly]\n\n# Help\nforum: help\ntext: code review\ntext: showcase\n\n# Topics\ntext: web\ntext: backend\ntext: mobile\ntext: devops\ntext: ai\n\n# Voice\nvoice: Pair Programming | 4\nvoice: Co-working | 10\nstage: Tech Talks',
'Book Club':'# Info\nannounce: announcements [readonly]\ntext: rules [readonly]\ntext: reading list [readonly]\n\n# Club\ntext: general\ntext: current book\ntext: spoilers\ntext: recommendations\nforum: reviews\n\n# Voice\nvoice: Reading Room\nstage: Book Discussions'};
const GR=[['Sunset','#ff7e5f','#feb47b'],['Ocean','#00c6ff','#0072ff'],['Neon','#ff00cc','#3333ff'],['Aurora','#00ffa3','#7c5cff'],['Fire','#f12711','#f5af19'],['Mint','#11998e','#38ef7d'],['Candy','#ff5c9d','#7c5cff'],['Gold','#f7971e','#ffd200'],['Ice','#a8c0ff','#3f2b96'],['Lava','#ff512f','#dd2476'],['Vapor','#ff77e9','#6ee7ff'],['Forest','#134e5e','#71b280'],['Royal','#654ea3','#eaafc8'],['Slate','#bdc3c7','#2c3e50'],['Cotton','#ffd1ff','#a1c4fd'],['Toxic','#b6ff00','#00c853'],['Blood','#870000','#ff1744'],['Sky','#89f7fe','#66a6ff'],['Grape','#8e2de2','#4a00e0'],['Rosegold','#f4c4f3','#fc67fa'],['Mono','#ffffff','#6b7280']];
const chips=(box,o,ta)=>Object.keys(o).forEach(k=>box.append(h('button',{textContent:k,onclick:()=>{$(ta).value=o[k];fire($(ta))}})));
chips($('r_tpl'),RT,'r_text');chips($('c_tpl'),CT,'c_text');
GR.forEach(g=>{const b=h('button',{textContent:g[0],onclick:()=>{$('r_c1').value=g[1];$('r_c2').value=g[2];$('r_mode').value='all';fire($('r_c1'))}});b.style.cssText='background:linear-gradient(90deg,'+g[1]+','+g[2]+');color:#fff;border:0';$('r_sw').append(b)});
[['m_rf','m_roles'],['m_cf','m_chans']].forEach(a=>$(a[0]).oninput=()=>$(a[1]).querySelectorAll('.mrow').forEach(r=>{r.style.display=r.querySelector('input[type=text]').value.toLowerCase().includes($(a[0]).value.toLowerCase())?'':'none'}));
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>document.querySelector('.tab[data-t="'+b.dataset.go+'"]').click());
const PACKS={
'Clean':{c_catstyle:'{n}',c_chstyle:'{s}{n}',c_sep:'┃',c_mark:'none',c_font:'Normal',c_catfont:'Normal',c_upper:true,c_space:'-'},
'Aesthetic':{c_catstyle:'⋆｡°✩ {n} ✩°｡⋆',c_chstyle:'{s}{n}',c_sep:'・',c_mark:'none',c_font:'Normal',c_catfont:'Small Caps',c_upper:false,c_space:'-'},
'Gamer':{c_catstyle:'◤ {n} ◢',c_chstyle:'{s}{n}',c_sep:'»',c_mark:'geo',c_font:'Normal',c_catfont:'Bold',c_upper:true,c_space:'-'},
'Royal':{c_catstyle:'༺ {n} ༻',c_chstyle:'{s}{n}',c_sep:'✦',c_mark:'none',c_font:'Normal',c_catfont:'Script',c_upper:false,c_space:'-'},
'Minimal':{c_catstyle:'・{n}',c_chstyle:'{n}',c_sep:'┃',c_mark:'none',c_font:'Normal',c_catfont:'Normal',c_upper:false,c_space:'-'},
'Brackets':{c_catstyle:'【 {n} 】',c_chstyle:'〔{n}〕',c_sep:'┃',c_mark:'none',c_font:'Normal',c_catfont:'Normal',c_upper:true,c_space:'-'},
'Terminal':{c_catstyle:'[ {n} ]',c_chstyle:'{s}{n}',c_sep:'║',c_mark:'arrow',c_font:'Monospace',c_catfont:'Monospace',c_upper:true,c_space:'-'},
'Dreamy':{c_catstyle:'☾ {n} ☽',c_chstyle:'{s}{n}',c_sep:'⋆',c_mark:'none',c_font:'Normal',c_catfont:'Italic',c_upper:false,c_space:'・'},
'Bold Block':{c_catstyle:'▬▬ {n} ▬▬',c_chstyle:'{s}{n}',c_sep:'┃',c_mark:'none',c_font:'Normal',c_catfont:'Double-struck',c_upper:true,c_space:'-'},
'Gothic':{c_catstyle:'『 {n} 』',c_chstyle:'{s}{n}',c_sep:'│',c_mark:'none',c_font:'Normal',c_catfont:'Fraktur',c_upper:false,c_space:'-'},
'Kawaii':{c_catstyle:'✧･ﾟ: {n} :･ﾟ✧',c_chstyle:'{s}{n}',c_sep:'♡',c_mark:'none',c_font:'Normal',c_catfont:'Normal',c_upper:false,c_space:'-'},
'Cyber':{c_catstyle:'▰▰ {n} ▰▰',c_chstyle:'{s}{n}',c_sep:'⌁',c_mark:'tech',c_font:'Monospace',c_catfont:'Monospace',c_upper:true,c_space:'-'},
'Elegant':{c_catstyle:'⊰ {n} ⊱',c_chstyle:'{s}{n}',c_sep:'❖',c_mark:'none',c_font:'Normal',c_catfont:'Script Light',c_upper:false,c_space:'-'},
'Arcade':{c_catstyle:'░▒▓ {n} ▓▒░',c_chstyle:'{s}{n}',c_sep:'▸',c_mark:'geo',c_font:'Normal',c_catfont:'Squared',c_upper:true,c_space:'-'},
'Bubble':{c_catstyle:'◖ {n} ◗',c_chstyle:'{s}{n}',c_sep:'•',c_mark:'none',c_font:'Normal',c_catfont:'Circled Filled',c_upper:true,c_space:'-'},
'Retro':{c_catstyle:'╔═ {n} ═╗',c_chstyle:'{s}{n}',c_sep:'║',c_mark:'none',c_font:'Normal',c_catfont:'Monospace',c_upper:true,c_space:'_'},
'Sparkle':{c_catstyle:'✦ {n} ✦',c_chstyle:'{s}{n}',c_sep:'✧',c_mark:'stars',c_font:'Normal',c_catfont:'Italic Serif',c_upper:false,c_space:'-'},
'Zen':{c_catstyle:'・{n}',c_chstyle:'{s}{n}',c_sep:'・',c_mark:'none',c_font:'Normal',c_catfont:'Fullwidth',c_upper:false,c_space:'・'},
'Soft':{c_catstyle:'♡ {n} ♡',c_chstyle:'꒰{n}꒱',c_sep:'♡',c_mark:'soft',c_font:'Normal',c_catfont:'Small Caps',c_upper:false,c_space:'-'},
'Strike':{c_catstyle:'--- {n} ---',c_chstyle:'{s}{n}',c_sep:'╎',c_mark:'none',c_font:'Normal',c_catfont:'Bold Italic',c_upper:true,c_space:'-'}};
Object.keys(PACKS).forEach(k=>$('c_pk').append(h('button',{textContent:k,onclick:()=>{const p=PACKS[k];
  Object.keys(p).forEach(id=>{const e=$(id);if(e.type==='checkbox')e.checked=p[id];else e.value=p[id]});fire($('c_text'))}})));
[['None','',''],['','✦ ',' ✦'],['','【','】'],['','・',''],['','⟦ ',' ⟧'],['','— ',' —'],['','「','」'],['','❖ ',''],['','☾ ',' ☽'],['','⋆ ',' ⋆']].forEach(f=>
  $('r_fr').append(h('button',{textContent:f[0]||(f[1]+'Name'+f[2]),onclick:()=>{$('r_prefix').value=f[1];$('r_suffix').value=f[2];fire($('r_prefix'))}})));
[['','☆ ',' ☆'],['','♡ ',' ♡'],['','▸ ',''],['','◆ ',' ◆'],['','✿ ',''],['','⟪ ',' ⟫'],['','[',']'],['','( ',' )'],['','• ',''],['','⌈ ',' ⌋'],['','≪ ',' ≫'],['','╰ ',''],['','┃ ',''],['','⊰ ',' ⊱'],['','◖ ',' ◗'],['','✶ ',' ✶']].forEach(f=>
  $('r_fr').append(h('button',{textContent:f[1]+'Name'+f[2],onclick:()=>{$('r_prefix').value=f[1];$('r_suffix').value=f[2];fire($('r_prefix'))}})));
const ST={'Friendly':'Welcome to {server}! 🎉 Read the rules and say hi.',
'Short':'Welcome to {server}. Glad you are here!',
'Rules':'**Welcome to {server}**\n\n1. Be respectful to everyone\n2. No spam or self-promotion\n3. Keep chats on topic\n4. Follow the Discord Terms of Service\n5. Listen to the staff\n\nBreaking the rules can lead to a mute or ban.',
'Event':'**Event night at {server}!**\n\nJoin us in voice, bring a friend, and have fun. Details are in the announcements channel.'};
chips($('s_tpl'),ST,'s_msg');
async function loadHome(){
  if(!gid())return;
  try{const[g,r,c]=await Promise.all([api('GET','/guilds/'+gid()+'?with_counts=true'),api('GET','/guilds/'+gid()+'/roles'),api('GET','/guilds/'+gid()+'/channels')]),d=g.data;
    $('h_name').textContent=d.name;$('h_sub').textContent='Boost tier '+d.premium_tier+' · ID '+d.id;
    const ic=$('h_icon');ic.style.display=d.icon?'block':'none';$('h_av').style.display=d.icon?'none':'grid';$('h_av').textContent=(d.name||'?').trim().charAt(0).toUpperCase();if(d.icon)ic.src='https://cdn.discordapp.com/icons/'+d.id+'/'+d.icon+'.png?size=128';
    $('h_stats').innerHTML='';
    const mine=CR.filter(x=>x.g===gid()).length;
    [['members','Members',d.approximate_member_count],['online','Online',d.approximate_presence_count],['boost','Boosts',d.premium_subscription_count],['roles','Roles',Array.isArray(r.data)?r.data.length-1:null],['chan','Channels',Array.isArray(c.data)?c.data.length:null],['layers','Built with this tool',mine]]
    .forEach(x=>{const ib=h('div',{className:'ib'});ib.innerHTML=ico(x[0]);
      $('h_stats').append(h('div',{className:'stat'},ib,h('div',{},h('b',{textContent:x[2]==null?'—':x[2]}),h('span',{textContent:x[1]}))))})
    const hb=$('h_built');hb.innerHTML='';const recent=CR.filter(x=>x.g===gid()).slice(-12).reverse();
    if(!recent.length)hb.append(h('div',{className:'inf',textContent:'Nothing built with this tool on this server yet.'}));
    recent.forEach(x=>hb.append(h('div',{className:'ch'},h('span',{className:'tl',textContent:x.t==='role'?'role':'channel'}),x.name)))
  }catch(e){}}
drawPresets();renderRoles();renderChan();
if(pw)loadGuilds().catch(()=>logout());
</script></body></html>`;
