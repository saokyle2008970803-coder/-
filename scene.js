// 宣告 Three.js 核心變數：場景、透視攝影機、WebGL 渲染器、半球光與方向光
let scene, camera, renderer, hemiLight, dirLight;
// 宣告視角縮放參數 viewSize（20 島拉開後預設 138 看全景，滾輪可縮放）
let viewSize = 138;
// 宣告鏡頭注視中心點，支援方向鍵與滑鼠平移移動
let cameraTarget = new THREE.Vector3(6, 0, 4);
// 宣告鏡頭水平方位角（右上方斜俯視起始角度）
let cameraYaw = Math.PI / 4;
// 宣告鏡頭仰角（弧度）
let cameraPitch = 0.62;
// 宣告水面網格與原始頂點座標，用於製作海面波浪
let waterMesh, waterBasePositions;
// 宣告 20 座五大洲島嶼、橋樑、協作線、彩蛋小人偶、移動路人與問題點陣列
let worldIslands = [];
// 橋樑可行走區域資料陣列（每座橋記錄起點、終點與半寬）
let bridgeWalkZones = [];
// 名稱牌網格陣列（用於每幀面向攝影機）
let facilityNamePlates = [];
// 跨洲協作線陣列
let collabLines = [];
// 巡島彩蛋小人偶狀態物件
let pumaMascot = null;
// 自動巡迴旅人與腳踏車騎士陣列
let travelers = [];
// 玩家操控角色狀態物件
let playerState = null;
// 所有島嶼上的問題點清單（20 島 × 2 題 = 40 個）
let questionPoints = [];
// 目前正在作答的問題點索引（若為 null 代表未開啟選擇題）
let activeQuestionIdx = null;
// 答題統計：答對題數與答錯題數
let correctCount = 0;
// 答錯題數
let wrongCount = 0;
// 左上角計分板文字 DOM 元素
let correctCountEl = null;
// 答錯文字元素
let wrongCountEl = null;
// 音樂開關狀態與 Web Audio API 相關變數
let isMusicPlaying = false;
// AudioContext 實例
let bgmAudioCtx = null;
// 總音量 GainNode
let bgmMasterGain = null;
// 背景音樂排程定時器
let bgmTimerId = null;
// 音樂播放步數計數
let bgmStep = 0;
// 音樂開關按鈕 DOM 參考
let musicToggleBtnEl = null;
// 路徑節點路網字典與鄰接表
let navNodes = {};
// 鄰接表
let navEdges = {};
// 目前時間模式：'day'（白天）、'dawn'（清晨）、'night'（夜晚）
let timeMode = 'day';
// 是否顯示跨洲協作線
let showCollabLines = true;
// 是否開啟拍照模式
let photoMode = false;
// 拖曳與鍵盤狀態
let isDraggingCamera = false;
// 上一幀滑鼠 X
let lastPointerX = 0;
// 上一幀滑鼠 Y
let lastPointerY = 0;
// 鍵盤按鍵狀態表
const keysPressed = {};
// 射線偵測器與滑鼠 NDC 座標
const raycaster = new THREE.Raycaster();
// 標準化滑鼠座標
const pointerNDC = new THREE.Vector2();
// 用於點擊地面偵測的水平地面平面（y = 0.6 島面高度）
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);

// 五大洲基準設定（每洲 4 座島嶼共 20 座，各洲有明確色彩區分）
const CONTINENT_META = {
  americas: {
    id: 'americas',
    label: '美洲',
    colorName: '翠綠雨林色系',
    palette: [0x2d936c, 0x38a378, 0x43b286, 0x247a58],
    theme: 'americas',
    items: [
      { title: '南北綠廊與生態復育', desc: '串聯森林與濕地棲地，守護跨區域生物多樣性。' },
      { title: '數位開放與公民協作', desc: '推動透明公共資訊與跨國開放科學工具。' }
    ],
    questions: [
      {
        facilityName: '雨林生態觀測站',
        facilityType: 'rainforest_station',
        q: '【美洲】美洲大陸橫跨北半球與南半球，哪一條著名的熱帶雨林流域孕育了極高的生物多樣性？',
        options: ['亞馬遜流域', '多瑙河流域', '恆河流域', '墨累河流域'],
        answer: 0,
        explain: '亞馬遜雨林位於南美洲，擁有全球最豐富的物種與生態廊道。'
      },
      {
        facilityName: '綠廊單車轉運站',
        facilityType: 'green_corridor_hub',
        q: '【美洲】在推動跨區綠色交通與生態廊道時，哪一項做法最有助於減少棲地破碎化？',
        options: ['設立生態廊道與低碳接駁', '全面封閉所有跨區步道', '砍伐沿岸緩衝林帶', '取消大眾運輸轉乘'],
        answer: 0,
        explain: '生態廊道與低碳接駁能讓野生動物安全移動，同時降低交通碳排。'
      }
    ]
  },
  europe: {
    id: 'europe',
    label: '歐洲',
    colorName: '薰衣草紫系',
    palette: [0x9b72cf, 0xa78bfa, 0x8b5cf6, 0xb594f8],
    theme: 'europe',
    items: [
      { title: '跨城單車與鐵道網', desc: '打造安全連續的自行車道與區域鐵路轉乘。' },
      { title: '全齡共融文化通行', desc: '讓藝文場館、圖書館與社區空間更易親近。' }
    ],
    questions: [
      {
        facilityName: '綠色鐵道月台',
        facilityType: 'green_rail_station',
        q: '【歐洲】歐洲許多城市推動「綠色交通」與人本街道，最常見的永續通勤組合是？',
        options: ['單車道＋區域鐵路', '全境僅依賴高耗能渡輪', '拆除所有步行區', '禁止任何公共自行車'],
        answer: 0,
        explain: '單車道搭配鐵路與大眾運輸，是歐洲城市低碳移動的重要特色。'
      },
      {
        facilityName: '共融藝文圖書館',
        facilityType: 'inclusive_pavilion',
        q: '【歐洲】「全齡共融文化通行」希望改善哪一類公共體驗？',
        options: ['讓不同年齡與族群都能友善參與藝文與公共空間', '只開放特定時段給單一族群', '提高文化場館進入門檻', '縮減社區圖書館服務'],
        answer: 0,
        explain: '共融設計強調無障礙與友善參與，讓長者、親子與各族群都能自在共享。'
      }
    ]
  },
  africa: {
    id: 'africa',
    label: '非洲',
    colorName: '暖陽金黃色系',
    palette: [0xf4a261, 0xe9c46a, 0xf2b84b, 0xe08e45],
    theme: 'africa',
    items: [
      { title: '大草原微電網與太陽能', desc: '在遼闊草原與聚落建立分散式太陽能供電系統。' },
      { title: '草原生態與青年創生', desc: '保護草原草被與水源，支持青年在地行動。' }
    ],
    questions: [
      {
        facilityName: '草原生態瞭望塔',
        facilityType: 'savannah_watchtower',
        q: '【非洲】非洲大草原（Savanna）最具代表性的景觀特徵是什麼？',
        options: ['遼闊草地搭配零散樹木與乾濕季分明', '終年覆蓋厚重冰川', '完全沒有任何草本植物', '全境皆為深海珊瑚礁'],
        answer: 0,
        explain: '熱帶莽原／大草原以廣闊草海、散生樹木與明顯乾濕季聞名。'
      },
      {
        facilityName: '太陽能微電網陣',
        facilityType: 'solar_microgrid',
        q: '【非洲】在日照充足的草原聚落導入「太陽能微電網」，主要優勢是什麼？',
        options: ['就地產生潔淨電力並提升偏區供電韌性', '需要大量燃煤發電', '只能在深夜運作', '會讓草原完全沙漠化'],
        answer: 0,
        explain: '分散式太陽能微電網能就近供電，降低長距離輸電耗損與停電風險。'
      }
    ]
  },
  asia: {
    id: 'asia',
    label: '亞洲',
    colorName: '東方朱砂紅系',
    palette: [0xe76f51, 0xd62828, 0xf25c54, 0xc84b31],
    theme: 'asia',
    items: [
      { title: '極端氣候與防災韌性', desc: '結合早期預警與社區互助網絡，提升應變能力。' },
      { title: '智慧移動與海島永續', desc: '兼顧都市交通效率與近海生態保育。' }
    ],
    questions: [
      {
        facilityName: '社區防災預警塔',
        facilityType: 'resilience_tower',
        q: '【亞洲】面對颱風或強降雨等極端氣候時，「韌性社區」強調的核心精神是？',
        options: ['事前預警、社區互助與快速復原能力', '完全不準備任何應變計畫', '只依賴單一資訊管道', '災後才開始認識鄰居'],
        answer: 0,
        explain: '韌性社區重視平時演練、資訊暢通與鄰里互助，能在災害發生時更快應變與復原。'
      },
      {
        facilityName: '智慧港灣監測站',
        facilityType: 'harbor_station',
        q: '【亞洲】在港灣與近海區域推動永續發展時，應該兼顧哪些面向？',
        options: ['航運與在地生計並保護海洋棲地', '只重視短期開發不顧海岸侵蝕', '隨意傾倒廢棄物', '切斷所有沿岸觀測'],
        answer: 0,
        explain: '海洋永續需要在交通、生計與棲地保育之間取得平衡。'
      }
    ]
  },
  oceania: {
    id: 'oceania',
    label: '大洋洲',
    colorName: '碧海青綠色系',
    palette: [0x06d6a0, 0x118ab2, 0x2ec4b6, 0x00bbf9],
    theme: 'oceania',
    items: [
      { title: '跨島綠色航運', desc: '以低排放船隻串聯海島聚落，提升往來便利。' },
      { title: '珊瑚與潮間帶觀測', desc: '守護海島海岸線與海洋生物棲地。' }
    ],
    questions: [
      {
        facilityName: '低排放航運碼頭',
        facilityType: 'eco_dock',
        q: '【大洋洲】由眾多島嶼組成的區域，在交通與環境保育上最重視什麼？',
        options: ['低排放跨島航運與海洋生態守護', '填海造陸破壞所有潮間帶', '禁止島與島之間任何往來', '忽視海水溫度與珊瑚變化'],
        answer: 0,
        explain: '海島區域高度仰賴航運連結，同時需要保護珊瑚礁與潮間帶生態。'
      },
      {
        facilityName: '珊瑚礁生態浮標站',
        facilityType: 'coral_buoy_station',
        q: '【大洋洲】長期觀測潮間帶與珊瑚礁生態，能幫助我們了解什麼？',
        options: ['海洋環境變化與生物多樣性健康狀況', '地底岩漿噴發的精確秒數', '外太空隕石軌道', '室內冷氣耗電量'],
        answer: 0,
        explain: '潮間帶與珊瑚礁對水溫、水質變化敏感，是重要的海洋生態指標。'
      }
    ]
  }
};

