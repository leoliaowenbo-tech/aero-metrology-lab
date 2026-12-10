import re
import os

PUBLIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")
PAGE_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "src", "app", "page.tsx")

with open(PAGE_PATH, "r", encoding="utf-8") as f:
    content = f.read()

# find all '/foo.bar'
matches = re.findall(r"['\"](/[\w\.-]+\.(?:svg|jpg|png))['\"]", content)
unique_matches = sorted(set(matches))

print(f"Total distinct image assets referenced in page.tsx: {len(unique_matches)}")
missing = []
for m in unique_matches:
    filename = m.lstrip("/")
    filepath = os.path.join(PUBLIC_DIR, filename)
    exists = os.path.exists(filepath)
    size = os.path.getsize(filepath) if exists else 0
    status = "OK" if exists and size > 100 else ("BROKEN (empty/corrupt)" if exists else "MISSING")
    print(f"  {m:35} -> {status} ({size} bytes)")
    if status != "OK":
        missing.append((m, status))

if not missing:
    print("\nALL 100% OF REFERENCED IMAGE ASSETS EXIST AND ARE VALID!")
else:
    print(f"\nFound {len(missing)} problematic assets:")
    for m, s in missing:
        print(f"  {m}: {s}")
