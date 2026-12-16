# -*- coding: utf-8 -*-
"""
从 yj.wiki（Ghost 站点）的公开 Content API 拉取全部文章，保存为 posts_all.json。

用法：
    YJ_API_KEY=<Content API Key> python fetch_posts.py

说明：
- Content API Key 可在该站前端脚本中找到（Ghost 的 /ghost/api/content/ 接口本就面向公开读者）。
- 仓库已附带解析好的 yj_parsed.json，正常复现数据不需要执行本脚本。
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

SITE = 'https://yj.wiki'
KEY = os.environ.get('YJ_API_KEY', '')
OUT = 'posts_all.json'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (yijing-archive)'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))


def main():
    if not KEY:
        sys.exit('请先设置环境变量 YJ_API_KEY（yj.wiki 的 Ghost Content API Key）')
    posts, page = [], 1
    while True:
        q = urllib.parse.urlencode({'key': KEY, 'limit': 15, 'page': page, 'include': 'html'})
        data = get(f'{SITE}/ghost/api/content/posts/?{q}')
        posts.extend(data['posts'])
        meta = data.get('meta', {}).get('pagination', {})
        print(f"page {page}/{meta.get('pages', '?')}: {len(posts)} posts")
        if not meta.get('next'):
            break
        page += 1
        time.sleep(0.5)
    json.dump({'posts': posts}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    print('saved', OUT, len(posts))


if __name__ == '__main__':
    main()