// 20 座島嶼配置（拉大間距到 48 ~ 60，確保每座島嶼完全分開露出海面，並以橋樑連接）
const ISLAND_SPECS = [
  // 美洲 4 座（西側群島，翠綠系）
  { id: 'am_1', continent: 'americas', name: '美洲-北原島',   subtitle: '北境綠廊與雨林前哨', x: -124, z: -56, scale: 2.35, colorIdx: 0 },
  { id: 'am_2', continent: 'americas', name: '美洲-亞馬遜島', subtitle: '雨林生態與水文觀測', x: -116, z: 2,   scale: 2.50, colorIdx: 1 },
  { id: 'am_3', continent: 'americas', name: '美洲-安地斯島', subtitle: '山脊棲地與低碳轉運', x: -122, z: 60,  scale: 2.35, colorIdx: 2 },
  { id: 'am_4', continent: 'americas', name: '美洲-加勒比島', subtitle: '開放科學與海岸協作', x: -70,  z: -24, scale: 2.30, colorIdx: 3 },

  // 歐洲 4 座（中北群島，薰衣草紫系）
  { id: 'eu_1', continent: 'europe', name: '歐洲-北歐島',     subtitle: '跨城鐵道與綠能走廊', x: -24, z: -72, scale: 2.35, colorIdx: 0 },
  { id: 'eu_2', continent: 'europe', name: '歐洲-普羅旺斯島', subtitle: '薰衣草花田與單車網', x: 26,  z: -68, scale: 2.45, colorIdx: 1 },
  { id: 'eu_3', continent: 'europe', name: '歐洲-阿爾卑斯島', subtitle: '高山生態與共融館舍', x: -22, z: -22, scale: 2.35, colorIdx: 2 },
  { id: 'eu_4', continent: 'europe', name: '歐洲-地中海島',   subtitle: '古城文化與低碳通行', x: 28,  z: -22, scale: 2.30, colorIdx: 3 },

  // 非洲 4 座（中南群島，暖陽金黃系）
  { id: 'af_1', continent: 'africa', name: '非洲-薩赫爾島',   subtitle: '太陽能微電網示範區', x: -24, z: 30,  scale: 2.40, colorIdx: 0 },
  { id: 'af_2', continent: 'africa', name: '非洲-塞倫蓋蒂島', subtitle: '大草原生態與瞭望站', x: 28,  z: 30,  scale: 2.50, colorIdx: 1 },
  { id: 'af_3', continent: 'africa', name: '非洲-維多利亞島', subtitle: '草原水源與青年創生', x: -22, z: 80,  scale: 2.35, colorIdx: 2 },
  { id: 'af_4', continent: 'africa', name: '非洲-好望角島',   subtitle: '陽光聚落與永續儲能', x: 28,  z: 80,  scale: 2.35, colorIdx: 3 },

  // 亞洲 4 座（東北群島，東方朱砂紅系）
  { id: 'as_1', continent: 'asia', name: '亞洲-絲路島',     subtitle: '防災韌性與智慧預警', x: 80,  z: -68, scale: 2.40, colorIdx: 0 },
  { id: 'as_2', continent: 'asia', name: '亞洲-櫻花竹林島', subtitle: '城鄉移動與綠能建築', x: 132, z: -64, scale: 2.45, colorIdx: 1 },
  { id: 'as_3', continent: 'asia', name: '亞洲-南海港灣島', subtitle: '韌性港灣與近海監測', x: 82,  z: -18, scale: 2.40, colorIdx: 2 },
  { id: 'as_4', continent: 'asia', name: '亞洲-喜馬拉雅島', subtitle: '氣候調適與社區互助', x: 134, z: -16, scale: 2.35, colorIdx: 3 },

  // 大洋洲 4 座（東南群島，碧海青綠色系）
  { id: 'oc_1', continent: 'oceania', name: '大洋洲-珊瑚島',       subtitle: '珊瑚礁觀測與海風航線', x: 82,  z: 32, scale: 2.35, colorIdx: 0 },
  { id: 'oc_2', continent: 'oceania', name: '大洋洲-玻里尼西亞島', subtitle: '低排放航運與島際連結', x: 134, z: 32, scale: 2.45, colorIdx: 1 },
  { id: 'oc_3', continent: 'oceania', name: '大洋洲-紐西蘭島',     subtitle: '潮間帶保育與綠能島',   x: 84,  z: 82, scale: 2.35, colorIdx: 2 },
  { id: 'oc_4', continent: 'oceania', name: '大洋洲-澳洲內陸島',   subtitle: '海岸生態與海洋教育',   x: 136, z: 82, scale: 2.40, colorIdx: 3 }
];

// 基礎多邊形島嶼輪廓
const BASE_CONTOUR = [
  [-5.2, -5.6], [1.8, -6.2], [5.8, -3.5], [6.2, 2.2],
  [3.4, 6.0], [-1.6, 6.2], [-5.6, 3.2], [-6.2, -1.8]
];

// 橋樑連線配對（串聯分開的 20 座島嶼）
const BRIDGE_LINKS = [
  ['am_1', 'am_2'], ['am_2', 'am_3'], ['am_1', 'am_4'], ['am_4', 'am_2'],
  ['eu_1', 'eu_2'], ['eu_1', 'eu_3'], ['eu_2', 'eu_4'], ['eu_3', 'eu_4'],
  ['af_1', 'af_2'], ['af_1', 'af_3'], ['af_2', 'af_4'], ['af_3', 'af_4'],
  ['as_1', 'as_2'], ['as_1', 'as_3'], ['as_2', 'as_4'], ['as_3', 'as_4'],
  ['oc_1', 'oc_2'], ['oc_1', 'oc_3'], ['oc_2', 'oc_4'], ['oc_3', 'oc_4'],
  ['am_4', 'eu_3'], ['am_2', 'af_1'], ['eu_2', 'as_1'], ['eu_4', 'af_2'],
  ['af_2', 'oc_1'], ['as_3', 'oc_1'], ['af_4', 'oc_3']
];

// 五大洲跨洲協作連線配對
const COLLAB_PAIRS = [
  ['am_2', 'eu_3'],
  ['am_2', 'af_1'],
  ['am_2', 'oc_1'],
  ['eu_3', 'af_1'],
  ['eu_2', 'as_1'],
  ['af_2', 'as_3'],
  ['as_3', 'oc_1']
];

// 初始化 Three.js 20 座世界五大洲 3D 場景
function initThreeScene() {
  // 確認 THREE 已載入
  if (typeof THREE === 'undefined') {
    // 輸出錯誤
    console.error('找不到 THREE 物件，請確認 index.html 已正確引入 Three.js。');
    // 停止
    return;
  }

  // 建立場景
  scene = new THREE.Scene();
  // 初始背景色
  scene.background = new THREE.Color(0xcbe8ff);
  // 距離霧氣（依放大世界調整）
  scene.fog = new THREE.Fog(0xcbe8ff, 220, 560);

  // 視窗寬高（保底 1）
  const width = Math.max(window.innerWidth, 1);
  // 視窗高度
  const height = Math.max(window.innerHeight, 1);
  // 建立透視攝影機
  camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 1600);
  // 設定右上方斜俯視位置
  updateCameraPosition();

  // 建立 WebGL 渲染器並啟用抗鋸齒與柔和陰影
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  // 設定尺寸
  renderer.setSize(width, height);
  // 設定像素比
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // 開啟陰影
  renderer.shadowMap.enabled = true;
  // 柔和陰影
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // 色調映射
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // 曝光度
  renderer.toneMappingExposure = 1.05;
  // 固定全螢幕
  renderer.domElement.style.position = 'fixed';
  // 左上角 X
  renderer.domElement.style.left = '0';
  // 左上角 Y
  renderer.domElement.style.top = '0';
  // 畫布層級
  renderer.domElement.style.zIndex = '0';
  // 加入 body
  document.body.appendChild(renderer.domElement);

  // 設定鏡頭操作、游標點擊移動主角與點擊島嶼查詢
  setupCameraAndPickControls();

  // 建立半球光（天空淡藍 + 地面暖沙）
  hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0xd6ccc2, 0.78);
  // 加入場景
  scene.add(hemiLight);

  // 建立主方向光並投射柔和陰影
  dirLight = new THREE.DirectionalLight(0xfff8eb, 0.95);
  // 右上方斜向打光
  dirLight.position.set(110, 160, 100);
  // 開啟陰影
  dirLight.castShadow = true;
  // 陰影貼圖解析度
  dirLight.shadow.mapSize.width = 2048;
  // 高度
  dirLight.shadow.mapSize.height = 2048;
  // 陰影計算範圍
  const bound = 190;
  // 左
  dirLight.shadow.camera.left = -bound;
  // 右
  dirLight.shadow.camera.right = bound;
  // 上
  dirLight.shadow.camera.top = bound;
  // 下
  dirLight.shadow.camera.bottom = -bound;
  // 近面
  dirLight.shadow.camera.near = 5;
  // 遠面
  dirLight.shadow.camera.far = 520;
  // 減少陰影條紋
  dirLight.shadow.bias = -0.0004;
  // 加入場景
  scene.add(dirLight);

  // 建立廣闊海面波浪與 20 座完全分開的島嶼
  createWaterAndTwentyIslands();
  // 建立連接 20 座島嶼的黃色欄杆橋樑並記錄可行走橋面
  createIslandBridges();
  // 建立各島嶼內部安全路網
  buildIslandNavigationGraph();
  // 擺放各島特色地標、樹木與非洲大草原草叢
  populateIslandFeatures();
  // 在每座島嶼建立 2 個問題點、旁邊有特色的設施與清楚名稱字牌
  createTwentyIslandQuestionPoints();
  // 建立跨洲協作連線
  createCollaborationLines();
  // 建立巡島彩蛋小人偶與肥皂箱（只在所在島嶼內走動）
  createPumaMascot();
  // 建立一眼可辨識的主角（可走上橋樑前往別座島嶼，但不會掉進海裡）
  createControllablePlayer();
  // 建立在各自島嶼內移動的旅人與腳踏車騎士
  createTravelers();
  // 套用預設白天光影
  setTimeOfDay('day');
  // 建立左上角答題計分板與音樂開關
  createScoreAndMusicHUD();
  // 建立右上角控制面板
  createPolicyWorldUI();
}

// 取得島嶼完整資料物件
function buildIslandRecords() {
  // 組合 20 座島嶼
  return ISLAND_SPECS.map(spec => {
    // 大洲設定
    const meta = CONTINENT_META[spec.continent];
    // 島嶼色彩
    const deckColor = meta.palette[spec.colorIdx % meta.palette.length];
    // 回傳完整島嶼物件
    return {
      ...spec,
      continentLabel: meta.label,
      colorName: meta.colorName,
      theme: meta.theme,
      deckColor: deckColor,
      contour: BASE_CONTOUR,
      items: meta.items,
      questions: meta.questions
    };
  });
}

// 建立左上角常駐「答對／答錯計分板」與「背景音樂開關」
function createScoreAndMusicHUD() {
  // 外層容器
  const hud = document.createElement('div');
  // 固定左上角
  hud.style.position = 'fixed';
  // 上距
  hud.style.top = '12px';
  // 左距
  hud.style.left = '12px';
  // 層級
  hud.style.zIndex = '20';
  // 深色半透明底
  hud.style.background = 'rgba(15, 23, 42, 0.88)';
  // 字色
  hud.style.color = '#f8fafc';
  // 內距
  hud.style.padding = '10px 14px';
  // 圓角
  hud.style.borderRadius = '10px';
  // 字體
  hud.style.fontFamily = 'sans-serif';
  // 字級
  hud.style.fontSize = '13px';
  // 邊框
  hud.style.border = '1px solid rgba(255,255,255,0.18)';
  // 加入 HTML 內容
  hud.innerHTML = `
    <div style="font-weight:bold;margin-bottom:6px;color:#fbbf24;">📊 答題紀錄</div>
    <div style="display:flex;gap:12px;margin-bottom:8px;">
      <span>✅ 答對：<strong id="hudCorrectCount" style="color:#4ade80;">0</strong> 題</span>
      <span>❌ 答錯：<strong id="hudWrongCount" style="color:#f87171;">0</strong> 題</span>
    </div>
    <button id="hudMusicBtn" style="width:100%;cursor:pointer;padding:5px 8px;border-radius:6px;border:none;background:#38bdf8;color:#0f172a;font-weight:bold;font-size:12px;">🔇 開啟背景音樂</button>
  `;
  // 加入 body
  document.body.appendChild(hud);

  // 記錄元素參考
  correctCountEl = document.getElementById('hudCorrectCount');
  // 答錯
  wrongCountEl = document.getElementById('hudWrongCount');
  // 音樂按鈕
  musicToggleBtnEl = document.getElementById('hudMusicBtn');

  // 綁定音樂開關事件
  if (musicToggleBtnEl) {
    // 點擊切換播放狀態
    musicToggleBtnEl.onclick = () => toggleBackgroundMusic();
  }
}

// 更新畫面上的答對／答錯題數
function updateScoreHUD() {
  // 更新答對題數
  if (correctCountEl) correctCountEl.textContent = String(correctCount);
  // 更新答錯題數
  if (wrongCountEl) wrongCountEl.textContent = String(wrongCount);
}

// 播放單一個柔和合成音符（Web Audio API）
function playSoftNote(freq, durationSec = 0.45, volume = 0.14) {
  // 防呆
  if (!bgmAudioCtx || !bgmMasterGain) return;
  // 建立振盪器
  const osc = bgmAudioCtx.createOscillator();
  // 建立包絡音量節點
  const gain = bgmAudioCtx.createGain();
  // 柔和三角波音色
  osc.type = 'triangle';
  // 設定頻率
  osc.frequency.setValueAtTime(freq, bgmAudioCtx.currentTime);
  // 音量漸入漸出避免爆音
  const now = bgmAudioCtx.currentTime;
  // 起始極小
  gain.gain.setValueAtTime(0.001, now);
  // 漸入
  gain.gain.linearRampToValueAtTime(volume, now + 0.04);
  // 漸出
  gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
  // 連接音訊圖
  osc.connect(gain);
  // 接到總音量
  gain.connect(bgmMasterGain);
  // 開始發聲
  osc.start(now);
  // 結束停止
  osc.stop(now + durationSec + 0.02);
}

