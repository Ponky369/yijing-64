# -*- coding: utf-8 -*-
"""Build hex_base.json: canon (authoritative text) + yj.wiki (translations & traditional commentaries)
   + programmatic verification of King Wen order / trigram bits / palace / shi-ying / najia."""
import json, re, sys
import zhconv

C = lambda s: zhconv.convert(s.replace('乾', '〔QIAN〕'), 'zh-cn').replace('〔QIAN〕', '乾') if s else s

# ---------------- trigram metadata (先天 / 后天 两套口径分列) ----------------
TRIGRAMS = {
    '乾': dict(sym='☰', nature='天', bits=[1, 1, 1], xt_no=1, ht_no=6, wuxing='金', xt_dir='南', ht_dir='西北',
              family='父', body='首', animal='马', virtue='健', xt_season='', ht_season='秋冬之交',
              xt_pos='先天正南', ht_pos='后天西北'),
    '兑': dict(sym='☱', nature='泽', bits=[1, 1, 0], xt_no=2, ht_no=7, wuxing='金', xt_dir='东南', ht_dir='西',
              family='少女', body='口', animal='羊', virtue='说', xt_season='', ht_season='秋',
              xt_pos='先天东南', ht_pos='后天正西'),
    '离': dict(sym='☲', nature='火', bits=[1, 0, 1], xt_no=3, ht_no=9, wuxing='火', xt_dir='东', ht_dir='南',
              family='中女', body='目', animal='雉', virtue='丽', xt_season='', ht_season='夏',
              xt_pos='先天正东', ht_pos='后天正南'),
    '震': dict(sym='☳', nature='雷', bits=[1, 0, 0], xt_no=4, ht_no=3, wuxing='木', xt_dir='东北', ht_dir='东',
              family='长男', body='足', animal='龙', virtue='动', xt_season='', ht_season='春',
              xt_pos='先天东北', ht_pos='后天正东'),
    '巽': dict(sym='☴', nature='风', bits=[0, 1, 1], xt_no=5, ht_no=4, wuxing='木', xt_dir='西南', ht_dir='东南',
              family='长女', body='股', animal='鸡', virtue='入', xt_season='', ht_season='春夏之交',
              xt_pos='先天西南', ht_pos='后天东南'),
    '坎': dict(sym='☵', nature='水', bits=[0, 1, 0], xt_no=6, ht_no=1, wuxing='水', xt_dir='西', ht_dir='北',
              family='中男', body='耳', animal='豕', virtue='陷', xt_season='', ht_season='冬',
              xt_pos='先天正西', ht_pos='后天正北'),
    '艮': dict(sym='☶', nature='山', bits=[0, 0, 1], xt_no=7, ht_no=8, wuxing='土', xt_dir='西北', ht_dir='东北',
              family='少男', body='手', animal='狗', virtue='止', xt_season='', ht_season='冬春之交',
              xt_pos='先天西北', ht_pos='后天东北'),
    '坤': dict(sym='☷', nature='地', bits=[0, 0, 0], xt_no=8, ht_no=2, wuxing='土', xt_dir='北', ht_dir='西南',
              family='母', body='腹', animal='牛', virtue='顺', xt_season='', ht_season='夏秋之交',
              xt_pos='先天正北', ht_pos='后天西南'),
}
XT_ORDER = ['乾', '兑', '离', '震', '巽', '坎', '艮', '坤']  # 先天八卦序（伏羲序）

# 通行本卦序：以 (上卦, 下卦) 查卦号
KING_WEN = {}
def kw(no, name, up, low):
    KING_WEN[(up, low)] = (no, name)

_TABLE = [
    # 上卦乾
    [(1, '乾'), (10, '履'), (13, '同人'), (25, '无妄'), (44, '姤'), (6, '讼'), (33, '遁'), (12, '否')],
    # 上卦兑
    [(43, '夬'), (58, '兑'), (49, '革'), (17, '随'), (28, '大过'), (47, '困'), (31, '咸'), (45, '萃')],
    # 上卦离
    [(14, '大有'), (38, '睽'), (30, '离'), (21, '噬嗑'), (50, '鼎'), (64, '未济'), (56, '旅'), (35, '晋')],
    # 上卦震
    [(34, '大壮'), (54, '归妹'), (55, '丰'), (51, '震'), (32, '恒'), (40, '解'), (62, '小过'), (16, '豫')],
    # 上卦巽
    [(9, '小畜'), (61, '中孚'), (37, '家人'), (42, '益'), (57, '巽'), (59, '涣'), (53, '渐'), (20, '观')],
    # 上卦坎
    [(5, '需'), (60, '节'), (63, '既济'), (3, '屯'), (48, '井'), (29, '坎'), (39, '蹇'), (8, '比')],
    # 上卦艮
    [(26, '大畜'), (41, '损'), (22, '贲'), (27, '颐'), (18, '蛊'), (4, '蒙'), (52, '艮'), (23, '剥')],
    # 上卦坤
    [(11, '泰'), (19, '临'), (36, '明夷'), (24, '复'), (46, '升'), (7, '师'), (15, '谦'), (2, '坤')],
]
for _ui, _row in enumerate(XT_ORDER):
    for _li, (_no, _nm) in enumerate(_TABLE[_ui]):
        KING_WEN[(_row_up := _ui, _row_low := _li)] = None  # placeholder replaced below
