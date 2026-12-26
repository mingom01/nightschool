// 자동 점검용: 진짜 저장을 건드리지 않게 저장소를 메모리로 바꾸고 소리를 끔
const mem = {};
Storage.prototype.setItem = function (k, v) { mem[k] = String(v); }; Storage.prototype.getItem = function (k) { return k in mem ? mem[k] : null; }; Storage.prototype.removeItem = function (k) { delete mem[k]; };
const cn = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d, ...a) { return d instanceof AudioDestinationNode ? d : cn.call(this, d, ...a); };
export async function ready() { for (let i = 0; i < 80 && (!window.__ns || document.getElementById('loading')?.style.display !== 'none'); i++) await new Promise(r => setTimeout(r, 300)); }
export { mem };
