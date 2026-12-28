// 2장 막별 내용: 단서(쪽지), 퍼즐, 열쇠, 갇힘, 깜놀, 환영
import { K, BOOKS, FLAMES, PLANTS } from './codes.js';
import * as THREE from '../../lib/three.module.min.js';
import { FH, roomOf, floorOfY, doors } from '../level.js';
import { inter, props, frameOf } from './world.js';
import { textTexture } from '../textures.js';
import { SKY } from './puzzles.js';
import * as fx from './fx.js';
import { mx, mz } from './config.js';

const R = Math.random, V3 = (x, y, z) => new THREE.Vector3(x, y, z), at = fx.at, doorOf = fx.doorOf;
let A = null;       // story API
export const spotList = [];
const did = (id) => A.did(id), has = (id) => A.has(id), act = () => A.F.act;

export const ITEMS = {
  usb: 'USB', vase: '국화 꽃병', nurse: '보건실 열쇠', prin: '교장실 열쇠',
  tape: '회의 녹음 테이프', uv: '자외선 손전등', lkey: '레이저 전원 키', mirror: '거울 조각', orig: '관측 원본',
  dutyKey: '숙직실 열쇠', counKey: '상담실 열쇠', debKey: '토론학습실 열쇠', phoneH: '하람의 깨진 휴대폰', thread: '파란 실', slides: '섬유 표본집', keyA: '새로 뽑은 건반',
  film: '필름 한 통', memo: '별벗 관측 메모', dtank: '필름 현상 탱크', dev: '현상액', hypo: '하이포 (정착액)', fuse: '20A 퓨즈',
  card: '직원 카드', still: 'CCTV 인쇄 사진', comKey: '컴퓨터실 열쇠', lockKey: '윤재의 사물함 열쇠', lecKey: '영상강의실 열쇠', mail: '하람의 메일 (USB)',
};
const D = (id) => () => did(id);

/* ======================= 문 잠금 규칙 (위에서부터 먼저 맞는 것) ======================= */
const elec = '전자 잠금 장치에 불이 꺼져 있다. 전기가 들어와야 열린다.';
export const RULES = [
  { id: 'c13', room: '1-3', f: 1, when: () => !did('c13'), msg: '안 잠겼는데 안 열린다. 칠판에 뭐라고 더 적혀 있다.' },
  { id: 'nurseIn', room: '보건실', f: 1, when: () => did('li_nurse') && !did('nurseOut'), msg: '밖에서 잠겼다. 등 뒤에서 "검사 아직 안 끝났어."' },
  { id: 'nurseK', room: '보건실', f: 1, item: 'nurse', done: 'nurseDoor', when: () => !did('nurseDoor'), see: 'seeNurse', msg: '잠겨 있다. 문에 쪽지. "자리 비움. 급하면 교무실 열쇠함에서 열쇠 꺼내 가세요."' },
  { id: 'prinK', room: '교장실', f: 1, item: 'prin', done: 'prinDoor', when: () => !did('prinDoor') },
  { id: 'quakeIn', room: '지구과학실험실', f: 2, when: () => did('li_quake') && !did('quakeOut'), msg: '문틀이 휘어서 안 열린다. 지진계 바늘이 미친 듯이 움직인다.' },
  { id: 'knockIn', room: '지구과학교과교실', f: 2, when: () => did('li_knock') && !did('knockOut'), msg: '밖에서 잠겼다. 누가 문을 두드리고 있다.' },
  { id: 'gradeC', room: '성적처리실', f: 2, get code() { return K.grade; }, done: 'gradeDoor', when: () => !did('gradeDoor') },
  { id: 'dutyK', room: '숙직실', f: 1, item: 'dutyKey', done: 'dutyDoor', when: () => !did('dutyDoor'), msg: '잠겨 있다. 문에 메모. "숙직실 열쇠 또 없어짐. 이제 화분 밑에 둠. 물 안 줘도 되는 걸로."' },
  { id: 'counK', room: '상담실', f: 1, item: 'counKey', done: 'counDoor', when: () => !did('counDoor') },
  { id: 'debK', room: '토론학습실', f: 1, item: 'debKey', done: 'debDoor', when: () => !did('debDoor'), msg: '잠겨 있다. 실습실 열쇠는 숙직실에서 관리한다고 붙어 있다.' },
  { id: 'chemC', room: '약품실', f: 1, when: () => !did('power'), msg: elec },
  { id: 'darkIn', room: '암실', f: 0, when: () => did('li_dark') && !did('darkOut'), msg: '문고리를 밖에서 잡고 있다.' },
  { id: 'darkC', room: '암실', f: 0, when: () => !did('power'), msg: '전자 잠금 장치가 꺼져 있다. 옆에 안내문이 붙어 있다.' },
  { id: 'kitK', room: '조리실', f: 1, when: () => !did('tray'), see: 'seeKit', msg: '안에서 걸려 있다. 배식구 너머에 누가 서 있고, 앞에 빈 식판이 하나 놓여 있다. 배식대에는 영양사 메모.' },
  { id: 'adminC', room: '행정실', f: 0, item: 'card', done: 'adminDoor', when: () => !did('adminDoor'), see: 'seeAdmin', msg: '카드를 대야 열린다. 쪽지. "제 카드 보신 분? 어제 3학년 교실 난방 점검하다 흘린 듯. 시설과"' },
  { id: 'comK', room: '정보 컴퓨터실', f: 0, item: 'comKey', done: 'comDoor', when: () => !did('comDoor') },
  { id: 'lecK', room: '영상강의실', f: 0, item: 'lecKey', done: 'lecDoor', when: () => !did('lecDoor') },
  { id: 'dome1', room: '천문대', f: 3, n: 0, when: () => !did('scopes'), msg: '돔으로 가는 문. 표시등 네 개가 꺼져 있다. 옆에 종이가 붙어 있다.' },
  { id: 'dome2', room: '천문대', f: 3, n: 1, when: () => !did('names'), msg: '열리지 않는다. 문밖에서 말소리가 들린다.' },
];
// 문이 아닌 번호 자물쇠
export const LOCKS = { keybox: { get code() { return K.ext; }, done: 'keybox' } };

/* ======================= 할 일 순서 (목표 / 힌트 / 안내도 표시) ======================= */
const DIRS = ['맨 앞줄', '둘째 줄', '셋째 줄'], HT = ['3-1', '3-2', '3-3'], PL = ['1-4 교실 뒤 학급문고', '2-2 이도현 책상 서랍', '2-4 최민서 책상 서랍', '한결 책도랑 서가'];
// why: 왜 거기로 가는지 (앞에서 본 것). 안내도 목표 밑에 나온다 / or: 이 중 하나라도 했으면 지나간 것으로 침 / area: 안내도에 후보만 ? 로 표시
export const STEPS = [
  // 1막
  { id: 'vase', act: 1, obj: '1-3 교실 둘러보기', sp: 'vaseI', why: '칠판에 "꽃은 내 자리에"라고 적혀 있다.', hint: ['교실 뒤 사물함 위에 꽃병이 있다.'] },
  { id: 'c13', act: 1, obj: '하람의 자리에 꽃병 놓기', sp: 'chart', why: '칠판에 "꽃은 내 자리에"라고 적혀 있다.', hint: ['여기는 하람이 1학년일 때의 1-3 교실이다. 교탁 위 자리표, 뒤 게시판의 1인 1역표, 책상 위 학급 신문을 읽어 보자.', '하람과 윤재는 짝꿍이었다. 자리표에서 나란히 지워진 두 칸이 두 사람이고, 창문 당번인 하람이 창가 쪽이다.', () => `창가 자리, ${DIRS[K.seat[0]]}.`] },
  { id: 'slip', act: 1, obj: '하람의 책상 서랍에서 나온 종이 읽기', sp: 'slip', or: ['keybox', 'nurse', 'nurseDoor'], why: '꽃병을 놓자 서랍이 저절로 열렸다.', hint: ['꽃병을 놓은 책상 위에 있다.'] },
  { id: 'seeNurse', act: 1, obj: '보건실 가 보기', sp: 'eye', or: ['keybox', 'nurse', 'nurseDoor'], why: '확인증: 하람의 기록이 보건실에 있다.', hint: ['보건실은 2층 동쪽 끝에 있다.'] },
  { id: 'nurse', act: 1, obj: '교무실 열쇠함에서 보건실 열쇠 꺼내기', sp: 'keybox', or: ['nurseDoor'], why: '보건실 문 쪽지: "열쇠는 교무실 열쇠함."', hint: ['열쇠함 옆 쪽지에 번호를 만드는 법이 적혀 있다.', '내선표는 보건실 줄만 커피에 젖었다. 그런데 보건실에서 전화가 온다. 전화기 화면을 보자.', () => `전화기 화면의 보건실 내선 번호, ${K.ext}.`] },
  { id: 'li_nurse', act: 1, obj: '열쇠로 보건실 들어가기', sp: 'eye', why: '확인증: 하람의 기록이 보건실에 있다. 교장실 열쇠도 거기 약장에 있다.', hint: ['보건실은 2층 동쪽 끝에 있다.'] },
  { id: 'nurseOut', act: 1, obj: '시력 검사 받기', sp: 'eye', hint: ['시력 검사표 앞에 서자. 부르는 줄의 고리가 뚫린 쪽을 방향키로 답한다.', '틀리면 두 칸 뒤로 간다. 줄 번호와 왼쪽·오른쪽을 천천히 듣자.'] },
  { id: 'prin', act: 1, obj: '보건실 약장에서 교장실 열쇠 꺼내기', sp: 'prinKey', why: '열쇠 장부: 교장실 열쇠는 교장 선생님 혈압약과 같이 있다.', hint: ['교장 선생님 혈압약과 같이 있다고 했다. 문 옆 유리 약장.'] },
  { id: 'prinSafe', act: 1, obj: '교장실 금고 열기', sp: 'prinSafe', why: '확인증 뒷면: 하람이 밥을 못 먹은 이유가 교장실 금고 안 서류에 있다.', hint: ['책상 위 인수인계서에 번호가 무슨 날인지 적혀 있다.', '사진 속 기념식수는 옥상 정원에 있다. 옥외휴게실로 나가면 바로 옆이고, 나무 앞 표석에 날짜가 새겨져 있다.', () => `기념식수를 심은 날 ${K.found[0]}월 ${K.found[1]}일. ${K.prin}.`] },
  { id: 'star1', act: 1, obj: '금고 안의 서류 읽기', sp: 'judge', hint: ['금고 안에 서류 봉투가 있다.'] },
  // 2막
  { id: 'idH', act: 2, obj: '하람의 반, 2-3 출석부 보기', sp: 'roll23', why: '심사표: 강하람은 2-3, 서윤재는 2-1. 둘 다 입을 다물었다.', hint: ['학습동 3층 2-3 교실, 교탁의 출석부를 보자.'] },
  { id: 'idY', act: 2, obj: '윤재의 반, 2-1 사물함 보기', sp: 'locker', why: '심사표: 강하람은 2-3, 서윤재는 2-1. 둘 다 입을 다물었다.', hint: ['2-1 뒤쪽 사물함에 학번과 이름표가 붙어 있다.'] },
  { id: 'loans', act: 2, obj: '한결 책도랑 검색대에 두 사람 학번 넣어 보기', sp: 'libTerm', why: '사물함 안내문: 둘은 책 사이에 쪽지를 끼워 주고받았다. 누가 뭘 빌렸는지는 검색대에 나온다.', hint: ['검색대에 학번 다섯 자리를 넣는다. 학년, 반, 번호 두 자리.', () => `출석부는 가나다순이다. 긁힌 줄이 하람. ${K.idH}. 윤재는 사물함에 적힌 ${K.idY}.`] },
  { id: 'notes', act: 2, obj: '둘이 주고받은 책 네 권 찾기', sp: () => ['bk0', 'bk1', 'bk2', 'shelf'][K.where[[0, 1, 2, 3].find(i => !did('note' + i)) ?? 3]], why: '한 사람이 반납한 날 다른 사람이 바로 빌린 책이 네 권. 지금 있는 곳은 검색대에 나온다.', hint: ['한 사람이 반납한 날 다른 사람이 바로 빌려 간 책이 있다. 네 권이다.', '검색대에서 그 책을 고르면 지금 있는 곳이 나온다.', () => K.books.map((b, i) => did('note' + i) ? '' : `${b[1]}: ${PL[K.where[i]]}`).filter(Boolean).join(' / ')] },
  { id: 'star2', act: 2, obj: '안 뜯은 쪽지 읽기', sp: 'shelf', hint: ['마지막 쪽지.'] },
  // 3막
  { id: 'meetN', act: 3, obj: '카페 다리 창가 탁자의 종이 보기', sp: 'meetN', or: ['agenda', 'tape', 'beep'], why: '아까 다리로 도망쳐 올 때 탁자에 종이가 놓여 있었다.', hint: ['사이언스 카페 2층, 동쪽 창가의 긴 나무 탁자 위.'] },
  { id: 'agenda', act: 3, obj: '실험동 2층 융합탐구실 가 보기', sp: 'agenda', why: '회의 안내: 하람이 죽고 이틀 뒤, 융합탐구실에서 보고서 이름 문제로 회의가 있었다.', hint: ['카페 다리를 건너 실험동 2층, 다리 바로 왼쪽 방이 융합탐구실이다.', '벽에 회의 결과가 붙어 있다.'] },
  { id: 'tape', act: 3, obj: '회의 녹음 테이프 챙기기', sp: 'tapeI', or: ['beep'], why: '회의 기록: 녹음 테이프는 탁자 위.', hint: ['융합탐구실 탁자 위에 있다.'] },
  { id: 'beep', act: 3, obj: '영어전용실 카세트로 테이프 듣기', sp: 'player', why: '회의 기록: 카세트는 영어전용실에 돌려놓았다.', hint: ['듣기 평가용 카세트가 영어전용실에 있다.'] },
  { id: 'marker', act: 3, obj: '성적처리실 문 앞에 가 보기', sp: 'marker', or: ['uv', 'glow', 'gradeDoor'], why: '테이프: 원본 파일은 성적처리실 컴퓨터에 있다. 번호 누르는 소리도 들렸다.', hint: ['실험동 2층 가운데, 계단 북쪽 작은 방. 번호판 옆에 쪽지가 붙어 있다.'] },
  { id: 'uv', act: 3, obj: '지구과학실험실에서 자외선 손전등 가져오기', sp: 'uvI', or: ['glow', 'gradeDoor'], why: '번호판 쪽지: 형광펜 묻은 손으로 눌러서, 자외선으로 비추면 누른 숫자가 빛난다.', hint: ['번호를 아는 사람은 형광펜을 만진 손으로 눌렀다. 자외선 손전등은 지구과학실험실 교탁에 있다.'] },
  { id: 'quakeOut', act: 3, obj: '지진계로 울린 곳 찾기', sp: 'quake', or: ['glow', 'gradeDoor'], hint: ['S가 P보다 0.1초 늦으면 10 m 떨어진 곳이다. 지도 한 칸이 10 m.', () => '지진계에서 ' + K.quake.map((q, i) => `${'가나다'[i]} ${q[2]}칸`).join(', ') + ' 떨어진 점. 세 거리가 모두 맞는 곳은 하나다.', '천문대 바로 북쪽, 난간 밑이다.'] },
  { id: 'glow', act: 3, obj: '성적처리실 번호판 비춰 보기', sp: 'uvpad', or: ['gradeDoor'], why: '번호판 쪽지: 자외선으로 비추면 누른 숫자가 빛난다.', hint: ['성적처리실은 실험동 2층 가운데, 화장실 옆 작은 방이다.'] },
  { id: 'gradeDoor', act: 3, obj: '성적처리실 번호 맞추기', sp: 'uvpad', why: () => '숫자는 번호판에서 빛난 네 개, 순서는 테이프에서 들은 소리. 큰 숫자일수록 소리가 높다.', hint: ['빛나는 숫자 네 개를 작은 것부터 늘어놓고, 테이프 소리와 짝지어 보자. 제일 낮은 소리가 제일 작은 숫자다.', () => '테이프 소리는 ' + rankWord() + '.', () => K.grade + '.'] },
  { id: 'gpc', act: 3, obj: '성적처리실 컴퓨터 켜 보기', sp: 'grade', or: ['boxS', 'laser'], why: '회의 기록: 대회에 낸 파일은 성적처리실 컴퓨터에 그대로 있다.', hint: ['성적처리실 안쪽 책상.'] },
  { id: 'boxS', act: 3, obj: '지구과학교과교실에서 별벗 상자 찾기', sp: 'laser', or: ['laser'], why: '모니터 쪽지: 진짜인지는 관측 원본을 봐야 안다. 원본은 별벗 상자, 상자는 지구과학교과교실.', hint: ['실험동 2층 남쪽 줄, 동쪽 끝 교실. 교사 책상 위에 있다.'] },
  { id: 'lkey', act: 3, obj: '교탁에서 레이저 전원 키 찾기', sp: 'lkeyI', or: ['laser'], why: '별벗 상자: 전원 키는 하람이 이 교실 교탁에 두었다.', hint: ['지구과학교과교실 교탁 위.'] },
  { id: 'knockOut', act: 3, obj: '노크에 대답하기', sp: 'knockD', or: ['laser'], hint: ['문 앞에 서서, 밖에서 두드린 대로 똑같이 두드린다. 묶음 사이는 조금 쉰다.', () => K.knock.map(s => s.join('-')).join(' / ')] },
  { id: 'useLog', act: 3, obj: '물리연구실에서 거울이 어떻게 됐는지 보기', sp: 'useLog', or: ['mirror', 'got_mirror', 'laser'], why: '별벗 상자: 거울 하나가 깨졌고, 물리연구실 사용 대장에 적어 두었다.', hint: ['실험동 2층 서쪽 끝, 물리연구실 책상 위.'] },
  { id: 'mirror', act: 3, obj: '깨진 거울 조각 찾기', sp: 'mirrorI', or: ['laser'], why: '사용 대장: 윤재가 거울을 유체지구과학실험실 수조에 던졌다.', hint: ['유체지구과학실험실 수조 바닥.'] },
  { id: 'laser', act: 3, obj: '별벗 상자 열기', sp: 'laser', why: '거울과 전원 키를 다 모았다. 상자는 지구과학교과교실에 있다.', hint: ['레이저가 렌즈 세 개를 모두 지나 과녁에 닿아야 한다.', '한 번 꺾일 때마다 다음 거울을 하나씩만 맞춰 가자. 과녁부터 거꾸로 따라가면 쉽다.'] },
  { id: 'star3', act: 3, obj: '관측 원본을 성적처리실 컴퓨터의 보고서와 비교하기', sp: 'grade', why: '관측 원본에는 먼저 본 사람이 서윤재라고 적혀 있다.', hint: ['관측 원본과 제출된 보고서를 비교하자. 초안과 최종본을 둘 다 열어 본다.'] },
  // 4막
  { id: 'dutyN', act: 4, obj: '복합기에서 나온 종이 읽기', sp: 'dutyN', or: ['dutyKey', 'dutyDoor'], why: '성적처리실 복합기가 저 혼자 종이를 뱉었다.', hint: ['성적처리실 문 바로 옆, 흰 복합기 위.'] },
  { id: 'dutyKey', act: 4, obj: '가짜 화분 밑에서 숙직실 열쇠 찾기', sp: 'plant0', or: ['dutyDoor'], area: () => PLANTS.map((_, i) => 'plant' + i), why: '시설과 종이: 숙직실 열쇠는 실험동 1층과 카페 화분 중 물 안 줘도 되는 것 밑.', hint: ['물을 안 줘도 되는 화분은 가짜 화분이다. 실험동 1층과 카페 화분을 하나씩 보자. 살아 있는 것은 잎이 시들었다.', () => PLANTS[K.plant][0] + '.'] },
  { id: 'ledger', act: 4, obj: '숙직실에서 그날 밤 열쇠 기록 보기', sp: 'ledger', or: ['counKey', 'counDoor'], why: '시설과 종이: 11월 3일 밤 하람이 토론학습실 열쇠를 빌려 갔다. 기록은 숙직실 대장에 있다.', hint: ['실험동 1층 서쪽 끝 숙직실. 안쪽 벽에 대장이 걸려 있다.'] },
  { id: 'counKey', act: 4, obj: '숙직실에서 상담실 열쇠 줍기', sp: 'counK', or: ['counDoor'], why: '열쇠 대장: 하람의 유품은 상담실에. 상담실 열쇠는 대장 옆 고리에.', hint: ['고리에서 떨어져 숙직실 바닥에 있다.'] },
  { id: 'debKey', act: 4, obj: '상담실에서 하람의 유품 상자 보기', sp: 'relic', or: ['debDoor'], why: '열쇠 대장: 하람은 토론학습실 열쇠를 돌려주지 못했다. 유품은 상담실에 있다.', hint: ['실험동 1층 동쪽, 상담실 탁자 위.'] },
  { id: 'slides', act: 4, obj: '생명과학실험실에서 섬유 표본집 찾기', sp: 'slidesI', or: ['fiber'], why: '유품 상자: 하람이 쥐고 있던 파란 실. 표본집과 대 보면 뭔지 나온다.', hint: ['생명과학실험실 앞쪽 실험대 위에 있다.'] },
  { id: 'fiber', act: 4, obj: '전자현미경으로 실 비교하기', sp: 'fiber', why: '표본집 표지: 전자현미경실에서 볼 것.', hint: ['꼬인 방향, 가닥 수, 잔털이 있는지를 차례로 보자.', () => `표본 ${K.fibA + 1}번.`] },
  { id: 'debDoor', act: 4, obj: '토론학습실에 가서 하람이 넣어 둔 것 찾기', sp: 'piano', why: '대여증: 하람은 그날 밤 윤재에게 줄 것을 토론학습실 피아노 안에 넣었다. 내가 창문으로 들어온 그 방이다.', hint: ['실험동 1층 북쪽, 피아노가 있는 방이다. 유품 상자에 있던 열쇠로 연다.'] },
  { id: 'pianoN', act: 4, obj: '피아노 위 쪽지 읽기', sp: 'pianoN', or: ['keyA', 'got_keyA'], why: '피아노 뚜껑이 안 열린다. 위에 쪽지가 놓여 있다.', hint: ['피아노 위에 있다.'] },
  { id: 'keyA', act: 4, obj: '첨단공학실에서 새로 뽑은 건반 가져오기', sp: 'printer', why: '피아노 쪽지: 부러진 건반은 첨단공학실 3D 프린터로 새로 뽑고 있다.', hint: ['첨단공학실 3D 프린터 안에 있다.'] },
  { id: 'poster', act: 4, obj: '미술실에서 공연 포스터 맞추기', sp: 'poster', why: '피아노 쪽지: "우리 별의 노래"를 끝까지 치면 뚜껑이 열린다. 곡은 미술실 포스터에.', hint: ['미술실 안쪽 벽, 찢어진 포스터.'] },
  { id: 'graph', act: 4, obj: '수리데이터분석실 밝기 그래프 보기', sp: 'graph', why: '피아노 쪽지: 음은 수리데이터분석실 그래프에.', hint: ['미술실 옆방이다.'] },
  { id: 'star4', act: 4, obj: '토론학습실 피아노로 우리 별의 노래 치기', sp: 'piano', why: '끝까지 치면 피아노 뚜껑이 열린다. 하람이 윤재에게 주려던 것이 그 안에 있다.', hint: ['그래프에서 제일 어두운 날이 도(1)다. 한 칸에 한 음.', () => K.tune.join(' ') + '.'] },
  // 5막
  { id: 'wave', act: 5, obj: '딥러닝실에서 하람의 휴대폰 녹음 살리기', sp: 'wave', why: '하람의 편지: 천문대에서 할 말은 휴대폰으로 녹음해 둔다. 깨진 소리는 딥러닝실에서 살릴 수 있다.', hint: ['노란 선을 파란 선에 겹치면 된다. 물결 개수가 다르면 촘촘하게, 높이가 다르면 높게 손잡이를 돌린다.', () => `저음 촘촘하게 ${K.wave[0]}, 높게 ${K.wave[1]}. 고음 촘촘하게 ${K.wave[2]}, 높게 ${K.wave[3]}.`] },
  { id: 'clubN', act: 5, obj: '지하 동아리방에서 별벗 상자 찾기', sp: 'club', or: ['obsLog', 'film', 'got_film', 'club'], why: '마지막 녹음: 타이머 카메라 필름은 지하 동아리방 상자에 넣는다.', hint: ['지하 서쪽, 옛 과학동아리실.'] },
  { id: 'obsLog', act: 5, obj: '기록 보관실에서 별벗 관측 일지 보기', sp: 'obsLog', or: ['film', 'got_film', 'club'], why: '상자 뚜껑: 번호를 까먹으면 기록 보관실 관측 일지를 볼 것.', hint: ['동아리방 바로 옆방이다.'] },
  { id: 'film', act: 5, obj: '별벗 상자 열기', sp: 'club', or: ['got_film', 'club'], why: '관측 일지: 상자 번호는 계절마다 제일 먼저 본 별자리.', hint: ['상자 번호는 계절마다 제일 먼저 본 별자리다. 관측 일지는 기록 보관실에 있다.', () => K.club.map((n, i) => ['봄', '여름', '가을', '겨울'][i] + ' ' + n).join(', ') + '.'] },
  { id: 'darkN', act: 5, obj: '필름을 현상할 암실 가 보기', sp: 'darkN', or: ['power'], why: '필름 통에 감긴 종이: 보고 싶은 사람은 암실에서 현상하면 된다.', hint: ['지하 복도 가운데. 문 옆에 안내문이 붙어 있다.'] },
  { id: 'fuseN', act: 5, obj: '보일러실에서 비상 전원 올리는 법 보기', sp: 'fuseN', or: ['power'], why: '암실 안내문: 뭘 올려야 하는지는 보일러실 벽에 적혀 있다.', hint: ['지하 동쪽 끝 보일러실 벽.'] },
  { id: 'power', act: 5, obj: '지하 전기실에서 비상 전원 올리기', sp: 'breaker', why: '암실 안내문: 전기가 들어와야 문이 열린다. 비상 전원은 지하 전기실.', hint: ['암실을 쓰려면 환기팬과 물 펌프도 돌아야 한다. 보일러실에 주의사항이 있다.', '세 개를 올리면 다른 것을 올릴 자리가 없다. 복도등은 포기해야 한다.', '암실, 환기팬, 기계실 펌프. 이 셋만.'] },
  { id: 'dev', act: 5, obj: '폐시약 보관실에서 현상액 찾기', sp: 'devI', or: ['devd'], why: '암실 안내문: 사진부 약은 폐시약 보관실로 갔다.', hint: ['없어진 사진부가 쓰던 현상액이 폐시약 보관실에 있다.'] },
  { id: 'dtank', act: 5, obj: '실험기자재 창고에서 현상 탱크 찾기', sp: 'dtankI', or: ['devd'], why: '암실 안내문: 현상 탱크는 실험기자재 창고에.', hint: ['실험기자재 창고.'] },
  { id: 'hypo', act: 5, obj: '약품실에서 정착액으로 쓸 하이포 찾기', sp: 'hy0', or: ['devd'], why: '폐기 목록: 정착액은 다 썼다. 약품실 하이포(나트륨이 든 약품)를 물에 타면 된다.', hint: ['실험동 1층 약품실. 이름표가 떨어진 병이 네 개 있다. 하이포는 나트륨이 든 약품이다.', '가루를 조금 덜어 화학실험실 버너에 태워 본다. 나트륨은 노란 불꽃이다.', () => `${K.hypA + 1}번 병.`] },
  { id: 'valve', act: 5, obj: '물탱크실 밸브 열기', sp: 'valve', or: ['devd'], why: '암실 안내문: 물이 안 나오면 물탱크실 밸브.', hint: ['지하 복도 서쪽 끝 물탱크실, 남쪽 탱크 옆 빨간 밸브.'] },
  { id: 'devd', act: 5, obj: '암실에서 필름 현상하기', sp: 'develop', why: '현상액, 탱크, 정착액, 물까지 다 모았다.', hint: ['바늘이 초록 칸에 들어왔을 때 건진다. 갈수록 빨라진다.'] },
  { id: 'seenPh', act: 5, obj: '현상한 사진 보기', sp: 'photos', hint: ['암실 줄에 걸려 있다.'] },
  { id: 'darkOut', act: 5, obj: '들키지 않기', sp: 'redSw', hint: ['발소리가 오면 문 옆 스위치로 빨간 등을 끄고, 손전등도 끄고(F), 움직이지 말자. 지나가면 다시 켜도 된다.'] },
  // 6막
  { id: 'memo6', act: 6, obj: '뒤뜰 벤치에 새로 놓인 종이 보기', sp: 'memo6', or: ['console', 'tray', 'fuse'], why: '창문으로 나왔더니 들어올 때는 없던 종이가 벤치에 있다.', hint: ['토론학습실 창문 바로 앞 벤치.'] },
  { id: 'console', act: 6, obj: '별관 2층 강당 가 보기', sp: 'lamps', or: ['fuse'], why: '추모식 안내: 별관 2층 강당에서 윤재가 추모사를 읽었다. 하람을 민 손에는 윤재의 팔찌가 있었다.', hint: ['별관 급식실로 들어가 계단으로 2층 강당에 올라간다. 무대 옆에 조명 콘솔이 있다.'] },
  { id: 'seeKit', act: 6, obj: '조리실에서 같은 규격 퓨즈 구하기', sp: 'fuseI', or: ['tray', 'fuse'], why: '콘솔 뚜껑: 퓨즈 20A, 조리실 냉장고와 같은 것.', hint: ['별관 1층 급식실 안쪽 문이 조리실이다.'] },
  { id: 'tray', act: 6, obj: '배식구에 선 사람에게 하람의 식판 차려 주기', sp: 'tray', why: '조리실 문이 안에서 걸려 있다. 영양사 메모: 먹을 수 있는 것만으로 한 번 차려 주고 싶다.', hint: ['영양사 메모와 벽의 알레르기 표시를 같이 보자.', '하람은 메밀(3)과 새우(9)를 못 먹는다. 3이나 9가 적힌 것만 빼면 네 가지가 남는다.', () => K.dish.filter(d => !d.bad).map(d => d.n).join(', ') + '.'] },
  { id: 'fuse', act: 6, obj: '조리실 냉장고에서 퓨즈 빼기', sp: 'fuseI', why: '콘솔 뚜껑: 퓨즈 20A, 조리실 냉장고와 같은 것.', hint: ['조리실 냉장고 옆면을 보자.'] },
  { id: 'star6', act: 6, obj: '추모식 큐시트대로 조명 켜기', sp: 'lamps', why: '큐시트를 다 켜면 그날 추모식에서 윤재가 뭐라고 했는지 볼 수 있을 것 같다.', hint: ['큐시트는 강당 연단 위에 있다. 큐마다 켜야 할 등이 적혀 있다.', '이름표가 떨어진 채널은 올려 보면 무대 어디가 밝아지는지 보인다.', () => K.cues.map((c, i) => `큐${i + 1} ${c.map(n => K.ch.findIndex(q => q[0] === n) + 1).join('·')}번`).join(', ')] },
  // 7막
  { id: 'mom7', act: 7, obj: '강당 앞줄 의자의 봉투 열어 보기', sp: 'mom7', or: ['card', 'got_card', 'adminDoor'], why: '무대 불이 꺼지자 앞줄 의자에 봉투가 남아 있다.', hint: ['강당 객석 맨 앞줄, 가운데 통로 옆 의자.'] },
  { id: 'seeAdmin', act: 7, obj: '행정실 가 보기', sp: 'admin', or: ['card', 'got_card', 'adminDoor'], why: '하람 어머니의 요청서: 옥상 CCTV와 출입 기록은 행정실에 있다.', hint: ['학습동 1층, 중앙현관 서쪽 방.'] },
  { id: 'card', act: 7, obj: '3학년 교실에서 직원 카드 찾기', sp: 'heat0', or: ['got_card', 'adminDoor'], area: () => ['heat0', 'heat1', 'heat2'], why: '행정실 문 쪽지: 3학년 교실 난방을 점검하다 카드를 흘렸다.', hint: ['3학년 교실마다 난방 점검표가 있다. 어느 교실까지 카드를 찍었는지 보자.', '세 번째 교실에서는 카드가 없어서 손으로 적었다. 그 전에 들른 교실에 흘렸다.', () => `${HT[K.heat[1]]} 교실 창가 난방기 밑.`] },
  { id: 'cctv', act: 7, obj: '행정실에서 그날 CCTV 보기', sp: 'cctv', why: '하람 어머니의 요청서: 옥상 CCTV와 출입 기록은 행정실에 있다.', hint: ['행정실 구석 모니터.'] },
  { id: 'log', act: 7, obj: '11월 3일 밤 기록 보기', sp: 'log', why: '하람 어머니의 요청서: 옥상 CCTV와 출입 기록은 행정실에 있다.', hint: ['행정실 책상 위에 있다.'] },
  { id: 'profile', act: 7, obj: 'AI융합교실에서 사진 속 사람 가려내기', sp: 'profile', why: '사진 뒷면: 얼굴이 흐리면 AI융합교실 "닮은 친구 찾기"에 넣어 볼 것.', hint: ['사진에서 보이는 대로 키, 안경, 손목, 가방, 모자를 넣는다.', '키는 큰 편, 안경을 썼고, 손목에 팔찌가 있다. 가방과 모자는 없다.'] },
  { id: 'mail', act: 7, obj: '컴퓨터실에서 하람이 저장한 메일 열기', sp: 'login', why: '그날 밤 기록: 23:05 하람이 정보 컴퓨터실에서 메일을 쓰고 보내지 않았다.', hint: ['비밀번호 힌트는 "내 번호 두 자리 + 우리 별 생일".', () => `2-3 출석부에서 하람의 번호는 ${K.numH}번. 별을 찾은 날은 8월 17일. ${K.login}.`] },
  { id: 'lockKey', act: 7, obj: '인성인권부실에서 윤재의 진술 반박하기', sp: 'liar', why: '하람 어머니의 요청서: 윤재의 진술서는 인성인권부실에 있다.', hint: ['진술 한 줄마다 그 말과 어긋나는 증거를 고른다.', '안 갔다 → 출입 기록이나 사진. 손끝도 안 댔다 → 실이나 사진. 나는 별을 본 적 없다 → 관측 원본. 하람이 숨겼다 → 메일.'] },
  { id: 'lecKey', act: 7, obj: '3층 2-1 교실에서 윤재의 사물함 열기', sp: 'lockY', why: '진술서 담임 메모: 윤재 사물함은 그대로 있다. 열쇠가 여기 묶여 있었다. 2-1 교실.', hint: ['진술서에 묶여 있던 작은 열쇠를 쓴다.', '동쪽 계단으로 3층까지 올라간다. 2-1 교실 뒤쪽 사물함.'] },
  { id: 'star7', act: 7, obj: '영상강의실 영사기 돌리기', sp: 'reel', why: '담임 글씨: 치우라던 추모 영상을 영상강의실에 넣고 잠갔다.', hint: ['지금까지 본 환영과 문서의 날짜를 떠올리자. 수첩(J)에 날짜가 적혀 있다.', '발견 → 제출 → 장학생 → 신문 → 메일 → 천문대 → 추모식.'] },
  // 8막
  { id: 'domeN', act: 8, obj: '천문대로 가기', sp: 'domeN', or: ['roofOpen', 'scopes'], why: '하람이 윤재를 만난 곳. 그림자도 옥상으로 올라갔다.', hint: ['옥상 동쪽 끝. 네모난 관측실을 지나면 돔으로 가는 문이 있다.'] },
  { id: 'roofOpen', act: 8, obj: '관측실 지붕 열기', sp: 'switchG', or: ['scopes'], why: '돔 문 앞 종이: 망원경 네 대를 맞춰야 열린다. 지붕부터 열 것.', hint: ['옥상 동쪽 네모난 관측실, 안쪽 벽에 스위치가 있다.'] },
  { id: 'scopes', act: 8, obj: '망원경 네 대를 그날 밤 하늘에 맞추기', sp: 'atlas', why: '돔 문 앞 종이: 맞출 별자리는 그날 관측 메모에. 모양은 벽의 성도에.', hint: ['관측 메모에 호기마다 봐야 할 별자리가 적혀 있다. 모양은 관측실 벽의 성도에서 찾는다.', '지붕이 열린 관측실에서 하늘을 직접 올려다보면 어느 쪽에 떠 있는지 알 수 있다. 사냥꾼은 동쪽 아래, 천마는 서쪽, 왕비는 북쪽 높은 곳.', '1호기 사냥꾼 115°/30°, 2호기 천마 257°/55°, 3호기 왕비 343°/64°, 4호기 일곱 자매 110°/64°쯤.'] },
  { id: 'eye8', act: 8, obj: '원형 돔 망원경 들여다보기', sp: 'domeG', why: '돔으로 가는 문이 열렸다.', hint: ['관측실에서 돔으로 가는 문이 열렸다.'] },
  { id: 'names', act: 8, obj: '보고서 이름 칸 채우기', sp: 'report', why: '보고서의 발견자 칸이 비어 있다.', hint: ['돔 안 책상 위 보고서. 누구의 이름을 적을지는 네가 정한다.'] },
];
STEPS.used = { vase: 'c13', nurse: 'nurseDoor', prin: 'prinDoor', tape: 'beep', uv: 'glow', lkey: 'laser', mirror: 'laser', orig: 'liar', dutyKey: 'dutyDoor', counKey: 'counDoor', debKey: 'debDoor', phoneH: 'wave', thread: 'liar', slides: 'fiber', keyA: 'star4', film: 'devd', memo: 'scopes', dtank: 'devd', dev: 'devd', hypo: 'devd', fuse: 'star6', card: 'adminDoor', still: 'liar', lockKey: 'lockY', comKey: 'comDoor', lecKey: 'lecDoor', mail: 'names' };
// 얻은 막 → 쓰는 막 (예전 저장을 옮길 때)
export const CARRY = { 4: ['orig'], 5: ['orig', 'phoneH', 'thread'], 6: ['orig', 'thread', 'memo'], 7: ['orig', 'thread', 'memo'], 8: ['memo', 'mail'] };