// 切換輕快海島風格背景音樂開／關
function toggleBackgroundMusic() {
  // 若目前未播放則啟動
  if (!isMusicPlaying) {
    // 建立 AudioContext
    if (!bgmAudioCtx) {
      // 跨瀏覽器相容建立
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      // 初始化
      bgmAudioCtx = new AudioCtx();
      // 總音量節點
      bgmMasterGain = bgmAudioCtx.createGain();
      // 舒適預設音量
      bgmMasterGain.gain.value = 0.28;
      // 接到輸出裝置
      bgmMasterGain.connect(bgmAudioCtx.destination);
    }
    // 解除瀏覽器暫停狀態
    if (bgmAudioCtx.state === 'suspended') {
      // 恢復播放
      bgmAudioCtx.resume();
    }

    // 輕快明亮的 C 大調五聲音階旋律（單位：Hz）
    const melody = [
      523.25, 659.25, 587.33, 783.99,
      659.25, 523.25, 440.00, 587.33,
      523.25, 392.00, 440.00, 523.25,
      659.25, 783.99, 659.25, 523.25
    ];
    // 柔和低音伴奏
    const bass = [261.63, 220.00, 174.61, 196.00];

    // 標記播放中
    isMusicPlaying = true;
    // 每 420ms 播放一個音符循環
    bgmTimerId = setInterval(() => {
      // 主旋律音符
      const noteFreq = melody[bgmStep % melody.length];
      // 播放主旋律
      playSoftNote(noteFreq, 0.38, 0.16);
      // 每 4 拍補一個溫暖低音
      if (bgmStep % 4 === 0) {
        // 低音頻率
        const bassFreq = bass[Math.floor(bgmStep / 4) % bass.length];
        // 播放低音
        playSoftNote(bassFreq, 1.35, 0.12);
      }
      // 步數累加
      bgmStep++;
    }, 420);

    // 更新按鈕文字與顏色
    if (musicToggleBtnEl) {
      // 顯示開啟狀態
      musicToggleBtnEl.textContent = '🎵 關閉背景音樂';
      // 綠色
      musicToggleBtnEl.style.background = '#4ade80';
    }
  } else {
    // 關閉音樂排程
    isMusicPlaying = false;
    // 清除定時器
    if (bgmTimerId !== null) {
      // 停止循環
      clearInterval(bgmTimerId);
      // 清空
      bgmTimerId = null;
    }
    // 更新按鈕文字與顏色
    if (musicToggleBtnEl) {
      // 顯示關閉狀態
      musicToggleBtnEl.textContent = '🔇 開啟背景音樂';
      // 藍色
      musicToggleBtnEl.style.background = '#38bdf8';
    }
  }
}

// 判斷世界座標 (x, z) 是否落在任一座島嶼多邊形內部
function findContainingIsland(x, z, margin = 0.8) {
  // 逐座檢查 20 座島嶼
  for (const w of worldIslands) {
    // 島嶼資料
    const reg = w.region;
    // 轉為未縮放本地座標
    const lx = (x - reg.x) / reg.scale;
    // Z
    const lz = (z - reg.z) / reg.scale;
    // 內縮比例
    const innerScale = Math.max(0.65, 1 - margin / (6 * reg.scale));
    // 頂點
    const poly = reg.contour.map(([px, pz]) => [px * innerScale, pz * innerScale]);

    // Ray-Casting 點在多邊形內判斷
    let inside = false;
    // 走訪邊
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      // i
      const xi = poly[i][0];
      // zi
      const zi = poly[i][1];
      // j
      const xj = poly[j][0];
      // zj
      const zj = poly[j][1];

      // 交點判斷
      const intersect = ((zi > lz) !== (zj > lz)) &&
        (lx < ((xj - xi) * (lz - zi)) / (zj - zi + 1e-9) + xi);
      // 翻轉
      if (intersect) inside = !inside;
    }

    // 在島內回傳
    if (inside) return w;
  }
  // 不在任何島內
  return null;
}

// 判斷世界座標 (x, z) 是否落在任一座橋樑的可行走甲板上
function isPointOnAnyBridge(x, z) {
  // 逐座橋檢查
  for (const b of bridgeWalkZones) {
    // 線段向量 AB
    const abx = b.endX - b.startX;
    // Z
    const abz = b.endZ - b.startZ;
    // 點到起點向量 AP
    const apx = x - b.startX;
    // Z
    const apz = z - b.startZ;
    // 線段長度平方
    const abLenSq = abx * abx + abz * abz || 1;
    // 投影比例 t（略放寬讓橋頭銜接順暢）
    const t = Math.max(-0.08, Math.min(1.08, (apx * abx + apz * abz) / abLenSq));
    // 最近投影點
    const cx = b.startX + abx * t;
    // Z
    const cz = b.startZ + abz * t;
    // 距離橋中心線距離
    const dist = Math.hypot(x - cx, z - cz);
    // 在橋寬安全範圍內視為在橋上
    if (dist <= b.halfWidth) {
      // 在橋上
      return true;
    }
  }
  // 不在橋上
  return false;
}

// 判斷座標 (x, z) 是否在「島嶼內 或 橋樑上」
function isWalkableLandOrBridge(x, z, islandMargin = 0.8) {
  // 島嶼內或橋面上皆可走
  return findContainingIsland(x, z, islandMargin) !== null || isPointOnAnyBridge(x, z);
}

// 將任意點 (x, z) 限制／吸附到最近的安全島面或橋面上
function clampPointToSafeSurface(x, z, currentPos = null) {
  // 已在島上或橋上直接回傳
  if (isWalkableLandOrBridge(x, z, 0.8)) {
    // 回傳
    return new THREE.Vector3(x, 0, z);
  }

  // 有先前位置則往該島中心內縮找安全點
  if (currentPos) {
    // 目前島或最近島
    const curIsland = findContainingIsland(currentPos.x, currentPos.z, 0.2) || getNearestIsland(currentPos.x, currentPos.z);
    // 內縮
    if (curIsland) {
      // 島中心
      const cx = curIsland.region.x;
      // Z
      const cz = curIsland.region.z;
      // 朝中心向量
      const vx = cx - x;
      // Z
      const vz = cz - z;
      // 長度
      const len = Math.hypot(vx, vz) || 1;
      // 逐步向內測試
      for (let step = 1; step <= 40; step++) {
        // 測試座標
        const tx = x + (vx / len) * (step * 0.5);
        // Z
        const tz = z + (vz / len) * (step * 0.5);
        // 在安全面上回傳
        if (isWalkableLandOrBridge(tx, tz, 1.0)) {
          // 安全點
          return new THREE.Vector3(tx, 0, tz);
        }
      }
      // 回傳中心
      return new THREE.Vector3(cx, 0, cz);
    }
  }

  // 最近島嶼中心
  const nearest = getNearestIsland(x, z);
  // 回傳
  return new THREE.Vector3(nearest.region.x, 0, nearest.region.z);
}

// 取得距離 (x, z) 最近的島嶼
function getNearestIsland(x, z) {
  // 最佳島
  let best = worldIslands[0];
  // 最小距離
  let bestDist = Infinity;
  // 迴圈
  for (const w of worldIslands) {
    // 距離
    const d = Math.hypot(x - w.region.x, z - w.region.z);
    // 更新
    if (d < bestDist) {
      // 距離
      bestDist = d;
      // 島嶼
      best = w;
    }
  }
  // 回傳
  return best;
}

// 設定鏡頭拖曳、游標點擊移動主角、方向鍵移動鏡頭與點擊島嶼
function setupCameraAndPickControls() {
  // 滑鼠按下起點
  let downX = 0;
  // 滑鼠按下 Y
  let downY = 0;

  // 滑鼠按下
  renderer.domElement.addEventListener('pointerdown', e => {
    // 開始拖曳
    isDraggingCamera = true;
    // 記錄座標
    lastPointerX = e.clientX;
    // 記錄 Y
    lastPointerY = e.clientY;
    // 起點 X
    downX = e.clientX;
    // 起點 Y
    downY = e.clientY;
    // 擷取指標
    renderer.domElement.setPointerCapture(e.pointerId);
  });

  // 滑鼠移動
  renderer.domElement.addEventListener('pointermove', e => {
    // 未拖曳不處理
    if (!isDraggingCamera) return;
    // 位移量
    const dx = e.clientX - lastPointerX;
    // 垂直位移
    const dy = e.clientY - lastPointerY;
    // 更新座標
    lastPointerX = e.clientX;
    // 更新 Y
    lastPointerY = e.clientY;

    // 右鍵或 Shift 拖曳：平移鏡頭中心點 cameraTarget
    if (e.buttons === 2 || e.shiftKey) {
      // 右方向
      const right = new THREE.Vector3();
      // 前方向
      const forward = new THREE.Vector3();
      // 抽取基底
      camera.matrixWorld.extractBasis(right, new THREE.Vector3(), forward);
      // 水平化
      right.y = 0;
      // 單位化
      right.normalize();
      // 水平前向
      forward.set(-forward.x, 0, -forward.z).normalize();
      // 平移速度
      const panSpeed = viewSize * 0.0022;
      // 平移左右
      cameraTarget.addScaledVector(right, -dx * panSpeed);
      // 平移前後
      cameraTarget.addScaledVector(forward, dy * panSpeed);
    } else {
      // 左鍵拖曳：調整水平方位角與仰角
      cameraYaw -= dx * 0.006;
      // 限制仰角避免翻轉
      cameraPitch = Math.max(0.22, Math.min(1.32, cameraPitch + dy * 0.005));
    }

    // 更新攝影機
    updateCameraPosition();
  });

  // 滑鼠放開
  renderer.domElement.addEventListener('pointerup', e => {
    // 結束拖曳
    isDraggingCamera = false;
    // 釋放指標
    if (renderer.domElement.hasPointerCapture(e.pointerId)) {
      // 釋放
      renderer.domElement.releasePointerCapture(e.pointerId);
    }

    // 短距離移動視為游標點擊
    const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
    // 判斷點擊
    if (moveDist < 6) {
      // 轉換 NDC
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      // Y 反向
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      // 發射射線
      raycaster.setFromCamera(pointerNDC, camera);

      // 交集水平面取得點擊座標，讓主角可以走去點擊的島嶼或橋樑
      const hitPoint = new THREE.Vector3();
      // 計算交點
      if (raycaster.ray.intersectPlane(groundPlane, hitPoint) && activeQuestionIdx === null && playerState) {
        // 吸附到最近的島面或橋面
        const safePt = clampPointToSafeSurface(hitPoint.x, hitPoint.z, playerState.mesh.position);
        // 設定移動目標
        setPlayerClickTarget(safePt.x, safePt.z);
      }

      // 查詢是否點中 20 座島嶼以顯示詳情卡片
      const meshes = worldIslands.map(w => w.mesh);
      // 交集偵測
      const hits = raycaster.intersectObjects(meshes, false);
      // 點中島嶼則開啟詳情
      if (hits.length > 0) {
        // 島嶼資料
        const reg = hits[0].object.userData.region;
        // 開啟詳情
        if (reg && typeof openRegionDetail === 'function') {
          // 顯示卡片
          openRegionDetail(reg);
        }
      }
    }
  });

  // 停用右鍵選單
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

  // 鍵盤按下
  window.addEventListener('keydown', e => {
    // 記錄按鍵
    keysPressed[e.key.toLowerCase()] = true;
  });

  // 鍵盤放開
  window.addEventListener('keyup', e => {
    // 清除按鍵
    keysPressed[e.key.toLowerCase()] = false;
  });
}

// 每幀透過方向鍵移動鏡頭中心點
function updateKeyboardCamera(dt) {
  // 防呆
  if (!camera) return;
  // 移動速度
  const moveSpeed = viewSize * 0.75 * dt;
  // 前後
  let moveForward = 0;
  // 左右
  let moveRight = 0;

  // 方向鍵控制鏡頭
  if (keysPressed['arrowup']) moveForward += 1;
  // 下
  if (keysPressed['arrowdown']) moveForward -= 1;
  // 左
  if (keysPressed['arrowleft']) moveRight -= 1;
  // 右
  if (keysPressed['arrowright']) moveRight += 1;

  // 有輸入時移動 cameraTarget
  if (moveForward !== 0 || moveRight !== 0) {
    // 右向量
    const right = new THREE.Vector3();
    // 前向量
    const forward = new THREE.Vector3();
    // 抽取基底
    camera.matrixWorld.extractBasis(right, new THREE.Vector3(), forward);
    // 水平化
    right.y = 0;
    // 單位化
    right.normalize();
    // 水平前向
    forward.set(-forward.x, 0, -forward.z).normalize();
    // 更新左右
    cameraTarget.addScaledVector(right, moveRight * moveSpeed);
    // 更新前後
    cameraTarget.addScaledVector(forward, moveForward * moveSpeed);
    // 更新攝影機
    updateCameraPosition();
  }
}

// 依 viewSize、角度與 cameraTarget 更新透視攝影機位置
function updateCameraPosition() {
  // 防呆
  if (!camera) return;
  // 距離
  const dist = viewSize * 1.65;
  // 水平半徑
  const horizDist = dist * Math.cos(cameraPitch);
  // 垂直高度
  const vertDist = dist * Math.sin(cameraPitch);
  // X 偏移
  const offsetX = horizDist * Math.sin(cameraYaw);
  // Y 偏移
  const offsetY = vertDist;
  // Z 偏移
  const offsetZ = horizDist * Math.cos(cameraYaw);

  // 更新位置
  camera.position.set(
    cameraTarget.x + offsetX,
    cameraTarget.y + offsetY,
    cameraTarget.z + offsetZ
  );
  // 注視中心點
  camera.lookAt(cameraTarget);
}

