# -*- coding: utf-8 -*-
"""Parse yj.wiki main posts (64 hexagrams) into structured JSON aligned with canon.json."""
import json, re, html as H
import zhconv

SRC = 'posts_all.json'

HEADS = {
    '梅花易数断': 'meihua',
    '《断易天机》解': 'duanyi', '断易天机': 'duanyi',
    '北宋易学家邵雍解': 'shaoyong', '邵雍河洛理数解卦': 'shaoyong',
    '台湾国学大儒傅佩荣解': 'fupeirong', '傅佩荣解卦手册': 'fupeirong',
    '传统卦象解说': 'chuantong', '卦象解说': 'chuantong',
    '台湾张铭仁解卦': 'zhang',
    '综合评点': 'zonghe', '综合译文': 'zonghe',
    '六十四金钱课': 'jinqian',
}
LINE_RE = re.compile(r'^(初[六九]|[六九][二三四五]|上[六九]|用[六九])[，：,:]\s*')


def conv(s):
    return zhconv.convert(s, 'zh-cn')


def blocks_of(h):
    out = []
    h = re.sub(r'(?:<br\s*/?>\s*)+(?=<strong>)', '</p><p>', h or '')
    for m in re.finditer(r'<(p|h\d|li|blockquote)[^>]*>(.*?)</\1>', h, re.S):
        inner = m.group(2)
        b = ('<strong>' in inner) or ('<b>' in inner)
        t = re.sub(r'<br\s*/?>', ' ', inner)
        t = re.sub(r'<[^>]+>', '', t)
        t = H.unescape(t).replace('\xa0', ' ').strip()
        t = re.sub(r'\s+', ' ', t)
        if t:
            out.append({'b': b, 't': t})
    return out


def strip_tr(t):
    """Remove leading 译文 markers."""
    t = re.sub(r'^译\s*文\s*[：:]\s*', '', t)
    t = re.sub(r'^译文\s*', '', t)
    return t.strip()


def split_xiang_tr(t):
    """Split a block that may contain both 小象原文 and 译文."""
    m = re.search(r'译\s*文\s*[：:]?', t)
    if m:
        return t[:m.start()].strip(), strip_tr(t[m.start():])
    return t.strip(), ''


def clean_xiang(t):
    t = re.sub(r'^《?象》?\s*曰\s*[：:，,]?\s*', '', t.strip())
    t = t.strip('“”" ')
    return t


def parse_items(blks):
    """blocks -> list of {k, v}; merges continuation lines into previous value."""
    items = []
    for b in blks:
        t = b['t']
        m = re.match(r'^([\u4e00-\u9fa5A-Za-z0-9]{2,6})\s*[：:]\s*(.*)$', t)
        if m and len(m.group(1)) <= 6:
            items.append({'k': m.group(1), 'v': m.group(2).strip()})
        else:
            if items:
                items[-1]['v'] = (items[-1]['v'] + ' ' + t).strip()
            else:
                items.append({'k': '', 'v': t})
    return items


def heading_of(t):
    tt = re.sub(r'[：:。\s]+$', '', t.strip())
    if tt in HEADS:
        return HEADS[tt]
    tt2 = re.sub(r'[《》\s]', '', tt)
    for k, v in HEADS.items():
        if re.sub(r'[《》\s]', '', k) == tt2:
            return v
    return None


