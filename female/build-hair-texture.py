"""Generate reproducible hair texture derivatives from the licensed 04saken source PNGs (Pillow)."""
from PIL import Image
from pathlib import Path
import base64,json
here=Path(__file__).resolve().parent
size=(1024,1024)
im=Image.open(here/'source/o4saken_long01.png').convert('RGBA')
im.thumbnail(size,Image.Resampling.LANCZOS)
assert im.size==size
im.save(here/'hair-long-detail.png',optimize=True)
(here/'hair-alpha.bin').write_bytes(im.getchannel('A').tobytes())
n=Image.open(here/'source/o4saken_long01_nrm.png').convert('RGB')
n.thumbnail(size,Image.Resampling.LANCZOS)
n.save(here/'hair-long-normal.png',optimize=True)
def inline(name):
    return json.dumps('data:image/png;base64,'+base64.b64encode((here/name).read_bytes()).decode())
(here/'hair-texture.js').write_text('const LONG_HAIR_TEXTURE = '+inline('hair-long-detail.png')+';\nconst LONG_HAIR_NORMAL = '+inline('hair-long-normal.png')+';\n',encoding='utf8')
