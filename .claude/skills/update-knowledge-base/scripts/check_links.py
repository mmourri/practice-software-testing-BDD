"""Check every relative Markdown link and #section link in a knowledge-base folder.

Usage: python3 -I check_links.py <knowledge-base dir>
Prints one line per broken link, then "links checked: N broken: M".
Exit code 1 when anything is broken.
"""
import pathlib
import re
import sys

LINK = re.compile(r"\]\(([^)#\s]+\.md)?(#[^)\s]+)?\)")


def slug(heading: str) -> str:
    """GitHub-style anchor: lower case, punctuation dropped, spaces to hyphens."""
    heading = re.sub(r"[^\w\- ]", "", heading.strip().lower())
    return heading.replace(" ", "-")


def anchors(path: pathlib.Path) -> set:
    found, fence = set(), False
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("```"):
            fence = not fence
        elif not fence and re.match(r"^#{1,6} ", line):
            found.add(slug(re.sub(r"^#+", "", line)))
    return found


def main() -> int:
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    cache, checked, broken = {}, 0, 0
    for doc in sorted(root.rglob("*.md")):
        for match in LINK.finditer(doc.read_text(encoding="utf-8")):
            target, anchor = match.group(1), match.group(2)
            if not target and not anchor:
                continue
            checked += 1
            path = (doc.parent / target).resolve() if target else doc.resolve()
            if not path.exists():
                print(f"MISSING FILE  {doc.relative_to(root)} -> {target}")
                broken += 1
                continue
            if anchor:
                if path not in cache:
                    cache[path] = anchors(path)
                if anchor[1:] not in cache[path]:
                    print(f"BAD SECTION   {doc.relative_to(root)} -> {target or ''}{anchor}")
                    broken += 1
    print(f"links checked: {checked} broken: {broken}")
    return 1 if broken else 0


if __name__ == "__main__":
    sys.exit(main())