/* ======================= 자리 만들기 ======================= */
let glintMat, S, M;
const paperM = new THREE.MeshLambertMaterial({ color: 0xd8d4c4, emissive: 0x34322a });
function mesh(k, c) {
  const lam = (col, e = 0x141410) => new THREE.MeshLambertMaterial({ color: col, emissive: e }), B = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  if (k === 'paper') { const m = B(0.22, 0.012, 0.3, paperM); m.rotation.y = 0.3; return m; }
  if (k === 'wall') return B(0.34, 0.44, 0.012, paperM);
  if (k === 'key') { const g = new THREE.Group(), m = lam(0xc0a040, 0x3a2c08); g.add(B(0.05, 0.015, 0.05, m)); const s = B(0.1, 0.012, 0.018, m); s.position.x = 0.07; g.add(s); return g; }
  if (k === 'box') { const g = new THREE.Group(); g.add(B(0.34, 0.22, 0.26, lam(0x4a5258))); const s = B(0.12, 0.07, 0.01, new THREE.MeshBasicMaterial({ color: 0x8a6a20 })); s.position.z = 0.135; g.add(s); return g; }
  if (k === 'safe') { const g = new THREE.Group(); g.add(B(0.5, 0.6, 0.5, lam(0x3a3e42))); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 10), lam(0xa0a090)); d.rotation.x = Math.PI / 2; d.position.z = 0.26; g.add(d); return g; }
  if (k === 'item') return B(0.12, 0.08, 0.12, lam(c || 0x8a8c8e, 0x202020));
  if (k === 'bottle') return new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.24, 8), lam(c || 0x6a3a1a, 0x1a0e06));
  if (k === 'screen') { const g = new THREE.Group(); g.add(B(0.52, 0.4, 0.06, lam(0x1a1a1c))); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.33), new THREE.MeshBasicMaterial({ color: c || 0x2a5a8a })); s.position.z = 0.035; g.add(s); const b = s.clone(); b.position.z = -0.035; b.rotation.y = Math.PI; g.add(b); return g; }
  if (k === 'flower') { const g = new THREE.Group(), v = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.16, 7), lam(0xc8d0d4)); v.position.y = 0.08; g.add(v); for (let i = 0; i < 3; i++) { const s = B(0.012, 0.2, 0.012, lam(0x3a5a34)); s.position.set((i - 1) * 0.03, 0.24, 0); s.rotation.z = (1 - i) * 0.25; g.add(s); const h = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 5), lam(c || 0xe8e4d8, 0x302e28)); h.position.set((i - 1) * 0.055, 0.34, 0); g.add(h); } return g; }
  if (k === 'bed') { const g = new THREE.Group(); for (let i = 0; i < 14; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), lam(c, new THREE.Color(c).multiplyScalar(0.3))); h.position.set((R() - .5) * 1.4, R() * 0.12, (R() - .5) * 1.4); g.add(h); } return g; }
  if (k === 'burner') { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.2, 8), lam(0x5a5c60)); b.position.y = 0.1; g.add(b); const fl = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 7), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 })); fl.position.y = 0.33; fl.visible = false; g.add(fl); const L = new THREE.PointLight(c, 0, 4, 1.4); L.position.y = 0.4; g.add(L); g.userData.fl = fl; g.userData.L = L; return g; }
  if (k === 'valve') { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14), lam(0xa02020, 0x300808)); g.add(t); g.add(B(0.3, 0.025, 0.025, lam(0xa02020))); g.add(B(0.025, 0.3, 0.025, lam(0xa02020))); return g; }
  if (k === 'desk') { const g = new THREE.Group(); const b = B(0.9, 0.9, 0.55, lam(0x2a2c30)); g.add(b); for (let i = 0; i < 7; i++) { const s = B(0.06, 0.03, 0.06, new THREE.MeshBasicMaterial({ color: i % 2 ? 0x8a6a20 : 0x5a5546 })); s.position.set(-0.33 + i * 0.11, 0.465, 0); g.add(s); } return g; }
  if (k === 'num') { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshLambertMaterial({ map: textTexture(16, 16, '#e8e4d0', (g) => { g.fillStyle = '#2a2018'; g.font = '12px Galmuri11, monospace'; g.textAlign = 'center'; g.fillText(c, 8, 13); }), emissive: 0x222220 })); m.rotation.x = -Math.PI / 2; const w = new THREE.Group(); w.add(m); return w; }
  if (k === 'phone') { const g = new THREE.Group(), m = lam(0x2a2c30), b = B(0.24, 0.06, 0.2, m); g.add(b); const h = B(0.06, 0.05, 0.22, lam(0x1c1e22)); h.position.set(-0.09, 0.055, 0); g.add(h); const s = B(0.1, 0.012, 0.05, new THREE.MeshBasicMaterial({ color: 0x7fb070 })); s.position.set(0.04, 0.034, -0.05); g.add(s); for (let i = 0; i < 9; i++) { const q = B(0.018, 0.012, 0.016, lam(0xa8a8a0)); q.position.set(0.012 + (i % 3) * 0.028, 0.034, 0.01 + (i / 3 | 0) * 0.026); g.add(q); } return g; }
  if (k === 'stone') { const g = new THREE.Group(), s = B(0.62, 0.42, 0.16, lam(0x77756e)); s.position.y = 0.21; s.rotation.x = -0.18; g.add(s); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), new THREE.MeshLambertMaterial({ map: textTexture(54, 34, '#6c6a64', (q) => { q.fillStyle = '#2a2824'; for (let i = 0; i < 4; i++) q.fillRect(27 - [18, 22, 14, 20][i], 6 + i * 7, [36, 44, 28, 40][i], 2); }) })); f.position.set(0, 0.215, 0.083); f.rotation.x = -0.18; g.add(f); return g; }
  if (k === 'plant') { const g = new THREE.Group(), p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.32, 9), lam(0x8a5a40)); p.position.y = 0.16; g.add(p); const e = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 9), lam(0x2a2018)); e.position.y = 0.315; g.add(e); const lf = []; for (let i = 0; i < 11; i++) { const m = lam(0x3a6a34), l = B(0.09, 0.5 + (i % 3) * 0.14, 0.012, m), a = i * 2.4, t = 0.22 + (i % 4) * 0.13; l.geometry.translate(0, 0.27, 0); l.position.y = 0.32; l.rotation.order = 'YXZ'; l.rotation.y = a; l.rotation.x = t; g.add(l); lf.push(l); } g.userData.leaves = lf; return g; }
  if (k === 'tape') { const g = new THREE.Group(); g.add(B(0.17, 0.02, 0.11, lam(0x24262c))); const l = B(0.13, 0.004, 0.05, lam(0xc8c0a0)); l.position.y = 0.012; g.add(l); for (const x of [-0.035, 0.035]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 8), lam(0x111111)); c.position.set(x, 0.014, 0); g.add(c); } return g; }
  if (k === 'player') { const g = new THREE.Group(); const b = B(0.44, 0.2, 0.16, lam(0x34383e)); b.position.y = 0.1; g.add(b); for (const x of [-0.145, 0.145]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.01, 12), lam(0x14161a)); c.rotation.x = Math.PI / 2; c.position.set(x, 0.1, 0.082); g.add(c); } const w = B(0.12, 0.07, 0.01, lam(0x6a6252)); w.position.set(0, 0.1, 0.081); g.add(w); const h = B(0.3, 0.015, 0.02, lam(0x8a8c90)); h.position.y = 0.235; g.add(h); return g; }
  if (k === 'book') { const g = new THREE.Group(); g.add(B(0.17, 0.035, 0.24, lam(c || 0x2a3f5c))); const p = B(0.16, 0.026, 0.235, lam(0xd8d0b8)); p.position.x = 0.007; g.add(p); return g; }
  if (k === 'puck') { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.13, 10), lam(0x1c1c20)); t.position.y = 0.065; g.add(t); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.058, 0.03, 10), lam(0x5a1c1c)); l.position.y = 0.145; g.add(l); return g; }
  if (k === 'torch') { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), lam(0x3a2a5a)); t.rotation.z = Math.PI / 2; g.add(t); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.05, 8), lam(0x24262a)); h.rotation.z = Math.PI / 2; h.position.x = -0.095; g.add(h); return g; }
  if (k === 'scope') { const g = new THREE.Group(), m = lam(0x2e3238), b = B(0.16, 0.03, 0.2, m); b.position.y = 0.015; g.add(b); const a = B(0.05, 0.26, 0.05, m); a.position.set(0, 0.15, -0.07); g.add(a); const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), lam(0xb8bab8)); t.position.set(0, 0.27, 0.02); t.rotation.x = 0.4; g.add(t); const s = B(0.12, 0.014, 0.12, lam(0x50545a)); s.position.set(0, 0.11, 0.02); g.add(s); return g; }
  if (k === 'carton') { const g = new THREE.Group(), b = B(0.42, 0.24, 0.3, lam(0x9a7a50)); b.position.y = 0.12; g.add(b); const t = B(0.42, 0.004, 0.06, lam(0xb8a878)); t.position.y = 0.242; g.add(t); return g; }
  if (k === 'switch') { const g = new THREE.Group(); g.add(B(0.09, 0.13, 0.02, lam(0xc8c4b4))); const s = B(0.035, 0.06, 0.03, lam(0x8a2020, 0x300606)); g.add(s); return g; }
  if (k === 'heater') { const g = new THREE.Group(), m = lam(0xcfccc0); for (let i = 0; i < 12; i++) { const b = B(0.085, 0.52, 0.13, m); b.position.set(-0.55 + i * 0.1, 0.02, 0); g.add(b); } for (const y of [-0.2, 0.24]) { const b = B(1.2, 0.05, 0.08, m); b.position.y = y; g.add(b); } const p = B(0.04, 0.34, 0.04, m); p.position.set(0.64, -0.17, 0); g.add(p); return g; }
  if (k === 'photo') { const g = new THREE.Group(); g.add(B(0.34, 0.26, 0.02, lam(0x4a3320))); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.21), new THREE.MeshLambertMaterial({ map: textTexture(29, 21, '#8a9078', (q) => { q.fillStyle = '#a8b0b0'; q.fillRect(0, 0, 29, 9); q.fillStyle = '#3a4a30'; q.fillRect(12, 4, 5, 10); q.fillStyle = '#4a3a30'; q.fillRect(14, 12, 1, 5); q.fillStyle = '#26262a'; for (const x of [4, 8, 20, 24]) { q.fillRect(x, 10, 2, 7); q.fillStyle = '#b89a80'; q.fillRect(x, 8, 2, 2); q.fillStyle = '#26262a'; } }) })); f.position.z = 0.012; g.add(f); return g; }
  return null;
}
// o: {room, f, p:[a,s,y] | pos, label, mesh, c, rot, when, keep, fn, g(반짝임 끄기)}
function spot(id, o) {
  const pos = o.pos ? V3(...o.pos) : at(o.room, o.f, ...o.p), io = { kind: 'sp', pos: pos.clone().add(V3(0, o.dy ?? 0.05, 0)), f: Math.floor((pos.y + 0.05) / FH), label: o.label || '', data: { fn: o.fn || (() => { }) }, active: false };
  inter.push(io); const s = { id, o: io, when: o.when || (() => true), keep: o.keep, fn: o.fn || (() => { }) };
  if (o.mesh) { const m = typeof o.mesh === 'string' ? mesh(o.mesh, o.c) : o.mesh; m.position.copy(pos); if (o.rot !== undefined) m.rotation.y = o.rot; m.userData.floor = io.f; m.traverse(q => q.castShadow = false); S.add(m); s.mesh = m; }
  if (o.g !== false && (o.fn || o.note)) { const sp = new THREE.Sprite(glintMat); sp.scale.setScalar(0.09); sp.position.copy(pos).add(V3(0, o.mesh === 'flower' ? 0.55 : 0.28, 0)); sp.userData.floor = io.f; S.add(sp); s.glint = sp; }
  spotList.push(s); return s;
}
const V = (x) => typeof x === 'function' ? x() : x;
// 쪽지: 읽으면 수첩에 기록
function paper(id, o) {
  const fn = () => { A.C.snd.paper(); A.C.showNote(V(o.title), V(o.text)); if (o.clue) A.clue(V(o.clue)); if (!did(id)) A.fin(id, { nocp: true }); o.after && o.after(); };
  return spot(id, { ...o, label: o.label || o.title, mesh: o.mesh ?? 'paper', fn });
}
function item(id, it, o) { return spot(id, { ...o, when: () => (o.when ? o.when() : true) && !has(it) && !did('got_' + it), fn: () => { A.F.done['got_' + it] = 1; A.give(it, o.txt); o.after && o.after(); } }); }
function diary(n, o) { return spot('diary' + n, { ...o, label: '찢어진 일기장', mesh: 'paper', when: () => act() >= 1 && !A.F.diary.includes(n), fn: () => { if (A.F.diary.includes(n)) return; A.F.diary.push(n); A.C.snd.paper(); A.C.showNote(`하람의 일기 (${A.F.diary.length} / 6)`, A.DIARY[n]); A.save(); } }); }
function puz(id, o) {
  return spot(id, { ...o, when: () => (o.when ? o.when() : true) && !did(o.done || id), fn: () => {
    if (o.first && o.first()) return; const nd = (o.need || []).filter(k => !has(k) && !did(k)); if (nd.length) { if (o.onNeed && o.onNeed(nd)) return; A.C.snd.rattle(); return A.C.sub(typeof o.needMsg === 'function' ? o.needMsg(nd) : o.needMsg, 3.5); }
    A.puzzle(o.q(), () => { if (o.ok) o.ok(); else A.fin(o.done || id); }, o.bad);
  } });
}
const L26 = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], N = [...'0123456789'], sub = (t, d = 3) => A.C.sub(t, d), pic = (title, draw, help) => A.puzzle({ type: 'image', title, draw, help: help || '[Space] 닫기' }, () => { });
const inRoom = (n, f) => { const P = A.P, r = roomOf(P.pos.x, P.pos.z, P.pos.y + 0.2); return !!r && r.name === n && (f === undefined || floorOfY(P.pos.y + 0.2) === f); };