KING_WEN = {}
for ui, row in enumerate(_TABLE):
    for li, (no, nm) in enumerate(row):
        KING_WEN[(XT_ORDER[ui], XT_ORDER[li])] = (no, nm)

# 京房八宫（用于交叉校验；程序另行按“变爻规则”自动生成）
PALACE_TABLE = {
    '乾': ['乾', '姤', '遁', '否', '观', '剥', '晋', '大有'],
    '坎': ['坎', '节', '屯', '既济', '革', '丰', '明夷', '师'],
    '艮': ['艮', '贲', '大畜', '损', '睽', '履', '中孚', '渐'],
    '震': ['震', '豫', '解', '恒', '升', '井', '大过', '随'],
    '巽': ['巽', '小畜', '家人', '益', '无妄', '噬嗑', '颐', '蛊'],
    '离': ['离', '旅', '鼎', '未济', '蒙', '涣', '讼', '同人'],
    '坤': ['坤', '复', '临', '泰', '大壮', '夬', '需', '比'],
    '兑': ['兑', '困', '萃', '咸', '蹇', '谦', '小过', '归妹'],
}
PALACE_NAMES = ['本宫', '一世', '二世', '三世', '四世', '五世', '游魂', '归魂']
PALACE_SHI = [6, 1, 2, 3, 4, 5, 4, 3]
PALACE_ELEM = {'乾': '金', '坎': '水', '艮': '土', '震': '木', '巽': '木', '离': '火', '坤': '土', '兑': '金'}
PALACE_FLIPS = [[], [1], [1, 2], [1, 2, 3], [1, 2, 3, 4], [1, 2, 3, 4, 5], [1, 2, 3, 5], [5]]

# 纳甲：每卦内卦(下)三爻、外卦(上)三爻 的 天干地支
NAJIA = {
    '乾': (['甲子', '甲寅', '甲辰'], ['壬午', '壬申', '壬戌']),
    '坤': (['乙未', '乙巳', '乙卯'], ['癸丑', '癸亥', '癸酉']),
    '震': (['庚子', '庚寅', '庚辰'], ['庚午', '庚申', '庚戌']),
    '巽': (['辛丑', '辛亥', '辛酉'], ['辛未', '辛巳', '辛卯']),
    '坎': (['戊寅', '戊辰', '戊午'], ['戊申', '戊戌', '戊子']),
    '离': (['己卯', '己丑', '己亥'], ['己酉', '己未', '己巳']),
    '艮': (['丙辰', '丙午', '丙申'], ['丙戌', '丙子', '丙寅']),
    '兑': (['丁巳', '丁卯', '丁丑'], ['丁亥', '丁酉', '丁未']),
}
BRANCH_ELEM = {'子': '水', '亥': '水', '寅': '木', '卯': '木', '巳': '火', '午': '火', '申': '金', '酉': '金', '辰': '土', '戌': '土', '丑': '土', '未': '土'}
SHENG = {'木': '火', '火': '土', '土': '金', '金': '水', '水': '木'}  # 我生
KE = {'木': '土', '土': '水', '水': '火', '火': '金', '金': '木'}      # 我克


def relation(palace_elem, other_elem):
    if other_elem == palace_elem:
        return '兄弟'
    if SHENG[other_elem] == palace_elem:
        return '父母'
    if SHENG[palace_elem] == other_elem:
        return '子孙'
    if KE[other_elem] == palace_elem:
        return '官鬼'
    if KE[palace_elem] == other_elem:
        return '妻财'
    raise ValueError


def bits_of(up, low):
    return TRIGRAMS[low]['bits'] + TRIGRAMS[up]['bits']


def flip(bits, lines):
    b = list(bits)
    for ln in lines:
        b[ln - 1] ^= 1
    return b


