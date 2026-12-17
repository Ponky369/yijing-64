# 数据管线说明

`yijing-web/data/hexagrams.js` 不是手写的，而是由本目录脚本分三步生成。所有脚本都在 `tools/` 目录下运行。

## 流程

```
yj.wiki 文章(JSON) ──parse_yj.py──▶ yj_parsed.json ─┐
                                                     ├─build_base.py──▶ hex_base.json ─┐
维基文库《周易》canon.json ───────────────────────────┘                                   ├─build_web.py──▶ ../yijing-web/data/hexagrams.js
人生解读 / 象意图标注 packs/pack_01..08.py ──────────────────────────────────────────────┘
```

1. **`fetch_posts.py`**（可选，需联网）：从 yj.wiki 的 Ghost Content API 拉取 64 篇卦详解 + 64 篇六爻取象，得到 `posts_all.json`（需要站点公开的 Content API Key，脚本内为占位符）。仓库中已直接附带处理好的 `yj_parsed.json`，**离线复现无需运行此步**。
2. **`parse_yj.py`**：解析文章 HTML → `yj_parsed.json`（卦辞/彖传/大象/六爻的白话译文、小象译文，以及京房、梅花、断易、邵雍、傅佩荣、传统、张氏、综合各家解说）。
3. **`build_base.py`**：合并 `canon.json`（经文底本）与 `yj_parsed.json`，程序化推算先天八卦、京房八宫世应、纳甲六亲、伏神等 → `hex_base.json`。
4. **`packs/pack_01.py` … `pack_08.py`**：每卦一体的「象意图标注 + 人生九大领域」文字数据，由作者逐图撰写。
5. **`ai_notes.py`**：64 卦的「AI 解析总结」文案（核心判断、解析、关键词、一句建议），由 AI 通读各卦经传、象意图与人生解读后生成；经 `build_web.py` 校验并入 `ai` 字段，展示在概览板块最前。
6. **`build_web.py`**：校验并把上述数据合并为前端使用的 `../yijing-web/data/hexagrams.js`（`window.YJ_HEX = [...]`）。

辅助脚本：

- **`make_icons.py`**：用系统楷体渲染「易」字，生成 Android 各密度图标（输出到 `../yijing-apk/app/src/main/res/mipmap-*`）。
- **`cdp_shot.js`**：零依赖的 Chrome DevTools Protocol 驱动（headless Chrome），用于整页截图、路由巡检与点击交互测试。
- **`verifier_data.js`**：校验用的参考数据（先天矩阵、八宫世应、纳甲表）。

## 重新生成

```bash
cd tools
python build_base.py      # 需先装 zhconv：pip install zhconv
python build_web.py       # 输出 ../yijing-web/data/hexagrams.js
```

依赖：Python 3.9+、`zhconv`（仅 `build_base.py` 用于繁转简）。
