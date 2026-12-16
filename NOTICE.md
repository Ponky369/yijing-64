# 内容来源与权利说明

本项目是一个非商业性质的传统易学学习工具。除程序代码（MIT 许可）外，项目内包含以下第三方内容，其权利归各自来源所有，此处仅作学习、研究与文化传播之用：

| 内容 | 位置 | 来源 | 说明 |
|---|---|---|---|
| 《周易》经传原文（卦辞、彖传、大象、爻辞、小象、文言） | `yijing-web/data/hexagrams.js` | 维基文库《周易》校勘本，经 [GwanlinHo/zhouyi](https://github.com/GwanlinHo/zhouyi) 的 `scripts/canon.json` 整理 | 古籍原文属公有领域；本项目仅做了繁简转换与结构化整理 |
| 白话译文、卦爻详解、传统诸家解说（京房、梅花、断易、邵雍、傅佩荣、传统、张氏、综合） | `yijing-web/data/hexagrams.js`（`yj` 字段） | [yj.wiki](https://yj.wiki) 公开文章（《易经上经/下经》六十四卦详解、六爻取象系列） | 通过该站公开的 Content API 获取并解析；版权归原作者与 yj.wiki 所有 |
| 配图 192 张（象意图、互错综关系图、纳甲图） | `yijing-web/assets/img/` | 同上，来自 yj.wiki 文章内嵌图片 | 为网站现代绘制的示意图，**并非古籍原图**；版权归原作者与 yj.wiki 所有 |
| 象意元素标注（图上坐标与取象含义）、人生九大领域解读、六步推导、知识库 20 篇 | `yijing-web/data/hexagrams.js`（`xiangyi`、`life` 字段）、`tools/packs/pack_*.py`、`yijing-web/data/knowledge.js` | 本项目作者整理撰写 | 属现代引申解读，非古人原注；随项目以 MIT 许可发布 |
| 应用图标 | `yijing-apk/app/src/main/res/mipmap-*` | 本项目使用系统楷体字「易」渲染生成 | — |

## 免责声明

- 易学解读各家各派自有其理，本项目所载译文与解说仅供学习参考，不构成任何决策、医疗、法律或投资建议。
- 如原始内容的权利人认为本项目收录方式不妥，请通过 Issue 联系，我们会及时下架或调整相关内容。