/* ======================= 배치 ======================= */
export function buildSpots(api) {
  A = api; S = A.C.scene; M = A.C.mats;
  glintMat = new THREE.SpriteMaterial({ map: textTexture(9, 9, null, (g) => { g.clearRect(0, 0, 9, 9); g.fillStyle = '#fff4c0'; g.fillRect(4, 0, 1, 9); g.fillRect(0, 4, 9, 1); g.fillRect(3, 3, 3, 3); }), transparent: true, opacity: 0.75, depthWrite: false, fog: false });
  A.glint = glintMat;
  for (const [id, p] of [['g_bridge', [43, FH * 2 + 1, 49]], ['g_window', [55.75, FH + 1, 7]], ['g_roof', [38.5, FH * 3 + 1, 60.5]]]) spot(id, { pos: p, when: () => false, g: false });
  act0(); act1(); act2(); act3(); act4(); act5(); act6(); act7(); act8();
}
// 문 옆(안쪽 in=1 / 바깥 in=-1) 자리와, 화면이 +a 쪽을 보게 하는 각도
const nearDoor = (n, f, inn, y = 1.25, side = 0, k = 0) => { const d = doorOf(n, f, k), r = d.room, cx = (d.x0 + d.x1) / 2, cz = (d.z0 + d.z1) / 2, wx = d.x1 - d.x0 > d.z1 - d.z0, rx = (r.x0 + r.x1) / 2 - cx, rz = (r.z0 + r.z1) / 2 - cz; return wx ? [cx + side, f * FH + y, cz + Math.sign(rz) * inn * .34] : [cx + Math.sign(rx) * inn * .34, f * FH + y, cz + side]; };
const face = (room, f, dir = 1) => { const F = frameOf(room, f), a = F.pt(0, 0, 0), b = F.pt(1, 0, 0); return Math.atan2((b.x - a.x) * dir, (b.z - a.z) * dir); };
const lit = (c, w = .5, h = .35) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c }));

function act0() {
  spot('usb', { room: '1-3 교실', f: 1, p: [5.3, 4.33, 0.77], label: '두고 온 USB', mesh: 'item', c: 0x3060c0, when: () => act() === 0 && !did('e_usb'), fn: () => A.boardScene() });
  // 카페 의자 (돌아보면 쌓여 있음)
  props.stackCh = [[42.1, 40.3], [43.4, 39.2], [44.0, 41.0], [42.8, 42.0]].map(([x, z]) => fx.put(fx.mkChair('chairG'), V3(x, FH, z), R() * 6));
}

/* ---------- 1막: 학습동 2층. 작년의 1-3 교실, 하람과 윤재는 짝꿍이었다 ---------- */
const SEATN = ['지우', '서준', '예린', '민서', '도현', '나연', '시우', '하은', '건우', '유나', '태윤', '소율', '재민'];
const COL = [6.83, 6.17, 4.33, 3.67, 1.83, 1.17], ROW = [2.6, 3.95, 5.3];
function seatChart(q) {
  q.rect(60, 14, 440, 340, '#d9d5c6', '#8a8678'); q.rect(180, 26, 200, 26, '#3f5a48'); q.txt('칠 판', 280, 44, '#e6e2d2', 13, 'center'); q.txt('창문', 78, 200, '#5a5546', 13); q.txt('복도', 456, 200, '#5a5546', 13);
  let n = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const x = 118 + c * 50 + (c >> 1) * 22, y = 78 + r * 86, off = K.gone.some(g => g[0] === r && g[1] === c); q.rect(x, y, 48, 52, '#efece0', '#6a6454'); if (off) { for (let i = 0; i < 13; i++) q.line(x + 5, y + 7 + i * 3, x + 43, y + 8 + (i * 17 % 11) + i * 2.4, '#1c1a18', 3); } else q.txt(SEATN[n % 13], x + 24, y + 31, '#2a2620', 13, 'center'); if (!off) n++; }
  q.txt('1학년 3반 자리 (붙은 두 칸이 짝꿍)', 280, 342, '#4a4436', 12, 'center');
}
let vaseM = null;
function act1() {
  const a1 = () => act() >= 1, room = '1-3 교실';
  item('vaseI', 'vase', { room, f: 1, p: [6.72, 3.0, 1.2], label: '국화가 꽂힌 꽃병', mesh: 'flower', when: () => act() === 1, txt: '꽃병을 들었다. 물이 아직 차갑다.' });
  spot('chart', { room, f: 1, p: [1.3, 4, 1.09], label: '자리표', mesh: 'paper', when: a1, fn: () => { pic('자리표', seatChart); A.clue('하람이 1학년이던 해의 1-3 자리표: 다섯 칸이 까맣게 지워져 있다. 붙은 두 칸이 짝꿍'); if (!did('chart')) { A.fin('chart', { nocp: true }); setTimeout(() => sub('하람이 1학년이던 해의 자리표다. 이 교실만 그때에 멈춰 있다.', 3.5), 300); } } });
  paper('duty13', { room, f: 1, p: [6.93, 5.2, 1.5], mesh: 'wall', rot: face(room, 1, -1), when: a1, title: '1인 1역', text: '칠판: 지우, 하은\n우유: 서준\n분리수거: 건우, 시우\n전등·에어컨: 도현 (복도 쪽)\n<b>창문: 강하람 (창가니까)</b>\n화분: 서윤재\n\n화분 담당 또 물 안 줌!!', clue: '1-3 1인 1역: 창문 담당은 강하람 (창가 자리)' });
  paper('news13', { room, f: 1, p: [3.95, 1.83, 0.77], when: a1, title: '1-3 학급 신문', text: '이달의 짝꿍 인터뷰\n<b>강하람 · 서윤재</b>\n\nQ. 둘이 맨날 무슨 얘기 해요?\n하람: 별 얘기요.\n윤재: 얘가 하고 저는 들어요.\n\nQ. 자리 바꾸고 싶어요?\n둘 다: 아니요.', clue: '1-3 학급 신문: 강하람과 서윤재는 짝꿍이었다' });
  spot('c13', { room, f: 1, p: [1, 0.2, 1.2], when: () => false, g: false });
  // 책상 열여덟 개: 꽃병을 들고 있을 때만
  ROW.forEach((a, r) => COL.forEach((s, c) => spot(`seat${r}${c}`, { room, f: 1, p: [a, s, 0.76], label: '이 책상에 꽃병 놓기', g: false, when: () => act() === 1 && has('vase') && !did('c13'), fn: () => {
    if (r === K.seat[0] && c === K.seat[1]) { delete A.F.items.vase; A.F.done.vase = 1; A.C.snd.chime(0.2); A.fin('c13'); for (const k of [0, 1]) { const d = doorOf('1-3', 1, k); d.target = 1; A.C.snd.creak(fx.dc(d)); } A.clue('하람은 1학년 때 1-3 창가 자리였다. 짝꿍은 윤재'); A.C.snd.creak(at(room, 1, a, s, .7)); sub('책상 서랍이 스르르 열렸다. 종이가 한 장 들어 있다.', 4); fx.haram(at(room, 1, 6.1, .9, 0), { life: 4, vanish: .8, quiet: true }); return; }
    const p = at(room, 1, a, s, 1); A.C.snd.glass(p); A.C.snd.slam(p); fx.toss('jar', V3(p.x, p.y + .2, p.z), V3((R() - .5) * 2, 1, (R() - .5) * 2)); sub(r === 2 && c === 2 ? '여기는 내 자리다. 꽃병이 저 혼자 미끄러졌다.' : '손을 떼자마자 꽃병이 밀려났다. 이 자리가 아니다.', 3.5); A.wrong(); } })));
  { vaseM = mesh('flower'); vaseM.userData.floor = 1; S.add(vaseM); fx.show(vaseM, false); spotList.push({ id: 'vaseOn', o: { active: false }, when: () => false, keep: D('c13'), mesh: vaseM, fn() { } }); }
  paper('slip', { room, f: 1, p: [2.6, 6.6, 0.77], when: D('c13'), title: '보건실 이용 확인증', text: '2-3  강하람\n10월 22일 점심시간.  사유: 밥이 안 넘어감\n\n(보건 선생님) 벌써 여섯 번째다. 왜 그러는지 말 안 하면\n<b>보건실에 있는 네 기록</b>, 담임 선생님께 보여 드린다.\n\n(뒷면, 하람 글씨)\n교장 선생님은 다 아시잖아요.\n<b>교장실 금고</b>에 넣어 둔 그 서류 때문이에요.', clue: '보건실 확인증(10/22): 하람은 밥을 못 먹고 보건실에 다녔다. 기록은 보건실에 있고, 이유는 교장실 금고 안 서류에 있다' });
  // 교무실
  paper('keyNote', { room: '교무실', f: 1, p: [0.02, 5.8, 1.42], mesh: 'wall', rot: face('교무실', 1), when: a1, title: '열쇠함 옆 쪽지들', text: '(노란 쪽지) 열쇠함 번호 또 까먹었어요 ㅠㅠ\n\n(파란 글씨) <b>보건실 내선이요.</b> 이번 학기만 세 번째 말씀드립니다.\n\n(빨간 글씨) 가져가시면 장부에 이름 좀요.', clue: '교무실 열쇠함 번호 = 보건실 내선 번호' });
  paper('extL', { room: '교무실', f: 1, p: [3.95, 2.2, 0.79], when: a1, title: '교내 내선 번호', text: () => K.exts.map(([n, v]) => `${n}   ${v ? `<b>${v}</b>` : '<s>████</s>  (커피를 쏟아서 번졌다)'}`).join('\n'), clue: '내선표: 보건실 줄만 커피에 번져서 안 보인다' });
  spot('phoneT', { room: '교무실', f: 1, p: [6.4, 2.2, 0.79], label: '전화기', mesh: 'phone', when: a1, keep: () => true, dy: .1, fn: () => { A.C.snd.beep(700, .06); pic('교무실 전화기', (q, w, h, t) => { q.rect(110, 60, 340, 230, '#26282c', '#4a4c50'); q.rect(140, 88, 280, 92, '#93a86a', '#14160f'); q.txt('부재중 전화  3', 156, 114, '#1c2410', 14); q.txt('보건실', 156, 146, '#1c2410', 18); q.txt(K.ext, 330, 146, '#1c2410', 24); q.txt('11/03  23:40', 156, 170, '#1c2410', 12); for (let i = 0; i < 12; i++) q.rect(160 + (i % 6) * 44, 204 + (i / 6 | 0) * 34, 32, 22, '#5a5c60'); }); A.clue(`교무실 전화기: 보건실(${K.ext})에서 부재중 전화 세 통`); if (!did('phoneT')) { A.fin('phoneT', { nocp: true }); setTimeout(() => { A.C.snd.voice(2.4, 1.3, .22, 1); sub('수화기: "하람이 또 안 먹었대요. 좀 데려와 주세요."', 4); }, 500); } } });
  spot('keybox', { room: '교무실', f: 1, p: [0.22, 6.7, 1.4], label: '열쇠함 (번호 네 자리)', when: () => act() === 1 && !did('keybox'), fn: () => A.C.openKeypad('keybox') });
  spot('after_keybox', { pos: [0, 0, 0], when: () => false, g: false, fn: () => { A.give('nurse'); A.C.showNote('열쇠 장부', '보건실: 한 개 (여기)\n\n교장실: <b>보건실 약장에 있음.</b>\n교장 선생님 혈압약이랑 같이 두심.\n이유는 묻지 마시고요.'); A.clue('교장실 열쇠는 보건실 약장에 있다'); } });
  paper('gY', { room: '교직원 소통 협력실', f: 1, p: [4, 2.5, 0.79], when: a1, title: '장학생 추천서: 서윤재', text: '담임 의견\n\n성적이 전부가 아니라는 말은 이 아이에게 위로가 되지 않습니다.\n늘 한 칸 뒤에 이름이 있었습니다.\n\n요즘 자주 코피를 쏟습니다.\n이번에 되면 좀 쉬게 하고 싶습니다.', clue: '윤재 담임의 추천서: 늘 한 칸 뒤, 요즘 자주 코피를 쏟는다' });
  // 보건실
  { const Fm = frameOf('보건실', 1), m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.15), new THREE.MeshLambertMaterial({ map: textTexture(70, 100, '#e4e2d8', (g) => { const r = [11, 8, 5.6, 4.2, 3.2, 2.4]; let y = 14, k = 3; r.forEach((q, i) => { for (let c = 0; c <= i; c++) { const x = 38 + (c - i / 2) * [0, 26, 18, 13, 10.5, 8.6][i], a = (k = k * 7 % 11) % 4 * Math.PI / 2; g.strokeStyle = '#181818'; g.lineWidth = q * .42; g.beginPath(); g.arc(x, y, q * .79, a + .35, a + 5.93); g.stroke(); } g.fillStyle = '#8a2020'; g.fillRect(3, y - 1, 4, 2); y += q + (r[i + 1] || 0) + 6; }); }), emissive: 0x1a1a18 })); m.position.copy(Fm.pt(4, 0.02, 1.6)); m.rotation.y = Fm.th; m.userData.floor = 1; S.add(m); }
  puz('eye', { room: '보건실', f: 1, p: [4, 0.1, 1.5], label: '시력 검사표 앞에 서기', done: 'nurseOut', when: () => did('li_nurse'), q: () => ({ type: 'eyetest', title: '보건실 시력 검사', count: 7, badMsg: '"다시."', okMsg: '"...그렇구나."' }), ok: () => { A.unlockIn('nurse'); A.C.snd.breath(A.P.pos, 1.4); sub('목소리가 멎었다. 문이 열렸다.', 3.5); } });
  paper('nurseRec', { room: '보건실', f: 1, p: [1, 1, 0.79], when: a1, title: '건강 기록지: 강하람', text: '알레르기: <b>메밀, 새우</b>\n(급식실에 전달함)\n\n시력 1.0 / 1.0\n별을 봐서 눈이 좋은 거란다.\n\n10월부터 점심을 거의 안 먹음.\n이유를 물으면 웃기만 한다.\n같이 다니던 친구도 요즘 안 보인다.', clue: '하람의 건강 기록: 알레르기 메밀, 새우 / 10월부터 점심을 안 먹었다' });
  item('prinKey', 'prin', { room: '보건실', f: 1, p: [7.32, 0.75, 0.985], label: '약장 선반의 열쇠', mesh: 'key', when: D('nurseOut'), txt: '혈압약 봉투 밑에 교장실 열쇠가 있다.' });
  // 교장실
  paper('crit', { room: '교장실', f: 1, p: [1.4, 4.5, 0.83], when: a1, title: '교장실 인수인계', text: '3. 화분은 일주일에 한 번만.\n4. 트로피장 유리 조심.\n5. 금고 번호 바꿨습니다. 원래 개교일(6월 30일)이었는데\n    홈페이지에도 나오는 날이라 학생들이 다 압니다.\n    지금은 <b>30주년 기념식수 심은 날 네 자리</b>.\n    잊어버리면 나무 앞 표석을 보세요.', clue: '교장실 금고 번호 = 개교 30주년 기념식수를 심은 날 네 자리. 개교일(6월 30일)은 이제 안 쓴다' });
  spot('frame', { room: '교장실', f: 1, p: [1.4, 3.3, 0.94], label: '액자 사진', mesh: 'photo', rot: face('교장실', 1), when: a1, keep: () => true, fn: () => { pic('액자 사진', (q) => { q.rect(90, 30, 380, 270, '#4a3320'); q.rect(104, 44, 352, 242, '#8a9078'); q.rect(104, 44, 352, 90, '#a8b0b0'); q.rect(104, 118, 352, 24, '#6a6e68'); for (let x = 104; x < 456; x += 26) q.rect(x, 104, 5, 38, '#7a7e78'); q.rect(276, 130, 8, 90, '#4a3a30'); for (let i = 0; i < 5; i++) q.dot(280 + (i % 2 ? 16 : -14), 90 + i * 13, 26 - i * 2, '#3a4a30'); q.rect(250, 226, 64, 28, '#75736c'); for (const x of [150, 196, 352, 398]) { q.rect(x, 160, 26, 84, '#26262a'); q.dot(x + 13, 150, 12, '#b89a80'); } q.txt('개교 30주년 기념식수, 옥상 정원에서', 280, 330, q.INK, 14, 'center'); }); A.clue('교장실 사진: 개교 30주년에 옥상 정원에 나무를 심었다. 나무 앞에 표석이 있다'); } });
  spot('stone', { room: '영상강의실 옥상', f: 1, p: [5, 5.2, 0.02], label: '기념식수 표석', mesh: 'stone', rot: face('영상강의실 옥상', 1), when: a1, keep: () => true, dy: .2, fn: () => { pic('표석', (q) => { q.rect(110, 50, 340, 250, '#77756e', '#55534c'); q.txt('기 념 식 수', 280, 110, '#26241f', 26, 'center'); q.txt('한별과학고등학교 개교 30주년', 280, 160, '#26241f', 15, 'center'); q.txt(`2020년 ${K.found[0]}월 ${K.found[1]}일`, 280, 210, '#26241f', 26, 'center'); q.txt('1990년 6월 30일 개교', 280, 256, '#26241f', 14, 'center'); }); A.clue(`옥상 정원 표석: 1990년 6월 30일 개교. 30주년 나무를 심은 날은 ${K.found[0]}월 ${K.found[1]}일`); } });
  puz('prinSafe', { room: '교장실', f: 1, p: [0.4, 6.4, 0.3], label: '금고', mesh: 'safe', rot: face('교장실', 1), keep: a1, when: a1, dy: 0.3, q: () => ({ type: 'wheels', title: '교장실 금고: 네 자리', wheels: Array(4).fill(N), answer: [...K.prin] }), ok: () => { A.fin('prinSafe'); A.C.snd.creak(A.P.pos); sub('금고가 열렸다. 봉투 하나가 미끄러져 나왔다.', 3); } });
  spot('judge', { room: '교장실', f: 1, p: [0.86, 6.4, 0.012], label: '한별 장학생 심사표', mesh: 'paper', when: () => did('prinSafe') && !did('star1'), fn: () => { A.C.snd.paper(); A.clue('10월 20일 장학생 심사: 하람이 "단독 발견" 가산점 5점으로 뽑혔다. 공동 발견이었다면 윤재가 됐을 것이다. 강하람 2-3, 서윤재 2-1'); A.C.showNote('한별 장학생 심사표 (10월 20일)', '전액 장학, 단 한 명.\n\n2-3 강하람   성적 96   봉사 0   발견 <b>+5</b>   합계 <b>101</b>\n2-1 서윤재   성적 95   봉사 3   발견 0    합계 98\n\n가산점 사유: 새 변광성 <b>단독 발견</b>\n\n(연필로 썼다 지운 자국)\n"공동 발견이면 둘 다 +5. 그럼 103 대 101인데."\n"<b>2-3이랑 2-1</b>에 가서 물어봤는데 둘 다 입을 다문다."'); A.then(() => A.star(1, visions.v1)); } });
  diary(0, { room: '1-1 교실', f: 1, p: [1.0, 7, 0.79] });
}

