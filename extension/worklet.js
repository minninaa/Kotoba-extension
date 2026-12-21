(() => {
  // src/worklet.js
  var Tap = class extends AudioWorkletProcessor {
    b = new Float32Array(1600);
    n = 0;
    process([i]) {
      if (i[0]) for (let k = 0; k < i[0].length; k++) {
        let s = 0;
        for (const c of i) s += c[k];
        this.b[this.n++] = s / i.length;
        if (this.n === 1600) {
          this.port.postMessage(this.b);
          this.b = new Float32Array(1600);
          this.n = 0;
        }
      }
      return true;
    }
  };
  registerProcessor("tap", Tap);
})();
