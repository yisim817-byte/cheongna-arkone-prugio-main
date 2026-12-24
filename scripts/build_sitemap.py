"""sitemap.xml lastmod · JSON-LD dateModified · llms.txt 를 한 날짜 기준으로 맞춘다.

날짜 = 그 HTML 파일의 git 최종 커밋일(한국시간). 아직 커밋하지 않은 변경이 있으면 오늘(한국시간).
사용: 페이지를 고친 뒤 커밋 직전에  python scripts/build_sitemap.py
확인: 커밋한 뒤                    python scripts/build_sitemap.py --check   (어긋나면 종료코드 1)
표준 라이브러리만 쓴다. 네트워크 · 배포 동작 없음.
"""
import html
import os
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://www.xn--oi2bj1bg5twzasy72kx8fj1ipxj.site"
KST = timezone(timedelta(hours=9))


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                          check=True, env={**os.environ, "TZ": "Asia/Seoul"}).stdout.strip()


def read(p):
    return (ROOT / p).read_bytes().decode("utf-8").replace("\r\n", "\n")


def page_date(name):
    if git("status", "--porcelain", "--", name):
        return datetime.now(KST).date().isoformat()
    stamp = git("log", "-1", "--format=%ct", "--", name)
    return datetime.fromtimestamp(int(stamp), KST).date().isoformat()


def main():
    check = "--check" in sys.argv
    out, bad, lines = {}, [], []
    sm = read("sitemap.xml")
    for path in re.findall(r"<loc>" + re.escape(SITE) + r"(/[^<]*)</loc>", sm):
        if "." in path:
            continue  # image:loc
        name = "index.html" if path == "/" else path[1:] + ".html"
        t = read(name)
        if "noindex" in re.search(r'<meta content="([^"]*)" name="robots"', t)[1]:
            bad.append(f"{path}: noindex 인데 sitemap 에 있음")
        d = page_date(name)
        new = re.sub(r'("dateModified":")[^"]*', r"\g<1>" + d, t)
        if '"dateModified"' not in new:
            bad.append(f"{path}: dateModified 없음")
        if new != t:
            d = datetime.now(KST).date().isoformat()  # 날짜를 고치면 오늘 바뀐 쪽이 된다
            new = re.sub(r'("dateModified":")[^"]*', r"\g<1>" + d, t)
            out[name] = new
        sm = re.sub("(<loc>" + re.escape(SITE + path) + r"</loc><lastmod>)[^<]*", r"\g<1>" + d, sm)
        title = html.unescape(re.search(r"<title>(.*?)</title>", new)[1])
        desc = html.unescape(re.search(r'<meta content="([^"]*)" name="description"', new)[1])
        lines.append((d, f"- [{title}]({SITE}{path}): {desc}"))
    out["sitemap.xml"] = sm
    out["llms.txt"] = ("# 청라 아크원 푸르지오\n"
                       "청라 아크원 푸르지오는 인천광역시 서해구 청라동 86-1번지 주상복합용지 M5BL의 단지입니다.\n"
                       f"기준일 {max(d for d, _ in lines)}\n대표번호 1833-3872\n" + "\n".join(x for _, x in lines) + "\n")
    for name, text in out.items():
        if text != read(name):
            if check:
                bad.append(f"{name}: 날짜 또는 목록이 어긋남")
            else:
                (ROOT / name).write_bytes(text.encode("utf-8"))
                print("고침", name)
    print("\n".join(bad) if bad else f"OK {len(lines)}쪽")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
