"""Optional reproducible derivative from the licensed 04saken source PNG (Pillow)."""
from PIL import Image
from pathlib import Path
import base64,json
here=Path(__file__).resolve().parent
im=Image.open(here/'source/o4saken_long01.png').convert('RGBA')
im.thumbnail((1024,1024),Image.Resampling.LANCZOS)
assert im.size==(1024,1024)
im.save(here/'hair-long-detail.png',optimize=True)
(here/'hair-alpha.bin').write_bytes(im.getchannel('A').tobytes())
(here/'hair-texture.js').write_text('const LONG_HAIR_TEXTURE = '+json.dumps('data:image/png;base64,'+base64.b64encode((here/'hair-long-detail.png').read_bytes()).decode())+';\n',encoding='utf8')
