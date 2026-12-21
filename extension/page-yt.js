(() => {
  // src/page-yt.js
  (() => {
    let last = "";
    const note = (u) => {
      u = String(u?.url || u || "");
      if (u.includes("/api/timedtext") && /[?&]pot=/.test(u)) last = u;
    };
    const open = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function(m, u, ...r) {
      note(u);
      return open.call(this, m, u, ...r);
    };
    const f = window.fetch;
    window.fetch = function(u, ...r) {
      note(u);
      return f.call(this, u, ...r);
    };
    const player = () => document.querySelector("#movie_player");
    const info = () => {
      const r = player()?.getPlayerResponse?.(), d = r?.videoDetails;
      if (!d) return null;
      return { id: d.videoId, title: d.title, channel: d.author, tracks: (r.captions?.playerCaptionsTracklistRenderer?.captionTracks || []).map((t) => ({ lang: t.languageCode, auto: t.kind === "asr", url: t.baseUrl })) };
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function grab(url) {
      const get = async (u2) => {
        const t = await (await f.call(window, u2, { credentials: "include" })).text();
        return t ? JSON.parse(t) : null;
      };
      const u = new URL(url, location.origin);
      u.searchParams.set("fmt", "json3");
      let j = await get(u).catch(() => null);
      if (!j?.events) {
        const p = player(), vid = u.searchParams.get("v"), had = p.getOption?.("captions", "track");
        if (!last.includes(vid)) {
          p.loadModule?.("captions");
          p.setOption?.("captions", "track", { languageCode: u.searchParams.get("lang"), kind: u.searchParams.get("kind") || void 0 });
          for (let i = 0; i < 30 && !last.includes(vid); i++) await wait(200);
          if (had?.languageCode) p.setOption("captions", "track", had);
          else p.unloadModule?.("captions");
        }
        if (last.includes(vid)) {
          for (const k of ["pot", "potc", "c", "cver", "cplayer", "cbr", "cos"]) {
            const v = new URL(last, location.origin).searchParams.get(k);
            if (v) u.searchParams.set(k, v);
          }
          j = await get(u).catch(() => null);
        }
      }
      const ev = (j?.events || []).filter((e) => e.segs).map((e) => ({ t: e.tStartMs / 1e3, end: (e.tStartMs + (e.dDurationMs || 3e3)) / 1e3, text: e.segs.map((s) => s.utf8).join("").trim() })).filter((e) => e.text);
      ev.forEach((e, i) => {
        if (ev[i + 1] && ev[i + 1].t > e.t) e.end = Math.min(e.end, ev[i + 1].t);
      });
      return ev;
    }
    addEventListener("message", async (e) => {
      if (e.source !== window || e.data?.kotoba !== "ask") return;
      const { id, op, url } = e.data;
      let ok = null;
      try {
        ok = op === "info" ? info() : op === "grab" && new URL(url, location.origin).origin === location.origin ? await grab(url) : null;
      } catch {
      }
      postMessage({ kotoba: "answer", id, ok }, location.origin);
    });
  })();
})();
