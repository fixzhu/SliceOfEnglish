# SliceOfEnglish（二次元 AVG 风格英语微精听 App / PWA）

面向英语四级（CET-4）水平、希望能够和外国人自然日常对话的学习者，将「**纯盲听 → 逐句拆解与连读分析 → 影子跟读 → 脱稿复听打卡**」四步微精听法包装为二次元日常番（Slice of Life）视觉小说（Galgame / AVG）体验。

---

## 核心特性

* **AVG 四步微精听闭环**：
  1. **Step 1 纯盲听**：隐藏字幕，仅显示动态音频波形，支持 `0.8x / 1.0x` 语速切换反复听。
  2. **Step 2 逐句精解**：单句循环、连读符号（`︶`）与弱读/吞音提示、超四级地道口语高亮与一键收藏生词本、角色差分表情（`thinking`）气泡讲解。
  3. **Step 3 影子跟读**：逐句播放原声，每句结束触发呼吸灯倒计时（3~5 秒可调）留白跟读，支持自动连播。
  4. **Step 4 脱稿复听打卡**：锁定 `1.0x` 原速盲听验收，完成打卡后立绘切换 `happy` 并播放角色英文夸奖语音。
* **双模式「每日盲盒」+ 零格式随手贴**：
  * **AI 新生成**：可选预设/自定义分组，或直接用自然语言指定任意日常主题方向（如 *"和外国室友商量分摊水电费"*），内置「一键填入 DeepSeek」预设（支持任意 OpenAI 兼容接口）。
  * **抽缓存复习**：零流量、零等待、支持离线，从本地片段库按全库 / 收藏 / 分组智能抽取少练过的片段。
  * **零格式随手贴**：直接粘贴带时间戳的字幕、推文或英文段落，自动清洗噪点并转化为四步精听关卡。
* **无限 IndexedDB 片段库与精准清理**：
  * 练过的片段永久保存在本地（永不自动删旧记录），支持全文搜索、分组筛选、收藏、改名/改分组，以及全量 JSON 导入/导出备份。
  * 支持单条或批量 **「仅清 MP3 缓存」**（保留文本，下次联网自动重新合成）或 **「彻底删除片段」**。
* **内置免费 Edge-TTS 声线调音台 + 相册换皮**：
  * 安卓端内置原生 Edge-TTS 神经网络语音客户端（12 种英/美音色、4 套动漫风预设、`-20Hz ~ +20Hz` 音调滑块与实时试听，断网自动回落系统离线语音）。
  * 支持在 App「设置」中直接从手机相册选图替换背景图与角色半身立绘。

---

## 1. 快速体验（直接下载安卓 APK）

如果只想直接在安卓手机上使用（无需电脑、无需服务器）：

1. 前往本仓库右侧的 **[Releases](https://github.com/fixzhu/SliceOfEnglish/releases)** 页面下载最新的 `SliceOfEnglish.apk` 安装到手机。
2. 安装后即自带 **5 大日常番演示关卡** 与 **免费 Edge-TTS 语音**，开箱可用。
3. 打开右上角 **「设置」**：
   * 点击 **「一键填入 DeepSeek」** 并粘贴你的 API Key（或填其他兼容 OpenAI 的模型配置），即可随时随地联网生成新对话与清洗字幕。
   * 在「动漫声线调音台」挑选角色音色、微调音调并试听；在「手机相册换皮」导入你喜欢的二次元图片。

---

## 2. 开发者本地运行与二次开发

### 目录结构

```text
SliceOfEnglish/
├── backend/                  # 可选 Python FastAPI 服务（OpenAI 兼容代理 + Edge-TTS 缓存）
└── frontend/                 # React + TypeScript + Vite + Tailwind + PWA + Capacitor Android
    ├── public/assets/        # 默认内置角色配置 (characters.json) 与可换皮资源目录
    └── android/              # Capacitor 8 原生安卓工程（含 EdgeTtsPlugin 与 NativeTtsPlugin）
```

### 启动 Web / PWA 开发模式

1. **可选：启动 FastAPI 后端**

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # 按需填入 LLM_API_KEY / LLM_BASE_URL / LLM_MODEL
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

2. **启动前端**

```bash
cd frontend
npm install
npm run dev
```

### 从源码编译 Android APK

环境要求：Node.js 20+、JDK 21（兼容 Gradle 8.14.3 / AGP 8.13）、Android SDK（API 36）。

```bash
cd frontend
npm install
npm run cap:sync

cd android
# Windows PowerShell 示例：
$env:JAVA_HOME = "<你的 JDK 21 路径>"
$env:ANDROID_HOME = "<你的 Android SDK 路径>"
.\gradlew.bat assembleDebug --no-daemon
```

编译产物位于 `frontend/android/app/build/outputs/apk/debug/app-debug.apk`。

---

## 3. 自定义打包内嵌美术资源

如果你希望在重新编译 APK / Web PWA 时默认内嵌自己的图片（初始留空时会自动使用内置二次元渐变与矢量立绘兜底）：

* **背景图**：放入 [`frontend/public/assets/bg/`](frontend/public/assets/bg/README.txt)（`cafe.png`、`street_sunset.png`、`room.png`、`office.png`、`park.png`）
* **角色立绘**：放入 `frontend/public/assets/characters/<char_id>/`（`neutral.png`、`happy.png`、`thinking.png`）
* **角色人设与声线**：编辑 [`frontend/public/assets/characters.json`](frontend/public/assets/characters.json)

---

## 4. 测试与校验

```bash
# 后端单元测试
pytest backend/tests/test_api.py -v

# 前端类型检查与 PWA 生产构建
cd frontend
npx tsc -b --noEmit && npm run build
```
