# 產生 me/assets.json：精簡版「美女素材下載到手機」用的清單（路徑 → 檔案指紋）。素材有增減或修改後要重新執行一次。
import hashlib, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIRS = ["me/qing", "me/voice", "me/mm", "me/ml", "me/sx", "me/animals", "me/xq"]
files, total = {}, 0
for d in DIRS:
    for base, _, names in os.walk(os.path.join(ROOT, d)):
        for n in sorted(names):
            if n.startswith(".") or not n.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".mp4", ".m4a", ".mp3", ".aac", ".json")): continue
            p = os.path.join(base, n); rel = os.path.relpath(p, ROOT).replace(os.sep, "/")
            b = open(p, "rb").read(); files[rel] = hashlib.md5(b).hexdigest()[:10]; total += len(b)
json.dump({"bytes": total, "files": dict(sorted(files.items()))}, open(os.path.join(ROOT, "me/assets.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print(len(files), "files", round(total / 1048576, 1), "MB")
