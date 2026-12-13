import re
import sys

sys.path.insert(0, sys.argv[3])
from fontTools import subset
from fontTools.ttLib import TTFont

RANGES = r"[　-〿一-鿿＀-￯]"
text = open("src/i18n/zh.ts", encoding="utf-8").read()
chars = "".join(sorted(set(re.findall(RANGES, text))))
options = subset.Options()
options.layout_features = []
options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
font = TTFont(sys.argv[1])
engine = subset.Subsetter(options)
engine.populate(text=chars)
engine.subset(font)
font.save(sys.argv[2])
print(len(chars), "glyphs")