// 切換日夜時間模式
function setTimeOfDay(mode) {
  // 更新模式
  timeMode = mode;
  // 防呆
  if (!scene || !hemiLight || !dirLight) return;

  // 依時段調整光影與天空色調
  if (mode === 'dawn') {
    // 清晨暖粉藍
    scene.background = new THREE.Color(0xfde2e4);
    // 霧氣
    scene.fog = new THREE.Fog(0xfde2e4, 220, 560);
    // 半球光
    hemiLight.color.setHex(0xfff1e6);
    // 地光
    hemiLight.groundColor.setHex(0xddb892);
    // 強度
    hemiLight.intensity = 0.74;
    // 晨光
    dirLight.color.setHex(0xffb703);
    // 強度
    dirLight.intensity = 0.9;
  } else if (mode === 'night') {
    // 夜晚深靛藍
    scene.background = new THREE.Color(0x132238);
    // 霧氣
    scene.fog = new THREE.Fog(0x132238, 200, 540);
    // 半球光
    hemiLight.color.setHex(0x5c7cfa);
    // 地光
    hemiLight.groundColor.setHex(0x2b2d42);
    // 強度
    hemiLight.intensity = 0.62;
    // 月光
    dirLight.color.setHex(0xa5d8ff);
    // 強度
    dirLight.intensity = 0.68;
  } else {
    // 白天柔和天藍
    scene.background = new THREE.Color(0xcbe8ff);
    // 霧氣
    scene.fog = new THREE.Fog(0xcbe8ff, 220, 560);
    // 半球光
    hemiLight.color.setHex(0xe0f2fe);
    // 地光
    hemiLight.groundColor.setHex(0xd6ccc2);
    // 強度
    hemiLight.intensity = 0.78;
    // 日光
    dirLight.color.setHex(0xfff8eb);
    // 強度
    dirLight.intensity = 0.95;
  }
}

// 使用 p5.js 繪製側面的黃黑斜條紋貼圖
function createHazardTexture() {
  // 建立 p5 離屏畫布
  const pg = createGraphics(256, 128);
  // 警示黃底
  pg.background(255, 200, 0);
  // 炭黑斜條紋
  pg.fill(34, 34, 34);
  // 無邊框
  pg.noStroke();
  // 繪製 45 度斜條紋
  for (let i = -256; i < 512; i += 32) {
    // 平行四邊形
    pg.quad(i, 0, i + 16, 0, i - 112, 128, i - 128, 128);
  }
  // 複製至原生 Canvas
  const rawCanvas = document.createElement('canvas');
  // 寬度
  rawCanvas.width = 256;
  // 高度
  rawCanvas.height = 128;
  // 繪製
  rawCanvas.getContext('2d').drawImage(pg.elt, 0, 0);
  // 釋放離屏畫布
  pg.remove();

  // 建立 Three.js 貼圖
  const tex = new THREE.CanvasTexture(rawCanvas);
  // 水平重複
  tex.wrapS = THREE.RepeatWrapping;
  // 垂直重複
  tex.wrapT = THREE.RepeatWrapping;
  // 重複次數
  tex.repeat.set(0.14, 0.75);
  // 標記更新
  tex.needsUpdate = true;
  // 回傳貼圖
  return tex;
}

// 建立高對比立體名稱牌（原生 Canvas 繪製銳利中文字＋雙面 Mesh 看板）
function createClearNamePlate(labelText, widthWorld = 8.4, heightWorld = 2.0) {
  // 建立原生 2D Canvas 繪製高對比字牌
  const canvas = document.createElement('canvas');
  // 高解析度寬度
  canvas.width = 640;
  // 高解析度高度
  canvas.height = 152;
  // 取得 2D 繪圖環境
  const ctx = canvas.getContext('2d');

  // 清除畫布
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 繪製圓角亮底牌
  ctx.fillStyle = '#fffbeb';
  // 邊框顏色
  ctx.strokeStyle = '#0f172a';
  // 邊框粗細
  ctx.lineWidth = 10;

  // 圓角矩形路徑
  const r = 24;
  // X
  const x = 12;
  // Y
  const y = 12;
  // 寬
  const w = canvas.width - 24;
  // 高
  const h = canvas.height - 24;
  // 開始路徑
  ctx.beginPath();
  // 左上
  ctx.moveTo(x + r, y);
  // 上邊
  ctx.lineTo(x + w - r, y);
  // 右上圓角
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  // 右邊
  ctx.lineTo(x + w, y + h - r);
  // 右下圓角
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  // 下邊
  ctx.lineTo(x + r, y + h);
  // 左下圓角
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  // 左邊
  ctx.lineTo(x, y + r);
  // 左上圓角
  ctx.quadraticCurveTo(x, y, x + r, y);
  // 閉合
  ctx.closePath();
  // 填滿底色
  ctx.fill();
  // 描繪外框
  ctx.stroke();

  // 繪製深色粗體中文名稱
  ctx.fillStyle = '#0f172a';
  // 粗體中文字型
  ctx.font = 'bold 46px "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  // 水平置中
  ctx.textAlign = 'center';
  // 垂直置中
  ctx.textBaseline = 'middle';
  // 輸出文字
  ctx.fillText(labelText, canvas.width / 2, canvas.height / 2 + 2);

  // 建立 Three.js 紋理
  const tex = new THREE.CanvasTexture(canvas);
  // 色彩空間
  if (THREE.SRGBColorSpace) {
    // 設為 sRGB 保持原色清晰
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  // 標記更新
  tex.needsUpdate = true;

  // 建立雙面看板網格
  const plateGeo = new THREE.PlaneGeometry(widthWorld, heightWorld);
  // 材質
  const plateMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide
  });
  // 名稱牌網格
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  // 加入全域名稱牌清單以便每幀朝向攝影機
  facilityNamePlates.push(plateMesh);
  // 回傳網格
  return plateMesh;
}

// 建立廣闊海面波浪與 20 座完全分開的島嶼
function createWaterAndTwentyIslands() {
  // 擴大海面網格包覆拉開後的 20 座島嶼
  const waterGeo = new THREE.PlaneGeometry(1200, 1200, 160, 160);
  // 旋轉水平
  waterGeo.rotateX(-Math.PI / 2);
  // 備份頂點
  waterBasePositions = new Float32Array(waterGeo.attributes.position.array);

  // 水面材質
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x56cfe1,
    roughness: 0.22,
    metalness: 0.14,
    flatShading: true
  });
  // 水面網格
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  // 高度
  waterMesh.position.y = -0.85;
  // 接收陰影
  waterMesh.receiveShadow = true;
  // 加入場景
  scene.add(waterMesh);

  // 黃黑斜條紋側面貼圖
  const hazardTex = createHazardTexture();
  // 側面材質
  const sideMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.55,
    flatShading: true
  });

  // 取得 20 座島嶼完整資料
  const records = buildIslandRecords();
  // 清空
  worldIslands = [];

  // 逐一建立 20 座立體浮島
  records.forEach(reg => {
    // 二維輪廓
    const shape = new THREE.Shape();
    // 起點
    shape.moveTo(reg.contour[0][0] * reg.scale, reg.contour[0][1] * reg.scale);
    // 連線
    for (let i = 1; i < reg.contour.length; i++) {
      // 連線
      shape.lineTo(reg.contour[i][0] * reg.scale, reg.contour[i][1] * reg.scale);
    }
    // 閉合
    shape.closePath();

    // 擠出設定
    const extrudeSettings = {
      depth: 1.4,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.25,
      bevelThickness: 0.15
    };
    // 擠出幾何體
    const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    // 旋轉使頂面朝上（頂面 y = 0.6）
    geo.rotateX(Math.PI / 2);
    // 主題頂面材質
    const topMat = new THREE.MeshStandardMaterial({
      color: reg.deckColor,
      roughness: 0.75,
      flatShading: true
    });

    // 島嶼網格
    const mesh = new THREE.Mesh(geo, [topMat, sideMat]);
    // 定位
    mesh.position.set(reg.x, 0.45, reg.z);
    // 陰影
    mesh.castShadow = true;
    // 接收陰影
    mesh.receiveShadow = true;
    // 綁定資料
    mesh.userData = { region: reg };
    // 加入場景
    scene.add(mesh);

    // 在島嶼上方放上清楚的島嶼名稱牌
    const islandPlate = createClearNamePlate(`${reg.name} (${reg.continentLabel})`, 7.6, 1.75);
    // 高度
    islandPlate.position.set(reg.x, 6.6, reg.z);
    // 加入場景
    scene.add(islandPlate);

    // 記錄島嶼
    worldIslands.push({
      region: reg,
      mesh: mesh,
      baseY: 0.45
    });
  });
}

// 每幀更新海面波浪、20 座浮島起伏與名稱牌朝向攝影機
function updateWaterWaves(time) {
  // 更新水面波浪
  if (waterMesh && waterBasePositions) {
    // 位置屬性
    const posAttr = waterMesh.geometry.attributes.position;
    // 頂點陣列
    const arr = posAttr.array;

    // 多層波浪
    for (let i = 0; i < arr.length; i += 3) {
      // X
      const x = waterBasePositions[i];
      // Z
      const z = waterBasePositions[i + 2];
      // 主浪
      const w1 = Math.sin(x * 0.08 + time * 1.6) * Math.cos(z * 0.08 + time * 1.2) * 0.28;
      // 次浪
      const w2 = Math.sin((x + z) * 0.05 - time * 1.9) * 0.16;
      // 更新 Y
      arr[i + 1] = w1 + w2;
    }

    // 標記更新
    posAttr.needsUpdate = true;
    // 重算頂點法線
    waterMesh.geometry.computeVertexNormals();
  }

  // 島嶼隨海浪輕微起伏
  worldIslands.forEach((w, idx) => {
    // 輕微起伏
    w.mesh.position.y = w.baseY + Math.sin(time * 1.3 + idx) * 0.025;
  });

  // 讓所有名稱牌面向攝影機
  if (camera) {
    // 走訪名稱牌
    facilityNamePlates.forEach(plate => {
      // 面向攝影機
      plate.lookAt(camera.position);
    });
  }
}

// 建立橫跨海面、串聯 20 座分開島嶼的黃色欄杆橋樑並記錄可行走區域
function createIslandBridges() {
  // 清空可行走橋面紀錄
  bridgeWalkZones = [];
  // 建立島嶼字典
  const islandMap = {};
  // 填入
  worldIslands.forEach(w => {
    islandMap[w.region.id] = w.region;
  });

  // 橋面材質
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65, flatShading: true });
  // 黃色欄杆材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xffc300, roughness: 0.38, flatShading: true });
  // 橋墩材質
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7, flatShading: true });

  // 逐一建立橋樑
  BRIDGE_LINKS.forEach(([idA, idB]) => {
    // 兩端島嶼
    const a = islandMap[idA];
    // 終點島
    const b = islandMap[idB];
    // 防呆
    if (!a || !b) return;

    // 中心點
    const pA = new THREE.Vector3(a.x, 0, a.z);
    // 終點
    const pB = new THREE.Vector3(b.x, 0, b.z);
    // 方向向量
    const dir = new THREE.Vector3().subVectors(pB, pA).normalize();

    // 橋頭與橋尾略延伸進島邊緣，確保穩固接上兩座島
    const rA = 4.5 * a.scale;
    // 縮距 B
    const rB = 4.5 * b.scale;
    // 起點
    const startPt = pA.clone().addScaledVector(dir, rA);
    // 終點
    const endPt = pB.clone().addScaledVector(dir, -rB);
    // 橋長
    const length = Math.max(4.0, startPt.distanceTo(endPt));
    // 中心
    const center = new THREE.Vector3().addVectors(startPt, endPt).multiplyScalar(0.5);
    // 旋轉角度
    const angle = Math.atan2(endPt.x - startPt.x, endPt.z - startPt.z);

    // 橋寬
    const bridgeWidth = 4.8;
    // 記錄此橋的可行走範圍
    bridgeWalkZones.push({
      startX: startPt.x,
      startZ: startPt.z,
      endX: endPt.x,
      endZ: endPt.z,
      halfWidth: bridgeWidth * 0.48
    });

    // 橋樑群組
    const bridgeGroup = new THREE.Group();

    // 橋面方塊
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeWidth, 0.4, length + 3.0), deckMat);
    // 高度對齊島面 y = 0.6
    deck.position.y = 0.44;
    // 陰影
    deck.castShadow = true;
    // 接收陰影
    deck.receiveShadow = true;
    // 加入群組
    bridgeGroup.add(deck);

    // 兩側黃色欄杆
    const sideOffset = bridgeWidth / 2 - 0.18;
    // 左右側
    [-sideOffset, sideOffset].forEach(sx => {
      // 上扶手
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, length + 2.0), railMat);
      // 位置
      topRail.position.set(sx, 1.82, 0);
      // 陰影
      topRail.castShadow = true;
      // 加入群組
      bridgeGroup.add(topRail);

      // 中橫桿
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, length + 2.0), railMat);
      // 位置
      midRail.position.set(sx, 1.28, 0);
      // 陰影
      midRail.castShadow = true;
      // 加入群組
      bridgeGroup.add(midRail);

      // 欄杆柱數量
      const posts = Math.max(4, Math.floor(length / 3.4));
      // 迴圈建立欄杆柱
      for (let i = 0; i <= posts; i++) {
        // 位置
        const pz = -length / 2 + (length / posts) * i;
        // 柱子
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.25, 0.2), railMat);
        // 位置
        post.position.set(sx, 1.22, pz);
        // 陰影
        post.castShadow = true;
        // 加入群組
        bridgeGroup.add(post);
      }
    });

    // 橋墩入水
    [-length * 0.28, 0, length * 0.28].forEach(pz => {
      // 橋墩
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.0, 8), pierMat);
      // 位置
      pier.position.set(0, -0.45, pz);
      // 陰影
      pier.castShadow = true;
      // 加入群組
      bridgeGroup.add(pier);
    });

    // 定位與旋轉
    bridgeGroup.position.set(center.x, 0, center.z);
    // 旋轉
    bridgeGroup.rotation.y = angle;
    // 加入場景
    scene.add(bridgeGroup);
  });
}

