"""Checks that need no browser: python -m pytest"""
import re
from html.parser import HTMLParser
from pathlib import Path

import pytest

ROOT = Path(__file__).parent.parent
PAGE = (ROOT / "index.html").read_text(encoding="utf-8")
CSS = (ROOT / "style.css").read_text(encoding="utf-8")


class Tags(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found = []

    def handle_starttag(self, tag, attrs):
        self.found.append((tag, dict(attrs)))


@pytest.fixture(scope="module")
def tags():
    parser = Tags()
    parser.feed(PAGE)
    return parser.found


def test_every_local_file_exists(tags):
    links = [a[k] for _, a in tags for k in ("src", "href", "srcset") if k in a]
    links += re.findall(r"url\(([^)]+)\)", CSS)
    local = [x for x in links if not re.match(r"https?:|mailto:|#", x)]
    assert len(local) > 10
    assert [x for x in local if not (ROOT / x).is_file()] == []


def test_every_jump_link_has_a_target(tags):
    ids = [a["id"] for _, a in tags if "id" in a]
    assert len(ids) == len(set(ids))
    jumps = {a["href"][1:] for _, a in tags if a.get("href", "").startswith("#")}
    assert jumps <= set(ids)


def test_every_picture_has_alt_text_and_a_size(tags):
    pictures = [a for tag, a in tags if tag == "img"]
    assert pictures and all({"alt", "width", "height"} <= a.keys() for a in pictures)


def test_script_ids_exist_in_the_page(tags):
    ids = {a["id"] for _, a in tags if "id" in a}
    used = set(re.findall(r"'#([a-z][\w-]*)'", (ROOT / "script.js").read_text(encoding="utf-8")))
    assert used and used <= ids


def test_no_leftover_template_code():
    assert "{{" not in PAGE and "_blob" not in PAGE


def test_no_phone_number():
    text = re.sub(r"<pre.*?</pre>", "", PAGE, flags=re.S)
    assert not re.search(r"\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b", text)
