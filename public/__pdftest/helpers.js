(() => {
  const blobs = new Map();
  const oc = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (b) => { const u = oc(b); blobs.set(u, b); return u; };
  window.__downloads = [];
  const ac = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) { const b = blobs.get(this.href); window.__downloads.push({ name: this.download, size: b && b.size, blob: b }); return; }
    return ac.call(this);
  };
  window.__logs = [];
  const ol = console.log;
  console.log = (...a) => { window.__logs.push(a.join(" ")); ol(...a); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__wait = wait;
  window.__root = () => [...document.querySelectorAll("#tools")].find((e) => e.getClientRects().length);
  const R = () => window.__root();
  window.__btn = (label) => [...R().querySelectorAll("button")].find((b) => b.textContent.trim() === label);
  window.__set = (input, value) => {
    const proto = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  window.__drop = async (urls, input) => {
    const dt = new DataTransfer();
    for (const u of urls) { const r = await fetch(u); const b = await r.blob(); dt.items.add(new File([b], u.split("/").pop(), { type: b.type })); }
    input = input || R().querySelector("input[type=file]");
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
  window.__run = async (label, timeout = 30000) => {
    const btn = window.__btn(label);
    if (!btn) return "NO BUTTON " + label;
    window.__downloads = [];
    btn.click();
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      await wait(300);
      const err = R().querySelector(".bg-red-50\\/95");
      if (err) return "ERROR: " + err.textContent;
      const res = [...R().querySelectorAll("button")].find((b) => /^Download/.test(b.textContent.trim()));
      if (res) {
        const txt = res.parentElement.parentElement.textContent;
        res.click();
        await wait(400);
        const d = window.__downloads[0];
        let head = "";
        if (d && d.blob) head = new TextDecoder().decode(new Uint8Array(await d.blob.slice(0, 5).arrayBuffer()));
        return "OK " + txt + " || " + (d ? d.name + " " + d.size + " " + head : "no download");
      }
    }
    return "TIMEOUT " + R().textContent.slice(-200);
  };
  window.__go = async (id) => {
    window.next.router.push("/pdf/" + id);
    for (let i = 0; i < 60; i++) { await wait(250); if (location.pathname === "/pdf/" + id && R() && R().querySelector("input[type=file]")) return true; }
    return false;
  };
  window.__until = async (fn) => { for (let i = 0; i < 40; i++) { const v = fn(); if (v) return v; await wait(250); } return null; };
})();