// 建立各島嶼內部安全路網
function buildIslandNavigationGraph() {
  // 重設
  navNodes = {};
  // 鄰接表
  navEdges = {};

  // 新增節點
  function addNode(id, x, z) {
    // 確保在島內
    const safe = clampPointToSafeSurface(x, z);
    // 記錄
    navNodes[id] = safe;
    // 鄰接
    navEdges[id] = [];
  }

  // 雙向連線
  function connect(a, b) {
    // 防呆
    if (navNodes[a] && navNodes[b]) {
      // A->B
      navEdges[a].push(b);
      // B->A
      navEdges[b].push(a);
    }
  }

  // 為 20 座島嶼建立內部路點
  worldIslands.forEach(w => {
    // 島資料
    const reg = w.region;
    // 中心
    const cId = `${reg.id}_c`;
    // 北
    const nId = `${reg.id}_n`;
    // 南
    const sId = `${reg.id}_s`;
    // 西
    const wId = `${reg.id}_w`;
    // 東
    const eId = `${reg.id}_e`;
    // 半徑
    const r = 3.5 * reg.scale;

    // 新增路點
    addNode(cId, reg.x, reg.z);
    // 北
    addNode(nId, reg.x, reg.z - r * 0.65);
    // 南
    addNode(sId, reg.x, reg.z + r * 0.65);
    // 西
    addNode(wId, reg.x - r * 0.65, reg.z);
    // 東
    addNode(eId, reg.x + r * 0.65, reg.z);

    // 島內互連
    connect(cId, nId);
    // 南
    connect(cId, sId);
    // 西
    connect(cId, wId);
    // 東
    connect(cId, eId);
    // 環線
    connect(nId, eId);
    // 環線
    connect(eId, sId);
    // 環線
    connect(sId, wId);
    // 環線
    connect(wId, nId);
  });
}

// 尋找同島內最短路徑（BFS）
function findPath(startNodeId, goalNodeId) {
  // 相同直接回傳
  if (startNodeId === goalNodeId) return [startNodeId];
  // 佇列
  const queue = [startNodeId];
  // 前驅
  const cameFrom = { [startNodeId]: null };

  // 搜尋
  while (queue.length > 0) {
    // 取出
    const current = queue.shift();
    // 抵達終點
    if (current === goalNodeId) {
      // 路徑
      const path = [];
      // 游標
      let curr = goalNodeId;
      // 回溯
      while (curr) {
        // 加入前方
        path.unshift(curr);
        // 上一步
        curr = cameFrom[curr];
      }
      // 回傳
      return path;
    }

    // 鄰居
    const neighbors = navEdges[current] || [];
    // 走訪
    for (const next of neighbors) {
      // 未拜訪
      if (!(next in cameFrom)) {
        // 記錄
        cameFrom[next] = current;
        // 推入佇列
        queue.push(next);
      }
    }
  }

  // 保底
  return [startNodeId];
}

// 建立低多邊形樹（圓柱樹幹 + 三顆大小不同的綠色或紫色多面體球）
function createLowPolyTree(x, z, isPurple = false, scale = 1) {
  // 群組
  const group = new THREE.Group();
  // 圓柱樹幹
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.4 * scale, 2.0 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6d4c41, flatShading: true })
  );
  // 位置（貼齊島面 y = 0.6）
  trunk.position.y = 0.6 + (2.0 * scale) / 2;
  // 陰影
  trunk.castShadow = true;
  // 接收陰影
  trunk.receiveShadow = true;
  // 加入群組
  group.add(trunk);

  // 綠樹或紫樹色票
  const c1 = isPurple ? 0x9b59b6 : 0x2ec4b6;
  // 次色
  const c2 = isPurple ? 0x8e44ad : 0x52b788;
  // 三色
  const c3 = isPurple ? 0xaf7ac5 : 0x74c69d;

  // 三顆大小不同的多面體球
  const crowns = [
    { r: 1.45 * scale, x: -0.35 * scale, y: 0.6 + 2.4 * scale, z: 0.2 * scale,   color: c1 },
    { r: 1.08 * scale, x: 0.58 * scale,  y: 0.6 + 2.2 * scale, z: -0.32 * scale, color: c2 },
    { r: 0.92 * scale, x: 0.0,           y: 0.6 + 3.2 * scale, z: 0.08 * scale,  color: c3 }
  ];

  // 建立三顆球
  crowns.forEach(c => {
    // 正二十面體
    const sphere = new THREE.Mesh(
      new THREE.IcosahedronGeometry(c.r, 0),
      new THREE.MeshStandardMaterial({ color: c.color, flatShading: true, roughness: 0.72 })
    );
    // 位置
    sphere.position.set(c.x, c.y, c.z);
    // 旋轉
    sphere.rotation.set(Math.random(), Math.random(), Math.random());
    // 陰影
    sphere.castShadow = true;
    // 接收陰影
    sphere.receiveShadow = true;
    // 加入群組
    group.add(sphere);
  });

  // 定位與加入場景
  group.position.set(x, 0, z);
  // 加入場景
  scene.add(group);
}

// 建立大草原草叢群
function createSavannahGrassTuft(x, z, colorHex = 0xe9c46a) {
  // 草叢群組
  const group = new THREE.Group();
  // 草色材質
  const grassMat = new THREE.MeshStandardMaterial({ color: colorHex, flatShading: true, roughness: 0.85 });

  // 多根細長方塊拼出草原草叢
  for (let i = 0; i < 6; i++) {
    // 草葉方塊
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.8 + (i % 2) * 0.28, 0.18), grassMat);
    // 角度
    const ang = (i / 6) * Math.PI * 2;
    // 位置
    blade.position.set(Math.cos(ang) * 0.32, 1.0, Math.sin(ang) * 0.32);
    // 外張
    blade.rotation.z = -Math.cos(ang) * 0.25;
    // X 軸外張
    blade.rotation.x = Math.sin(ang) * 0.25;
    // 陰影
    blade.castShadow = true;
    // 加入群組
    group.add(blade);
  }

  // 定位與加入場景
  group.position.set(x, 0, z);
  // 加入場景
  scene.add(group);
}

// 建立各洲專屬低多邊形地標
function createContinentLandmark(theme, x, z) {
  // 地標群組
  const group = new THREE.Group();

  // 依大洲特色建立地標
  if (theme === 'africa') {
    // 非洲大草原金合歡樹幹
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.38, 2.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x7f4f24, flatShading: true })
    );
    // 位置
    trunk.position.y = 2.0;
    // 陰影
    trunk.castShadow = true;
    // 加入群組
    group.add(trunk);

    // 扁平傘狀樹冠
    const canopy = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.3, 0),
      new THREE.MeshStandardMaterial({ color: 0x6a994e, flatShading: true, roughness: 0.75 })
    );
    // 壓扁成草原樹冠
    canopy.scale.set(1.3, 0.42, 1.2);
    // 位置
    canopy.position.y = 3.6;
    // 陰影
    canopy.castShadow = true;
    // 加入群組
    group.add(canopy);
  } else if (theme === 'asia') {
    // 亞洲塔身
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.2, 3.0, 8),
      new THREE.MeshStandardMaterial({ color: 0xd62828, flatShading: true })
    );
    // 位置
    tower.position.y = 2.1;
    // 陰影
    tower.castShadow = true;
    // 加入群組
    group.add(tower);

    // 雙層方塊屋簷
    [3.1, 3.95].forEach((ry, idx) => {
      // 屋簷寬度
      const w = idx === 0 ? 2.6 : 1.9;
      // 屋簷方塊
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.26, w),
        new THREE.MeshStandardMaterial({ color: 0x003049, flatShading: true })
      );
      // 位置
      roof.position.y = ry;
      // 陰影
      roof.castShadow = true;
      // 加入群組
      group.add(roof);
    });

    // 頂部寶珠球體
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.36, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfcbf49, flatShading: true })
    );
    // 位置
    finial.position.y = 4.4;
    // 陰影
    finial.castShadow = true;
    // 加入群組
    group.add(finial);
  } else if (theme === 'europe') {
    // 歐洲建築基座
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 1.8, 1.8),
      new THREE.MeshStandardMaterial({ color: 0xf3e8ff, flatShading: true })
    );
    // 位置
    base.position.y = 1.5;
    // 陰影
    base.castShadow = true;
    // 加入群組
    group.add(base);

    // 鐘塔圓柱
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.68, 2.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xe9d8fd, flatShading: true })
    );
    // 位置
    spire.position.y = 3.4;
    // 陰影
    spire.castShadow = true;
    // 加入群組
    group.add(spire);

    // 圓頂球體
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x5e60ce, flatShading: true })
    );
    // 位置
    dome.position.y = 4.65;
    // 陰影
    dome.castShadow = true;
    // 加入群組
    group.add(dome);
  } else if (theme === 'americas') {
    // 美洲山丘球體
    const hill = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.9, 0),
      new THREE.MeshStandardMaterial({ color: 0x457b9d, flatShading: true })
    );
    // 位置
    hill.position.y = 1.8;
    // 陰影
    hill.castShadow = true;
    // 加入群組
    group.add(hill);

    // 雪冠球體
    const snow = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf1faee, flatShading: true })
    );
    // 位置
    snow.position.set(0.15, 3.1, 0.15);
    // 陰影
    snow.castShadow = true;
    // 加入群組
    group.add(snow);
  } else {
    // 大洋洲燈塔圓柱
    const lighthouse = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 0.65, 3.0, 10),
      new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true })
    );
    // 位置
    lighthouse.position.y = 2.1;
    // 陰影
    lighthouse.castShadow = true;
    // 加入群組
    group.add(lighthouse);

    // 燈塔球燈
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xff595e, emissive: 0xff595e, emissiveIntensity: 0.45, flatShading: true })
    );
    // 位置
    beacon.position.y = 3.85;
    // 陰影
    beacon.castShadow = true;
    // 加入群組
    group.add(beacon);
  }

  // 定位與加入場景
  group.position.set(x, 0, z);
  // 加入場景
  scene.add(group);
}

// 在 20 座島嶼擺放樹木、草原草叢與特色地標
function populateIslandFeatures() {
  // 逐島擺放景觀
  worldIslands.forEach((w, idx) => {
    // 島資料
    const reg = w.region;
    // 特色地標放島西北角
    createContinentLandmark(reg.theme, reg.x - 3.6 * reg.scale, reg.z - 2.2 * reg.scale);
    // 綠樹或紫樹
    createLowPolyTree(reg.x + 3.8 * reg.scale, reg.z - 2.5 * reg.scale, idx % 2 === 1, 1.15);
    // 第二棵樹
    createLowPolyTree(reg.x - 3.4 * reg.scale, reg.z + 2.8 * reg.scale, idx % 3 === 0, 1.1);

    // 非洲島嶼額外擺放大草原草叢
    if (reg.theme === 'africa') {
      // 草叢 1
      createSavannahGrassTuft(reg.x - 1.5, reg.z + 3.2, 0xe9c46a);
      // 草叢 2
      createSavannahGrassTuft(reg.x + 2.4, reg.z - 2.0, 0xf4a261);
      // 草叢 3
      createSavannahGrassTuft(reg.x + 0.8, reg.z + 4.5, 0xe9c46a);
    }
  });
}