def parse_post(p):
    bl = blocks_of(p['html'])
    n = len(bl)
    res = {'gua_tr': '', 'tuan_tr': '', 'daxiang_tr': '', 'lines': [], 'extras': {}}

    # locate structural anchors
    idx_gua = idx_tuan = idx_daxiang = None
    idx_first_line = None
    for i, x in enumerate(bl):
        t = x['t']
        if idx_gua is None and x['b'] and ('原文' in t[:8] or t.startswith('《')):
            idx_gua = i
    for i, x in enumerate(bl):
        if i <= (idx_gua or 0):
            continue
        t = x['t']
        if idx_tuan is None and x['b'] and re.match(r'^《?彖》?\s*曰', t):
            idx_tuan = i
        if idx_daxiang is None and x['b'] and re.match(r'^《?象》?\s*曰', t):
            idx_daxiang = i
        if idx_daxiang is not None and idx_first_line is None and x['b'] and LINE_RE.match(t) and t not in HEADS:
            idx_first_line = i
            break

    def next_tr(start):
        for j in range(start + 1, min(start + 4, n)):
            t = bl[j]['t']
            if '译文' in t[:6] or t.startswith('译文'):
                return strip_tr(t)
        return ''

    if idx_gua is not None:
        res['gua_tr'] = next_tr(idx_gua)
    if idx_tuan is not None:
        res['tuan_tr'] = next_tr(idx_tuan)
    else:
        # 彖传原文缺失时，取含“《彖传》说”的译文段
        hi = idx_daxiang if idx_daxiang is not None else (idx_first_line if idx_first_line is not None else n)
        for j in range((idx_gua or 0) + 1, hi):
            if '《彖传》说' in bl[j]['t']:
                res['tuan_tr'] = strip_tr(bl[j]['t'])
                break
    if idx_daxiang is not None:
        res['daxiang_tr'] = next_tr(idx_daxiang)

    # lines
    i = idx_first_line
    while i is not None and i < n:
        x = bl[i]
        t = x['t']
        if not (x['b'] and LINE_RE.match(t)):
            break
        title = LINE_RE.match(t).group(1)
        raw = t[LINE_RE.match(t).end():].strip()
        line = {'title': title, 'yj_text': raw, 'tr': '', 'xiang': '', 'xiang_tr': ''}
        j = i + 1
        while j < n:
            y = bl[j]
            tt = y['t']
            if y['b'] and (LINE_RE.match(tt) or heading_of(tt) or re.match(r'^《?文言》?', tt)):
                break
            is_tr = ('译文' in tt[:6])
            if is_tr:
                rest = strip_tr(tt)
                m2 = re.search(r'《?象》?\s*曰', rest)
                if m2 and m2.start() > 0:
                    pre = rest[:m2.start()].strip()
                    post = rest[m2.start():]
                    if pre:
                        line['tr'] = (line['tr'] + ' ' + pre).strip()
                    pt, ptr = split_xiang_tr(post)
                    line['xiang'] = clean_xiang(pt)
                    if ptr:
                        line['xiang_tr'] = ptr
                elif line['xiang'] and not line['xiang_tr']:
                    line['xiang_tr'] = rest
                elif not line['tr']:
                    line['tr'] = rest
                elif rest:
                    line['tr'] += ' ' + rest
            else:
                mx = re.match(r'^《?象》?\s*曰', tt)
                if mx:
                    xt, xtr = split_xiang_tr(tt)
                    line['xiang'] = clean_xiang(xt)
                    if xtr:
                        line['xiang_tr'] = xtr
                elif line['tr'] and not line['xiang']:
                    line['tr'] += ' ' + tt
                elif line['xiang'] and not line['xiang_tr']:
                    line['xiang_tr'] = tt
                elif line['xiang']:
                    line['xiang_tr'] += ' ' + tt
            j += 1
        res['lines'].append(line)
        i = j
        if i < n and not (bl[i]['b'] and LINE_RE.match(bl[i]['t'])):
            break

    # extras: find heading blocks
    heads = []
    for i, x in enumerate(bl):
        if x['b']:
            h = heading_of(x['t'])
            if h and h != 'jinqian' or (h == 'jinqian' and len(x['t']) < 12):
                if h:
                    heads.append((i, h))
    # skip a heading found inside the line-section region (should not happen)
    for k, (i, h) in enumerate(heads):
        end = heads[k + 1][0] if k + 1 < len(heads) else n
        seg = bl[i + 1:end]
        if h == 'jinqian':
            res['extras']['jinqian'] = [{'k': '', 'v': s['t']} for s in seg]
            # split 主卦断 / 断曰
            d = {}
            for s in seg:
                m = re.match(r'^(主卦断|断曰)\s*[：:]\s*(.*)$', s['t'])
                if m:
                    d['主卦断' if m.group(1) == '主卦断' else '断曰'] = m.group(2)
            res['extras']['jinqian'] = d
        elif h in ('meihua', 'fupeirong', 'zhang', 'chuantong'):
            res['extras'][h] = parse_items(seg)
        else:
            res['extras'][h] = [s['t'] for s in seg]
    return res


def main():
    d = json.load(open(SRC, encoding='utf-8'))
    posts = d['posts']
    main_posts = [p for p in posts if any(t['name'] in ('易经上经', '易经下经') for t in p.get('tags', []))]

    def num(p):
        m = re.match(r'\s*(\d+)', p['title'])
        return int(m.group(1)) if m else 999
    main_posts.sort(key=num)

    out = []
    for p in main_posts:
        no = num(p)
        r = parse_post(p)
        r['no'] = no
        r['yj_title'] = p['title']
        r['slug'] = p['slug']
        out.append(r)

    json.dump(out, open('yj_parsed.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    # coverage report
    print('parsed', len(out))
    for r in out:
        ex = r['extras']
        miss = []
        if not r['gua_tr']: miss.append('gua_tr')
        if not r['tuan_tr']: miss.append('tuan_tr')
        if not r['daxiang_tr']: miss.append('daxiang_tr')
        if len(r['lines']) not in (6, 7): miss.append('lines=%d' % len(r['lines']))
        for ln in r['lines']:
            if not ln['tr']: miss.append('tr:' + ln['title'])
            if not ln['xiang_tr']: miss.append('xtr:' + ln['title'])
        for k in ('meihua', 'duanyi', 'shaoyong', 'fupeirong', 'chuantong', 'zhang', 'zonghe'):
            if k not in ex or not ex[k]: miss.append('ex:' + k)
        if miss:
            print(r['no'], r['yj_title'][:12], '->', miss)


if __name__ == '__main__':
    main()
