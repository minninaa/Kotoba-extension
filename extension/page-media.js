(() => {
  // src/page-media.js
  (() => {
    let el = null;
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(...a) {
      el = this;
      return play.apply(this, a);
    };
    addEventListener("message", (e) => {
      if (e.source !== window || e.data?.kotoba !== "media") return;
      const { act, t } = e.data;
      if (!el || el.ended) el = [...document.querySelectorAll("audio,video")].find((x) => !x.paused) || el;
      if (el && act === "pause") el.pause();
      if (el && act === "play") play.call(el).catch(() => {
      });
      if (el && act === "seek" && Number.isFinite(t)) el.currentTime = t;
      const m = navigator.mediaSession?.metadata;
      postMessage({ kotoba: "playing", ok: m?.title ? { title: m.title, artist: m.artist, album: m.album, art: m.artwork?.at(-1)?.src || "", time: el?.currentTime ?? null, dur: Number.isFinite(el?.duration) ? el.duration : null, paused: el ? el.paused : navigator.mediaSession.playbackState !== "playing" } : null }, location.origin);
    });
  })();
})();