// 建立與每題主題相關且造型更有特色的建築／設施（方塊、圓柱與球體拼出）＋清楚名稱牌與支架
function createDistinctFacility(facilityType, facilityName, x, z) {
  // 設施群組
  const group = new THREE.Group();
  // 材質
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b4c, flatShading: true });
  // 翠綠材質
  const ecoMat = new THREE.MeshStandardMaterial({ color: 0x10b981, flatShading: true });
  // 金屬材質
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true });
  // 太陽能藍材質
  const solarMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, flatShading: true });
  // 警示暖金材質
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, flatShading: true });

  // 石砌底座圓柱（貼齊島面 y = 0.6）
  const basePad = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.25, 12), steelMat);
  // 位置
  basePad.position.y = 0.72;
  // 陰影
  basePad.castShadow = true;
  // 接收陰影
  basePad.receiveShadow = true;
  // 加入群組
  group.add(basePad);

  // 依題目主題建立辨識度高的特色設施
  if (facilityType === 'rainforest_station') {
    // 雨林穹頂觀測站
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 2.2, 8), woodMat);
    pillar.position.y = 1.9;
    pillar.castShadow = true;
    group.add(pillar);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 2.2), ecoMat);
    deck.position.y = 3.1;
    deck.castShadow = true;
    group.add(deck);

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.92, 14, 12), solarMat);
    dome.position.y = 4.0;
    dome.castShadow = true;
    group.add(dome);
  } else if (facilityType === 'green_corridor_hub' || facilityType === 'green_rail_station') {
    // 綠廊／鐵道車站
    [-1.05, 1.05].forEach(px => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 2.3, 8), steelMat);
      col.position.set(px, 1.95, 0);
      col.castShadow = true;
      group.add(col);
    });

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 1.9), ecoMat);
    roof.position.y = 3.22;
    roof.castShadow = true;
    group.add(roof);

    [-0.95, 0.95].forEach(bx => {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), goldMat);
      orb.position.set(bx, 3.62, 0);
      orb.castShadow = true;
      group.add(orb);
    });
  } else if (facilityType === 'solar_microgrid') {
    // 太陽能微電網陣
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.8, 8), steelMat);
    mast.position.y = 1.7;
    mast.castShadow = true;
    group.add(mast);

    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 1.8), solarMat);
    panel.position.y = 2.75;
    panel.rotation.x = -0.42;
    panel.castShadow = true;
    group.add(panel);

    const tank = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), goldMat);
    tank.position.set(1.25, 1.25, 0.75);
    tank.castShadow = true;
    group.add(tank);
  } else if (facilityType === 'savannah_watchtower' || facilityType === 'resilience_tower') {
    // 草原瞭望塔／防災預警塔
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.65, 3.4, 8), woodMat);
    tower.position.y = 2.5;
    tower.castShadow = true;
    group.add(tower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 1.9), goldMat);
    cabin.position.y = 4.45;
    cabin.castShadow = true;
    group.add(cabin);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), new THREE.MeshStandardMaterial({ color: 0xef4444, flatShading: true }));
    beacon.position.y = 5.32;
    beacon.castShadow = true;
    group.add(beacon);
  } else {
    // 藝文館／港灣監測站／航運碼頭／珊瑚浮標站
    const building = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 1.8), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, flatShading: true }));
    building.position.y = 1.6;
    building.castShadow = true;
    group.add(building);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.8, 10), solarMat);
    pole.position.set(0.85, 2.2, 0.65);
    pole.castShadow = true;
    group.add(pole);

    const topSphere = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldMat);
    topSphere.position.set(0.85, 3.82, 0.65);
    topSphere.castShadow = true;
    group.add(topSphere);
  }

  // 名稱牌支架柱
  const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.4, 8), steelMat);
  signPole.position.set(0, 5.1, 0);
  signPole.castShadow = true;
  group.add(signPole);

  // 在設施上方立起清楚顯示的中文名稱牌
  const namePlate = createClearNamePlate(facilityName, 8.2, 1.95);
  namePlate.position.set(0, 6.95, 0);
  group.add(namePlate);

  // 定位與加入場景
  group.position.set(x, 0, z);
  scene.add(group);
}

// 在 20 座島嶼每座放上 2 個問題點（共 40 個），並在旁邊加上特色設施與清楚名稱牌
function createTwentyIslandQuestionPoints() {
  // 清空陣列
  questionPoints = [];
  // 問題球材質
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xffbe0b,
    emissive: 0xff9f1c,
    emissiveIntensity: 0.75,
    flatShading: true
  });
  // 踏墊材質
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xff595e,
    flatShading: true
  });

  // 逐座島嶼建立 2 個問題點與旁邊設施
  worldIslands.forEach(w => {
    const reg = w.region;
    const offsets = [
      [-3.8, -2.8],
      [3.8, 3.0]
    ];

    offsets.forEach(([ox, oz], qIdx) => {
      const qData = reg.questions[qIdx % reg.questions.length];
      const wx = reg.x + ox;
      const wz = reg.z + oz;

      const qGroup = new THREE.Group();
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 0.16, 12), padMat);
      pad.position.y = 0.68;
      pad.castShadow = true;
      pad.receiveShadow = true;
      qGroup.add(pad);

      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), markerMat);
      orb.position.y = 1.65;
      orb.castShadow = true;
      qGroup.add(orb);

      qGroup.position.set(wx, 0, wz);
      scene.add(qGroup);

      createDistinctFacility(qData.facilityType, qData.facilityName, wx + 2.5, wz - 0.9);

      questionPoints.push({
        islandId: reg.id,
        islandName: `${reg.name}（${reg.continentLabel}）`,
        x: wx,
        z: wz,
        orb: orb,
        questionData: qData,
        cooldown: 0
      });
    });
  });
}

// 每幀更新問題點浮動動畫與冷卻計時
function updateQuestionPoints(dt, time) {
  questionPoints.forEach((qp, idx) => {
    if (qp.cooldown > 0) {
      qp.cooldown = Math.max(0, qp.cooldown - dt);
    }
    if (qp.orb) {
      qp.orb.position.y = 1.65 + Math.sin(time * 3 + idx) * 0.18;
      qp.orb.rotation.y += dt * 1.8;
    }
  });
}

// 建立跨洲協作連線
function createCollaborationLines() {
  const mat = new THREE.LineBasicMaterial({
    color: 0xff7043,
    transparent: true,
    opacity: 0.72
  });
  const map = {};
  worldIslands.forEach(w => {
    map[w.region.id] = w.region;
  });

  COLLAB_PAIRS.forEach(([aId, bId]) => {
    const a = map[aId];
    const b = map[bId];
    if (!a || !b) return;
    const p1 = new THREE.Vector3(a.x, 1.5, a.z);
    const p2 = new THREE.Vector3(b.x, 1.5, b.z);
    const mid = new THREE.Vector3((a.x + b.x) * 0.5, 16, (a.z + b.z) * 0.5);
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
    const line = new THREE.Line(geo, mat);
    scene.add(line);
    collabLines.push(line);
  });
}

// 切換協作線顯示
function toggleCollaborationLines(visible) {
  showCollabLines = Boolean(visible);
  collabLines.forEach(l => {
    l.visible = showCollabLines;
  });
}

// 建立膠囊網格（相容 Three.js r128）
function createCapsuleMesh(radius, cylinderLength, material) {
  const group = new THREE.Group();
  const cyl = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, cylinderLength, 10),
    material
  );
  cyl.castShadow = true;
  cyl.receiveShadow = true;
  group.add(cyl);

  const capGeo = new THREE.SphereGeometry(radius, 10, 8);
  const topCap = new THREE.Mesh(capGeo, material);
  topCap.position.y = cylinderLength / 2;
  topCap.castShadow = true;
  group.add(topCap);

  const bottomCap = new THREE.Mesh(capGeo, material);
  bottomCap.position.y = -cylinderLength / 2;
  bottomCap.castShadow = true;
  group.add(bottomCap);

  return group;
}

// 建立低多邊形小寵物
function createPetMesh(petColor = 0xf59e0b) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: petColor, flatShading: true });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mat);
  head.position.set(0, 0.32, 0.25);
  head.castShadow = true;
  group.add(head);

  const body = createCapsuleMesh(0.13, 0.3, mat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 0.25, 0);
  body.castShadow = true;
  group.add(body);

  [
    [-0.1, 0.12, 0.12],
    [0.1,  0.12, 0.12],
    [-0.1, 0.12, -0.12],
    [0.1,  0.12, -0.12]
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 6), mat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  return group;
}

// 建立自訂角色 RIG（球當頭、膠囊當身體與手腳、頭身比例 1:1.5）
function createCharacterRig(options = {}) {
  const {
    shirtColor = 0x3b82f6,
    hairColor  = 0x2b2d42,
    hasHat     = false,
    hasPet     = false,
    petColor   = 0xf59e0b
  } = options;

  const charGroup = new THREE.Group();
  const headRadius = 0.26;
  const bodyTotalHeight = headRadius * 2 * 1.5;
  const bodyRadius = 0.19;
  const bodyCylLen = Math.max(bodyTotalHeight - bodyRadius * 2, 0.12);

  const skinMat  = new THREE.MeshStandardMaterial({ color: 0xffcdb2, flatShading: true });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, flatShading: true });
  const hairMat  = new THREE.MeshStandardMaterial({ color: hairColor, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x334155, flatShading: true });

  const legRadius = 0.075;
  const legCylLen = 0.4;
  const hipY = 1.18;

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.12, hipY, 0);
  const leftLegMesh = createCapsuleMesh(legRadius, legCylLen, pantsMat);
  leftLegMesh.position.y = -(legCylLen / 2 + legRadius);
  leftLegPivot.add(leftLegMesh);
  charGroup.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.12, hipY, 0);
  const rightLegMesh = createCapsuleMesh(legRadius, legCylLen, pantsMat);
  rightLegMesh.position.y = -(legCylLen / 2 + legRadius);
  rightLegPivot.add(rightLegMesh);
  charGroup.add(rightLegPivot);

  const bodyMesh = createCapsuleMesh(bodyRadius, bodyCylLen, shirtMat);
  const bodyCenterY = hipY + bodyTotalHeight * 0.45;
  bodyMesh.position.set(0, bodyCenterY, 0);
  charGroup.add(bodyMesh);

  const shoulderY = bodyCenterY + bodyTotalHeight * 0.32;
  const armRadius = 0.065;
  const armCylLen = 0.34;

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-(bodyRadius + armRadius + 0.02), shoulderY, 0);
  const leftArmMesh = createCapsuleMesh(armRadius, armCylLen, shirtMat);
  leftArmMesh.position.y = -(armCylLen / 2 + armRadius);
  leftArmPivot.add(leftArmMesh);
  charGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(bodyRadius + armRadius + 0.02, shoulderY, 0);
  const rightArmMesh = createCapsuleMesh(armRadius, armCylLen, shirtMat);
  rightArmMesh.position.y = -(armCylLen / 2 + armRadius);
  rightArmPivot.add(rightArmMesh);
  charGroup.add(rightArmPivot);

  const headGroup = new THREE.Group();
  const headCenterY = bodyCenterY + bodyTotalHeight * 0.5 + headRadius + 0.05;
  headGroup.position.set(0, headCenterY, 0);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 14, 12), skinMat);
  headSphere.castShadow = true;
  headSphere.receiveShadow = true;
  headGroup.add(headSphere);

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.04, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.rotation.x = -0.25;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  const hatGroup = new THREE.Group();
  const hatBrim = new THREE.Mesh(
    new THREE.CylinderGeometry(headRadius * 1.35, headRadius * 1.35, 0.05, 14),
    hairMat
  );
  hatBrim.position.y = headRadius * 0.85;
  hatBrim.castShadow = true;
  hatGroup.add(hatBrim);

  const hatCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(headRadius * 0.78, headRadius * 0.85, 0.22, 14),
    hairMat
  );
  hatCrown.position.y = headRadius * 0.85 + 0.12;
  hatCrown.castShadow = true;
  hatGroup.add(hatCrown);

  hatGroup.visible = Boolean(hasHat);
  headGroup.add(hatGroup);
  charGroup.add(headGroup);

  let petMesh = null;
  if (hasPet) {
    petMesh = createPetMesh(petColor);
    petMesh.position.set(0.7, 0.6, -0.6);
    scene.add(petMesh);
  }

  charGroup.userData = {
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    hatGroup,
    hasHat: Boolean(hasHat),
    petMesh,
    phase: Math.random() * Math.PI * 2
  };

  return charGroup;
}

// 動態設定角色是否戴帽子
function setCharacterHat(travelerIndex, hasHat) {
  const t = travelers[travelerIndex];
  if (!t) return;
  const rig = t.mesh.userData.riderRig || t.mesh;
  rig.userData.hasHat = Boolean(hasHat);
  if (rig.userData.hatGroup) {
    rig.userData.hatGroup.visible = Boolean(hasHat);
  }
}

// 建立一眼就能認出的主角
function createControllablePlayer() {
  const rig = createCharacterRig({
    shirtColor: 0xffd166,
    hairColor: 0x0077b6,
    hasHat: true,
    hasPet: true,
    petColor: 0xff595e
  });

  const haloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.82, 24),
    new THREE.MeshBasicMaterial({ color: 0xffbe0b, side: THREE.DoubleSide })
  );
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.y = 0.63;
  rig.add(haloRing);

  const crownMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffbe0b,
      emissive: 0xff9f1c,
      emissiveIntensity: 0.75,
      flatShading: true
    })
  );
  crownMarker.position.y = 2.95;
  rig.add(crownMarker);

  // 初始放在美洲-亞馬遜島中心
  rig.position.set(-116, 0, 2);
  scene.add(rig);

  const clickBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.72, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  clickBeacon.rotation.x = -Math.PI / 2;
  clickBeacon.position.y = 0.64;
  clickBeacon.visible = false;
  scene.add(clickBeacon);

  playerState = {
    mesh: rig,
    crownMarker: crownMarker,
    clickTarget: null,
    clickBeacon: clickBeacon,
    speed: 14.5,
    phase: 0
  };
}

