// 3장 폐모텔 맵 크기: 지하 2층 ~ 5층(7개 층), 마당 포함 76m × 46m
// level.js 보다 먼저 실행돼야 하므로 main.js 의 첫 import 로 둠
globalThis.NS_LEVEL = { nf: 7, w: 76, h: 46, winExt: true, split: true };
export const GF = 2;                       // 1층 = 층 번호 2
export const FLOOR_NAMES = ['지하 2층', '지하 1층', '1층', '2층', '3층', '4층', '5층'];
export const FLOOR_SHORT = ['B2', 'B1', '1F', '2F', '3F', '4F', '5F'];
