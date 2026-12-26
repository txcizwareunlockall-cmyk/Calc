# Makes the small picture the website uses for each game: python3 kit/tile.py games/<slug>
import sys, os
from PIL import Image
for d in sys.argv[1:]:
    p = os.path.join(d, 'icon-512.png')
    if os.path.exists(p): Image.open(p).convert('RGBA').resize((400, 400), Image.LANCZOS).save(os.path.join(d, 'tile.webp'), quality=86, method=6)