// 設定游標點擊處為主角移動目標
function setPlayerClickTarget(x, z) {
  if (!playerState) return;
  playerState.clickTarget = new THREE.Vector3(x, 0, z);
  if (playerState.clickBeacon) {
    playerState.clickBeacon.position.set(x, 0.64, z);
    playerState.clickBeacon.visible = true;
  }
}

// 每幀更新主角移動（可走橋去別島、不落海）
function updatePlayerControl(dt, time = 0) {
  if (!playerState || !playerState.mesh) return;
  if (playerState.crownMarker) {
    playerState.crownMarker.rotation.y += dt * 2.5;
    playerState.crownMarker.position.y = 2.95 + Math.sin(time * 4) * 0.1;
  }

  if (activeQuestionIdx !== null) return;

  let moveX = 0;
  let moveZ = 0;
  if (keysPressed['w']) moveZ -= 1;
  if (keysPressed['s']) moveZ += 1;
  if (keysPressed['a']) moveX -= 1;
  if (keysPressed['d']) moveX += 1;

  if (moveX !== 0 || moveZ !== 0) {
    playerState.clickTarget = null;
    if (playerState.clickBeacon) playerState.clickBeacon.visible = false;
  } else if (playerState.clickTarget) {
    const dx = playerState.clickTarget.x - playerState.mesh.position.x;
    const dz = playerState.clickTarget.z - playerState.mesh.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.35) {
      playerState.clickTarget = null;
      if (playerState.clickBeacon) playerState.clickBeacon.visible = false;
    } else {
      moveX = dx / dist;
      moveZ = dz / dist;
    }
  }

  const isMoving = moveX !== 0 || moveZ !== 0;
  const { leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, petMesh } = playerState.mesh.userData;

  if (isMoving) {
    const dir = new THREE.Vector3(moveX, 0, moveZ).normalize();
    const nextX = playerState.mesh.position.x + dir.x * playerState.speed * dt;
    const nextZ = playerState.mesh.position.z + dir.z * playerState.speed * dt;

    if (isWalkableLandOrBridge(nextX, nextZ, 0.7)) {
      playerState.mesh.position.x = nextX;
      playerState.mesh.position.z = nextZ;
    } else {
      playerState.clickTarget = null;
      if (playerState.clickBeacon) playerState.clickBeacon.visible = false;
    }

    const lookTarget = playerState.mesh.position.clone().add(dir);
    playerState.mesh.lookAt(lookTarget);

    playerState.phase += dt * playerState.speed * 1.15;
    const swing = Math.sin(playerState.phase) * 0.62;
    if (leftArmPivot) leftArmPivot.rotation.x = swing;
    if (rightArmPivot) rightArmPivot.rotation.x = -swing;
    if (leftLegPivot) leftLegPivot.rotation.x = -swing;
    if (rightLegPivot) rightLegPivot.rotation.x = swing;
  } else {
    if (leftArmPivot) leftArmPivot.rotation.x = 0;
    if (rightArmPivot) rightArmPivot.rotation.x = 0;
    if (leftLegPivot) leftLegPivot.rotation.x = 0;
    if (rightLegPivot) rightLegPivot.rotation.x = 0;
  }

  if (petMesh) {
    const offset = new THREE.Vector3(0.75, 0.6, -0.8);
    offset.applyQuaternion(playerState.mesh.quaternion);
    const desired = playerState.mesh.position.clone().add(offset);
    const safePet = clampPointToSafeSurface(desired.x, desired.z, petMesh.position);
    petMesh.position.lerp(safePet, Math.min(dt * 6, 1));
    petMesh.position.y = 0.6 + (isMoving ? Math.abs(Math.sin(playerState.phase * 1.4)) * 0.07 : 0);
    petMesh.lookAt(playerState.mesh.position.x + moveX, petMesh.position.y, playerState.mesh.position.z + moveZ);
  }

  for (let i = 0; i < questionPoints.length; i++) {
    const qp = questionPoints[i];
    if (qp.cooldown > 0) continue;
    const d = Math.hypot(playerState.mesh.position.x - qp.x, playerState.mesh.position.z - qp.z);
    if (d < 1.35) {
      qp.cooldown = 6.0;
      playerState.clickTarget = null;
      if (playerState.clickBeacon) playerState.clickBeacon.visible = false;
      openQuestionModal(i);
      break;
    }
  }
}

// 建立巡島彩蛋小人偶與肥皂箱
function createPumaMascot() {
  const mascotGroup = new THREE.Group();
  const rig = createCharacterRig({
    shirtColor: 0xff7043,
    hairColor: 0x4e342e,
    hasHat: false,
    hasPet: false
  });
  mascotGroup.add(rig);

  const soapbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.0, 0.4, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xffca28, flatShading: true })
  );
  soapbox.position.set(0, 0.8, -0.85);
  soapbox.castShadow = true;
  soapbox.receiveShadow = true;
  mascotGroup.add(soapbox);

  mascotGroup.position.copy(navNodes['eu_3_c']);
  scene.add(mascotGroup);

  pumaMascot = {
    group: mascotGroup,
    rig: rig,
    islandId: 'eu_3',
    path: ['eu_3_c', 'eu_3_n'],
    pathIdx: 1,
    pauseTimer: 1.2,
    phase: 0
  };
}

// 每幀更新巡島彩蛋小人偶
function updatePumaMascot(dt) {
  if (!pumaMascot) return;
  pumaMascot.phase += dt * 5;
  const { leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot } = pumaMascot.rig.userData;

  if (pumaMascot.path.length === 0) {
    pumaMascot.pauseTimer -= dt;
    const wave = Math.sin(pumaMascot.phase * 2.2) * 0.85;
    if (rightArmPivot) rightArmPivot.rotation.x = -2.2 + wave * 0.35;
    if (leftArmPivot) leftArmPivot.rotation.x = wave * 0.2;
    if (leftLegPivot) leftLegPivot.rotation.x = 0;
    if (rightLegPivot) rightLegPivot.rotation.x = 0;

    if (pumaMascot.pauseTimer <= 0) {
      const id = pumaMascot.islandId;
      const ringNodes = [`${id}_n`, `${id}_e`, `${id}_s`, `${id}_w`];
      const pick = ringNodes[Math.floor(Math.random() * ringNodes.length)];
      pumaMascot.path = findPath(`${id}_c`, pick);
      pumaMascot.pathIdx = 1;
      pumaMascot.pauseTimer = 1.4;
    }
    return;
  }

  const nextNodeId = pumaMascot.path[pumaMascot.pathIdx];
  const targetPos = navNodes[nextNodeId];
  const dir = new THREE.Vector3().subVectors(targetPos, pumaMascot.group.position);
  const dist = dir.length();

  if (dist < 0.25) {
    pumaMascot.pathIdx++;
    if (pumaMascot.pathIdx >= pumaMascot.path.length) {
      pumaMascot.group.position.copy(navNodes[`${pumaMascot.islandId}_c`]);
      pumaMascot.path = [];
    }
  } else {
    dir.normalize();
    pumaMascot.group.position.addScaledVector(dir, 4.5 * dt);
    pumaMascot.group.lookAt(targetPos.x, 0, targetPos.z);

    const swing = Math.sin(pumaMascot.phase) * 0.55;
    if (leftArmPivot) leftArmPivot.rotation.x = swing;
    if (rightArmPivot) rightArmPivot.rotation.x = -swing;
    if (leftLegPivot) leftLegPivot.rotation.x = -swing;
    if (rightLegPivot) rightLegPivot.rotation.x = swing;
  }
}

// 建立騎腳踏車模型
function createCyclistMesh(options = {}) {
  const { bikeColor = 0xef4444 } = options;
  const group = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, flatShading: true });
  const frameMat = new THREE.MeshStandardMaterial({ color: bikeColor, flatShading: true });

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.12, 10);
  wheelGeo.rotateZ(Math.PI / 2);

  const backWheel = new THREE.Mesh(wheelGeo, wheelMat);
  backWheel.position.set(0, 0.96, -0.62);
  backWheel.castShadow = true;
  group.add(backWheel);

  const frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
  frontWheel.position.set(0, 0.96, 0.62);
  frontWheel.castShadow = true;
  group.add(frontWheel);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 1.24), frameMat);
  frame.position.set(0, 1.22, 0);
  frame.castShadow = true;
  group.add(frame);

  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.62, 6), wheelMat);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 1.62, 0.5);
  handleBar.castShadow = true;
  group.add(handleBar);

  const riderRig = createCharacterRig(options);
  riderRig.position.set(0, 0.38, -0.05);
  riderRig.rotation.x = 0.22;
  group.add(riderRig);

  group.userData = {
    ...riderRig.userData,
    riderRig
  };

  return group;
}

// 建立在各自島嶼內移動的旅人與腳踏車騎士
function createTravelers() {
  const configs = [
    {
      name: '美洲騎士 1',
      type: 'cyclist',
      startNode: 'am_2_n',
      goalNode: 'am_2_s',
      speed: 5.5,
      options: {
        bikeColor: 0xef4444,
        shirtColor: 0x3b82f6,
        hairColor: 0x2b2d42,
        hasHat: true,
        hasPet: true,
        petColor: 0xf59e0b
      }
    },
    {
      name: '亞洲騎士 2',
      type: 'cyclist',
      startNode: 'as_3_w',
      goalNode: 'as_3_e',
      speed: 5.2,
      options: {
        bikeColor: 0xf59e0b,
        shirtColor: 0x10b981,
        hairColor: 0x1e293b,
        hasHat: false,
        hasPet: false
      }
    },
    {
      name: '非洲草原旅人',
      type: 'walker',
      startNode: 'af_2_n',
      goalNode: 'af_2_s',
      speed: 2.8,
      options: {
        shirtColor: 0xec4899,
        hairColor: 0x7c3aed,
        hasHat: true,
        hasPet: true,
        petColor: 0x94a3b8
      }
    },
    {
      name: '大洋洲島民',
      type: 'walker',
      startNode: 'oc_2_w',
      goalNode: 'oc_2_e',
      speed: 2.6,
      options: {
        shirtColor: 0x06b6d4,
        hairColor: 0x334155,
        hasHat: false,
        hasPet: false
      }
    }
  ];

  configs.forEach(cfg => {
    const path = findPath(cfg.startNode, cfg.goalNode);
    const mesh = cfg.type === 'cyclist'
      ? createCyclistMesh(cfg.options)
      : createCharacterRig(cfg.options);

    const startPos = navNodes[path[0]];
    mesh.position.copy(startPos);
    if (path.length > 1) {
      mesh.lookAt(navNodes[path[1]]);
    }
    scene.add(mesh);

    travelers.push({
      name: cfg.name,
      mesh,
      type: cfg.type,
      path,
      pathIdx: path.length > 1 ? 1 : 0,
      forward: true,
      speed: cfg.speed
    });
  });
}

// 每幀更新島內旅人、彩蛋小人偶與主角操控
function updateTravelers(dt, time = 0) {
  travelers.forEach(t => {
    if (t.path.length <= 1) return;

    const targetNodeId = t.path[t.pathIdx];
    const targetPos = navNodes[targetNodeId];
    const dir = new THREE.Vector3().subVectors(targetPos, t.mesh.position);
    const dist = dir.length();

    if (dist < 0.25) {
      if (t.forward) {
        if (t.pathIdx < t.path.length - 1) {
          t.pathIdx++;
        } else {
          t.forward = false;
          t.pathIdx = t.path.length - 2;
        }
      } else {
        if (t.pathIdx > 0) {
          t.pathIdx--;
        } else {
          t.forward = true;
          t.pathIdx = 1;
        }
      }

      const nextTarget = navNodes[t.path[t.pathIdx]];
      if (nextTarget) {
        t.mesh.lookAt(nextTarget);
      }
    } else {
      dir.normalize();
      const nextX = t.mesh.position.x + dir.x * t.speed * dt;
      const nextZ = t.mesh.position.z + dir.z * t.speed * dt;
      if (isWalkableLandOrBridge(nextX, nextZ, 0.8)) {
        t.mesh.position.x = nextX;
        t.mesh.position.z = nextZ;
      }
    }

    t.mesh.userData.phase += dt * t.speed * 4.5;
    const swing = Math.sin(t.mesh.userData.phase) * 0.55;
    const { leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, petMesh } = t.mesh.userData;

    if (leftArmPivot && rightArmPivot && leftLegPivot && rightLegPivot) {
      leftArmPivot.rotation.x = swing;
      rightArmPivot.rotation.x = -swing;
      leftLegPivot.rotation.x = -swing;
      rightLegPivot.rotation.x = swing;
    }

    if (t.type === 'cyclist') {
      t.mesh.position.y = Math.abs(Math.sin(t.mesh.userData.phase)) * 0.03;
    }

    if (petMesh) {
      const offset = new THREE.Vector3(0.65, 0.6, -0.75);
      offset.applyQuaternion(t.mesh.quaternion);
      const desired = t.mesh.position.clone().add(offset);
      const safePet = clampPointToSafeSurface(desired.x, desired.z, petMesh.position);
      petMesh.position.lerp(safePet, Math.min(dt * 6, 1));
      petMesh.position.y = 0.6 + Math.abs(Math.sin(t.mesh.userData.phase * 1.5)) * 0.06;
      petMesh.lookAt(targetPos.x, petMesh.position.y, targetPos.z);
    }
  });

  updatePumaMascot(dt);
  updatePlayerControl(dt, time);
}