def main():
    canon = json.load(open('canon.json', encoding='utf-8'))['hexagrams']
    yj = {r['no']: r for r in json.load(open('yj_parsed.json', encoding='utf-8'))}
    assert len(canon) == 64

    # ---------- 1. programmatic self-check of the 8x8 Xiantian matrix ----------
    matrix = []
    for up in XT_ORDER:
        row = []
        for low in XT_ORDER:
            row.append(KING_WEN[(up, low)][1])
        matrix.append(row)
    # expected canonical matrix by upper rows / lower cols
    EXPECT = [
        ['乾', '履', '同人', '无妄', '姤', '讼', '遁', '否'],
        ['夬', '兑', '革', '随', '大过', '困', '咸', '萃'],
        ['大有', '睽', '离', '噬嗑', '鼎', '未济', '旅', '晋'],
        ['大壮', '归妹', '丰', '震', '恒', '解', '小过', '豫'],
        ['小畜', '中孚', '家人', '益', '巽', '涣', '渐', '观'],
        ['需', '节', '既济', '屯', '井', '坎', '蹇', '比'],
        ['大畜', '损', '贲', '颐', '蛊', '蒙', '艮', '剥'],
        ['泰', '临', '明夷', '复', '升', '师', '谦', '坤'],
    ]
    assert matrix == EXPECT, '先天 8x8 矩阵校验失败'
    # every pair unique, numbering 1..64 complete
    nos = sorted(v[0] for v in KING_WEN.values())
    assert nos == list(range(1, 65))

    # ---------- 2. palace / shi-ying by generation rules ----------
    by_bits = {}
    canon_bits = {}
    for h in canon:
        up, low = C(h['upper']), C(h['lower'])
        b = bits_of(up, low)
        assert b == h['bits'], (h['no'], h['name'], up, low, b, h['bits'])
        by_bits[tuple(b)] = C(h['name'])
        canon_bits[C(h['name'])] = b
    gen_map = {}
    for palace in XT_ORDER:
        base = canon_bits[palace]
        for k, fl in enumerate(PALACE_FLIPS):
            b = tuple(flip(base, fl))
            nm = by_bits[b]
            assert nm == PALACE_TABLE[palace][k], (palace, k, nm, PALACE_TABLE[palace][k])
            gen_map[nm] = (palace, k)

    # ---------- 3. build records ----------
    out = []
    missing = []
    for h in canon:
        no = h['no']
        name = C(h['name'])
        up, low = C(h['upper']), C(h['lower'])
        bits = bits_of(up, low)
        assert name == KING_WEN[(up, low)][1] and no == KING_WEN[(up, low)][0], (no, name)
        y = yj[no]
        # gua text: strip leading "卦名：" prefix
        gua = C(h['gua'])
        gua = re.sub(r'^干：', '乾：', gua)
        m = re.match(r'^([^：]{1,4})：(.*)$', gua)
        gua_head, gua_text = (m.group(1), m.group(2)) if m else (name, gua)
        tuan = C(h['tuan']).strip()
        daxiang = C(h['daxiang']).strip()

        # line translations from yj.wiki by position
        yj_lines = y['lines']
        assert len(yj_lines) == len(h['lines']) or (no == 1 and len(yj_lines) == 0), (no, len(yj_lines), len(h['lines']))
        lines = []
        for i, ln in enumerate(h['lines']):
            title = C(ln['title'])
            text = C(ln['text'])
            xiang = C(ln['xiang'])
            if no == 1:
                tr, xtr = MANUAL['乾'][i]
            else:
                tr, xtr = yj_lines[i]['tr'], yj_lines[i]['xiang_tr']
            if not tr:
                tr = MANUAL['家人九三']['tr']
                src_tr = '本应用整理（原站缺）'
            else:
                src_tr = 'yj.wiki'
            lines.append(dict(title=title, pos=i + 1 if i < 6 else 7, text=text, tr=tr, xiang=xiang, xiang_tr=xtr,
                              tr_src=src_tr))
            if not xtr:
                missing.append((no, name, title, 'xiang_tr'))

        def trig(t):
            m = TRIGRAMS[t]
            return dict(name=t, sym=m['sym'], nature=m['nature'], bits=m['bits'], xt_no=m['xt_no'], ht_no=m['ht_no'],
                        wuxing=m['wuxing'], xt_dir=m['xt_dir'], ht_dir=m['ht_dir'], family=m['family'], body=m['body'],
                        animal=m['animal'], virtue=m['virtue'], ht_season=m['ht_season'] or '四季月（土旺）')

        palace, pidx = gen_map[name]
        shi = PALACE_SHI[pidx]
        ying = ((shi + 2) % 6) + 1 if shi <= 3 else shi - 3
        pe = PALACE_ELEM[palace]
        # 纳甲 six lines (1..6)
        nj = NAJIA[low][0] + NAJIA[up][1]
        najia = []
        for i, gz in enumerate(nj):
            br = gz[1]
            el = BRANCH_ELEM[br]
            najia.append(dict(pos=i + 1, ganzhi=gz, elem=el, rel=relation(pe, el), shi=(i + 1 == shi), ying=(i + 1 == ying)))
        # 伏神：本宫卦中该爻六亲 (仅当本卦缺少某六亲时展示，简化为列出本宫对应爻)
        base_bits = canon_bits[palace]
        base_low = [k for k, v in TRIGRAMS.items() if v['bits'] == base_bits[:3]][0]
        base_up = [k for k, v in TRIGRAMS.items() if v['bits'] == base_bits[3:]][0]
        base_nj = NAJIA[base_low][0] + NAJIA[base_up][1]
        base_rel = [relation(pe, BRANCH_ELEM[gz[1]]) for gz in base_nj]
        present = {n['rel'] for n in najia}
        fushen = []
        for i, r in enumerate(base_rel):
            if r not in present:
                fushen.append(dict(pos=i + 1, rel=r, ganzhi=base_nj[i]))
        # trigram pair naming
        if up == low:
            full = f'{up}为{TRIGRAMS[up]["nature"]}'
        else:
            full = f'{TRIGRAMS[up]["nature"]}{TRIGRAMS[low]["nature"]}{name}'

        rec = dict(
            no=no, name=name, glyph=h['glyph'], full=full, upper=trig(up), lower=trig(low), bits=bits,
            binary=''.join(str(b) for b in bits),
            palace=dict(name=palace, elem=pe, type=PALACE_NAMES[pidx], index=pidx, shi=shi, ying=ying),
            najia=najia, fushen=fushen,
            gua=dict(head=gua_head, text=gua_text, tr=y['gua_tr']),
            tuan=dict(text=tuan, tr=y['tuan_tr']),
            daxiang=dict(text=daxiang, tr=y['daxiang_tr']),
            lines=lines,
            wenyan=[C(w['text']) if isinstance(w, dict) and 'text' in w else C(str(w)) for w in (h.get('wenyan') or [])] if no in (1, 2) else [],
            yj=dict(
                jinqian=y['extras'].get('jinqian', {}),
                meihua=[{'k': C(i['k']), 'v': C(i['v'])} for i in y['extras'].get('meihua', [])],
                duanyi=[C(s) for s in y['extras'].get('duanyi', [])],
                shaoyong=[C(s) for s in y['extras'].get('shaoyong', [])],
                fupeirong=[{'k': C(i['k']), 'v': C(i['v'])} for i in y['extras'].get('fupeirong', [])],
                chuantong=[{'k': C(i['k']), 'v': C(i['v'])} for i in y['extras'].get('chuantong', [])],
                zhang=[{'k': C(i['k']), 'v': C(i['v'])} for i in y['extras'].get('zhang', [])],
                zonghe=[C(s) for s in y['extras'].get('zonghe', [])],
            ),
            images=dict(xiangyi=f'assets/img/{no:02d}_xiangyi.jpg', relations=f'assets/img/{no:02d}_relations.jpg',
                        najia=f'assets/img/{no:02d}_najia.jpg'),
        )
        out.append(rec)

    assert len(out) == 64
    json.dump(out, open('hex_base.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('OK hex_base.json:', len(out), 'hexagrams;', sum(len(r['lines']) for r in out), 'lines')
    print('missing xiang_tr:', missing)
    # quick stats
    for r in out[:3]:
        print(r['no'], r['name'], r['full'], r['binary'], r['palace'], [n['rel'] + n['ganzhi'] for n in r['najia']])


MANUAL = {
    '乾': [
        ('初九：龙潜伏于渊下，时机未到，暂不施展作为。', '《象传》说：潜龙勿用，是因为阳爻居于一卦最下位，力量尚微。'),
        ('九二：龙出现在田野上，利于会见德高位尊的大人。', '《象传》说：见龙在田，象征德泽开始普遍施予。'),
        ('九三：君子整日勤勉不懈，到夜晚仍警惕反省；虽有危厉，也不会招致灾祸。', '《象传》说：终日乾乾，是反复践行正道。'),
        ('九四：龙或腾跃而起，或退处深渊，审时而动，没有灾祸。', '《象传》说：或跃在渊，审势而进，故无咎。'),
        ('九五：龙飞翔于天空，利于会见德位兼备的大人。', '《象传》说：飞龙在天，象征大人居位而有所作为。'),
        ('上九：龙飞至穷高极点，物极必反，将有悔恨。', '《象传》说：亢龙有悔，是因为盈满之极不能长久。'),
        ('用九：群龙并见而不以首领先，刚而能柔，吉祥。', '《象传》说：用九，天道之德不居首、不逞强。'),
    ],
    '家人九三': dict(tr='九三：治家过于严厉，家人嗷嗷抱怨，虽有悔恨、危厉，结果仍吉；若妇人孩子嬉笑无度、失去节制，最终会带来羞辱。'),
}

if __name__ == '__main__':
    main()
