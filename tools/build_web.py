# -*- coding: utf-8 -*-
import json, glob, importlib.util, os, sys

base = json.load(open('hex_base.json', encoding='utf-8'))
_yj = {x['no']: x for x in json.load(open('yj_parsed.json', encoding='utf-8'))}
for _h in base:
    _h['yj_title'] = _yj[_h['no']]['yj_title']
    _h['yj_slug'] = _yj[_h['no']].get('slug', '')
PACK = {}
for f in sorted(glob.glob('packs/pack_*.py')):
    spec = importlib.util.spec_from_file_location('p', f)
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    for k, v in m.PACK.items():
        assert k not in PACK, ('dup', k)
        PACK[k] = v
missing = [i for i in range(1, 65) if i not in PACK]
assert not missing, missing
# AI 解析总结（概览最前展示）：AI 综合经传、象意图与人生解读生成，仅供参考
_spec = importlib.util.spec_from_file_location('ai_notes', 'ai_notes.py')
_ai = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_ai)
AI = _ai.AI_NOTES
assert sorted(AI.keys()) == list(range(1, 65)), 'ai_notes 必须覆盖 1..64'
for _n, _an in AI.items():
    for _k in ('k', 's', 'tags', 'a'):
        assert _an.get(_k), (_n, _k)
    assert 2 <= len(_an['s']) <= 200 and len(_an['tags']) >= 3, _n
out = []
for h in base:
    p = PACK[h['no']]
    for key in ('tone', 'theme', 'gist', 'strategy', 'pros', 'cons', 'watch', 'basis', 'd'):
        assert p.get(key), (h['no'], key)
    assert len(p['els']) >= 3 and p.get('title') and p.get('chain'), h['no']
    for dk in ('overall', 'career', 'wealth', 'love', 'social', 'study', 'health', 'decision', 'timing'):
        assert p['d'].get(dk), (h['no'], dk)
    h['xiangyi'] = dict(title=p['title'], chain=p['chain'],
                        els=[dict(n=e[0], pos=e[1], x=e[2], y=e[3], m=e[4], r=e[5]) for e in p['els']])
    h['life'] = dict(tone=p['tone'], theme=p['theme'], gist=p['gist'], strategy=p['strategy'], pros=p['pros'],
                     cons=p['cons'], watch=p['watch'], basis=p['basis'], d=p['d'])
    an = AI[h['no']]
    h['ai'] = dict(k=an['k'], s=an['s'], tags=an['tags'], a=an['a'])
    out.append(h)
js = '/* 自动生成：周易六十四卦数据（经文底本：维基文库校勘本；译文/解说：yj.wiki；象意图：yj.wiki 现代绘制；ai 字段为 AI 综合解析，仅供参考） */\nwindow.YJ_HEX = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
os.makedirs('../yijing-web/data', exist_ok=True)
open('../yijing-web/data/hexagrams.js', 'w', encoding='utf-8').write(js)
print('written hexagrams.js', len(js), 'bytes;', len(out), 'hexagrams')