// 聚焦指定島嶼
function focusRegion(region) {
  if (!region) return;
  cameraTarget.set(region.x, 0, region.z);
  viewSize = 42;
  updateCameraPosition();
  openRegionDetail(region);
}

// 重設 20 座島嶼世界地圖全景
function resetWorldOverview() {
  cameraTarget.set(6, 0, 4);
  viewSize = 138;
  updateCameraPosition();
}

// 詳情卡片與選擇題彈窗 DOM 參考
let detailCardEl = null;
let quizModalEl = null;

// 開啟島嶼詳情卡片
function openRegionDetail(region) {
  if (!detailCardEl) {
    detailCardEl = document.createElement('div');
    detailCardEl.style.position = 'fixed';
    detailCardEl.style.left = '14px';
    detailCardEl.style.bottom = '14px';
    detailCardEl.style.width = '310px';
    detailCardEl.style.maxWidth = 'calc(100vw - 28px)';
    detailCardEl.style.zIndex = '15';
    detailCardEl.style.background = 'rgba(15, 23, 42, 0.9)';
    detailCardEl.style.color = '#f8fafc';
    detailCardEl.style.padding = '12px 14px';
    detailCardEl.style.borderRadius = '10px';
    detailCardEl.style.fontFamily = 'sans-serif';
    detailCardEl.style.fontSize = '12px';
    document.body.appendChild(detailCardEl);
  }

  const itemsHtml = region.items
    .map(it => `<div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.14);"><strong>${it.title}</strong><div style="color:#cbd5e1;margin-top:2px;">${it.desc}</div></div>`)
    .join('');

  detailCardEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <strong style="font-size:14px;color:#fbbf24;">${region.name}（${region.colorName}）</strong>
      <button id="closeDetailBtn" style="background:none;border:none;color:#fff;cursor:pointer;font-size:14px;">✕</button>
    </div>
    <div style="color:#93c5fd;margin-top:2px;">${region.subtitle}</div>
    ${itemsHtml}
  `;
  detailCardEl.style.display = 'block';

  const closeBtn = document.getElementById('closeDetailBtn');
  if (closeBtn) {
    closeBtn.onclick = () => {
      detailCardEl.style.display = 'none';
    };
  }
}

// 當操控角色走到問題點時，跳出選擇題並更新答對／答錯題數
function openQuestionModal(qpIndex) {
  const qp = questionPoints[qpIndex];
  if (!qp || !qp.questionData) return;
  activeQuestionIdx = qpIndex;
  Object.keys(keysPressed).forEach(k => {
    keysPressed[k] = false;
  });

  if (!quizModalEl) {
    quizModalEl = document.createElement('div');
    quizModalEl.style.position = 'fixed';
    quizModalEl.style.left = '50%';
    quizModalEl.style.top = '50%';
    quizModalEl.style.transform = 'translate(-50%, -50%)';
    quizModalEl.style.width = '360px';
    quizModalEl.style.maxWidth = 'calc(100vw - 32px)';
    quizModalEl.style.zIndex = '30';
    quizModalEl.style.background = 'rgba(15, 23, 42, 0.96)';
    quizModalEl.style.color = '#f8fafc';
    quizModalEl.style.padding = '16px';
    quizModalEl.style.borderRadius = '12px';
    quizModalEl.style.border = '2px solid #fbbf24';
    quizModalEl.style.fontFamily = 'sans-serif';
    quizModalEl.style.fontSize = '13px';
    document.body.appendChild(quizModalEl);
  }

  const qd = qp.questionData;
  const optsHtml = qd.options
    .map((opt, idx) => `<button class="quiz-opt-btn" data-idx="${idx}" style="display:block;width:100%;text-align:left;margin-top:6px;padding:8px 10px;border-radius:7px;border:1px solid rgba(255,255,255,0.22);background:#1e293b;color:#f8fafc;cursor:pointer;font-size:12px;">${String.fromCharCode(65 + idx)}. ${opt}</button>`)
    .join('');

  quizModalEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span style="color:#fbbf24;font-weight:bold;">❓ ${qp.islandName}｜${qd.facilityName}</span>
      <button id="closeQuizBtn" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:15px;">✕</button>
    </div>
    <div style="font-weight:bold;line-height:1.5;margin-bottom:8px;">${qd.q}</div>
    <div id="quizOptionsBox">${optsHtml}</div>
    <div id="quizFeedbackBox" style="margin-top:10px;line-height:1.45;font-size:12px;"></div>
  `;
  quizModalEl.style.display = 'block';

  document.getElementById('closeQuizBtn').onclick = () => {
    quizModalEl.style.display = 'none';
    activeQuestionIdx = null;
  };

  const btns = quizModalEl.querySelectorAll('.quiz-opt-btn');
  btns.forEach(btn => {
    btn.onclick = () => {
      const chosen = Number(btn.getAttribute('data-idx'));
      const correct = chosen === qd.answer;

      // 累加答對／答錯題數並更新左上角計分板
      if (correct) {
        correctCount++;
      } else {
        wrongCount++;
      }
      updateScoreHUD();

      btns.forEach(b => {
        b.disabled = true;
      });
      btns[qd.answer].style.background = '#15803d';
      if (!correct) {
        btn.style.background = '#b91c1c';
      }

      const fb = document.getElementById('quizFeedbackBox');
      fb.innerHTML = `
        <div style="color:${correct ? '#4ade80' : '#fca5a5'};font-weight:bold;">${correct ? '✅ 答對了！' : '❌ 差一點，再看看解析：'}</div>
        <div style="color:#e2e8f0;margin-top:4px;">${qd.explain}</div>
        <button id="continueQuizBtn" style="margin-top:10px;padding:6px 12px;border:none;border-radius:6px;background:#fbbf24;color:#0f172a;font-weight:bold;cursor:pointer;">繼續探險</button>
      `;

      document.getElementById('continueQuizBtn').onclick = () => {
        quizModalEl.style.display = 'none';
        activeQuestionIdx = null;
      };
    };
  });
}

// 建立右上角控制面板
function createPolicyWorldUI() {
  const panel = document.createElement('div');
  panel.style.position = 'fixed';
  panel.style.top = '12px';
  panel.style.right = '12px';
  panel.style.width = '252px';
  panel.style.zIndex = '15';
  panel.style.background = 'rgba(15, 23, 42, 0.88)';
  panel.style.color = '#f8fafc';
  panel.style.padding = '10px 12px';
  panel.style.borderRadius = '10px';
  panel.style.fontFamily = 'sans-serif';
  panel.style.fontSize = '12px';
  panel.style.lineHeight = '1.45';
  document.body.appendChild(panel);

  const header = document.createElement('div');
  header.innerHTML = '<strong>🌏 20 座五大洲政策島</strong>';
  header.style.marginBottom = '6px';
  panel.appendChild(header);

  const actionRow = document.createElement('div');
  actionRow.style.display = 'flex';
  actionRow.style.gap = '4px';
  actionRow.style.marginBottom = '6px';
  actionRow.innerHTML = `
    <button id="btnOverview" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#fbbf24;color:#0f172a;font-weight:bold;">全景</button>
    <button id="btnLines" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#38bdf8;color:#0f172a;">協作線</button>
    <button id="btnPhoto" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#4ade80;color:#0f172a;">拍照</button>
  `;
  panel.appendChild(actionRow);

  const timeRow = document.createElement('div');
  timeRow.style.display = 'flex';
  timeRow.style.gap = '4px';
  timeRow.style.marginBottom = '6px';
  timeRow.innerHTML = `
    <button id="btnDawn" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#fdba74;color:#0f172a;">清晨</button>
    <button id="btnDay" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#7dd3fc;color:#0f172a;">白天</button>
    <button id="btnNight" style="flex:1;cursor:pointer;padding:3px 4px;border-radius:5px;border:none;background:#4338ca;color:#fff;">夜晚</button>
  `;
  panel.appendChild(timeRow);

  const searchInput = document.createElement('input');
  searchInput.placeholder = '搜尋 20 座島嶼或議題關鍵字...';
  searchInput.style.width = '100%';
  searchInput.style.boxSizing = 'border-box';
  searchInput.style.padding = '4px 6px';
  searchInput.style.borderRadius = '5px';
  searchInput.style.border = 'none';
  searchInput.style.marginBottom = '5px';
  panel.appendChild(searchInput);

  const listBox = document.createElement('div');
  listBox.style.maxHeight = '92px';
  listBox.style.overflowY = 'auto';
  listBox.style.marginBottom = '6px';
  panel.appendChild(listBox);

  function renderList(keyword = '') {
    const q = keyword.trim().toLowerCase();
    const matched = worldIslands
      .map(w => w.region)
      .filter(c => {
        if (!q) return true;
        const m1 = c.name.toLowerCase().includes(q) || c.continentLabel.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q);
        const m2 = c.items.some(it => it.title.toLowerCase().includes(q) || it.desc.toLowerCase().includes(q));
        return m1 || m2;
      });

    listBox.innerHTML = '';
    matched.forEach(c => {
      const item = document.createElement('div');
      item.textContent = `• ${c.name}`;
      item.style.cursor = 'pointer';
      item.style.padding = '2px 4px';
      item.onclick = () => focusRegion(c);
      listBox.appendChild(item);
    });
  }

  renderList('');
  searchInput.addEventListener('input', () => renderList(searchInput.value));

  const hatBox = document.createElement('div');
  hatBox.style.borderTop = '1px solid rgba(255,255,255,0.2)';
  hatBox.style.paddingTop = '6px';
  hatBox.innerHTML = '<div style="font-weight:bold;margin-bottom:3px;">角色是否戴帽子</div>';

  travelers.forEach((t, idx) => {
    const rig = t.mesh.userData.riderRig || t.mesh;
    const label = document.createElement('label');
    label.style.display = 'flex';
    label.style.alignItems = 'center';
    label.style.cursor = 'pointer';
    label.style.marginBottom = '2px';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(rig.userData.hasHat);
    cb.style.marginRight = '5px';
    cb.onchange = () => setCharacterHat(idx, cb.checked);

    const span = document.createElement('span');
    span.textContent = t.name;

    label.appendChild(cb);
    label.appendChild(span);
    hatBox.appendChild(label);
  });

  panel.appendChild(hatBox);

  const hint = document.createElement('div');
  hint.textContent = '點擊或 WASD：可走橋去別島（不落海、踩黃球出題） | 方向鍵/拖曳：鏡頭 | 滾輪：縮放';
  hint.style.marginTop = '6px';
  hint.style.fontSize = '10px';
  hint.style.color = '#93c5fd';
  panel.appendChild(hint);

  document.getElementById('btnOverview').onclick = () => resetWorldOverview();
  document.getElementById('btnLines').onclick = () => toggleCollaborationLines(!showCollabLines);
  document.getElementById('btnDawn').onclick = () => setTimeOfDay('dawn');
  document.getElementById('btnDay').onclick = () => setTimeOfDay('day');
  document.getElementById('btnNight').onclick = () => setTimeOfDay('night');

  document.getElementById('btnPhoto').onclick = () => {
    photoMode = !photoMode;
    if (photoMode) {
      panel.style.display = 'none';
      if (detailCardEl) detailCardEl.style.display = 'none';
      const exitBtn = document.createElement('button');
      exitBtn.id = 'exitPhotoBtn';
      exitBtn.textContent = '📷 離開拍照模式';
      exitBtn.style.position = 'fixed';
      exitBtn.style.top = '12px';
      exitBtn.style.right = '12px';
      exitBtn.style.zIndex = '20';
      exitBtn.style.padding = '6px 10px';
      exitBtn.style.borderRadius = '8px';
      exitBtn.style.border = 'none';
      exitBtn.style.background = '#fbbf24';
      exitBtn.style.color = '#0f172a';
      exitBtn.style.fontWeight = 'bold';
      exitBtn.style.cursor = 'pointer';
      exitBtn.onclick = () => {
        photoMode = false;
        panel.style.display = 'block';
        exitBtn.remove();
      };
      document.body.appendChild(exitBtn);
    }
  };
}