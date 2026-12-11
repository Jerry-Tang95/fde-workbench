# -*- coding: utf-8 -*-
"""Build the single-file 2027 annual plan HTML."""
import base64
import io
import os

from PIL import Image

BASE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(BASE)
ASSETS = os.path.join(BASE, 'assets')
OUT = os.path.join(ROOT, '2027年度工作计划.html')


def data_uri(path, max_width=1200, quality=82):
    img = Image.open(path)
    if img.mode not in ('RGB', 'RGBA'):
        img = img.convert('RGB')
    if img.width > max_width:
        ratio = max_width / img.width
        img = img.resize((max_width, int(img.height * ratio)), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format='WEBP', quality=quality, method=6)
    b64 = base64.b64encode(buf.getvalue()).decode('ascii')
    print(f'{os.path.basename(path)}: {img.width}x{img.height}, {len(buf.getvalue()) / 1024:.1f} KB webp')
    return f'data:image/webp;base64,{b64}'


def main():
    with open(os.path.join(BASE, 'template.html'), encoding='utf-8') as f:
        template = f.read()
    with open(os.path.join(BASE, 'styles.css'), encoding='utf-8') as f:
        css = f.read()
    with open(os.path.join(BASE, 'app.js'), encoding='utf-8') as f:
        js = f.read()

    images = {
        '{{IMG_LEAD_MAIN}}': os.path.join(ASSETS, 'lead-app-main.png'),
        '{{IMG_LEAD_MAPPING}}': os.path.join(ASSETS, 'lead-mapping.png'),
        '{{IMG_FDE_DASH}}': os.path.join(os.path.dirname(ROOT), '04_截图', 'shot_dashboard.png'),
    }

    html = template.replace('{{CSS}}', css).replace('{{JS}}', js)
    for placeholder, path in images.items():
        if not os.path.exists(path):
            raise SystemExit(f'Missing image: {path}')
        html = html.replace(placeholder, data_uri(path))

    if '{{' in html:
        leftovers = [line.strip() for line in html.splitlines() if '{{' in line]
        raise SystemExit('Unreplaced placeholders:\n' + '\n'.join(leftovers[:10]))

    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'\nBuilt: {OUT}')
    print(f'Size: {os.path.getsize(OUT) / 1024:.1f} KB')


if __name__ == '__main__':
    main()