/* ---------- 2막: 학습동 3층. 책 사이에 쪽지를 끼워 주고받았다 ---------- */
const DAY = ['6/2', '6/30', '7/21', '9/22'];
const NOTE = [['하람 → 윤재', '윤재야 97쪽 봐. 이런 거 우리도 찍을 수 있대.\n동아리 이름 <b>별벗</b> 어때? 답장은 여기에 끼워 줘.\n말로 하면 되지 않냐고 하지 마. 재밌잖아.'], ['윤재 → 하람', '이름 유치해. 근데 좋아.\n대신 망원경은 내가 먼저 본다. <b>무조건.</b>'], ['하람 → 윤재', '8월에 천문대에서 밤새우자. 숙직 선생님은 내가 꼬실게.\n뭐라도 찾으면 <b>이름은 둘 다</b> 넣는 거다.\n가나다순이라 내가 앞인 건 어쩔 수 없음ㅋㅋ'], ['윤재 → 하람', '보고서 봤어. 내 이름 없더라.\n빠뜨린 거지? 그런 거면 괜찮아.\n<b>그냥 말만 해 줘.</b>']];
const BKC = [0x5a2a28, 0x2a3f5c, 0x38503a, 0x6a5a30];
function loanDB() {
  const B = K.books.map(b => b[1]), own = BOOKS.map(b => b[1]).filter(t => !B.includes(t));
  const H = [['5/12', DAY[0], B[0]], ['6/9', '6/20', own[0]], [DAY[1], '7/14', B[1]], ['7/2', DAY[2], B[2]], [DAY[3], '미반납', B[3]]], Y = [[DAY[0], '6/16', B[0]], ['6/12', DAY[1], B[1]], [DAY[2], '8/11', B[2]], ['8/25', '9/8', own[1]], ['9/9', DAY[3], B[3]]];
  return { [K.idH]: { name: '강하람', note: '(제적)', loans: H }, [K.idY]: { name: '서윤재', note: '(전학)', loans: Y } };
}
function foundNote(i) {
  const [who, t] = NOTE[i]; A.C.snd.paper(); A.fin('note' + i, { nocp: true }); A.clue(`「${K.books[i][1]}」 속 쪽지 (${DAY[i]}) ${who}: ` + t.replace(/<[^>]*>/g, '').split('\n').slice(0, 2).join(' ')); const n = [0, 1, 2, 3].filter(k => did('note' + k)).length;
  A.C.showNote(`「${K.books[i][1]}」 사이의 쪽지  (${n} / 4)`, `${DAY[i]}   ${who}\n\n${t}` + (i === 3 ? '\n\n(접힌 채 테이프가 그대로 붙어 있었다.\n하람은 이 책을 빌려 가 놓고 쪽지를 뜯지 않았다.)' : ''));
  if (n === 4 && !did('star2')) { A.fin('notes'); A.then(() => { A.F.chase = 'lib'; A.star(2, visions.v2, () => A.chase('lib')); }); }
}
function act2() {
  const a2 = () => act() >= 2;
  paper('rk3', { room: '1-5 교실', f: 2, p: [8.93, 4.4, 1.5], mesh: 'wall', rot: face('1-5 교실', 2, -1), when: a2, title: '2학기 중간고사 석차', text: '1  강하람\n2  서윤재\n3  박지우\n4  이도현\n\n(1등 이름이 볼펜으로 까맣게 긁혀 있다)', clue: '2학기 중간 석차: 1 강하람, 2 서윤재' });
  paper('rk4', { room: '2-4 교실', f: 2, p: [6.93, 5.4, 1.5], mesh: 'wall', rot: face('2-4 교실', 2, -1), when: a2, title: '2학기 기말고사 석차', text: '1  박지우\n2  이도현\n3  최민서\n4  신유나\n\n강하람: 제적 (11월)\n<b>서윤재: 전학</b> (11월)', clue: '2학기 기말 석차에는 둘 다 없다. 강하람은 제적, 서윤재는 전학' });
  paper('roll23', { room: '2-3 교실', f: 2, p: [1.3, 4.0, 1.09], when: a2, title: '2-3 출석부', text: () => '(번호는 가나다순)\n\n' + [...K.given.map((n, i) => `${i + 1}   ${n}`), `${K.numH}   <s>▇▇▇▇▇</s>   (칼로 긁혀 있다)`, ...['고서진', '김가온', '김도윤'].map((n, i) => `${K.numH + 1 + i}   ${n}`)].join('\n') + '\n...', clue: () => `2-3 출석부: ${K.numH}번 이름이 긁혀 있다. 가나다순으로 강하람 자리. 학번 ${K.idH}`, after: () => { if (!did('idH')) A.fin('idH', { nocp: true }); } });
  spot('deskH', { room: '2-3 교실', f: 2, p: [2.6, 6.83, 0.76], label: '꽃이 놓인 책상', mesh: 'flower', when: a2, keep: a2, fn: () => { A.C.snd.paper(); A.C.showNote('책상 서랍 속 수첩', '8월 17일 새벽 2시.\n<b>우리 별 찾은 날.</b> 이날을 우리 별 생일로 정했다.\n\n비밀번호 만들 때 자꾸 까먹으니까\n앞으로는 전부 이걸로 통일.\n<b>내 번호 두 자리 + 우리 별 생일.</b>'); A.clue('하람의 수첩: 비밀번호는 전부 "내 번호 두 자리 + 우리 별 생일(8월 17일)"'); } });
  spot('locker', { room: '2-1 교실', f: 2, p: [8.42, 3.1, 0.9], label: () => `사물함 ${K.idY} 서윤재`, when: () => a2() && !has('lockKey'), fn: () => { A.C.snd.rattle(); A.clue(`2-1 사물함: 서윤재 학번 ${K.idY}. 자물쇠로 잠겨 있다`); A.clue('책도랑 안내문: 하람과 윤재는 책 사이에 쪽지를 끼워 주고받았다. 빌린 책은 검색대에 학번을 넣으면 나온다'); A.C.showNote(`사물함  ${K.idY}  서윤재`, '자물쇠가 걸려 있다. 작은 열쇠로 여는 것이다.\n전학 갔다는데 왜 안 비웠지.\n\n문틈에 책도랑 안내문이 끼어 있다.\n"강하람, 서윤재. <b>책 사이에 쪽지 끼워서</b> 주고받지 마세요.\n반납할 때마다 나옵니다. 누가 뭘 빌렸는지\n<b>책도랑 검색대</b>에 학번만 넣으면 다 보여요."\n\n바닥에 <b>반으로 찢긴 사진</b>. 망원경 옆에 둘이 서 있는데\n한쪽 얼굴이 없다. 뒷면에 "별벗 첫날".'); if (!did('idY')) { A.fin('idY', { nocp: true }); setTimeout(() => A.C.snd.slam(at('2-1 교실', 2, 8.4, 5, 1)), 1500); } } });
  paper('carve', { room: '2-1 교실', f: 2, p: [5.3, 1.83, 0.77], when: a2, title: '책상에 새긴 글', text: '2 2 2 2 2 2 2 2 2 2\n2 2 2 2 2 2 2 2 2 2\n2 2 2 2 <b>1</b> 2 2 2 2 2\n\n(칼로 팠다. 하나뿐인 1은 다시 긁어 놨다)', clue: '윤재의 책상: 숫자 2로 뒤덮여 있다' });
  spot('libTerm', { room: '한결 책도랑', f: 2, p: [0.8, 0.8, 1.22], label: '도서 검색대', mesh: 'screen', c: 0x2a4a6a, keep: () => true, when: a2, fn: () => { const f = A.F; A.puzzle({ type: 'library', title: '한결 책도랑 도서 검색대', db: loanDB(), where: { ...Object.fromEntries(BOOKS.map(b => [b[1], `서가  ${b[0]}`])), ...Object.fromEntries(K.books.map((b, i) => [b[1], ['1-4 학급문고 (교실 뒤 사물함 위)', '연체: 2-2 이도현', '연체: 2-4 최민서', `서가  ${b[0]}`][K.where[i]]])) }, onView: (id) => { f.done['v' + (id === K.idH ? 'H' : 'Y')] = 1; A.clue(id === K.idH ? '하람의 대출 기록: ' + loanDB()[id].loans.map(l => `${l[2]}(${l[0]}~${l[1]})`).join(', ') : '윤재의 대출 기록: ' + loanDB()[id].loans.map(l => `${l[2]}(${l[0]}~${l[1]})`).join(', ')); if (did('vH') && did('vY') && !did('loans')) { A.fin('loans', { nocp: true }); A.clue('한 사람이 반납한 날 다른 사람이 바로 빌린 책이 네 권 있다: ' + K.books.map(b => b[1]).join(', ')); } } }, () => { }); } });
  const bk = (n, room, f, p, label) => spot('bk' + n, { room, f, p, label, mesh: 'book', c: BKC[n], when: () => act() >= 2 && did('loans') && !did('note' + K.where.indexOf(n)), fn: () => { fx.haram(behind(2.2), { life: 3, near: .3, vanish: .5, quiet: n !== 1 }); foundNote(K.where.indexOf(n)); } });
  bk(0, '1-4 교실', 2, [7.22, 3.0, 1.22], '학급문고의 책'); bk(1, '2-2 교실', 2, [2.6, 4.33, 0.78], '이도현 책상 위의 책'); bk(2, '2-4 교실', 2, [3.95, 1.83, 0.78], '최민서 책상 위의 책');
  spot('shelf', { room: '한결 책도랑', f: 2, p: [3.0, 8.3, 1.2], label: '400번대 서가', when: () => a2() && did('loans') && !did('note3'), fn: () => { const extra = [['410.3', '확률의 세계'], ['420.1', '빛의 물리'], ['431.5', '불꽃의 화학'], ['448.0', '지구의 그림자'], ['449.2', '달력 이야기'], ['450.9', '흔들리는 땅'], ['470.4', '세포의 하루'], ['481.6', '숲의 언어'], ['490.7', '새들의 길']], home = BOOKS.filter(b => !K.books.some((k, i) => i < 3 && k[1] === b[1])); let got = false;
    A.puzzle({ type: 'shelf', title: '한결 책도랑 400번대 서가', books: extra.concat(home).sort((a, b) => a[0] < b[0] ? -1 : 1), onPick: (b) => { if (b[1] === K.books[3][1]) { got = true; return true; } return '아무것도 끼워져 있지 않다.'; }, okMsg: '뭔가 끼워져 있다.' }, () => got && foundNote(3)); } });
  diary(1, { room: '한결 책도랑', f: 2, p: [2.4, 2.4, 0.79] });
}

/* ---------- 3막: 실험동 2층. 대회에 낸 파일은 성적처리실 컴퓨터에 있다 ---------- */
function act3() {
  const a3 = () => act() >= 3;
  paper('meetN', { pos: [mx(44) - .33, 2 * FH + 1.063, mz(50) - 2.1], when: a3, title: '학생 심의 회의 안내', text: '언제:  11월 5일 17시\n어디:  실험동 2층 <b>융합탐구실</b>\n안건:  천문 대회 보고서 이름 문제\n\n부를 사람: 2-1 서윤재\n부르지 말 사람: 학부모, 기자\n\n(볼펜으로) 하람이 그렇게 된 지 이틀 됐는데\n이름이 뭐가 중요하냐고 하십니다. 그래도 회의는 해야죠.', clue: '회의 안내: 하람이 죽고 이틀 뒤(11/5) 실험동 2층 융합탐구실에서 보고서 이름 문제로 회의를 했다' });
  paper('agenda', { room: '융합탐구실', f: 2, p: [8.9, 5.6, 1.5], mesh: 'wall', rot: face('융합탐구실', 2, -1), when: a3, title: '학생 심의 회의 (11월 5일)', text: '안건: 천문 대회 보고서 이름 문제\n\n· 대회에 낸 파일은 <b>성적처리실 컴퓨터</b>에 그대로 있음.\n· 도어락 번호는 담당 두 명만 앎.\n· 회의는 전부 녹음함. 테이프는 탁자 위.\n· 카세트는 <b>영어전용실</b>에 돌려놓음.\n\n결론: 학생이 사망하였으므로 <b>확인하지 않기로 함.</b>', clue: '11/5 회의: 대회에 낸 파일은 성적처리실 컴퓨터에 있다. 학교는 확인하지 않기로 했다. 녹음 테이프는 탁자 위, 카세트는 영어전용실' });
  item('tapeI', 'tape', { room: '융합탐구실', f: 2, p: [4.0, 3.4, 0.775], label: '회의 녹음 테이프', mesh: 'tape', when: a3, txt: '회의 녹음 테이프. 틀어 볼 기계가 있어야 한다.', after: () => { A.C.snd.voice(1.6, .7, .15, 1); } });
  puz('player', { room: '영어전용실', f: 2, p: [2.6, 2.0, 0.76], label: '듣기 평가용 카세트', mesh: 'player', keep: () => true, done: 'beep', when: a3, need: ['tape'], needMsg: '카세트 플레이어. 테이프가 없다.', q: () => { const L = [[.6, '(문 닫는 소리)'], [1.6, '교장: "하람이 보고서, 원본이 아직 남아 있습니까?"', 0, .6], [5.4, '교사: "네. 성적처리실 컴퓨터에 그대로 있어요."', 0, 1.05], [9.2, '교장: "가 봅시다. 바로 옆인데."', 0, .6], [11.6, '(복도로 나가는 발소리)']]; K.gr.forEach((d, i) => L.push([14 + i * .75, '', d])); L.push([17.2, '(문 열리는 소리)'], [18.0, '교장: "이건 못 본 걸로 합시다. 밖에 나가면 학교만 우스워져요."', 0, .6]); return { type: 'cassette', title: '카세트', label: '11/5 심의 회의', lines: L, len: 23, okMsg: '번호 누르는 소리가 네 번. 높낮이가 다 다르다.' }; }, ok: () => { A.fin('beep'); A.clue('테이프: 성적처리실 번호 누르는 소리. ' + rankWord()); setTimeout(() => sub(rankWord(), 6), 900); } });
  spot('replay', { room: '영어전용실', f: 2, p: [2.6, 2.0, 0.76], label: '카세트 다시 듣기', g: false, when: () => a3() && did('beep') && !did('gradeDoor'), fn: () => { K.gr.forEach((d, i) => setTimeout(() => A.C.snd.beep(420 + d * 95, .14, .12), i * 700)); sub(rankWord(), 6); } });
  { const d = doorOf('성적처리실', 2); paper('marker', { pos: [d.x0 - .42, 2 * FH + 1.45, d.z0 - .012], mesh: 'wall', rot: 0, when: a3, title: '번호판 옆에 붙은 쪽지', text: '채점하던 손으로 누르지 마세요.\n<b>형광펜 다 묻습니다.</b> 지구과학실험실 교탁에 있는\n<b>자외선 손전등</b>으로 비춰 봤더니 누른 숫자가 다 빛나요.\n\n(다른 글씨) 소리도 좀 줄여 주세요. 복도 끝까지 들립니다.\n<b>1번이 제일 낮은 소리, 9번이 제일 높은 소리.</b>\n이러면 번호를 왜 걸어요.', clue: '번호판 쪽지: 형광펜 묻은 숫자는 자외선 손전등(지구과학실험실 교탁)으로 비추면 빛난다. 큰 숫자일수록 소리가 높다' }); }
  paper('starT', { room: '지학연구실', f: 2, p: [1.6, 1.5, 0.79], when: a3, title: '별벗 담당 선생님 메모', text: '별벗 애들 상자는 <b>지구과학교과교실</b>에 맡아 둠.\n둘이 같이 있어야 열리게 만들었다고 자랑했다.\n<b>전원 키는 하람, 거울은 윤재.</b>\n\n10월부터는 둘이 따로 온다.\n서로 언제 왔다 갔는지 나한테 묻는다.\n\n이제는 아무도 안 온다.', clue: '별벗 담당 선생님: 별벗 상자는 지구과학교과교실에 있다. 전원 키는 하람, 거울은 윤재가 맡았다' });
  item('uvI', 'uv', { room: '지구과학실험실', f: 2, p: [1.2, 5.95, 0.94], label: '자외선 손전등', mesh: 'torch', when: a3, after: () => A.lockIn('quake', { rule: 'quakeIn', text: '쿵! 바닥이 한 번 크게 울렸다. 문이 틀어져서 안 열린다.' }) });
  paper('psnote', { room: '지구과학실험실', f: 2, p: [1.2, 4.0, 0.93], when: a3, title: '우리 학교 지진계 쓰는 법', text: 'R&E로 만든 지진계. 학교 안 <b>세 군데</b>에 묻었다.\n\n땅이 울리면 빠른 P가 먼저, 느린 S가 나중에 온다.\n우리 학교 흙에서는 <b>S가 0.1초 늦을 때마다 10 m.</b>\n\n세 곳에서 잰 거리가 모두 맞는 점이 울린 곳이다.', clue: '학교 지진계: S가 P보다 0.1초 늦으면 10 m. 세 거리가 모두 맞는 점이 울린 곳' });
  puz('quake', { room: '지구과학실험실', f: 2, p: [1.2, 5.0, 1.02], label: '저 혼자 움직이는 지진계', mesh: 'box', keep: () => true, done: 'quakeOut', when: () => did('li_quake'), q: () => ({ type: 'quake', title: '학교 지진계 기록: 11월 3일 23시 40분', st: K.quake, answer: K.epi, okMsg: '천문대 난간 바로 밑이다.', badMsg: '바늘이 더 세게 흔들린다. 거기가 아니다.' }), ok: () => { A.unlockIn('quake'); A.clue('지진계 기록 11월 3일 23:40: 천문대 난간 바로 밑에서 땅이 한 번 울렸다'); sub('천문대 난간 밑이다. 그날 밤 거기로 뭔가 떨어졌다. 틀어졌던 문이 다시 맞물린다.', 4.5); } });
  spot('uvpad', { pos: nearDoor('성적처리실', 2, -1, 1.25, .62), label: '번호판 비춰 보기', g: false, when: () => a3() && has('uv') && !did('gradeDoor'), fn: () => { A.C.snd.click(); pic('성적처리실 번호판', (q) => { q.rect(40, 14, 200, 340, '#0a0a14', '#2a2a44'); for (let i = 0; i < 12; i++) { const n = i === 9 ? '*' : i === 10 ? '0' : i === 11 ? '#' : String(i + 1), x = 64 + (i % 3) * 54, y = 60 + (i / 3 | 0) * 68, on = K.gr.includes(+n) && i < 9; q.rect(x, y, 44, 54, on ? '#2a5a2a' : '#15152a', on ? '#7aff6a' : '#24243c'); q.txt(n, x + 22, y + 36, on ? '#c8ffb0' : '#3a3a5a', 20, 'center'); }
    q.txt('테이프에서 들은 순서', 270, 40, '#d8d2bc', 14); if (!did('beep')) return q.txt('(아직 못 들었다)', 270, 70, q.DIM, 13); rankL().forEach(([t, k], i) => { const y = 60 + i * 60; q.rect(270, y, 270, 50, '#1c1b18', '#3a382e'); q.txt(`${i + 1}번째`, 284, y + 31, '#ffe0a0', 15); q.txt(t, 348, y + 31, '#d8d2bc', 14); for (let j = 0; j < 4; j++) q.rect(483 + j * 15, y + 40 - (j + 1) * 7, 11, (j + 1) * 7, j <= k ? '#6fb070' : '#2e2c26'); });
    if (did('marker')) { q.txt('쪽지: 큰 숫자일수록 소리가 높다', 270, 330, q.DIM, 13); } }); if (!did('glow')) A.fin('glow', { nocp: true }); A.clue('성적처리실 번호판에서 빛나는 숫자: ' + K.gr.slice().sort((a, b) => a - b).join(', ') + '. 순서는 테이프에서 들은 소리대로'); } });
  // 상자: 하람과 윤재가 만든 빛 자물쇠
  paper('plan', { room: '창의공작실', f: 2, p: [2.6, 2.6, 0.93], when: a3, title: '설계도: 빛으로 여는 상자', text: '별벗 보물 상자\n\n레이저가 <b>렌즈 셋을 다 지나 과녁에</b> 맞아야 뚜껑이 열린다.\n거울은 / 와 \\ 두 방향.\n다 만들면 <b>지구과학교과교실</b>에 맡기기로.\n\n넣을 것: <b>관측 원본. 절대 잃어버리면 안 됨.</b>\n만든 사람 강하람 서윤재', clue: '별벗 상자 설계도: 레이저가 렌즈 셋을 지나 과녁에 맞으면 열린다. 안에 관측 원본. 지구과학교과교실에 맡겼다' });
  paper('useLog', { room: '물리연구실', f: 2, p: [1.6, 1.5, 0.79], when: a3, title: '실험 기구 사용 대장', text: '10/22  광학 거울 1  서윤재  반납 안 함\n10/25  <b>거울 깨짐.</b> 서윤재가 말함.\n          "제가 던졌어요. 유체실험실 수조에."\n          이유는 말 안 함. 변상 처리.\n\n조각은 아직 수조 바닥에 있음. 손 넣지 말 것.', clue: '거울: 10/25 윤재가 깨서 유체지구과학실험실 수조에 던졌다' });
  item('lkeyI', 'lkey', { room: '지구과학교과교실', f: 2, p: [1.3, 3.75, 1.09], label: '레이저 전원 키', mesh: 'key', when: a3, after: () => A.lockIn('knock', { rule: 'knockIn', text: '문이 저절로 닫혔다. 밖에서 누가 두드린다.' }) });
  puz('knockD', { pos: nearDoor('지구과학교과교실', 2, 1, 1.3, .55), label: '노크에 대답하기', done: 'knockOut', when: () => did('li_knock'), q: () => { const d = doorOf('지구과학교과교실', 2), p = fx.dc(d); return { type: 'knock', title: '문 너머의 노크', seq: K.knock, knock: () => { A.C.snd.knock(p, 1); A.C.snd.thud(p, .8); d.mesh && fx.rattle(d.mesh, .15, .03); }, mine: () => A.C.snd.knock(A.P.pos, 1), badMsg: '밖에서 문을 걷어찼다. 처음부터 다시 두드린다.', okMsg: '조용해졌다.' }; }, ok: () => { A.unlockIn('knock'); A.clue('하람과 윤재는 노크로 서로를 알아봤다'); sub('"맞네. 너였구나."', 3.5); A.C.snd.voice(1.6, .9, .25, 1); } });
  let hand = 0;
  spot('mirrorI', { room: '유체지구과학실험실', f: 2, p: [3.0, 4.75, 1.1], label: '수조 바닥의 거울 조각', mesh: 'item', c: 0xb0c8d8, when: () => a3() && !did('got_mirror'), fn: () => {
    if (!hand++) { A.C.snd.jolt(1.3); A.C.snd.spray(); A.G.shake = 1; sub('물속에서 뭐가 손목을 잡았다 놓았다.', 3.5); fx.haram(A.P.pos.clone().add(V3(-A.P.lookDir.x * 1.4, 0, -A.P.lookDir.z * 1.4)), { life: 4, near: 0.5 }); return; }
    A.F.done.got_mirror = 1; A.give('mirror'); } });
  puz('laser', { room: '지구과학교과교실', f: 2, p: [1.0, 6.5, 0.875], rot: face('지구과학교과교실', 2), first: () => { if (did('boxS')) return false; A.C.snd.click(); A.fin('boxS', { nocp: true }); A.clue('별벗 상자(지구과학교과교실): 전원 키는 하람이 이 교실 교탁에 뒀고, 윤재가 맡은 거울은 깨졌다. 자세한 건 물리연구실 사용 대장'); A.C.showNote('별벗 상자', '뚜껑에 작은 과녁이 달려 있다. 빛을 맞혀야 열리는 것 같다.\n옆면에 종이가 붙어 있다.\n\n"둘이 같이 있어야 열림.\n<b>전원 키</b>: 하람 (이 교실 교탁에 둠)\n<b>거울</b>: 윤재"\n\n거울 자리 하나가 비어 있다. 그 밑에 다른 글씨.\n"거울 깨졌음. <b>물리연구실 사용 대장</b>에 적어 둠."'); return true; }, label: '별벗 상자 (레이저 자물쇠)', mesh: 'box', keep: () => true, when: a3, need: ['mirror', 'lkey'], needMsg: (n) => `아직 못 연다. ${n.map(k => ({ mirror: '거울 하나가 빠져 있다', lkey: '레이저 전원 키가 없다' })[k]).join('. ')}.`, q: () => ({ type: 'laser', title: '별벗 상자: 빛 자물쇠', digit: '★', w: 9, h: 6, src: [0, 1, 1, 0], lens: ['4,2', '7,3', '8,1'], block: ['8,5', '6,0', '2,5'], goal: '7,2', mirrors: { '1,5': '\\', '2,0': '/', '5,3': '/', '1,2': '\\', '6,2': '/', '7,0': '/', '3,4': '\\', '6,3': '\\', '1,1': '/', '8,0': '\\', '8,3': '\\' }, okMsg: '뚜껑이 열렸다.' }), ok: () => { A.fin('laser'); A.give('orig', '관측 원본을 챙겼다.'); A.clue('관측 원본 8/17 02:04: 먼저 본 사람 서윤재, 기록 강하람'); A.C.showNote('관측 원본', '8월 17일 02:04\n목록에 없는 별. 밝기 11.2등급.\n\n<b>먼저 본 사람: 서윤재</b>\n받아 적은 사람: 강하람\n\n(구석에 작게) 윤재 소리 지르다 의자에서 떨어짐ㅋㅋ'); } });
  paper('essay', { room: '영어교과교실', f: 2, p: [1.3, 3.75, 1.09], when: a3, title: 'English Essay: Seo Yunjae', text: '"Second Place"\n\nNobody remembers who was second on the Moon.\nEverybody looks at the Sun.\nI want to be looked at. Just once.\n\n(선생님) 좋은 글이구나. 요즘 괜찮니?', clue: '윤재의 영어 작문 "Second Place"' });
  paper('hist', { room: '역사마루', f: 2, p: [4.4, 2.3, 0.4], when: a3, title: '전시: 우리 학교 천문대', text: '1990  6월 30일 개교.\n1998  옥상에 돔 하나.\n2014  네모난 관측실 증축, 망원경 넉 대.\n올해   천문동아리 "별벗" 생김. 부원 두 명.\n올해   학생이 새 변광성 발견.\n\n(마지막 줄 밑이 칼로 도려내져 있다)', clue: '역사마루: 천문동아리 별벗은 부원이 두 명뿐이었다' });
  for (const [r, f, p] of [['2-2 교실', 2, [0.06, 4, 2.6]], ['융합탐구실', 2, [0.2, 6.2, 1.6]], ['역사마루', 2, [0.1, 1.2, 2.2]]]) spot('clk' + r, { room: r, f, p, label: '멈춘 시계', when: a3, g: false, fn: () => { sub('23시 40분에서 멈춰 있다.', 3); A.clue('이쪽 시계는 전부 23시 40분에 멈춰 있다'); } });
  paper('season', { room: '지구과학교과교실', f: 2, p: [8.43, 4.4, 1.5], mesh: 'wall', rot: face('지구과학교과교실', 2, -1), when: a3, title: '계절 별자리', text: '봄: 사자, 처녀, 목동\n여름: 거문고, 백조, 독수리\n가을: 페가수스, 안드로메다, 물고기\n겨울: 오리온, 큰개, 쌍둥이, 토끼', clue: '계절 별자리: 봄 사자·처녀·목동 / 여름 거문고·백조·독수리 / 가을 페가수스·안드로메다·물고기 / 겨울 오리온·큰개·쌍둥이·토끼' });
  puz('grade', { room: '성적처리실', f: 2, p: [1.135, 1.75, 1.0], label: '켜져 있는 컴퓨터', mesh: lit(0x4a6a8a), rot: face('성적처리실', 2), keep: () => true, done: 'star3', when: a3, need: ['orig'], onNeed: () => { A.C.snd.click(); if (!did('gpc')) A.fin('gpc', { nocp: true }); A.clue('성적처리실 컴퓨터: 보고서가 두 개고 발견자가 다르다. 맞는 쪽을 알려면 관측 원본이 필요하다. 원본은 별벗 상자에, 상자는 지구과학교과교실에'); A.C.showNote('성적처리실 컴퓨터', '천문 대회 폴더에 보고서가 두 개다.\n<b>보고서_초안</b>    발견자: 강하람 · 서윤재\n<b>보고서_최종</b>    발견자: 강하람\n\n모니터에 쪽지가 붙어 있다.\n"어느 쪽이 맞는지는 <b>관측 원본</b>을 봐야 압니다.\n원본은 별벗 상자 안에 있고, 상자는 <b>지구과학교과교실</b>에 있어요.\n(빨간 글씨) 열지 마세요. 교장"'); return true; }, q: () => ({ type: 'files', title: '성적처리실 컴퓨터', path: '교무 > 대회 > 전국 학생 천문 관측 대회', need: [1, 2], files: [['9/01 10:12', '대회 안내문', ['마감: 9월 8일 자정.', '발견자 칸은 한 칸입니다. 두 명 이상이면 비고란에 적으세요.']], ['9/08 21:10', '보고서_초안', ['별 이름: HY-0817', '발견자: 강하람 · 서윤재', '', '!작성자 강하람']], ['9/08 23:58', '보고서_최종_진짜최종', ['별 이름: HY-0817', '!발견자: 강하람', '비고: 없음', '', '작성자 강하람']], ['9/15 09:30', '수상자 명단', ['대상: 강하람 (한별과학고 2학년)', '새 변광성 단독 발견']], ['9/16 13:05', '문의 메일', ['"안녕하세요. 발견자 이름을 고치려면 어떻게 하나요?"', '보낸 사람: 강하람', '', '!답장 없음. 다시 묻지도 않음.']]], okMsg: '초안에는 두 사람, 최종본에는 한 사람.' }), ok: () => { A.clue('9월 8일 23:58: 하람이 마감 2분 전에 윤재의 이름을 빼고 냈다'); A.star(3, visions.v3, () => { A.C.snd.buzz(); setTimeout(() => sub('뒤에서 복합기가 종이를 한 장 뱉었다.', 4), 3600); }); } });
  // 둘 사이가 틀어지는 과정
  paper('phys1', { room: '물리실험실', f: 2, p: [1.2, 5.75, 0.95], when: a3, title: '실험 조 편성', text: '1조  박지우, 이도현\n2조  최민서, 신유나\n3조  강하람, <s>서윤재</s>\n\n10/25  윤재가 조를 바꿔 달라고 함. 이유는 말 안 함.\n하람이한테 물었더니 "제가 잘못해서요" 하고 만다.\n\n3조는 하람이 혼자 한다.', clue: '물리 실험 조: 10월 25일 윤재가 하람과 조를 바꿔 달라고 했다. 하람은 "제가 잘못해서요"라고만 했다' });
  paper('phys2', { room: '물리교과교실', f: 2, p: [1.3, 3.75, 1.09], when: a3, title: '물리 쪽지 시험', text: '강하람   20 / 20\n서윤재   19 / 20\n\n(윤재 시험지 뒷면)\n틀린 문제 하나를 처음부터 다시 푼 흔적.\n열한 번.', clue: '물리 쪽지 시험: 하람 20, 윤재 19. 윤재는 틀린 문제를 열한 번 다시 풀었다' });
  diary(2, { room: '물리연구실', f: 2, p: [4.2, 6.0, 0.79] });
}
const rankL = () => { const s = K.gr.slice().sort((a, b) => a - b); return K.gr.map(v => [['제일 낮은 소리', '두 번째로 낮은 소리', '두 번째로 높은 소리', '제일 높은 소리'][s.indexOf(v)], s.indexOf(v)]); };
export const rankWord = () => rankL().map(([t], i) => `${i + 1}번째 ${t}`).join(', ');

