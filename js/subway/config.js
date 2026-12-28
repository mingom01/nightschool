// 4장 막차: 역 다섯 개를 한 격자에 나눠 놓는다 (층 0 = 승강장, 층 1 = 대합실)
// level.js 보다 먼저 실행돼야 하므로 main.js 의 첫 import 로 둠
globalThis.NS_LEVEL = { nf: 2, w: 156, h: 66, split: true };
// ox, oz: 역마다 왼쪽 위 모서리. 역 안의 좌표는 모두 여기서부터 잰다 (50m x 30m)
export const ST = [
  { name: '없는역', ox: 1, oz: 1, band: '#3a6a9a', amb: [0x9aa8b8, .5], hemi: .42, fog: [0x0a0e12, .034] },
  { name: '두고온역', ox: 52, oz: 1, band: '#8a5a2a', amb: [0xa88a62, .36], hemi: .26, fog: [0x0a0704, .055] },
  { name: '비오는역', ox: 103, oz: 1, band: '#2a7a70', amb: [0x6a8c96, .34], hemi: .25, fog: [0x05090b, .055] },
  { name: '갈림역', ox: 1, oz: 33, band: '#b8982a', amb: [0xc4c2b4, .66], hemi: .5, fog: [0x14140f, .03] },
  { name: '종점', ox: 52, oz: 33, band: '#8a2a2a', amb: [0x9a7466, .34], hemi: .25, fog: [0x090504, .055] },
];
export const HOME = '달빛마을';                 // 내가 내릴 역
export const DOCK = { x: 6, z: 9.5 };           // 열차가 서는 자리 (역 안 좌표)
export const stOf = (x, z) => ST.findIndex(s => x >= s.ox - .5 && x < s.ox + 50.5 && z >= s.oz - .5 && z < s.oz + 31.5);
export const FLOOR_NAMES = ['승강장', '대합실'];
