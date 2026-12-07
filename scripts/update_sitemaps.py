#!/usr/bin/env python3
"""Complete Hugo's sitemaps with catalog lectures and Git-based modification dates.

Run after Hugo: python3 scripts/update_sitemaps.py public
Requires full Git history, as configured in the Pages workflow. Uses only stdlib.
"""

import argparse
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
import subprocess
from urllib.parse import urljoin, urlsplit
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]
NS = "http://www.sitemaps.org/schemas/sitemap/0.9"
ET.register_namespace("", NS)
ET.register_namespace("xhtml", "http://www.w3.org/1999/xhtml")


def tag(name):
    return f"{{{NS}}}{name}"


def git_lastmod(*paths):
    # Commit time, never checkout time or the build clock. Include lecture assets
    # because JS, data, and images can change the lesson without changing index.html.
    result = subprocess.check_output(
        ["git", "log", "-1", "--format=%cI", "--", *paths],
        cwd=ROOT, text=True,
    ).strip()
    if not result:
        raise ValueError(f"No Git history for {paths}")
    return result


def set_lastmod(element, value):
    child = element.find(tag("lastmod"))
    if child is None:
        child = ET.SubElement(element, tag("lastmod"))
    child.text = value


def newest(values):
    return max(values, key=datetime.fromisoformat)


def write_xml(path, root):
    ET.indent(root)
    ET.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)


class CatalogLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()

    def handle_starttag(self, name, attrs):
        attrs = dict(attrs)
        if name == "a" and attrs.get("href"):
            self.links.add(attrs["href"])


def update_sitemaps(destination):
    index_path = destination / "sitemap.xml"
    index = ET.parse(index_path).getroot()
    maps = list(index.findall(tag("sitemap")))
    if not maps:
        raise ValueError("Expected Hugo's multilingual sitemap index")
    first_url = maps[0].findtext(tag("loc"))
    base = urljoin(first_url, "/")
    lecture_map_url = urljoin(base, "presentations/sitemap.xml")
    lecture_urls = set()
    generation_lastmod = git_lastmod(
        "config.yaml", "layouts/sitemap.xml", "layouts/partials/sitemap",
        "scripts/update_sitemaps.py",
    )

    for entry in maps:
        map_url = entry.findtext(tag("loc"))
        if map_url == lecture_map_url:
            # Keep rerunning the postprocessor idempotent.
            index.remove(entry)
            continue
        relative = urlsplit(map_url).path.lstrip("/")
        language = Path(relative).parts[0]
        map_path = destination / relative
        sitemap = ET.parse(map_path).getroot()
        for page in sitemap.findall(tag("url")):
            url = page.findtext(tag("loc"))
            path = urlsplit(url).path
            if path in (f"/{language}/", f"/{language}/teaching/"):
                content = f"content/{language}/"
                content += "_index.md" if path == f"/{language}/" else "teaching/_index.md"
                # Both pages render the shared teaching catalog. The home page's
                # date must not be inherited from an unrelated dated About page.
                dependencies = [
                    content, "data/teaching.yaml", "assets/teaching",
                    "layouts/partials/teaching-catalog.html",
                    "layouts/partials/teaching-card.html",
                ]
                dependencies.append(
                    "layouts/partials/home_info.html" if path == f"/{language}/"
                    else "layouts/shortcodes/teaching.html"
                )
                set_lastmod(page, git_lastmod(*dependencies))

        catalog = CatalogLinks()
        catalog.feed((destination / language / "teaching/index.html").read_text())
        for link in catalog.links:
            url = urljoin(base, link)
            parsed = urlsplit(url)
            parts = parsed.path.strip("/").split("/")
            if (parsed.netloc == urlsplit(base).netloc and len(parts) == 2
                    and parts[0] == "presentations" and not parsed.query and not parsed.fragment):
                lecture_urls.add(url.rstrip("/") + "/")

        dates = [p.text for p in sitemap.findall(f"{tag('url')}/{tag('lastmod')}")]
        # Index lastmod describes the sitemap itself, including URL removals
        # and changes to generation rules, rather than only its newest page.
        set_lastmod(entry, newest(dates + [
            generation_lastmod, git_lastmod(f"content/{language}"),
        ]))
        write_xml(map_path, sitemap)

    lectures = ET.Element(tag("urlset"))
    for url in sorted(lecture_urls):
        relative = urlsplit(url).path.lstrip("/")
        if not (destination / relative / "index.html").is_file():
            raise ValueError(f"Catalog lecture is missing from the build: {url}")
        page = ET.SubElement(lectures, tag("url"))
        ET.SubElement(page, tag("loc")).text = url
        set_lastmod(page, git_lastmod(f"static/{relative}"))
    if not lecture_urls:
        raise ValueError("No local lectures found in teaching catalogs")
    write_xml(destination / "presentations/sitemap.xml", lectures)
    entry = ET.SubElement(index, tag("sitemap"))
    ET.SubElement(entry, tag("loc")).text = lecture_map_url
    set_lastmod(entry, newest([
        generation_lastmod, git_lastmod("data/teaching.yaml"),
        *(p.text for p in lectures.findall(f"{tag('url')}/{tag('lastmod')}")),
    ]))
    write_xml(index_path, index)
    print(f"Updated {len(index)} sitemaps; included {len(lecture_urls)} lectures.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, nargs="?", default=Path("public"))
    update_sitemaps(parser.parse_args().destination.resolve())
