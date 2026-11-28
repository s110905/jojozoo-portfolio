#!/usr/bin/env python3
"""匯出作品集「工作產出量」的公開統計：public/public-stats.json。

用法（手動執行，之後再建置與部署）：
    python scripts/export-public-stats.py

只計數，不讀內容：
- 對話整理紀錄：只看路徑上的專案名與日期資料夾（D:\\我的專案\\<專案>\\docs\\conversations\\YYYY-MM-DD\\*.md），
  不開檔。
- git commit：只取日期與 repo 名。commit 訊息只在記憶體裡比對，用來排除 "automated nightly"
  備份 commit，不會輸出。

寫檔前會檢查 JSON：key 必須在白名單內，值只能是整數、YYYY-MM-DD 日期或下方對照表裡的類別名；
出現其他字串就報錯中止，不寫檔。
"""
import glob
import json
import os
import re
import subprocess
import sys

PROJECTS_ROOT = r"D:\我的專案"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "public-stats.json")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
NO_WINDOW = 0x08000000 if os.name == "nt" else 0

# 專案 → 對外類別。對照表由使用者核可（2026-11-28），不在表內的專案歸「其他」。
CATEGORY_MAP = {
    "官網與 SEO": ["99cutezoo-seo", "官方後台維運", "jojozoo-portfolio"],
    "廣告與成效追蹤": ["jojofbAds", "park-performance"],
    "活動與票券系統": ["linegate", "jojozoocart", "BestPrice", "2026夏令營", "kuangsan-ticket",
                "jojozoochildrenplan", "anniversary2026", "父親節訂位管理系統", "nextcuppass",
                "jojozoo-virtual-park"],
    "客服與 AI 自動化": ["99cutezoo-cs", "jojozoo-support", "patrolcat", "groupmate", "threads-scheduler"],
    "內部系統": ["jojozoo-control", "autopos", "erpspider", "momo-reconciliation", "linepay"],
    "影片製作": ["99cutezoo-video"],
    "開發工具與工作流": ["tokenused", "ai-office", "_security", "_專案知識庫", "projectmanagement"],
    "內容與社群": ["overflow", "_marketing", "jojoline"],
}
OTHER = "其他"
# 不計入的專案：私人事務或非工作用途。全域紀錄（~/.claude/conversation-records）同樣不計。
EXCLUDED = {"home-pc", "shopee"}
# 備份與封存目錄，不是工作產出。
SKIP_DIRS = {"_prod_backup_20260808", "linegate-backups", "linegate-releases", "linegate-secrets", ".claude"}

PROJECT_TO_CATEGORY = {p: c for c, ps in CATEGORY_MAP.items() for p in ps}
ALLOWED_CATEGORIES = set(CATEGORY_MAP) | {OTHER}


def counted(project):
    return project not in EXCLUDED and project not in SKIP_DIRS


def collect_records():
    """回傳 [(日期, 專案)]，只用路徑判斷。"""
    out = []
    for p in glob.glob(os.path.join(PROJECTS_ROOT, "*", "docs", "conversations", "*", "*.md")):
        day_dir = os.path.dirname(p)
        day = os.path.basename(day_dir)
        project = os.path.basename(os.path.dirname(os.path.dirname(os.path.dirname(day_dir))))
        if DATE_RE.match(day) and counted(project):
            out.append((day, project))
    return out


def collect_commits():
    """回傳 [(日期, repo)]，排除 automated nightly 備份 commit，依 (repo, hash) 去重。"""
    out, seen = [], set()
    for g in glob.glob(os.path.join(PROJECTS_ROOT, "*", ".git")):
        repo_dir = os.path.dirname(g)
        repo = os.path.basename(repo_dir)
        if not counted(repo):
            continue
        r = subprocess.run(["git", "-C", repo_dir, "log", "--all", "--no-merges", "--format=%h%x1f%ad%x1f%s",
                            "--date=short"], capture_output=True, text=True, encoding="utf-8", errors="ignore",
                           timeout=60, creationflags=NO_WINDOW)
        if r.returncode != 0:
            sys.exit("git log 失敗：%s" % repo)
        for line in r.stdout.splitlines():
            parts = line.split("\x1f")
            if len(parts) != 3 or "automated nightly" in parts[2]:
                continue
            if (repo, parts[0]) in seen:
                continue
            seen.add((repo, parts[0]))
            out.append((parts[1], repo))
    return out


def build():
    records, commits = collect_records(), collect_commits()
    daily, categories = {}, {}
    for day, project in records + commits:
        daily[day] = daily.get(day, 0) + 1
        cat = PROJECT_TO_CATEGORY.get(project, OTHER)
        categories[cat] = categories.get(cat, 0) + 1
    days = sorted(daily)
    return {
        "daily": {d: daily[d] for d in days},
        "totals": {
            "active_days": len(days),
            "records": len(records),
            "commits": len(commits),
            "categories": len(categories),
            "first_date": days[0],
            "last_date": days[-1],
        },
        "categories": dict(sorted(categories.items(), key=lambda kv: (-kv[1], kv[0]))),
    }


TOTALS_KEYS = {"active_days": int, "records": int, "commits": int, "categories": int,
               "first_date": "date", "last_date": "date"}


def is_count(v):
    return isinstance(v, int) and not isinstance(v, bool) and v >= 0


def validate(data):
    """只允許數字、日期、對照表裡的類別名；任何其他字串都中止。"""
    errors = []
    if set(data) != {"daily", "totals", "categories"}:
        errors.append("頂層欄位不符：%s" % sorted(data))
    for k, v in data.get("daily", {}).items():
        if not DATE_RE.match(k) or not is_count(v):
            errors.append("daily 欄位不合法：%r" % k)
    totals = data.get("totals", {})
    if set(totals) != set(TOTALS_KEYS):
        errors.append("totals 欄位不符")
    for k, kind in TOTALS_KEYS.items():
        v = totals.get(k)
        ok = isinstance(v, str) and DATE_RE.match(v) if kind == "date" else is_count(v)
        if not ok:
            errors.append("totals.%s 值不合法" % k)
    for k, v in data.get("categories", {}).items():
        if k not in ALLOWED_CATEGORIES or not is_count(v):
            errors.append("categories 出現未核可的類別或值：%r" % k)
    # 最後再整份掃一次字串，防止結構檢查漏掉的地方夾帶文字。
    def walk(x):
        if isinstance(x, dict):
            for k, v in x.items():
                yield k
                yield from walk(v)
        elif isinstance(x, str):
            yield x
    allowed_strings = ALLOWED_CATEGORIES | {"daily", "totals", "categories"} | set(TOTALS_KEYS)
    for s in walk(data):
        if s not in allowed_strings and not DATE_RE.match(s):
            errors.append("出現不允許的字串：%r" % s)
    if errors:
        sys.exit("public-stats.json 檢查未通過，未寫檔：\n- " + "\n- ".join(errors[:20]))


if __name__ == "__main__":
    data = build()
    validate(data)
    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")
    t = data["totals"]
    print("已寫入 %s｜%d 天｜紀錄 %d｜commit %d｜%d 類｜%s～%s" % (
        OUT, t["active_days"], t["records"], t["commits"], t["categories"], t["first_date"], t["last_date"]))
