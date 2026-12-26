# Voxel Engine (Three.js Pure ES6)

一個從零開始、純 ES6 模組化開發的 3D 體素開放世界引擎。無需任何打包工具（Vite / Webpack），直接透過 VS Code Live Server 或 GitHub Pages 即可運行。

## ✨ 主要特色
- **程序化紋理圖集 (`TextureAtlas.js`)**：透過離屏 `<canvas>` 即時繪製 16×16 像素風格貼圖（草地、泥土、石頭、原木、樹葉、水面）。
- **高效能區塊系統 (`Chunk.js` / `ChunkMesher.js`)**：使用 `Uint8Array` 儲存方塊資料，實作**面剔除（Face Culling）**與不透明／半透明網格分離渲染。
- **無限開放世界 (`WorldManager.js`)**：支援動態載入／卸載 Chunk、負數座標轉換與 `localStorage` 自動／手動存檔。
- **物理與互動 (`PhysicsEngine.js` / `Player.js`)**：自製 AABB 分軸碰撞偵測、重力、跳躍、水中游泳與飛行模式切換。
- **氛圍與音效 (`Engine.js` / `SoundManager.js`)**：日夜循環、太陽軌道、立體飄動雲朵，以及 Web Audio API 即時合成音效。

## 🎮 操作方式
| 按鍵 / 操作 | 功能 |
| :--- | :--- |
| `W` `A` `S` `D` | 移動 |
| `Space` | 跳躍 / 水中上浮 / 飛行上升 |
| `Shift` | 飛行下降 |
| `F` | 切換飛行 / 重力步行模式 |
| 滑鼠左鍵 | 破壞方塊 |
| 滑鼠右鍵 | 放置方塊 |
| `1` ~ `5` / 滑鼠滾輪 | 切換快捷欄方塊 |
| `F3` | 開關除錯面板（FPS、XYZ 座標、區塊數） |
| `F5` | 手動存檔（每 30 秒亦會自動存檔） |
| `F9` | 清除存檔（重新整理後重置世界） |
| `ESC` | 暫停並釋放滑鼠 |

## 🚀 本地執行
1. 下載或 Clone 本專案。
2. 使用 VS Code 開啟資料夾，安裝 **Live Server** 擴充套件。
3. 對 `index.html` 按右鍵選擇 **Open with Live Server**。
