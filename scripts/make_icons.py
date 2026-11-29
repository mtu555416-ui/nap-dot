"""Tạo lại toàn bộ biểu tượng & màn khởi động theo giao diện tím (nền tối, điểm nhấn tím).
Hình bát + ngọn lửa lấy từ assets/icon-foreground-1024.png (giữ nguyên nhận diện), chỉ đổi nền.
Chạy: python3 scripts/make_icons.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import os
R = 'android/app/src/main/res'
TOP, BOT = (139, 92, 246), (59, 22, 120)          # #8b5cf6 → #3b1678
DARK = (17, 15, 23)                                 # #110f17 (nền app)
fg = Image.open('assets/icon-foreground-1024.png').convert('RGBA')
motif = fg.crop(fg.getbbox())                        # bát + lửa

def grad(n):
    """Nền chéo tím + quầng sáng mềm phía trên (nơi ngọn lửa)."""
    g = Image.new('RGB', (n, n))
    px = g.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            px[x, y] = tuple(round(TOP[i] + (BOT[i] - TOP[i]) * t) for i in range(3))
    glow = Image.new('L', (n, n), 0)
    ImageDraw.Draw(glow).ellipse((n * .18, n * .02, n * .82, n * .62), fill=110)
    glow = glow.filter(ImageFilter.GaussianBlur(n * .12))
    return Image.composite(Image.new('RGB', (n, n), (196, 181, 253)), g, glow).convert('RGBA')

def place(base, frac_w, cx=.5, top=None):
    n = base.size[0]; w = round(n * frac_w); h = round(motif.size[1] * w / motif.size[0])
    m = motif.resize((w, h), Image.LANCZOS)
    x = round(n * cx - w / 2); y = round(n * top) if top is not None else round((n - h) / 2)
    out = base.copy(); out.alpha_composite(m, (x, y)); return out

BIG = place(grad(1024), .586, top=.167)              # cùng tỉ lệ biểu tượng cũ (bát rộng 58,6%)
MASK = place(grad(1024), .458, top=.24)              # vùng an toàn cho icon maskable
os.makedirs('assets', exist_ok=True)
BIG.save('assets/icon-1024.png'); grad(1024).save('assets/icon-background-1024.png')
for s in (180, 192, 512): BIG.resize((s, s), Image.LANCZOS).save(f'www/icons/icon-{s}.png')
MASK.resize((512, 512), Image.LANCZOS).save('www/icons/maskable-512.png')
for d, s in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    sq = BIG.resize((s, s), Image.LANCZOS); sq.save(f'{R}/mipmap-{d}/ic_launcher.png')
    big = BIG.resize((s * 4, s * 4), Image.LANCZOS); m = Image.new('L', big.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, big.size[0] - 1, big.size[1] - 1), fill=255)
    rnd = Image.new('RGBA', big.size, (0, 0, 0, 0)); rnd.paste(big, (0, 0), m)
    rnd.resize((s, s), Image.LANCZOS).save(f'{R}/mipmap-{d}/ic_launcher_round.png')
# màn khởi động: nền tối của app + quầng tím mờ + bát lửa
for f in [f for f in os.listdir(R) if f.startswith('drawable')]:
    p = f'{R}/{f}/splash.png'
    if not os.path.exists(p): continue
    W, H = Image.open(p).size; bg = Image.new('RGB', (W, H), DARK)
    halo = Image.new('L', (W, H), 0); r = min(W, H) * .34
    ImageDraw.Draw(halo).ellipse((W / 2 - r, H / 2 - r, W / 2 + r, H / 2 + r), fill=150)
    halo = halo.filter(ImageFilter.GaussianBlur(r * .45))
    bg = Image.composite(Image.new('RGB', (W, H), (76, 29, 149)), bg, halo).convert('RGBA')
    w = round(min(W, H) * .41); h = round(motif.size[1] * w / motif.size[0])
    bg.alpha_composite(motif.resize((w, h), Image.LANCZOS), (round((W - w) / 2), round((H - h) / 2)))
    bg.convert('RGB').save(p)
print('done')
# nền icon thích ứng (Android 8+): 108dp mỗi mật độ
G = grad(1024)
for d, s in {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}.items():
    G.resize((s, s), Image.LANCZOS).convert('RGB').save(f'{R}/mipmap-{d}/ic_launcher_background.png')
print('adaptive bg done')