/* ---------- 4막: 실험동 1층. 하람이 빌려 갔다가 돌려주지 못한 열쇠 ---------- */
const mix = (c, k) => new THREE.Color(c).lerp(new THREE.Color(0x7a6a30), k);
function posterPaint(g, S1) {
  const T = (t, x, y, z, c = '#e8e2cc', al = 'center') => { g.fillStyle = c; g.font = `${z}px Galmuri11, monospace`; g.textAlign = al; g.fillText(t, x, y); }; g.fillStyle = '#141a34'; g.fillRect(0, 0, S1, S1); for (let i = 0; i < 90; i++) { g.fillStyle = i % 5 ? '#6a76a8' : '#fff4c8'; g.fillRect(i * 97 % S1, i * 53 % 210, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
  T('별벗 가을 공연', S1 / 2, 42, 26, '#ffe0a0'); T('우리 별의 노래', S1 / 2, 78, 20); g.fillStyle = '#0a0c18'; g.fillRect(40, 170, 250, 70); g.fillStyle = '#d8d2bc'; g.fillRect(48, 204, 234, 26); g.fillStyle = '#0a0c18'; for (let i = 0; i < 17; i++) if (i % 7 !== 2 && i % 7 !== 6) g.fillRect(58 + i * 13.5, 204, 7, 15);
  for (const [x, c] of [[120, '#3a4468'], [205, '#4a3a58']]) { g.fillStyle = c; g.fillRect(x - 16, 128, 34, 46); g.beginPath(); g.arc(x, 116, 14, 0, 7); g.fill(); } T('제일 어두운 밤이 낮은 도 (1)', S1 / 2, 268, 15, '#ffe0a0'); T('한 칸 밝아질 때마다 한 음 위로', S1 / 2, 290, 14); T('피아노 강하람 서윤재', S1 / 2, 318, 12, '#8a94c0');
}
function act4() {
  const a4 = () => act() >= 4;
  PLANTS.forEach(([n, x, z], i) => { const s = spot('plant' + i, { pos: [x, FH + .01, z], label: n, mesh: 'plant', keep: () => true, dy: .5, g: false, when: () => act() === 4 && !has('dutyKey') && !did('dutyDoor'), fn: () => {
    if (i !== K.plant) { A.C.snd.creak(A.P.pos); return sub(['잎 끝이 다 말랐다. 물 달라는 것 같다.', '흙이 바싹 갈라져 있다.', '시든 잎이 손에 묻어난다.'][i % 3] + ' 이건 진짜 화분이다.', 3.2); }
    A.give('dutyKey', '잎이 플라스틱이다. 화분을 들자 숙직실 열쇠가 있었다.'); A.F.done.plantF = 1; } }); s.leaves = s.mesh.userData.leaves; });
  paper('dutyN', { room: '성적처리실', f: 2, p: [frameOf('성적처리실', 2).A - .4, .6, 1.01], when: a4, title: '복합기에서 나온 종이', text: '시설과에서 교무실로   11월 6일\n\n3일 밤에 강하람 학생이 빌려 간 <b>토론학습실 열쇠</b>가\n아직 안 돌아왔습니다. 그날 밤 기록은\n숙직실 열쇠 대장에 다 있으니 직접 보세요.\n\n<b>숙직실 열쇠</b>는 자꾸 없어져서 화분 밑으로 옮겼습니다.\n실험동 1층이랑 카페에 있는 것 중에 <b>물 안 줘도 되는 화분</b>이에요.', clue: '시설과 종이(11/6): 3일 밤 하람이 토론학습실 열쇠를 빌려 갔다. 기록은 숙직실 열쇠 대장에. 숙직실 열쇠는 실험동 1층과 카페 화분 중 물 안 줘도 되는 것 밑에 있다' });
  paper('ledger', { room: '숙직실', f: 1, p: [4.44, 2.2, 1.4], mesh: 'wall', rot: face('숙직실', 1, -1), when: a4, title: '실습실 열쇠 대장', text: '10/30  서고            최민서      반납\n10/31  첨단공학실   강하람      반납\n11/01  미술실         박지우      반납\n11/03  <b>토론학습실   강하람      미반납</b>\n\n(아래에 다른 글씨로)\n유품은 상담실에 모아 둠. 가족이 가지러 오면 드릴 것.\n상담실 열쇠는 옆 고리에.', clue: '열쇠 대장: 토론학습실 열쇠는 11/3 하람이 빌리고 반납 못 함. 유품은 상담실에 있다' });
  item('counK', 'counKey', { room: '숙직실', f: 1, p: [3.6, 1.2, 0.05], label: '바닥에 떨어진 상담실 열쇠', mesh: 'key', when: a4, after: () => { A.C.snd.phone(at('숙직실', 1, 4, 3.7, 1)); setTimeout(() => sub('텔레비전 전원은 뽑혀 있다.', 3), 2600); } });
  spot('relic', { room: '상담실', f: 1, p: [2.0, 3.5, 0.47], label: '유품 상자: 강하람', mesh: 'carton', keep: () => true, when: a4, fn: () => { A.C.snd.paper(); const first = !did('relic'); if (first) { A.F.done.relic = 1; for (const k of ['debKey', 'phoneH', 'thread']) A.F.items[k] = 1; A.C.snd.pickup(); A.clue('유품 상자: 토론학습실 열쇠, 깨진 휴대폰, 손에 쥐고 있던 파란 실. 실은 생명과학실험실 섬유 표본집과 대 보면 뭔지 나온다'); A.clue('열쇠 대여증(11/3 22:40): 하람은 윤재에게 줄 것을 토론학습실 피아노 안에 넣어 두려고 했다'); A.fin('relic'); } A.C.showNote('유품 상자: 2-3 강하람', '<b>휴대폰</b>: 화면 깨짐, 켜지지 않음\n<b>토론학습실 열쇠</b>와 대여증\n   "22:40. 윤재 줄 거 <b>피아노 안에</b> 넣어 두려고요. 강하람"\n<b>파란 실 한 가닥</b>: 오른손에 쥐고 있었음\n   "옷에서 나온 것으로 보임. 조사하지 않음."\n\n(포스트잇) <b>생명과학실험실 섬유 표본집</b>이랑 대 보면\n무슨 실인지 바로 나와요.\n(빨간 글씨) 하지 마세요.'); if (first) setTimeout(() => { A.C.snd.breath(A.P.pos, 1.4); fx.haram(at('상담실', 1, 2.9, 6.6, 0), { life: 6, vanish: .8 }); setTimeout(() => sub('토론학습실이면 내가 창문으로 들어온 방이다. 그때 피아노가 저 혼자 울렸다.', 5), 6500); }, 900); } });
  paper('counsel', { room: '상담실', f: 1, p: [2.0, 3.78, 0.472], when: a4, title: '상담 기록: 서윤재', text: '10월 24일\n"제가 먼저 봤어요. 근데 아무도 안 믿어요."\n"무엇을?" 하고 물었지만 대답하지 않음.\n\n"그 애는 왜 말을 안 할까요. 한마디면 되는데."\n\n손목의 <b>천문동아리 팔찌</b>를 계속 만짐.', clue: '윤재 상담(10/24): "제가 먼저 봤어요. 그 애는 왜 말을 안 할까요." 손목에 천문동아리 팔찌' });
  item('slidesI', 'slides', { room: '생명과학실험실', f: 1, p: [3.0, 3.22, 0.95], label: '섬유 표본집', mesh: 'item', c: 0x6a5a40, when: a4, txt: '섬유 표본집. 표지에 "전자현미경실에서 볼 것"이라고 적혀 있다.' });
  puz('fiber', { room: '전자현미경실', f: 1, p: [3.02, 3.75, 1.0], label: '전자현미경 화면', mesh: lit(0x3a6a4a), rot: face('전자현미경실', 1, -1), keep: () => true, when: a4, need: ['thread', 'slides'], needMsg: (n) => n.includes('thread') ? '전자현미경. 지금은 볼 것이 없다.' : '실만 봐서는 뭔지 모른다. 비교할 섬유 표본이 있어야 한다.', q: () => ({ type: 'fiber', title: '전자현미경: 파란 실은 어디에서 나왔나', ref: K.fib, answer: K.fibA, badMsg: '꼬임이 다르다.', okMsg: '같은 실이다.' }), ok: () => { A.fin('fiber'); const L = ['교복 셔츠', '체육복', '커튼', '실내화 끈', '담요']; L[K.fibA] = '<b>천문동아리 단체 팔찌 (두 개 제작)</b>'; A.C.showNote('섬유 표본집', L.map((t, i) => `${i + 1}번  ${t}`).join('\n') + '\n\n하람의 팔찌는 유품 상자에 없었다.\n아니, 하람은 팔찌를 안 끊었다. 그럼 이 실은.'); A.clue('하람이 쥐고 있던 파란 실은 천문동아리 팔찌에서 나왔다. 팔찌는 두 개뿐이다'); } });
  spot('printer', { room: '첨단공학실', f: 1, p: [6.4, 4.75, 0.82], label: '3D 프린터로 뽑은 건반', mesh: 'item', c: 0xe4e0d0, when: () => a4() && did('debDoor') && !did('got_keyA'), keep: () => a4() && !did('got_keyA'), fn: () => { A.F.done.got_keyA = 1; A.give('keyA', '하얀 건반이다. 밑면에 "11/1 하람"이라고 찍혀 있다.'); A.C.snd.clunk(); A.G.shake = 0.4; for (let i = 0; i < 3; i++) fx.toss('box', at('첨단공학실', 1, 4.5, 2 + i * 2.5, 2), V3((R() - .5) * 3, 1, (R() - .5) * 3), { delay: i * 0.4 }); setTimeout(() => sub('전원 꺼져 있는데 왜 움직여!', 3), 1800); } });
  paper('pianoN', { room: '토론학습실', f: 1, p: [0.45, 1.68, 1.307], when: a4, title: '피아노 위 쪽지', text: '윤재야, 네 거 이 안에 넣고 잠갔어.\n<b>우리 별의 노래</b> 끝까지 치면 뚜껑 열려. 너 칠 수 있잖아.\n\n까먹었으면 곡은 <b>미술실 포스터</b>, 음은 <b>수리데이터분석실 그래프</b>.\n둘 다 봐야 칠 수 있음.\n\n건반 하나 부러진 건 <b>첨단공학실 3D 프린터</b>에 새로 뽑아 놨어.\n강하람', clue: '피아노 쪽지: 윤재에게 줄 것이 피아노 안에 있다. 우리 별의 노래를 끝까지 치면 열린다. 부러진 건반은 첨단공학실 3D 프린터에, 곡은 미술실 포스터와 수리데이터분석실 그래프에' });
  puz('poster', { room: '미술실', f: 1, p: [9.42, 1.6, 1.5], label: '찢어진 공연 포스터', mesh: 'wall', rot: face('미술실', 1, -1), keep: () => true, when: a4, q: () => ({ type: 'jigsaw', title: '찢어진 포스터', shuffle: K.jig, paint: posterPaint, okMsg: '다 맞췄다.' }), ok: () => { A.fin('poster'); A.clue('공연 포스터: 제일 어두운 밤이 낮은 도(1). 한 칸 밝아질 때마다 한 음 위로'); A.C.snd.creak(A.P.pos); } });
  spot('posterR', { room: '미술실', f: 1, p: [9.42, 1.6, 1.5], label: '맞춘 포스터', g: false, when: () => a4() && did('poster'), fn: () => pic('별벗 가을 공연', (q, w, h, t, g) => { g.save(); g.translate(115, 20); posterPaint(g, 330); g.restore(); }) });
  spot('graph', { room: '수리데이터분석실', f: 1, p: [2.2, 2.0, 0.95], label: '밝기 변화 그래프', mesh: 'screen', c: 0x203a5a, when: a4, keep: () => true, rot: 0, fn: () => { pic('HY-0817 밝기 변화 (위로 갈수록 밝다)', (q) => { for (let i = 0; i < 9; i++) q.line(70, 40 + i * 33, 520, 40 + i * 33, '#2e2b22'); q.line(70, 30, 70, 320, q.DIM, 2); q.line(70, 320, 520, 320, q.DIM, 2); const p = K.tune.map((v, i) => [110 + i * 62, 40 + (8 - v) * 33]); p.forEach(([x, y], i) => { if (i) q.line(...p[i - 1], x, y, '#5a7aa0', 2); q.dot(x, y, 6, '#ffe0a0'); q.txt(`${8 + (i > 3)}/${[17, 21, 25, 29, 2, 6, 10][i]}`, x, 340, q.DIM, 11, 'center'); }); }); if (!did('graph')) A.fin('graph', { nocp: true }); A.clue('밝기 그래프: 날짜 순서대로, 제일 어두운 날에서 ' + K.tune.map(v => v - 1).join(', ') + '칸 위'); } });
  paper('news', { room: '서고', f: 1, p: [1.5, 1.75, 0.79], when: a4, title: '한별신문 11월 1일', text: '<b>"혼자서 별을 찾은 학생"</b>\n\n2학년 강하람 학생이 새 변광성을 단독으로 발견해 화제다.\n강 학생은 "운이 좋았다"며 말을 아꼈다.\n\n(신문이 반으로 구겨졌다 펴졌다.\n"단독"이라는 글자만 손톱으로 뜯겨 있다)', clue: '11월 1일 신문: "강하람 학생, 새 변광성 단독 발견"' });
  paper('rne', { room: '영재교육원', f: 1, p: [1.6, 1.5, 0.79], when: a4, title: 'R&E 중간 보고', text: '주제: 별의 밝기를 소리로 바꾸기\n연구원: 강하람, 서윤재\n\n11월 발표자 칸이 비어 있다.\n지도 교사: "둘 중에 누가 할지 아직도 안 정했니?"', clue: 'R&E: 하람과 윤재는 별의 밝기를 소리로 바꾸는 연구를 같이 했다' });
  spot('piano', { room: '토론학습실', f: 1, p: [0.9, 1.4, 0.9], when: () => false, g: false, fn: () => {
    if (act() < 4 || did('star4')) { A.C.snd.piano(A.P.pos, 60 + (R() * 12 | 0), 0.5); return sub(act() < 1 ? '건반 하나가 눌린 채로 올라오지 않는다.' : '낮은 소리가 길게 남는다.', 2.5); }
    if (!has('keyA')) return sub('건반 하나가 부러져서 없다. 위에 쪽지가 있다.', 3.5);
    if (!did('fiber')) return sub('손가락에 감긴 파란 실이 자꾸 당겨진다. 이게 뭔지부터 알아봐야겠다.', 4);
    A.puzzle({ type: 'piano', title: '토론학습실 피아노: 우리 별의 노래', answer: K.tune, badMsg: '옆자리에서 누가 손을 툭 쳤다. 틀렸다.' }, () => { A.C.snd.creak(A.P.pos); A.C.snd.paper(); A.clue('피아노 안의 편지(11/3 밤, 안 뜯음): 하람은 윤재를 11시 반에 천문대로 불렀고, 휴대폰으로 녹음해 두겠다고 했다. 깨진 소리는 딥러닝실에서 살릴 수 있다'); A.then(() => A.star(4, visions.v4)); A.C.showNote('피아노 안에 있던 봉투', '윤재에게\n\n우리 별 밝기로 만든 노래야. 제목은 네가 지어.\n네가 먼저 봤으니까.\n\n할 말 있어. <b>11시 반에 천문대로 와.</b>\n이번엔 휴대폰으로 녹음해 둘 거야. 나중에 딴소리 못 하게.\n소리 깨져도 <b>딥러닝실</b> 우리 프로그램 돌리면 살아나는 거 알지?\n하람\n\n(봉투는 뜯은 적이 없다)'); }); } });
  diary(3, { room: '생명과학연구실', f: 1, p: [4.2, 1.5, 0.79] });
  const dl = inter.find(o => o.kind === 'note' && o.label === '숙직 일지'); if (dl) dl.data.text = '<b>숙직 일지: 11월 3일 (토)</b>\n\n22:00 실험동 순찰. 이상 없음.\n22:40 강하람 학생, 토론학습실 열쇠 빌려 감.\n23:10 천문대 불 켜짐. 관측 신청 있음.\n<b>23:40 옥상 쪽에서 쿵 소리.</b>\n23:55 확인. 천문대 문 잠겨 있음. 불 꺼짐.\n\n그 뒤로 토요일마다 칠판에 글씨가 생긴다. 지워도 생긴다.';
}

/* ---------- 5막: 지하. 타이머 카메라에 남은 필름을 현상한다 ---------- */
function photos(q) {
  K.ph.forEach(([t, n], i) => { const x = 24 + (i % 2) * 262, y = 14 + (i >> 1) * 176; q.rect(x, y, 250, 166, '#d8d2bc'); q.rect(x + 8, y + 8, 234, 128, '#0a0c18'); let s = 11 + i * 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = []; while (P.length < n) { const a = [x + 20 + r() * 208, y + 18 + r() * 44]; if (P.every(b => Math.hypot(a[0] - b[0], a[1] - b[1]) > 20)) P.push(a); } P.forEach(a => q.dot(a[0], a[1], 3, '#fff4d0'));
    q.rect(x + 8, y + 106, 234, 30, '#1c1e24'); const man = (mx, c, arm) => { q.dot(x + mx, y + 74, 6, c); q.rect(x + mx - 6, y + 80, 12, 28, c); if (arm) q.line(x + mx, y + 86, x + mx + arm, y + 84, c, 4); };
    if (t !== '23:41') { man(150, '#5a5e70'); man(t === '23:40' ? 124 : 84, '#3a3e4c', t === '23:40' ? 24 : 0); if (t === '23:40') q.rect(x + 141, y + 81, 4, 7, '#5080ff'); } else man(110, '#3a3e4c'); q.txt(t, x + 125, y + 156, '#2a2018', 13, 'center'); });
}
const SN = ['봄', '여름', '가을', '겨울'];
export const red = { on: true };
function act5() {
  const a5 = () => act() >= 5;
  puz('wave', { room: '딥러닝실', f: 1, p: [2.05, 2.16, 1.0], label: '음성 복원 프로그램', mesh: lit(0x3a2a6a, .55, .35), rot: 0, keep: () => true, when: a5, need: ['phoneH'], needMsg: '음성 복원 프로그램. 연결된 기기가 없다.', q: () => ({ type: 'wave', title: '하람의 휴대폰: 마지막 녹음', max: 9, answer: K.wave, okMsg: '복원 완료: 11월 3일 23:38', badMsg: '지직거리는 소리 사이로 웃음이 섞였다.' }), ok: () => { A.fin('wave'); A.C.snd.voice(5, 0.72, 0.3, 1, '녹음 되나? 어, 된다. 난간에 타이머 카메라 세워 놨어.'); A.clue('하람의 녹음(11/3 23:38): 난간에 타이머 카메라를 세워 뒀다. 다 찍은 필름은 지하 동아리방 상자에 넣기로 했다'); A.C.showNote('마지막 녹음: 11월 3일 23:38', '(바람 소리)\n"녹음 되나? 어, 된다."\n"난간에 <b>타이머 카메라</b> 세워 놨어. 10초에 한 장씩.\n다 돌면 필름은 <b>지하 동아리방 상자</b>에 넣어 둘게."\n\n(문 열리는 소리)\n"어, 왔어?"\n\n(여기서 끊김)'); setTimeout(() => A.C.snd.whisper(A.P.pos), 2600); } });
  paper('obsLog', { room: '기록 보관실', f: 0, p: [5.515, 4.7, 1.3], mesh: 'wall', rot: face('기록 보관실', 0), when: a5, title: '별벗 관측 일지', text: () => { const d = [['3/12', '6/04', '9/10', '12/1'], ['4/20', '7/08', '10/2', '1/15']]; return K.season.map((q, i) => `<b>${SN[i]}</b>\n${d[0][i]}  ${q[0]}자리\n${d[1][i]}  ${q[1]}자리`).join('\n') + '\n\n상자 번호 바꿨음. <b>계절마다 제일 먼저 본 별자리</b> 네 개.\n봄 여름 가을 겨울 순서.'; }, clue: () => '별벗 상자 번호: 계절마다 제일 먼저 본 별자리. ' + K.season.map((q, i) => `${SN[i]} ${q[0]}(다음 ${q[1]})`).join(' / ') });
  puz('club', { room: '옛 과학동아리실', f: 0, p: [1.8, 3.9, 0.71], label: '별벗 상자', mesh: 'box', rot: face('옛 과학동아리실', 0), keep: () => true, when: a5, first: () => { if (did('clubN') || did('obsLog')) return false; A.fin('clubN', { nocp: true }); A.C.snd.paper(); A.clue('지하 별벗 상자: 번호는 계절마다 제일 먼저 본 별자리 네 개. 기록 보관실 관측 일지에 있다'); A.C.showNote('별벗 상자', '다이얼이 네 개. 봄, 여름, 가을, 겨울.\n칸마다 별자리 이름이 새겨져 있다.\n\n뚜껑에 붙은 종이\n"또 까먹은 사람은 <b>기록 보관실 관측 일지</b> 보고 오기.\n계절마다 제일 먼저 본 별자리 네 개."'); return true; }, q: () => ({ type: 'wheels', title: '별벗 상자: 봄 · 여름 · 가을 · 겨울', wheels: Array(4).fill(['백조', '사자', '오리온', '처녀', '거문고', '쌍둥이', '페가수스', '목동', '큰개', '안드로메다', '독수리', '물고기']), answer: K.club }), ok: () => { A.fin('club'); A.F.items.memo = 1; A.give('film', '카메라 필름 한 통과 접힌 관측 메모가 있다.'); A.clue('별벗 관측 메모 (11월 3일 23시 40분): 1호기 = 허리띠 별 셋의 사냥꾼 / 2호기 = 네모난 날개 달린 말 / 3호기 = 의자에 앉은 왕비 / 4호기 = 한 줌으로 모인 일곱 자매'); A.then(() => { A.C.showNote('필름 통에 감긴 종이', '하람과 다른 글씨체다. 여러 번 접었다 편 자국이 있다.\n\n<b>카메라가 계속 찍고 있었다.</b>\n선생님한테 내려고 했는데 못 냈다. 버리려고 했는데 그것도 못 했다.\n네가 여기 넣는다고 했으니까 여기 둔다.\n나는 안 봤다. 볼 수가 없다.\n보고 싶은 사람은 <b>암실</b>에서 현상하면 된다.\n\n이름은 없다. 상자 번호를 아는 사람은 둘뿐이다.'); A.clue('필름은 하람이 죽은 뒤 윤재가 상자에 넣어 뒀다. 내지도 버리지도 못했다'); }); } });
  { const d = doorOf('암실', 0); paper('darkN', { pos: [d.x1 + .42, 1.45, d.z1 + .012], mesh: 'wall', rot: 0, when: a5, title: '암실 사용 안내 (사진부)', text: '정전되면 문도 안 열림. <b>지하 전기실</b>에서 비상 전원 올릴 것.\n뭘 올려야 되는지는 <b>보일러실</b> 벽에 적어 둠.\n\n현상할 때 필요한 것\n· 현상액, 정착액: 사진부 없어지면서 <b>폐시약 보관실</b>로 감\n· 현상 탱크: <b>실험기자재 창고</b>\n· 물: 안 나오면 <b>물탱크실</b> 빨간 밸브\n\n마지막 부장 씀', clue: '암실 안내문: 비상 전원은 지하 전기실(뭘 올릴지는 보일러실 벽). 현상액과 정착액은 폐시약 보관실, 현상 탱크는 실험기자재 창고, 물은 물탱크실 밸브' }); }
  paper('fuseN', { room: '보일러실', f: 0, p: [6.485, 1.75, 1.4], mesh: 'wall', rot: face('보일러실', 0, -1), when: a5, title: '비상 전원 쓰는 법', text: () => `발전기는 <b>${K.limit} A</b>까지만 버틴다. 넘으면 바로 떨어짐.\n\n<b>암실</b>을 쓰려면 <b>환기팬</b>도 같이 (약품 냄새).\n물도 써야 하니까 <b>기계실 펌프</b>도 같이.\n셋이 다 돌아야 암실 문이 열린다.`, clue: () => `비상 전원: ${K.limit} A까지. 암실은 환기팬, 기계실 펌프와 같이 켜야 한다` });
  paper('cageN', { room: '동물 사육실', f: 0, p: [3.75, 11.8, 0.92], when: a5, title: '사육실 경고문', text: '<b>사육실 전원은 절대 올리지 말 것.</b>\n\n쥐가 전선을 갉아 놨음. 지난달에도 불 났음.', clue: '배전반: 동물 사육실 전원은 올리면 안 된다 (전선이 벗겨져 있다)' });
  spot('breaker', { room: '지하 전기실', f: 0, p: [3.7, 0.7, 1.2], when: () => false, g: false, fn: () => { if (did('power')) return sub('차단기가 붙어 있다.', 2.5); if (act() < 5) return sub('배전반. 전부 내려가 있다.', 2.5);
    A.puzzle({ type: 'breakers', title: '지하 배전반: 비상 전원', limit: K.limit, items: K.amps, must: ['암실', '환기팬', '기계실 펌프'], never: '동물 사육실', badMsg: '팍! 차단기가 떨어졌다.', okMsg: '붙었다.' }, () => { A.fin('power'); if (props.darkLight) props.darkLight.intensity = 1.6; A.C.snd.clunk(); A.C.lightsFlicker(3); A.clue('비상 전원이 들어왔다. 암실과 약품실의 전자 잠금이 풀렸다'); sub('전자 잠금이 풀리는 소리. 복도 등은 그대로 꺼져 있다.', 4.5); }); } });
  paper('wasteN', { room: '폐시약 보관실', f: 0, p: [2.4, 3.9, 0.02], when: a5, title: '폐기 목록', text: '사진부 폐부로 버리는 것\n\n현상액 1병 (안 뜯음)\n정착액 0병 (다 씀)\n\n(연필로) 정착액은 약품실 <b>하이포</b>를 물에 타면 그게 그거임.\n하이포 = 싸이오황산<b>나트륨</b>', clue: '정착액은 없다. 약품실의 하이포(싸이오황산나트륨)를 물에 타면 된다' });
  item('devI', 'dev', { room: '폐시약 보관실', f: 0, p: [2.4, 3.25, 0.13], label: '현상액', mesh: 'bottle', when: a5 });
  item('dtankI', 'dtank', { room: '실험기자재 창고', f: 0, p: [5.2, 1.6, 0.02], label: '필름 현상 탱크', mesh: 'puck', when: a5 });
  // 하이포 찾기: 이름표 없는 병 네 개, 불꽃 반응
  const ml = () => '이름표가 떨어진 병';
  [0, 1, 2, 3].forEach(i => spot('hy' + i, { room: '약품실', f: 1, p: [0.4, 0.5 + i * .2, 0.92], label: `${ml()} ${i + 1}번`, mesh: 'bottle', c: 0xc8c4b4, when: () => a5() && !did('hypo'), fn: () => {
    if (A.F.burnt?.[i]) { if (i === K.hypA) { A.give('hypo', '노란 불꽃이 나온 병. 나트륨이 들었다. 하이포가 맞다.'); A.fin('hypo'); return chemTrap(); } return sub(`${K.hyp[i][2]} 불꽃이 나온 병이다. ${K.hyp[i][3]}. 하이포가 아니다.`, 3.2); }
    A.F.smp = i; A.C.snd.click(); A.save(); sub(`${i + 1}번 병의 흰 가루를 조금 덜었다. 카트에 쪽지. "뭔지 모르면 화학실험실 버너에 태워 볼 것."`, 4.5); } }));
  paper('flame', { room: '화학교과교실', f: 1, p: [1.3, 3.75, 1.09], when: a5, title: '불꽃 반응 정리', text: () => FLAMES.map(q => `${q[3]} (${q[0]})   ${q[2]}`).join('\n') + '\n\n흰 가루는 다 똑같이 생겼다.\n태워 보기 전에는 모른다.', clue: '불꽃 반응: ' + FLAMES.map(q => `${q[3]} ${q[2]}`).join(' / ') });
  paper('chemN', { room: '화학과연구실', f: 1, p: [1.6, 1.5, 0.79], when: a5, title: '약품실 정리 중', text: '장마 때 이름표가 다 떨어짐.\n카트 위 병 네 개는 뭔지 아직 확인 못 했음.\n\n아는 사람은 <b>화학실험실 버너</b>에 태워 보고 적어 줘요.\n(먹어 보지 말 것. 진짜로.)', clue: '약품실 카트의 병 네 개는 이름표가 없다. 화학실험실 버너로 불꽃 색을 보면 안다' });
  [[3.3, 3.0], [3.3, 7.2], [5.8, 7.2], [8.3, 7.2]].forEach(([a, s], i) => { const sp = spot('burn' + i, { room: '화학실험실', f: 1, p: [a, s, 0.92], label: '버너', mesh: 'burner', c: 0x4070ff, when: a5, keep: () => true, dy: 0.2, fn: () => {
    const m = sp.mesh, k = A.F.smp, q = k === undefined ? null : K.hyp[k]; A.C.snd.spray(); const c = q ? q[1] : 0x3060ff; m.userData.fl.material.color.set(c); m.userData.L.color.set(c); m.userData.fl.visible = true; m.userData.L.intensity = q ? 6 : 2.5;
    if (q) { (A.F.burnt ||= {})[k] = 1; delete A.F.smp; sub(`${k + 1}번 병의 가루. ${q[2]} 불꽃이다.`, 3.5); A.clue(`약품실 ${k + 1}번 병: ${q[2]} 불꽃`); A.save(); if (Object.keys(A.F.burnt).length === 2) setTimeout(() => { m.userData.fl.visible = false; m.userData.L.intensity = 0; fx.haram(behind(2.4), { life: 5, near: .4, vanish: .6 }); }, 1500); } else sub('파란 불꽃. 태워 볼 게 있으면 색이 바뀔 것이다.', 3);
    clearTimeout(m.userData.to); m.userData.to = setTimeout(() => { m.userData.fl.visible = false; m.userData.L.intensity = 0; }, 5000); } }); });
  spot('valve', { room: '물탱크실', f: 0, p: [7.1, 12.5, 1.2], label: '급수 밸브', mesh: 'valve', rot: Math.PI / 2, keep: () => true, when: () => a5() && !did('valve'), fn: () => { A.fin('valve'); A.C.snd.creak(A.P.pos); A.C.snd.flush(A.P.pos); sub('밸브를 돌렸다. 관을 타고 물 내려가는 소리가 난다.', 3.5); setTimeout(() => { const p = at('물탱크실', 0, 5.5, 12.5, 1.2); for (let i = 0; i < 5; i++) setTimeout(() => A.C.snd.thud(p, 1.6), i * 420); A.G.shake = 0.4; setTimeout(() => sub('탱크 안에서 누가 두드린다.', 3), 1500); }, 3600); } });
  puz('develop', { room: '암실', f: 0, p: [3.25, 0.6, 1.0], label: '현상대', keep: () => true, done: 'devd', when: a5, need: ['film', 'dev', 'dtank', 'hypo', 'valve'], needMsg: (n) => n[0] === 'valve' ? '수도를 틀어도 물이 안 나온다. 물탱크실 밸브가 잠긴 것 같다.' : `필름을 현상할 수 있겠다. 아직 없는 것: ${n.map(k => k === 'valve' ? '물' : k === 'hypo' ? '정착액' : ITEMS[k]).join(', ')}`, q: () => ({ type: 'develop', title: '필름 현상', photos: 4, badMsg: '너무 오래 담갔다. 이 사진은 처음부터 다시.', okMsg: '네 장 다 나왔다.' }), ok: () => { fx.calmShadow(); A.fin('devd'); sub('사진을 줄에 걸었다. 천천히 그림이 올라온다.', 3.5); } });
  spot('photos', { room: '암실', f: 0, p: [3.25, 3.2, 1.75], label: '줄에 걸린 사진 네 장', mesh: 'wall', when: D('devd'), fn: () => { pic('타이머 카메라: 11월 3일', photos); A.clue('사진(순서대로 23:38 → 23:41): 23:40 사진에서 팔찌를 찬 손이 하람의 등을 밀고 있다. 23:41에는 한 사람만 남았다'); if (!did('li_dark')) { A.fin('seenPh'); A.then(() => setTimeout(() => A.lockIn('dark', { rule: 'darkIn', text: '문고리가 돌아갔다. 밖에서 잡고 있다. 발소리. 불을 꺼야 한다.' }), 500)); } } });
  spot('redSw', { pos: nearDoor('암실', 0, 1, 1.3, .75), label: () => red.on ? '빨간 등 끄기' : '빨간 등 켜기', mesh: 'switch', g: false, when: D('power'), keep: () => true, fn: () => { red.on = !red.on; A.C.snd.click(); if (props.darkLight) props.darkLight.intensity = red.on ? 1.6 : 0; } });
  diary(4, { room: '표본실', f: 0, p: [6.0, 3.4, 0.03] });
}
function chemTrap() {
  const d = doorOf('약품실', 1); d.target = 0; d.locked = 'x'; fx.slam(d); A.G.shake = 0.6; A.C.lightsFlicker(4);
  for (let i = 0; i < 9; i++) fx.toss('jar', at('약품실', 1, 1.2 + R() * 2.5, 3.0, 1.2 + R()), V3((R() - .5) * 3, 1.5, (R() - .5) * 3), { delay: 0.8 + i * 0.35 }); setTimeout(() => sub('문이 안 열려!', 3), 1700); setTimeout(() => { fx.haram(at('약품실', 1, 2.6, 1.2, 0), { life: 3, near: 0.4, vanish: 1.2 }); A.C.snd.jolt(1.3); }, 4600); setTimeout(() => { d.locked = null; d.target = 1; A.C.snd.clunk(); }, 7600);
}

/* ---------- 6막: 별관. 밥을 못 먹던 애와, 추모식 ---------- */
function act6() {
  const a6 = () => act() >= 6;
  paper('memo6', { pos: [mx(52.75) + .35, FH + .49, 1.7], when: a6, title: '추모식 안내', text: '고 강하람 학생 추모식\n11월 9일 16시   <b>별관 2층 강당</b>\n(급식실 문으로 들어와서 계단으로 올라오세요)\n\n추모사: 친구 대표 <b>2-1 서윤재</b>\n\n사진 촬영 금지. 기자 출입 금지.\n\n(연필로) 하람이가 좋아하던 별 조명도 켜 준대.', clue: '추모식 안내: 11월 9일 별관 2층 강당. 추모사는 서윤재가 읽었다' });
  paper('menuR', { room: '급식실', f: 1, p: [8.92, 12, 1.5], mesh: 'wall', rot: face('급식실', 1, -1), when: a6, title: '오늘의 음식: 알레르기 표시', text: () => K.dish.map(d => `${d.n}   (${d.k})`).join('\n') + '\n\n1 난류  2 우유  <b>3 메밀</b>  5 대두  6 밀\n<b>9 새우</b>  10 돼지고기  13 아황산류  16 소고기', clue: () => '급식 알레르기 번호: ' + K.dish.map(d => `${d.n}(${d.k})`).join(', ') + '. 3 메밀, 9 새우' });
  paper('left', { room: '급식실', f: 1, p: [0.5, 2.0, 1.21], when: a6, title: '영양사 메모', text: '2-3 강하람: <b>메밀, 새우 안 됨!!</b> 대체식 챙길 것.\n\n10월부터 식판을 그대로 들고 온다.\n못 먹는 게 있었냐고 물으면 "아니요, 맛있었어요."\n\n말을 해야 알지. 왜 매번 웃기만 하니.\n\n한 번이라도 <b>네가 먹을 수 있는 것만으로</b> 차려 주고 싶다.', clue: '영양사: 하람은 메밀, 새우를 못 먹는다. 먹을 수 있는 것만으로 한 번 차려 주고 싶다' });
  puz('tray', { room: '급식실', f: 1, p: [0.85, 12.6, 1.03], label: '빈 식판 하나', mesh: 'item', c: 0xa8acae, keep: () => true, when: a6, q: () => ({ type: 'tray', title: '식판: 2-3 강하람', dishes: K.dish, badMsg: '식판이 바닥으로 떨어졌다. 못 먹는 게 섞였다.', okMsg: '네 칸이 다 찼다.' }), ok: () => { A.fin('tray'); const p = at('급식실', 1, 1.2, 12.6, 0); A.C.snd.chime(.15); setTimeout(() => { sub('배식구 안쪽에서 작게. "잘 먹겠습니다."', 4); A.C.snd.voice(1.6, 1.0, .2, 1); }, 700); setTimeout(() => { const d = doorOf('조리실', 1); if (d) { d.target = 1; A.C.snd.creak(fx.dc(d)); } sub('조리실 문이 열렸다.', 3); }, 4600); A.clue('하람은 먹을 수 있는 걸 차려 준 적이 거의 없었다고 했다. 말을 안 했으니까'); fx.haram(V3(p.x, p.y, p.z + 4.5), { life: 5, vanish: 1.6, quiet: true, near: 1 }); } });
  paper('queS', { room: '강당', f: 2, p: [3.0, 9.5, 1.92], when: a6, title: '추모식 조명 큐시트', text: () => { const t = ['학생 입장', '추모 영상', '추모사: 서윤재', '묵념']; return K.cues.map((c, i) => `큐${i + 1}  ${t[i]}\n        <b>${c.join(', ')}</b>만 켜기`).join('\n') + '\n\n이름표 떨어진 채널은 올려 보고 확인할 것.\n퓨즈 자주 나감.'; }, clue: () => '추모식 큐시트: ' + K.cues.map((c, i) => `큐${i + 1} ${c.join('+')}`).join(' / ') });
  spot('lamps', { room: '강당', f: 2, p: [5.0, 2.4, 0.45], label: '무대 조명 콘솔', mesh: 'desk', rot: 0, dy: 0.5, keep: () => true, when: () => a6() && !did('star6'), fn: () => {
    if (!has('fuse')) { A.C.snd.rattle(); if (!did('console')) { A.fin('console'); A.clue('강당 조명 콘솔: 퓨즈가 나갔다. "20A, 조리실 냉장고와 같은 것"'); } return A.C.showNote('조명 콘솔', '아무 버튼도 안 먹는다. 퓨즈 칸이 까맣게 탔다.\n\n뚜껑 안쪽 스티커:\n<b>퓨즈 20A. 조리실 냉장고랑 같은 거.</b>\n급하면 빼다 쓰고 꼭 돌려놓을 것. 방송부'); }
    const f = A.F; A.puzzle({ type: 'cues', title: '무대 조명 콘솔: 추모식', ch: K.ch, cues: K.cues, from: f.cue || 0, badMsg: '객석에서 의자 하나가 끌렸다. 큐가 다르다.', okMsg: '묵념.', onCue: (q) => { f.cue = q + 1 >= K.cues.length ? 0 : q + 1; A.C.snd.clunk(); A.C.snd.chime(.12); crowd('강당', 2, 6 * (q + 1), 60, q); setTimeout(() => A.C.snd.whisper(at('강당', 2, 8 - q, 7, 1.4)), 500); } }, () => { crowd('강당', 2, 24, 4, 3); A.clue('11월 9일 추모식: 윤재는 "그날 저는 천문대에 없었습니다"라고 말했다'); A.star(6, visions.v6, () => setTimeout(() => sub('앞줄 의자에 봉투가 하나 놓여 있다.', 4), 3600)); }); } });
  spot('fuseI', { room: '조리실', f: 1, p: [3.55, 1.0, 1.2], label: '냉장고 옆면의 퓨즈', when: () => a6() && did('console') && !has('fuse') && !did('star6'), fn: () => { A.C.snd.clunk(); A.give('fuse', '퓨즈를 뽑았다. 냉장고 돌아가는 소리가 멎었다.'); A.C.lightsFlicker(2); setTimeout(() => sub('조용해지니까 들린다. 냉장고 안에서 숨 쉬는 소리.', 3.5), 2600); setTimeout(() => { A.C.snd.jolt(1.3); A.G.shake = 0.8; A.G.white = 0.3; fx.haram(at('조리실', 1, 3.2, 1.0, 0), { life: 2.5, near: 0.2, vanish: 1.0, reach: true }); for (let i = 0; i < 6; i++) fx.toss('tray', at('조리실', 1, 2.2, 3 + i * 2.6, 1.9), V3((R() - .5) * 3, 1, (R() - .5) * 3), { delay: i * 0.25 }); }, 6000); } });
  diary(5, { room: '급식실', f: 1, p: [4.4, 12, 0.78] });
}

/* ---------- 7막: 학습동 1층. 기록을 모아 거짓말을 걷어 낸다 ---------- */
const REEL = ['새벽, 둘이 새 별을 찾았다', '하람이 자기 이름만 적어 냈다', '하람이 장학생으로 뽑혔다', '신문에 "단독 발견" 기사가 났다', '하람이 사과 메일을 썼다', '천문대에서 둘이 만났다', '추모식에서 윤재가 말했다'];
function suspect(q, x, y, w, h, t, g) {      // 옥상 계단 CCTV: 흐릿한 한 사람
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); q.rect(x, y, w, h, '#20261f'); for (let i = 0; i < 9; i++) { q.rect(x, y + h - 26 - i * 25, w, 13, i % 2 ? '#39423a' : '#323a33'); q.rect(x, y + h - 14 - i * 25, w, 3, '#161b16'); } q.line(x + 196, y, x + 170, y + h, '#4a554a', 5);
  const cx = x + 104, by = y + h - 40; q.rect(cx - 20, by - 82, 17, 82, '#0e1210'); q.rect(cx + 3, by - 82, 17, 78, '#0e1210'); q.rect(cx - 28, by - 168, 56, 92, '#161b1c'); q.rect(cx - 42, by - 164, 15, 78, '#161b1c'); q.rect(cx + 27, by - 164, 15, 74, '#161b1c'); q.rect(cx + 27, by - 98, 15, 6, '#9fb4d8'); q.rect(cx + 28, by - 90, 13, 14, '#8a9488'); q.rect(cx - 41, by - 86, 13, 14, '#8a9488'); q.dot(cx, by - 190, 22, '#8a9488'); q.rect(cx - 23, by - 214, 46, 18, '#0b0e0c');
  q.rect(cx - 17, by - 194, 14, 10, '#0b0e0c'); q.rect(cx + 3, by - 194, 14, 10, '#0b0e0c'); q.rect(cx - 4, by - 191, 8, 2, '#0b0e0c'); q.rect(cx - 14, by - 192, 8, 5, '#a8b4a8'); q.rect(cx + 6, by - 192, 8, 5, '#a8b4a8');
  for (let i = 0; i < h; i += 4) q.rect(x, y + i, w, 1, 'rgba(0,0,0,.35)'); q.rect(x, y + (t * 40 % h), w, 6, 'rgba(200,220,200,.08)'); g.restore();
}
function act7() {
  const a7 = () => act() >= 7, CR = ['3-1 교실', '3-2 교실', '3-3 교실'];
  paper('mom7', { room: '강당', f: 2, p: [5.97, 5.75, 0.465], when: a7, title: '자료 공개 요청서', text: '하람이 엄마입니다.\n\n추모식에서 윤재가 그날 천문대에 없었다고 하던데,\n하람이는 <b>윤재 만나러 간다고</b> 했습니다.\n그날 옥상 CCTV와 출입 기록, 윤재 학생 진술서를 보여 주세요.\n\n<b>[도장] 반려</b>\nCCTV와 출입 기록은 <b>행정실</b>, 진술서는 <b>인성인권부실</b>에 있으나\n외부에는 보여 드리지 않습니다.', clue: '하람 어머니의 요청서(반려됨): 하람은 그날 윤재를 만나러 간다고 했다. CCTV와 출입 기록은 행정실, 윤재의 진술서는 인성인권부실에 있다' });
  CR.forEach((r, i) => {
    const o = () => K.heat.indexOf(i);
    paper('ht' + i, { room: r, f: 0, p: [1.3, 4, 1.09], when: a7, title: `난방 점검표 ${r.slice(0, 3)}`, text: () => `점검 시각   <b>${K.heatT[o()]}</b>\n상태          정상\n확인          ${o() === 2 ? '<b>손으로 서명</b>  (카드가 안 보임)' : '직원 카드 찍음'}\n\n시설과`, clue: () => `난방 점검 ${r.slice(0, 3)}: ${K.heatT[o()]}, ${o() === 2 ? '카드가 없어서 손으로 서명' : '카드 찍음'}` });
    spot('heat' + i, { room: r, f: 0, p: [frameOf(r, 0).A * .55, 7.72, 0.34], label: '난방기 밑 들여다보기', mesh: 'heater', rot: 0, keep: () => true, when: () => a7() && !has('card') && !did('adminDoor'), fn: () => {
      if (o() === 1) { A.F.done.cardF = 1; return A.give('card', '난방기 밑 먼지 속에 직원 카드가 있다.'); }
      if (did('hs' + i)) return sub('먼지뿐이다.', 2.5); A.fin('hs' + i, { nocp: true }); A.C.snd.jolt(1.3); A.G.shake = .7; sub('안쪽에서 손가락이 나왔다 들어갔다. 카드는 없다.', 3.5); } });
  });
  spot('admin', { room: '행정실', f: 0, p: [8, 0.3, 1.2], when: () => false, g: false });
  paper('log', { room: '행정실', f: 0, p: [1.6, 1.5, 0.79], when: a7, title: '11월 3일 밤 기록', text: '교내 컴퓨터\n23:05  강하람   <b>정보 컴퓨터실</b> 로그인, 메일 임시 저장 1건 (안 보냄)\n\n옥상 출입\n23:12  강하람   들어감\n23:31  <b>서윤재</b>   들어감\n23:41  <b>서윤재</b>   나감\n\n(나간 기록은 하나뿐이다.\n맨 밑에 도장: "이상 없음")', clue: '11/3 밤 기록: 23:05 하람이 정보 컴퓨터실에서 메일을 쓰고 안 보냄. 옥상 출입은 23:12 하람 들어감, 23:31 윤재 들어감, 23:41 윤재만 나감' });
  spot('cctv', { room: '행정실', f: 0, p: [0.62, 1.0, 1.42], label: 'CCTV 모니터', mesh: 'screen', c: 0x5a6a5a, rot: face('행정실', 0), keep: () => true, when: () => a7() && !did('cctv'), fn: () => cctv() });
  puz('profile', { room: 'AI융합교실', f: 0, p: [4.4, 2.0, 0.95], label: '인물 판별 프로그램', mesh: 'screen', c: 0x2e5a6a, rot: face('AI융합교실', 0), keep: () => true, when: a7, need: ['still'], needMsg: '축제 때 쓰던 "닮은 친구 찾기" 프로그램이다. 넣을 사진이 없다.', q: () => ({ type: 'profile', title: '닮은 친구 찾기: 옥상 계단 23:31', photo: suspect, q: [['키', ['작다', '보통', '크다']], ['안경', ['없다', '있다']], ['손목', ['없음', '팔찌']], ['가방', ['없다', '있다']], ['모자', ['없다', '썼다']]], who: K.sus, answer: '서윤재', badMsg: '맞는 사람이 없다. 사진을 다시 보자.', okMsg: '일치: 서윤재' }), ok: () => { A.fin('profile'); A.clue('11/3 23:31 옥상 계단을 올라간 사람은 서윤재'); A.C.snd.jolt(.8); fx.haram(at('AI융합교실', 0, 7.2, 2, 0), { life: 5, vanish: .7 }); } });
  puz('login', { room: '정보 컴퓨터실', f: 0, p: [3.5, 0.9, 1.0], label: '로그인 화면', mesh: lit(0x2a4a8a, .44, .33), rot: face('정보 컴퓨터실', 0), keep: () => true, when: a7, q: () => ({ type: 'wheels', title: '강하람  (힌트: 내 번호 + 우리 별 생일)', wheels: Array(6).fill(N), answer: [...K.login] }), ok: () => { A.fin('login'); A.F.items.mail = 1; A.save(); A.clue('하람의 메일 초안 (11/3 23:05, 보내지 못함): "이름을 뺀 건 나야. 월요일에 전부 고칠게."'); A.C.showNote('보내지 못한 메일: 11월 3일 23:05', '받는 사람: 담임 선생님, 서윤재\n\n그 별을 먼저 본 사람은 제가 아니라 <b>윤재</b>입니다.\n마감 때 제 이름만 적어 낸 것도 저입니다.\n무서워서 두 달 동안 말하지 못했습니다.\n장학금도, 상도 돌려놓겠습니다.\n\n윤재야, 미안해. 오늘 천문대에서 직접 말할게.\n\n<b>[임시 저장: 보내지 않음]</b>\n\n내 USB에 담았다. 이건 꼭 가지고 나가야 한다.'); } });
  puz('liar', { room: '인성인권부실', f: 0, p: [1.6, 1.5, 0.79], label: '서윤재의 진술서', mesh: 'paper', done: 'liar', when: a7, need: ['log', 'profile', 'mail'], needMsg: (n) => '서윤재의 진술서. "저는 그날 천문대에 가지 않았습니다." 거짓말인 걸 보이려면 증거가 더 있어야 한다. ' + `(없는 것: ${n.map(k => ({ log: '출입 기록', profile: 'CCTV 속 인물', mail: '하람이 남긴 글' })[k]).join(', ')})`, q: () => ({ type: 'evidence', title: '진술서: 2-1 서윤재 (11월 5일)', from: A.F.evi || 0, st: [{ who: '서윤재', t: '저는 그날 천문대에 가지 않았습니다.', a: ['log', 'cctv', 'photo'] }, { who: '서윤재', t: '별은 하람이가 혼자 찾은 거예요. 저는 관심 없었어요.', a: ['orig'] }, { who: '서윤재', t: '하람이는 저한테 미안한 게 하나도 없었을걸요.', a: ['mail'] }, { who: '서윤재', t: '저는 걔 손끝 하나 안 건드렸어요.', a: ['photo', 'thread'] }],
    ev: [['orig', '관측 원본', '8월 17일. "먼저 본 사람: 서윤재."'], ['news', '한별신문', '11월 1일. "단독 발견" 기사.'], ['thread', '파란 실', '하람이 쥐고 있던 실. 동아리 팔찌와 같다.'], ['photo', '타이머 사진', '23:40. 팔찌를 찬 손이 등을 밀고 있다.'], ['log', '옥상 출입 기록', '23:31 윤재 들어감. 23:41 윤재만 나감.'], ['cctv', 'CCTV 사진', '23:31 옥상 계단. 판별 결과 서윤재.'], ['mail', '하람의 메일', '"이름을 뺀 건 저입니다. 전부 돌려놓겠습니다."'], ['quake', '지진계 기록', '23:40 천문대 난간 밑에서 한 번 울림.']],
    onHit: (i) => { A.F.evi = i + 1; A.save(); A.C.snd.thud(A.P.pos, 1.2); A.C.lightsFlicker(1); A.C.snd.voice(1.2, .7, .3, 1); }, badMsg: '"그게 왜요?"', okMsg: '더 적힌 말이 없다.' }), ok: () => { A.fin('liar'); A.F.evi = 0; A.give('lockKey', '진술서에 작은 열쇠가 클립으로 묶여 있다. 사물함 열쇠다.'); A.C.showNote('진술서 뒷장', '(지웠다가 다시 쓴 글씨)\n\n갔어요.\n밀었어요. 난간이 그렇게 낮은 줄 몰랐어요.\n아무한테도 말 못 했어요. 하람이처럼.\n\n<b>[도장] 재조사 안 함</b>\n\n(담임 메모)\n11월 10일 이후로 윤재 사물함은 그대로 있음.\n교장 선생님은 버리라고 하셨지만 열쇠는 여기 둔다. 2-1 교실.'); A.clue('윤재의 진술서 뒷장에는 지운 글씨가 있다. "밀었어요. 아무한테도 말 못 했어요." 학교는 재조사하지 않았다'); A.clue('윤재 사물함 열쇠: 3층 2-1 교실. 11월 10일 이후로 아무도 안 열었다'); } });
  // 윤재의 사물함: 그 뒤에 있었던 일
  spot('lockY', { room: '2-1 교실', f: 2, p: [8.42, 3.1, 0.9], label: '윤재의 사물함 열기', when: () => a7() && has('lockKey') && !did('lockY'), fn: () => {
    const { snd, showNote } = A.C; snd.clunk(); snd.creak(A.P.pos); A.F.items.lecKey = 1; A.clue('윤재는 추모식 다음 날(11/10) 스스로 세상을 떠났다. 교장은 학교 이름이 나빠질까 봐 전학으로 덮었다'); A.clue('윤재의 공책: "하람이를 찾을 때까지 찾을 거다." 밤마다 쫓아오던 그림자는 윤재다. 나를 하람이로 알고 있다'); A.fin('lockY');      // 읽다가 꺼도 막히지 않게 열쇠부터
    showNote('윤재의 공책', '<b>11월 4일</b>\n다들 사고라고 한다. 나한테는 아무도 안 물어본다.\n\n<b>11월 5일</b>\n진술서에 밀었다고 썼다가 지웠다.\n선생님은 지운 자리를 보고도 아무 말 안 했다.\n\n<b>11월 9일</b>\n추모식에서 내가 추모사를 읽었다.\n천문대에 없었다고 했다. 다들 울었다. 나는 못 울었다.');
    A.then(() => { snd.paper(); showNote('공책 마지막 장', '하람이한테 말해야 한다. 내가 그랬다고. 미안하다고.\n\n근데 걔가 없다.\n\n걔는 맨날 밤에 학교에 있었으니까\n밤에 가면 있을 거다.\n\n<b>찾을 때까지 찾을 거다.</b>\n\n(뒤로는 빈 종이다)');
      A.then(() => { snd.paper(); showNote('공책 사이에 접혀 있던 종이', '<b>교장 지시 사항</b>   11월 11일\n밖으로 가지고 나가지 말 것.\n\n1. 서윤재 학생, 10일 아침 뒷산에서 숨진 채 발견. <b>전학으로 처리.</b>\n2. 강하람 학생은 단순 추락 사고. 재조사 없음.\n3. 다음 주가 입학 설명회임. 학부모나 기자가 물으면 모른다고 할 것.\n\n(담임 글씨)\n시키는 대로 서류를 고쳤다. 이 사물함은 못 비우겠다.\n추모 영상도 치우라길래 영상강의실에 넣고 잠갔다.\n<b>열쇠는 여기 둔다.</b>');
        A.then(() => { A.give('lecKey', '사물함 안쪽에 영상강의실 열쇠가 걸려 있다.');
          setTimeout(() => { A.C.lightsFlicker(1.6); snd.voice(1.2, .62, .22, 1, '하람아'); sub('"하람아?"', 2.4); }, 3400); setTimeout(() => sub('그 그림자가 윤재 선배였어. 나를 하람 선배로 아는 거야.', 4.5), 6400); }); }); }); } });
  puz('reel', { room: '영상강의실', f: 0, p: [1.6, 15, 1.2], label: '저 혼자 돌아가는 영사기', mesh: 'box', rot: face('영상강의실', 0), keep: () => true, done: 'star7', when: a7, q: () => ({ type: 'order', title: '추모 영상 필름: 순서가 섞여 있다', lines: ['위에서부터 먼저 일어난 일. 다 맞췄으면 [R]'], items: REEL, shuffle: [3, 6, 1, 5, 0, 4, 2], badMsg: '화면이 하얗게 탔다. 순서가 틀렸다.', okMsg: '화면이 켜졌다.' }), ok: () => { A.F.chase = 'hall'; A.star(7, visions.v7, () => A.chase('hall')); } });
}

/* ---------- 8막: 옥상 ---------- */
const SCOPE = ['orion', 'pegasus', 'cassi', 'pleiades'];
function act8() {
  const a8 = () => act() >= 8;
  spot('switchG', { pos: [74.9, 3 * FH + 1.35, 62.6], when: () => false, g: false });
  spot('domeG', { pos: [78.6, 3 * FH + 1.5, 64.75], when: () => false, g: false });
  paper('domeN', { pos: [74.985, 3 * FH + 1.5, 65.7], mesh: 'wall', rot: Math.PI / 2, when: a8, title: '돔 문 옆에 붙은 종이', text: '<b>망원경 네 대 다 맞춰야</b> 돔 문 열림.\n관측 중에 벌컥 여는 사람 때문에 만듦. (서윤재 너)\n\n1. 지붕부터 열기. 스위치는 문 왼쪽.\n2. 별자리는 그날 관측 메모대로. 모양은 벽에 붙은 성도.\n\n하람 · 윤재', clue: '돔 문은 망원경 네 대를 그날 관측 메모대로 맞춰야 열린다. 지붕부터 열 것' });
  spot('atlas', { pos: [70.5, 3 * FH + 1.5, 61.08], label: '벽에 붙은 성도', mesh: 'wall', when: a8, fn: () => { pic('성도', (q) => Object.keys(SKY).forEach((k, i) => { const c = SKY[k], x = 85 + (i % 4) * 130, y = 90 + (i >> 2) * 175; c.p.forEach(([a, b, m = 2.4]) => q.dot(x + a * 0.55, y + b * 0.55, m * 0.8, '#e8ecff')); q.txt(c.n, x, y + 75, q.DIM, 12, 'center'); }) || q.txt('북 0°  동 90°  남 180°  서 270°', 280, 338, q.DIM, 12, 'center')); A.clue('성도: 사냥꾼(가운데 별 셋) / 왕비(W) / 날개 달린 말(네모) / 일곱 자매(작게 뭉침) / 백조(십자가) / 쌍둥이 / 사자'); } });
  spot('scope', { pos: [0, 0, 0], when: () => false, g: false, fn: (_, o) => {
    if (o.data.slide) {
      if (props.slideRoof.open < 0.7) return sub('지붕이 닫혀 있어서 새까맣다.', 3); const n = +o.label.match(/(\d)호기/)[1] - 1; if (!a8()) return;
      if (did('sc' + n)) return sub(`${n + 1}호기는 이미 맞췄다.`, 3);
      return A.puzzle({ type: 'sky', title: o.label, target: SCOPE[n], lines: ['그날 밤 23:40'], okMsg: '이 별자리다.', badMsg: '이 별자리가 아니다.' }, () => { A.fin('sc' + n); A.C.snd.chime(0.12); if ([0, 1, 2, 3].every(k => did('sc' + k))) { A.fin('scopes'); const d = doorOf('천문대', 3, 0); d.target = 1; A.C.snd.clunk(); sub('표시등 네 개가 켜졌다. 돔으로 가는 문이 열렸다.', 4.5); } });
    }
    if (did('eye8')) return sub('이제 아무것도 안 보인다.', 3); A.star8(); } });
  puz('report', { pos: [76.2, 3 * FH + 0.79, 67.0], label: '별 등록 보고서', mesh: 'paper', done: 'names', when: D('eye8'), keep: () => true, q: () => { const all = A.F.diary.length >= 4; return { type: 'choice', title: '새 별 등록 보고서', lines: ['별 이름: HY-0817', '발견한 날: 8월 17일 새벽 2시', '!발견자:'].concat(all ? [] : ['(둘 사이에 있었던 일을 아직 다 모르는 것 같다. 하람의 일기 ' + A.F.diary.length + ' / 6)']), options: all ? ['강하람', '서윤재', '강하람 · 서윤재'] : ['강하람', '서윤재'] }; }, ok: () => { }, });
  const s = spotList.find(q => q.id === 'report'); s.o.data.fn = s.fn = () => { const all = A.F.diary.length >= 4; A.puzzle({ type: 'choice', title: '새 별 등록 보고서', lines: ['별 이름: HY-0817', '발견한 날: 8월 17일 새벽 2시', '!발견자를 적으시오.'].concat(all ? [] : [`(둘의 이야기를 아직 다 모르는 것 같다. 하람의 일기 ${A.F.diary.length} / 6)`]), options: all ? ['강하람', '서윤재', '강하람 · 서윤재'] : ['강하람', '서윤재'], okMsg: '적었다.' }, (st) => { A.F.name = st.i; A.fight(() => A.startFinal()); }); };
}
export function eyeVision() { return visions.v8; }

// 번호가 바뀌면 같이 바뀌는 물건들
export function refreshCodes() {
  const by = (id) => spotList.find(q => q.id === id);
  PLANTS.forEach((_, i) => by('plant' + i).leaves.forEach((l, k) => { const fake = i === K.plant, c = fake ? new THREE.Color(0x3f8a3c) : mix(0x3a5a2c, .35 + ((k * 7 + i * 3) % 5) * .14); l.material.color.copy(c); l.material.emissive.copy(c).multiplyScalar(.12); l.rotation.x = fake ? .2 + (k % 4) * .12 : .45 + ((k * 5 + i) % 5) * .26; }));
  { const q = by('slip'), v = at('1-3 교실', 1, ROW[K.seat[0]] + .04, COL[K.seat[1]] - .19, 0.76); q.mesh.position.copy(v); q.o.pos.copy(v).add(V3(0, .05, 0)); q.glint && q.glint.position.copy(v).add(V3(0, .28, 0)); }
  vaseM.position.copy(at('1-3 교실', 1, ROW[K.seat[0]], COL[K.seat[1]], 0.76)); red.on = true;
}

/* ======================= CCTV: 내 뒤를 따라오는 것 ======================= */
function cctv() {
  const { C, G } = A, z = 61.5; fx.setOther(false); C.setFog(0x0a120c, 0.05); C.ambient.color.set(0x90c0a0); C.ambient.intensity = 1.1; const me = fx.place('me', V3(52, 0, z), -Math.PI / 2), ha = fx.place('haram', V3(54.4, 0, z), -Math.PI / 2, 'reach'), yu = fx.place('yunjae', V3(60, 0, z - 0.6), -Math.PI / 2); yu.g.visible = false;
  fx.runCut({ dur: 14, noSkip: true, flash: 0.001, cam: (t) => [V3(45.2, 2.75, 60.2), V3(t < 9.5 ? 52 - t * 0.55 : 47.5, 1.0, z)],
    ev: [A.talk(0.3, '', '1층 복도 화면이다. 방금 지나온 나다.', 3), A.talk(3.6, '', '뒤에 누구야.', 3), [6.4, () => { yu.g.visible = true; C.snd.jolt(0.8);  }], [9.4, () => { C.snd.jolt(1); ha.g.rotation.y = -Math.PI / 2 - 0.3;  }], [12.4, () => { C.snd.jolt(1.3); ha.g.position.set(46.1, 0.95, 60.75); ha.g.rotation.y = -2.2; }]],
    up: (t) => { const x = 52 - Math.min(t, 9.2) * 0.55; me.g.position.x = x; if (t < 12.4) ha.g.position.x = x + 2.4 - Math.min(1.3, t * 0.14); yu.g.position.x = x + 7 - t * 0.2; for (const p of [me, ha]) { const a = t < 9.2 ? Math.sin(t * 6 + (p === ha ? 1 : 0)) * 0.45 : 0; p.legL.rotation.x = a; p.legR.rotation.x = -a; } if (R() < 0.04) G.white = 0.12; },
    end: () => { fx.hideAll(); fx.setOther(true); G.white = 0.8; A.F.items.still = 1; A.fin('cctv'); A.give('comKey', '프린터가 저 혼자 11월 3일 화면을 뽑았다. 뒷면에 "얼굴 흐리면 AI융합교실 닮은 친구 찾기". 옆에 걸린 컴퓨터실 열쇠도 챙겼다.'); A.clue('CCTV 인쇄 사진: 11월 3일 23:31 옥상 계단. 얼굴이 흐려서 누군지 모르겠다. AI융합교실에 사람 찾는 프로그램이 있다'); A.clue('CCTV: 내 뒤를 하람이 따라다니고, 그 뒤에 그림자가 하나 더 있다'); fx.haram(A.P.pos.clone().add(V3(A.P.lookDir.x * -1.6, 0, A.P.lookDir.z * -1.6)), { life: 9, near: 0.5, vanish: 0.8 }); } });
}
/* ---------- 까만 학생들 ---------- */
let pool = null;
export function crowd(room, f, n, dur, near = 0) {
  if (!pool) {
    pool = []; const m = new THREE.MeshLambertMaterial({ color: 0x08080a }), q = fx.person('me'), pos = [], nor = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(); q.head.rotation.x = .35; q.g.visible = true; q.g.updateMatrixWorld(true);
    q.g.traverse(o => { if (!o.isMesh) return; const gm = o.geometry.toNonIndexed(), p = gm.attributes.position, n = gm.attributes.normal; nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } }); S.remove(q.g);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    for (let i = 0; i < 24; i++) { const g = new THREE.Mesh(geo, m); g.scale.setScalar(.92 + R() * .14); g.userData.dynamic = true; g.visible = false; S.add(g); pool.push(g); }
  }
  const Fm = frameOf(room, f), P = A.P; pool.forEach((g, i) => { g.visible = i < n; if (i >= n) return; const c = i % 4, r = i >> 2, a = (room === '강당' ? 9.5 - near * 1.2 : 2.9) + r * 1.35 * (room === '강당' ? 1.4 : 1), s = Fm.S * (0.16 + c * 0.22); if (a > Fm.A - 0.6) { g.visible = false; return; } g.position.copy(Fm.pt(a, s, 0)); g.rotation.y = Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z); });
  A.C.snd.jolt(1); clearTimeout(crowd.t); crowd.t = setTimeout(() => { pool.forEach(g => g.visible = false); A.C.lightsFlicker(1.2); A.C.snd.whisper(A.P.pos); }, dur * 1000);
}

