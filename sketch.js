// 宣告變數記錄上一幀時間，用於計算平滑動畫時間差
let lastTime = 0;

// p5.js 初始化設定函式
function setup() {
  // 建立隱藏的小型 p5 畫布，維持 p5 生命週期運作
  const p5Canvas = createCanvas(10, 10);
  // 隱藏 2D 畫布
  p5Canvas.hide();
  // 呼叫 scene.js 初始化 20 座世界五大洲 3D 場景
  initThreeScene();
  // 記錄起始時間（秒）
  lastTime = millis() / 1000;
}

// p5.js 主繪圖迴圈
function draw() {
  // 取得目前時間（秒）
  const now = millis() / 1000;
  // 計算時間差並限制最大值避免切換分頁時瞬移
  const dt = Math.min(now - lastTime, 0.1);
  // 更新上一幀時間
  lastTime = now;

  // 若場景與攝影機已準備好，更新波浪、問題點、鏡頭、旅人與主角並渲染畫面
  if (typeof updateTravelers === 'function' && renderer && scene && camera) {
    // 更新海面波浪、20 座浮島起伏與名稱牌朝向攝影機
    if (typeof updateWaterWaves === 'function') updateWaterWaves(now);
    // 更新每座島嶼兩個問題點的浮動動畫與冷卻計時
    if (typeof updateQuestionPoints === 'function') updateQuestionPoints(dt, now);
    // 更新方向鍵鏡頭平移
    if (typeof updateKeyboardCamera === 'function') updateKeyboardCamera(dt);
    // 更新島內旅人、彩蛋小人偶與主角操控（可走橋去別島，不落海）
    updateTravelers(dt, now);
    // 渲染 3D 場景
    renderer.render(scene, camera);
  }
}

// p5.js 滑鼠滾輪事件：改變 viewSize 縮放攝影機
function mouseWheel(event) {
  // 依滾輪捲動調整 viewSize
  viewSize += event.delta * 0.04;
  // 限制 viewSize 範圍避免過度放大或穿幫
  viewSize = constrain(viewSize, 22, 240);
  // 更新攝影機距離
  if (typeof updateCameraPosition === 'function') {
    updateCameraPosition();
  }
  // 阻止預設頁面捲動
  return false;
}

// p5.js 視窗大小改變事件：同步更新攝影機與渲染器尺寸
function windowResized() {
  // 確保攝影機與渲染器已建立
  if (camera && renderer) {
    // 更新長寬比
    camera.aspect = window.innerWidth / window.innerHeight;
    // 更新投影矩陣
    camera.updateProjectionMatrix();
    // 調整渲染器尺寸
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
}