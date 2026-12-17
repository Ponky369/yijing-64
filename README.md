# 易经六十四卦 · 离线全典

> 一款完全离线的《周易》六十四卦学习与查阅应用：纯本地网页版 + Android 安装包，零网络请求、零权限。

**在线预览**：<https://ponky369.github.io/yijing-64/> ｜ **下载安装包**：[Releases](https://github.com/Ponky369/yijing-64/releases/latest)

<p align="center">
  <img src="screenshots/01-home-mobile.png" width="220" alt="首页：先天八卦六十四卦方阵">
  <img src="screenshots/03-hexagram-overview.png" width="220" alt="卦象详情">
  <img src="screenshots/06-xiangyi.png" width="220" alt="象意图解读">
</p>

## 简介

「易经六十四卦 · 离线全典」把通行本六十四卦的经传原文、白话译文、传统诸家解说、象意图谱、卦变关系和人生领域的引申解读，全部装进一个可以断网使用的应用里。

- **网页版**：`yijing-web/` 目录是一套零依赖的静态单页应用，双击 `index.html`（`file://`）即可运行，也可以放到任意静态托管上。
- **Android 版**：`yijing-apk/` 用系统 WebView 封装同一套网页，内嵌全部资源；**不声明任何权限（连 INTERNET 都没有）**，从系统层面保证纯离线。安装包见 [Releases](https://github.com/Ponky369/yijing-64/releases/latest)。

## 功能

- **先天八卦方阵首页**：8×8 六十四卦矩阵，上方列为上卦、左侧行为下卦（次序：乾 兑 离 震 巽 坎 艮 坤），每格显示卦号、卦画与卦名。
- **卦象详情 · 9 个板块**（单行排列、一屏全部可见；顺序：概览、人生、资料、卦辞、彖传、大象、六爻、卦变、象意图）
  左右滑动可在各板块间切换：内容随手指跟手位移、带阻尼，松手未达阈值平滑回弹，达到阈值或轻快一拂则滑出并由新板块从同侧滑入；到首尾边界时阻尼加大提示已到头。
  1. **概览**：置顶 **AI 解析总结**——AI 综合本卦经传、象意图与人生解读，给出核心判断、解析、关键词与一句建议；其后为卦名、卦序、上下卦、先天/后天方位、五行、京房八宫世应、纳甲六亲、伏神、一卦提要
  2. **人生**：总纲、核心主题、处之之道、宜忌、提醒，以及事业/财运/感情/人际/学业/健康/决策/时机等九大领域
  3. **资料**：yj.wiki 各家解说（京房、梅花、断易、邵雍、傅佩荣、传统、张氏、综合）折叠栏 + 个人笔记
  4. **卦辞**：原文 + 白话译文
  5. **彖传**：原文 + 白话译文
  6. **大象**：原文 + 白话译文
  7. **六爻**：每爻含爻辞、白话、小象、小象译文，并按爻位实时推算得位/失位、得中、应与不应、承乘比等关系；乾卦含用九、坤卦含用六
  8. **卦变**：点击任一爻线即可实时变卦；另有错卦、综卦、互卦、梅花体用与单爻变卦速查
  9. **象意图**：图上元素可点选，与下方逐条取象解读联动；附来源说明、六步推导、经传对应与四派象意对比
- **左右滑动切换板块**：卦内 9 个板块、首页五大板块（卦阵 / 搜索 / 知识 / 收藏 / 设置）均支持左右滑动切换，知识库文章详情也可左右滑动翻上一篇 / 下一篇；桌面端可用 ← → 方向键。拖动时内容跟手并带渐隐与阻尼，松手回弹或顺势滑出、新板块滑入，过渡连贯。
- **返回逻辑**：在卦象任意板块，Android 系统返回键与左上角返回按钮都会直接回到首页，不会在多个板块之间来回翻历史
- **易学知识库**：20 篇专题（先天/后天八卦、阴阳五行、干支、河图、太极、四象、取象、六十四卦、卦序、爻位、中正、承乘比、互卦、错卦、综卦、变卦、卦气、象数…）
- **全文搜索**：卦名、卦序、卦爻辞、译文、人生解读，可按上下卦筛选
- **个人数据**：收藏卦、收藏爻辞、浏览记录、笔记，全部只存本机（`localStorage`）
- **体验**：宣纸墨色 + 朱砂点缀的东方典籍风格，宋/楷字体；浅色/深色/跟随系统；三档字号；手机与桌面自适应

## 截图

| 首页（手机） | 首页（桌面） | 六爻详解 | 卦变 |
| --- | --- | --- | --- |
| ![](screenshots/01-home-mobile.png) | ![](screenshots/02-home-desktop.png) | ![](screenshots/04-yao-detail.png) | ![](screenshots/05-bian-gua.png) |

| 人生解读 | 知识库 | 搜索 | 深色模式 |
| --- | --- | --- | --- |
| ![](screenshots/07-life.png) | ![](screenshots/10-knowledge.png) | ![](screenshots/09-search.png) | ![](screenshots/08-dark-home.png) |

## 直接使用

### 网页版

下载或克隆仓库后，用浏览器打开 `yijing-web/index.html` 即可（`file://` 协议直接可用，不需要服务器、不需要联网）。也可以把 `yijing-web/` 整个目录丢到任意静态站点。

### Android 版

前往 [Releases](https://github.com/Ponky369/yijing-64/releases/latest) 下载 `yijing-v1.0.2-release.apk` 安装。要求 Android 7.0（API 24）及以上；应用不申请任何权限。

v1.0.2 更新：新增左右滑动切换——卦内 9 个板块与首页五大板块均可跟手左右滑动切换，带阻尼、回弹与滑入动画；知识库详情可左右滑动翻篇；桌面端支持 ← → 方向键。

v1.0.1 更新：卦内板块顺序调整为「概览、人生、资料…」，9 个板块单行一屏全部显示；卦内任意板块按系统返回键直接回首页；概览置顶新增 64 卦「AI 解析总结」。

## 仓库结构

```
yijing-web/                网页版（可直接运行）
  index.html
  assets/css/style.css
  assets/js/app.js
  assets/img/              192 张配图（每卦：象意图 / 互错综关系图 / 纳甲图）
  data/hexagrams.js        64 卦全部结构化数据（含 ai 解析、象意、人生九域等字段，约 800 KB）
  data/knowledge.js        20 篇知识库专题
yijing-apk/                Android 工程（Java + 系统 WebView，无第三方依赖）
  app/src/main/java/...    MainActivity + JS 桥接
  app/src/main/res/        图标与主题
tools/                     数据管线与辅助脚本（详见 tools/README.md）
screenshots/               README 截图
NOTICE.md                  第三方内容来源与权利说明
```

## 自行构建 APK

需要 JDK 17、Android SDK（Platform 35、Build-Tools 35.0.0）。`yijing-apk/` 中不含 Gradle Wrapper，可用本机 Gradle 8.9+ 构建：

```bash
cd yijing-apk
gradle assembleRelease
# 输出：app/build/outputs/apk/release/app-release.apk
```

- 构建前会自动执行 `syncWebAssets`，把 `../yijing-web` 同步进 `app/src/main/assets/www`，所以改了网页版只需重新构建 APK，无需手工复制。
- 正式签名：在 `yijing-apk/keystore/` 放置你自己的 `.jks`，并写一份 `keystore.properties`（`storeFile`、`storePassword`、`keyAlias`、`keyPassword`）。**密钥文件已被 `.gitignore` 排除，请勿提交。** 不提供密钥时，release 构建会回退为默认签名，仅供本地体验。

## 数据是怎么来的

经传原文、白话译文、各家解说、192 张配图并非手工录入，而是通过 `tools/` 下的脚本生成并自动校验：

- 经文底本：维基文库《周易》校勘本（转简体，原文未改）。
- 白话译文、传统诸家解说、配图：来自 [yj.wiki](https://yj.wiki) 的 64 篇卦详解与 64 篇六爻取象文章。
- 象意元素标注、人生九域解读、六步推导、知识库：由本项目作者逐卦查看象意图后整理撰写（现代引申，非古人原注）。
- AI 解析总结（概览置顶）：由 AI 通读本卦经传、象意图与人生解读后综合生成（`tools/ai_notes.py`），属现代参考解读，可能存在疏漏，非古人原注。
- 程序化校验：先天八卦序、每卦二进制编码、8×8 先天矩阵、京房八宫世应翻爻规则、纳甲表、六亲推导，均与独立参考数据断言一致，详见 `tools/README.md`。

详细来源与权利归属见 [NOTICE.md](NOTICE.md)。

## 说明与限制

- 应用中的「象意图」等配图为 yj.wiki 现代绘制的示意图，**不是古籍原图**，应用内已如实标注。
- 「AI 解析总结」为 AI 生成的现代参考内容，应用内设置页、卡片底部均已标注，仅供参考，不构成医疗、法律、投资等专业建议。
- 网页版已用无头 Chrome 对 64 卦 × 9 标签 + 20 篇知识库 + 搜索/收藏/设置共 600 条路由做过巡检（0 脚本错误、0 横向溢出），Android 包目前仅做了静态校验，未在真机实测，欢迎反馈问题。
- 易学解读各家各派自有其理，本项目内容仅供学习参考，不构成任何决策建议。

## 许可

- 程序代码、脚本、样式及作者整理的解读文字：**MIT License**（见 [LICENSE](LICENSE)）。
- 第三方内容（yj.wiki 译文/解说/配图等）不适用 MIT，权利归原权利人，详见 [NOTICE.md](NOTICE.md)。