/* ======================= 환영 ======================= */
const T = (...a) => A.talk(...a);
export const visions = {
  v1: () => { const F = frameOf('교장실', 1), h = fx.place('haram', F.pt(3.0, 3.6, 0), F.th + Math.PI / 2, 'down'), y = fx.place('yunjae', F.pt(5.6, 5.6, 0), F.th + Math.PI, ''); y.g.rotation.y = h.g.rotation.y; return { dur: 17, tint: 0xa8b4d8, cam: (t) => [F.pt(0.7, 2.6 + t * 0.06, 1.6), F.pt(3.8, 4.4, 1.2)], ev: [T(0.8, '', '10월 20일. 교장실.', 2.4), T(3.4, '교장', '장학생은 강하람 학생으로 정했어요. 새 별을 혼자 찾았다면서?', 4.2), T(7.9, '하람', '네.', 2.4), T(10.6, '', '문 옆에 한 명이 더 서 있다.', 3), T(13.9, '문 옆의 학생', '혼자?', 2.6)], up: (t) => { if (t > 10.4) fx.pose(y, 'down'); } }; },
  v2: () => { const F = frameOf('천문대', 3), cx = 79, z = 64.75, b = 3 * FH; const y = fx.place('yunjae', V3(77.6, b, 65.9), 2.2, 'point'), h = fx.place('haram', V3(78.1, b, 66.7), 2.4, 'up'); return { dur: 18.5, tint: 0x8090d0, cam: (t) => [V3(76.4 + t * 0.03, b + 1.5, 62.7), V3(78.2, b + 1.5, 66)], ev: [T(0.8, '', '8월 17일 새벽 2시. 천문대.', 2.4), T(3.4, '윤재', '야, 이거 목록에 없는데?', 3), T(6.6, '하람', '잠깐만, 다시 봐 봐. 진짜 없네? 우리가 찾은 거야?', 3), T(9.8, '하람', '이름은 둘 다 넣자. 생일은 오늘로 하고.', 3.6), T(13.6, '윤재', '약속한 거다?', 2.4)], up: (t) => { if (t > 6.4 && t < 9.4) { h.g.position.y = b + Math.abs(Math.sin(t * 7)) * 0.12; y.g.position.y = b + Math.abs(Math.sin(t * 7 + 1)) * 0.12; } if (t > 15.8) { fx.pose(y, ''); y.head.rotation.y = 0.9; } } }; },
  v3: () => { const F = frameOf('성적처리실', 2), h = fx.place('haram', F.pt(2.0, 1.75, 0), F.th - Math.PI / 2, 'read'); h.g.rotation.y = Math.atan2(F.pt(1.1, 1.75, 0).x - h.g.position.x, F.pt(1.1, 1.75, 0).z - h.g.position.z); return { dur: 18, tint: 0x9aa8c8, cam: (t) => [F.pt(3.9 - t * 0.04, 2.9, 1.65), F.pt(1.5, 1.6, 1.1)], ev: [T(0.8, '', '9월 8일 밤 11시 58분. 마감 2분 전.', 3), T(4.0, '하람', '발견자 칸이 하나밖에 없네.', 3.2), T(7.6, '하람', '일단 내 이름으로 내고 월요일에 고쳐 달라고 하자.', 3.4), [11.2, () => A.C.snd.beep(900, 0.1)], T(11.4, '', '[제출되었습니다]', 2.4), T(14.0, '', '월요일에도, 그다음 월요일에도 하람은 말하지 않았다.', 3.8)], up: (t) => { if (t > 13.6) fx.pose(h, 'down'); } }; },
  v4: () => { const F = frameOf('토론학습실', 1), p = F.pt(3.2, 4.2, 0), q = F.pt(4.6, 4.8, 0), y = fx.place('yunjae', p, 0, 'read'), h = fx.place('haram', q, 0, ''), f = (a, b) => Math.atan2(b.x - a.x, b.z - a.z); y.g.rotation.y = f(p, q); h.g.rotation.y = f(q, p); return { dur: 19.5, tint: 0xc0a8a0, cam: (t) => [F.pt(2.6 + t * 0.03, 7.2, 1.55), F.pt(3.9, 4.5, 1.2)], ev: [T(0.8, '', '11월 1일. 아침 신문.', 2.4), T(3.2, '윤재', '"강하람 학생, 새 변광성 단독 발견." 단독이라고?', 3.6), T(7.0, '하람', '그거 고치려고 했어. 진짜로.', 3), T(10.2, '윤재', '두 달 동안? 내가 먼저 봤잖아. 너도 알잖아.', 3.4), T(14.6, '윤재', '한마디면 됐잖아. 그게 그렇게 어렵냐?', 3.4)], up: (t) => { if (t > 13.6) fx.pose(h, 'down'); if (t > 9.8) fx.pose(y, 'point'); } }; },
  v5: () => { const b = 3 * FH; const h = fx.place('haram', V3(79, b, 57.55), Math.PI, ''); return { dur: 15, tint: 0x8090b8, cam: (t) => [V3(82.6, b + 1.5, 59.0), V3(78.6, b + 1.2, 57.8)], ev: [T(0.8, '', '난간에 세워 둔 카메라. 10초마다 한 장씩 찍는다.', 2.8), [4, () => { A.G.white = 0.5; A.C.snd.click(); fx.pose(h, 'up'); }], T(4.2, '하람', '오늘 별 진짜 많다.', 2.6), [7.6, () => { A.G.white = 0.5; A.C.snd.click(); const y = fx.place('yunjae', V3(79, b, 58.4), Math.PI, 'push'); y.head.visible = false; y.body.children[0].visible = true; }], T(7.8, '', '사진 끝에 손이 찍혔다. 손목에 파란 팔찌.', 3), [11, () => { A.G.white = 0.8; A.C.snd.click(); fx.hideAll(); }], T(11.2, '', '다음 사진에는 난간밖에 없다.', 3)], clean: () => { fx.ppl.yunjae.head.visible = true; } }; },
  v6: () => { const F = frameOf('강당', 2), y = fx.place('yunjae', F.pt(3.0, F.S / 2, 0.8), 0, 'read'); y.g.rotation.y = Math.atan2(F.pt(9, F.S / 2, 0).x - y.g.position.x, F.pt(9, F.S / 2, 0).z - y.g.position.z); return { dur: 17.5, tint: 0xd0c0a0, cam: (t) => [F.pt(9.6 - t * 0.16, F.S / 2 + 0.3, 1.7), F.pt(3, F.S / 2, 2.0)], ev: [T(0.8, '', '11월 9일. 추모식.', 2.4), T(3.4, '윤재', '하람이는 제 제일 친한 친구였습니다.', 3.2), T(7.0, '윤재', '그날 저는 천문대에 없었습니다.', 3), T(10.4, '윤재', '혼자 올라갔다가 그렇게 된 것 같습니다.', 3.4), [14, () => { fx.place('haram', F.pt(2.2, F.S / 2 + 0.9, 0.8), y.g.rotation.y, ''); A.C.snd.jolt(1); }], T(14.1, '', '아무도 뒤를 보지 않았다.', 3.2)] }; },
  v7: () => { const F = frameOf('정보 컴퓨터실', 0), h = fx.place('haram', F.pt(4.3, 1.0, 0), 0, 'read'); h.g.rotation.y = Math.atan2(F.pt(3, 1, 0).x - h.g.position.x, F.pt(3, 1, 0).z - h.g.position.z); return { dur: 18.5, tint: 0x90a0d0, cam: (t) => [F.pt(5.7, 2.6 - t * 0.02, 1.6), F.pt(3.7, 1.1, 1.15)], ev: [T(0.8, '', '11월 3일 밤 11시 5분.', 2.4), T(3.4, '하람', '"먼저 본 사람은 제가 아니라 윤재입니다."', 3.4), T(7.2, '하람', '아니다. 얼굴 보고 말하자.', 3.8), T(11.4, '', '메일은 보내지 않았다.', 3), T(14.8, '하람', '때리면 한 대 맞지 뭐.', 2.8)], up: (t) => { if (t > 11.2) { fx.pose(h, ''); h.g.position.copy(F.pt(4.3 + Math.min(1.6, (t - 11.2) * 0.4), 2.0, 0)); } } }; },
  v8: () => { const b = 3 * FH, z = 57.55, h = fx.place('haram', V3(79, b, z), 0, 'down'), y = fx.place('yunjae', V3(79, b, z + 1.7), Math.PI, ''); return { dur: 27, tint: 0x8898c8, cam: (t) => t < 17 ? [V3(82.4 - t * 0.05, b + 1.6, 59.1), V3(79, b + 1.2, 58.1)] : [V3(79.4, b + 1.65, 59.0), V3(79, b + 1.0 - Math.max(0, t - 18) * 0.1, 57.15)], ev: [T(0.8, '', '11월 3일 밤 11시 40분.', 2.4), T(3.2, '하람', '깜빡한 거 아니야. 네 이름 일부러 안 고쳤어. 미안해.', 3.8), T(7.2, '윤재', '넌 1등도 하고 장학금도 받았잖아. 그거 하나는 내 거였는데.', 3.8), T(11.2, '하람', '월요일에 선생님한테 다 말할게.', 3), [14.2, () => { fx.pose(y, 'point'); }], T(14.3, '윤재', '이제 와서?', 1.8), [16.2, () => { fx.place('yunjae', V3(79, b, z + 0.75), Math.PI, 'push'); A.C.snd.jolt(1); A.G.shake = 0.6; }], [16.8, () => A.C.snd.distantScream(V3(79, b, 55))], T(18.4, '윤재', '하람아? 야, 장난치지 마. 야!', 3.4), T(22.2, '', '윤재는 아무도 부르지 않고 계단을 내려갔다.', 4.4)], up: (t) => { if (t > 16.2 && t < 19) { const k = t - 16.2; h.g.position.set(79, b - k * k * 1.2, z - 0.2 - k * 0.8); h.g.rotation.x = -k * 0.5; fx.pose(h, 'reach'); } if (t >= 19) h.g.visible = false; if (t > 18.2) { y.armL.rotation.x = y.armR.rotation.x = -0.4 - Math.sin(t * 20) * 0.05; } }, clean: () => { h.g.rotation.x = 0; } }; },
};

/* ======================= 정해진 자리에서 터지는 깜놀 ======================= */
const later = (t, fn) => setTimeout(() => { if (['play', 'note', 'puzzle', 'keypad'].includes(A.G.state)) fn(); }, t * 1000);
const room = (id, r, f, act, fn, o = {}) => ({ id, act, when: () => inRoom(r, f) && (!o.z || o.z()), fn, ...o });
const behind = (d = 1.5) => A.P.pos.clone().add(V3(-A.P.lookDir.x * d, 0, -A.P.lookDir.z * d));
export const SCARES = [
  // ----- 0막 (현실): 1-3까지 가는 길. 처음엔 우연 같다가 점점 노골적으로 -----
  { id: 'swing', act: [0], when: () => A.G.playT > 7 && A.P.pos.z < 7.5, fn: () => { props.wild = 6; A.C.snd.creak(V3(51, 4, 3.3)); later(1.2, () => A.C.snd.creak(V3(51, 4, 3.3))); later(2.4, () => sub('바람도 안 부는데.', 2.2)); } },
  { id: 'win', act: [0], apply: true, when: () => inRoom('토론학습실', 1) && !A.P.climb && A.P.pos.z > 8.9, fn: () => { const d = doors.find(q => q.kind === 'window'); A.C.snd.slam(fx.dc(d)); A.G.shake = 0.4; later(1.4, () => sub('아 깜짝이야. 창문이 왜 닫혀.', 2.6)); later(6, () => A.C.snd.piano(at('토론학습실', 1, 0.5, 1.4, 1), 48, 0.6)); later(6.9, () => A.C.snd.piano(at('토론학습실', 1, 0.5, 1.4, 1), 48, 0.35)); } },
  { id: 'hall', act: [0], when: () => inRoom('실험동 1층 중앙 홀', 1), fn: () => { const d = doorOf('미술실', 1); later(1.2, () => { fx.slam(d); d.target = 0; d.locked = 'x'; A.G.shake = 0.3; }); fx.toss('book', V3(47, FH + 1.9, 18.6), V3(.4, .4, 1.2), { delay: 3.6 }); } },
  { id: 'steps', act: [0], when: () => inRoom('실험동 1층 중앙 홀', 1) && A.P.pos.z > 25, fn: () => { for (let i = 0; i < 9; i++) later(i * 0.26, () => { A.C.snd.step(0.6, true); A.C.snd.thud(V3(A.P.pos.x, FH, 20 + i * 0.5), 0.8); }); later(3.4, () => sub('경비 아저씨세요?', 2.2)); } },
  { id: 'corr', act: [0], when: () => inRoom('실험동 1층 복도', 1), fn: () => { const L = doors.filter(d => d.f === 1 && d.z0 > 36 && d.z0 < 37.2).sort((a, b) => Math.abs(b.x0 - 43) - Math.abs(a.x0 - 43)); L.forEach((d, i) => later(0.9 + i * 0.3, () => { A.C.snd.slam(fx.dc(d)); d.mesh && fx.rattle(d.mesh, 0.5, 0.06); })); later(0.9 + L.length * 0.3, () => { A.G.shake = 0.4; A.C.lightsFlicker(1); }); } },
  { id: 'cafe', act: [0], when: () => inRoom('사이언스 카페', 1) && A.P.pos.z > 38.6, fn: () => { later(.8, () => A.C.snd.thud(V3(44.5, FH + 1, 39), 1.4)); later(2.1, () => { A.C.snd.thud(V3(44.5, FH + 1, 39), 1.8); fx.toss('jar', V3(41.6, FH + 1.2, 41), V3(1.6, 1, 0.3)); }); } },
  { id: 'stack', act: [0], when: () => A.P.pos.z > 44.2 && A.P.pos.z < 52 && floorOfY(A.P.pos.y + 0.2) === 1 && !A.P.lookingAt(V3(43, FH + 1.2, 41), 1.1), fn: () => { props.stackCh.forEach((c, i) => { c.position.set(43 + (R() - .5) * 0.06, FH + i * 0.46, 41.6); c.rotation.y = i * 0.8; }); A.C.snd.thud(V3(43, FH, 41.6), 1); props.stackLook = 1; } },
  { id: 'stack2', act: [0], when: () => props.stackLook && A.P.lookingAt(V3(43, FH + 1.2, 41.6), 0.45), fn: () => { A.C.snd.jolt(.7); later(3.2, () => { props.stackCh.forEach((c, i) => fx.toss(c, c.position, V3((R() - .5) * 2, 0.8, 1 + R()), { delay: i * 0.1 })); }); later(5, () => sub('빨리 갖고 나가자.', 2.4)); } },
  { id: 'glass', act: [0], when: () => A.P.pos.z > 48.2 && A.P.pos.z < 52 && floorOfY(A.P.pos.y + 0.2) === 1, fn: () => { for (let i = 0; i < 5; i++) later(0.8 + i * 0.5, () => A.C.snd.knock(V3(38.7, FH + 1.4, A.P.pos.z), 1)); later(3.6, () => { A.C.snd.slam(V3(38.7, FH + 1.4, A.P.pos.z)); A.G.shake = 0.3; }); } },
  { id: 'pa', act: [0], when: () => inRoom('학습동 2층 복도', 1), fn: () => { A.C.snd.chime(0.3); later(5.4, () => { A.C.snd.voice(4, 0.7, 0.35, 1.2); sub('방송: "이 학년 삼 반 강하람 학생, 교실로 오세요."', 4.4); }); later(10.5, () => sub('토요일 밤에 무슨 방송이야.', 2.6)); } },
  { id: 'd11', act: [0], when: () => inRoom('학습동 2층 복도', 1) && A.P.pos.x > 48.5, fn: () => { const d = doorOf('1-1', 1, 1); for (let i = 0; i < 6; i++) later(i * 0.22, () => { A.C.snd.rattle(); }); d.mesh && fx.rattle(d.mesh, 1.6, 0.07); } },
  { id: 'd12', act: [0], when: () => inRoom('학습동 2층 복도', 1) && A.P.pos.x > 55, fn: () => { const m = fx.put(fx.mkDesk(), V3(66, FH, 62.6), 0.3); fx.slide(m, V3(59.4, FH, 60.6), 6.5, () => { A.G.shake = 0.6; A.C.snd.slam(V3(59.4, FH, 60.6)); }); } },
  { id: 'd13', act: [0], when: () => inRoom('학습동 2층 복도', 1) && A.P.pos.x > 60, fn: () => { props.lit13 = 1; for (const k of [0, 1]) later(0.6 + k * 0.9, () => { const d = doorOf('1-3', 1, k); d.target = 1; A.C.snd.creak(fx.dc(d)); }); later(3.2, () => sub('불이 켜져 있네. 누가 있나?', 2.8)); } },
  { id: 'in13', act: [0], when: () => inRoom('1-3 교실', 1), fn: () => { later(1.1, () => { props.lit13 = 0; A.C.snd.click(); A.C.snd.whisper(at('1-3 교실', 1, 1, 4, 1.5)); }); later(3.2, () => sub('내 책상 위에 있다. 저것만 챙기자.', 3)); } },
  // ----- 1막 -----
  room('o_hall1', '학습동 2층 복도', 1, [1], () => { A.C.snd.distantScream(V3(30, FH, 61)); fx.haram(V3(Math.max(40, A.P.pos.x - 11), FH, 61.5), { life: 7, vanish: 0.9, walk: V3(-0.5, 0, 0) }); }),
  room('o_teach', '교무실', 1, [1], () => { for (const t of [1.5, 6, 11]) later(t, () => A.C.snd.phone(at('교무실', 1, 6.4, 2.2, 1))); later(3.2, () => sub('어디서 전화가 온다.', 2.8)); }),
  room('o_11', '1-1 교실', 1, [1, 2, 3], () => crowd('1-1 교실', 1, 12, 2.2)),
  room('o_rest', '옥외휴게실', 1, [1], () => { fx.haram(at('영상강의실 옥상', 1, 5, 8.5, 0), { life: 8, vanish: 1.2 }); A.C.snd.knock(V3(17.3, FH + 1.3, 65), 5); }),
  { id: 'li', act: [1], when: () => inRoom('보건실', 1) && A.P.pos.z > 66 && did('nurseDoor') && !did('li_nurse'), fn: () => { A.lockIn('nurse', { rule: 'nurseIn', text: '뒤에서 문이 잠겼다. 시력표에 불이 들어왔다. "이리 와서 서 볼래?"' }); } },
  room('o_prin', '교장실', 1, [1], () => { later(2.5, () => { A.C.snd.creak(at('교장실', 1, 1, 4, 1)); A.C.snd.breath(at('교장실', 1, 1, 4, 1.2), 1); }); }),
  // ----- 2막 -----
  room('o_h3', '학습동 3층 복도', 2, [2], () => { doors.filter(d => d.f === 2 && d.z0 > 63 && d.z0 < 64).forEach((d, i) => later(0.5 + i * 0.16, () => { d.target = 1; A.C.snd.slam(fx.dc(d)); })); later(4.4, () => { doors.filter(d => d.f === 2 && d.z0 > 63 && d.z0 < 64 && !d.locked).forEach(d => d.target = 0); A.C.snd.slam(A.P.pos); A.G.shake = 0.6; }); }),
  room('o_21', '2-1 교실', 2, [2], () => { for (let k = 0; k < 5; k++) later(1 + k * .9, () => A.C.snd.whisper(at('2-1 교실', 2, 2 + R() * 5, 1 + R() * 6, 1.2))); later(2.2, () => sub('"쟤 또 이등이래."', 2.6)); }),
  room('o_22', '2-2 교실', 2, [2, 3], () => { fx.haram(at('2-2 교실', 2, 6.6, 6.3, 0), { life: 6, vanish: 0.8 }); }),
  room('o_15', '1-5 교실', 2, [2, 3], () => { for (let i = 0; i < 3; i++) later(2 + i * 1.3, () => A.C.snd.knock(V3(19, 2 * FH + 1.5, 71.8), 3)); later(6.5, () => sub('여기 3층인데.', 2.4)); }),
  room('o_lib', '한결 책도랑', 2, [2], () => { for (let i = 0; i < 3; i++) fx.toss('book', at('한결 책도랑', 2, 1.4 + i * 1.8, 8.2, 1.9), V3((R() - .5) * .6, 0.2, .5), { delay: 2 + i * 1.4 }); }),
  // ----- 3막 -----
  room('o_l2', '실험동 2층 복도', 2, [3], () => { A.C.snd.howl(3); fx.haram(V3(A.P.pos.x > 40 ? 24 : 60, 2 * FH, 34.5), { life: 9, vanish: 1.1 }); }),
  room('o_meet', '융합탐구실', 2, [3], () => { A.C.snd.voice(3, 1.1, 0.18, 1); later(3.2, () => A.C.snd.creak(at('융합탐구실', 2, 3, 3, .5))); }),
  room('o_maker', '창의공작실', 2, [3], () => { later(1.5, () => { A.C.snd.buzz(); A.C.snd.spray(); }); later(2.6, () => A.C.snd.clunk()); }),
  room('o_wc2', '여자 화장실', 2, [3], () => { A.C.snd.flush(A.P.pos); later(2.4, () => { fx.haram(behind(), { life: 6, near: 0.4, vanish: 0.7 }); }); }),
  room('o_eng', '영어교과교실', 2, [3], () => { const m = fx.put(fx.mkChair(), at('영어교과교실', 2, 2.0, 1.0, 0), 1); later(1.6, () => fx.slide(m, at('영어교과교실', 2, 2.0, 6.4, 0), 1.6)); }),
  room('o_earth', '지구과학실험실', 2, [3], () => { A.G.shake = 1.6; A.C.snd.howl(3); for (let i = 0; i < 6; i++) later(i * 0.25, () => A.C.snd.thud(A.P.pos, 1.2)); }),
  // ----- 4막 -----
  room('o_l1', '실험동 1층 복도', 1, [4], () => { for (let i = 0; i < 9; i++) later(1 + i * 0.55, () => A.C.snd.thud(V3(A.P.pos.x, 2 * FH, A.P.pos.z), 0.9)); }),
  room('o_bio', '생명과학실험실', 1, [4], () => { fx.haram(at('생명과학실험실', 1, 9, 6, 0), { life: 6, vanish: 0.7 }); A.C.snd.glass(at('생명과학실험실', 1, 9, 2.6, 1)); }),
  room('o_chem', '화학실험실', 1, [4], () => { for (let i = 0; i < 4; i++) later(1 + i * 0.3, () => { const m = spotList.find(s => s.id === 'burn' + i).mesh; m.userData.fl.visible = true; m.userData.L.intensity = 0; A.C.snd.spray(); later(0.25, () => { m.userData.fl.visible = false; }); }); }),
  room('o_duty', '숙직실', 1, [4], () => { later(2.4, () => { A.C.snd.breath(at('숙직실', 1, 1.5, 3.7, 0.4), 1.4); }); later(4.6, () => { A.C.snd.breath(at('숙직실', 1, 1.5, 3.7, 0.4), 1.4); sub('이불 속에서 숨소리가 난다.', 2.6); }); }),
  room('o_coun', '상담실', 1, [4], () => { A.C.snd.voice(2.4, 1.15, 0.2, 1); }),
  room('o_art', '미술실', 1, [4], () => { later(2.2, () => A.C.snd.creak(at('미술실', 1, 4.75, 2.25, 1.3))); later(3.6, () => { fx.haram(at('미술실', 1, 7.6, 2.3, 0), { life: 5, vanish: .7 }); }); }),
  room('o_deb', '토론학습실', 1, [4], () => { A.C.snd.piano(at('토론학습실', 1, 0.5, 1.4, 1), 48, 0.8); fx.haram(at('토론학습실', 1, 0.9, 2.6, 0), { life: 7, vanish: 1.0 }); }),
  room('o_wc1', '남자 화장실', 1, [4, 5], () => { const p = A.P.pos.clone(); for (let i = 0; i < 4; i++) later(.8 + i * 0.7, () => A.C.snd.slam(p)); }),
  // ----- 5막 -----
  room('o_b', '실험동 지하 복도', 0, [5], () => { A.C.snd.howl(4); A.C.lightsFlicker(4); }),
  room('o_spec', '표본실', 0, [5], () => { later(2, () => fx.toss('jar', at('표본실', 0, 2.6, 5.4, 1.7), V3(.6, 0.3, -.8))); later(4, () => A.C.snd.knock(at('표본실', 0, 1, 5.4, 1.3), 3)); }),
  room('o_cage', '동물 사육실', 0, [5], () => { for (let i = 0; i < 6; i++) later(1.2 + i * 0.28, () => A.C.snd.rattle()); later(4, () => A.C.snd.breath(at('동물 사육실', 0, 1, 6, 0.6), 1.5)); }),
  room('o_boil', '보일러실', 0, [5], () => { later(1.5, () => { A.C.snd.spray(); A.C.snd.thud(at('보일러실', 0, 3, 4, 1), 1.8); }); }),
  room('o_arch', '기록 보관실', 0, [5], () => { fx.haram(at('기록 보관실', 0, 5.9, 1.0, 0), { life: 7, vanish: 0.7 }); }),
  // ----- 6막 -----
  { id: 'o_yard', act: [6], when: () => inRoom('뒤뜰', 1) && A.P.pos.x > 62, fn: () => { props.wild = 10; fx.haram(V3(A.P.pos.x + 9, FH, 4), { life: 9, vanish: 1.4 }); } },
  room('o_meal', '급식실', 1, [6], () => { for (let i = 0; i < 4; i++) fx.toss('tray', at('급식실', 1, 2.2 + (i % 2) * 2.2, 3 + i * 1.3, 1.2), V3((R() - .5) * 1.5, .6, (R() - .5) * 1.5), { delay: 1.6 + i * 0.7 }); }),
  room('o_kit', '조리실', 1, [6], () => { later(2, () => A.C.snd.knock(at('조리실', 1, 4, 1, 1), 4)); later(5, () => A.C.snd.knock(at('조리실', 1, 4, 1, 1), 2)); }),
  room('o_audi', '강당', 2, [6], () => crowd('강당', 2, 24, 2.6)),
  // ----- 7막 -----
  room('o_h1', '학습동 1층 복도', 0, [7], () => { A.C.snd.chime(0.2); later(5.6, () => { A.C.snd.voice(3, 0.6, 0.3, 1); sub('방송: "이 학년 일 반 서윤재 학생, 천문대로 오세요."', 4); }); }),
  room('o_32', '3-2 교실', 0, [7], () => { fx.haram(at('3-2 교실', 0, .62, 2.0, 0), { life: 9, vanish: 1.1, face: true, yaw: frameOf('3-2 교실', 0).th - Math.PI / 2 }); A.C.snd.creak(at('3-2 교실', 0, 0.3, 4, 1.5)); }),
  room('o_lobby', '중앙현관', 0, [7], () => { for (let i = 0; i < 7; i++) later(1 + i * 0.4, () => A.C.snd.knock(V3(37 + R() * 5, 1.3, 71.8), 1)); later(4.4, () => { A.G.shake = 0.6; A.C.snd.slam(V3(39, 1, 71.8)); }); }),
  room('o_com', '정보 컴퓨터실', 0, [7], () => { for (let i = 0; i < 5; i++) later(1 + i * 0.25, () => A.C.snd.beep(600, 0.06)); }),
  // ----- 8막 -----
  { id: 'o_roof', act: [8], when: () => A.P.pos.y > 9, fn: () => { A.C.snd.howl(5); later(1.5, () => sub('동쪽 끝에 천문대가 보인다.', 3)); fx.haram(V3(62, 3 * FH, 66), { life: 14, vanish: 2.5, near: 4 }); } },
];
