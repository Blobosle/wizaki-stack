"""Build a Fine Line reader in memory and serve only the generated pages and assets."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import subprocess
import sys
from threading import Lock
from urllib.parse import unquote, urlsplit

from diagrams import diagram


TEMPLATE = Path(__file__).resolve().parents[1] / "template"
MARKDOWN = "markdown-raw_html-raw_tex-raw_attribute+tex_math_single_backslash"
FORMATS = {".md": MARKDOWN, ".markdown": MARKDOWN, ".tex": "latex"}
IMAGES = {".svg": "svg+xml", ".png": "png", ".jpg": "jpeg", ".jpeg": "jpeg",
          ".webp": "webp", ".gif": "gif", ".avif": "avif"}


def pandoc(data, *options):
    return subprocess.run(["pandoc", "--sandbox", *options], input=data,
                          stdout=subprocess.PIPE, check=True).stdout


def nodes(value):
    if isinstance(value, list):
        for item in value:
            yield from nodes(item)
    elif isinstance(value, dict):
        if "t" in value:
            yield value
            yield from nodes(value.get("c"))
        else:
            for item in value.values():
                yield from nodes(item)


def resolve(target, kind, source, routes, public, image_url):
    url = urlsplit(target)
    if kind == "Link" and (url.scheme in ("http", "https", "mailto") or target.startswith("#")):
        return target
    if url.scheme or url.netloc:
        return None
    path = unquote(url.path)
    root = public if path.startswith("/") else source.parent
    file = (root / path.lstrip("/")).resolve()
    if kind == "Link" and file in routes:
        return routes[file] + ("#" + url.fragment if url.fragment else "")
    if kind == "Image" and (file.is_relative_to(source.parent) or file.is_relative_to(public)):
        if file.suffix.lower() in IMAGES and file.is_file():
            return image_url(file)
    return None


def prepare(document, source, routes, public, image_url):
    blocks = document["blocks"]
    meta = document["meta"]
    if "title" not in meta:
        if blocks and blocks[0]["t"] == "Header" and blocks[0]["c"][0] == 1:
            _, attrs, title = blocks.pop(0)["c"]
            meta["title"] = {"t": "MetaInlines", "c": title}
            meta["titleid"] = {"t": "MetaString", "c": attrs[0]}
        else:
            meta["title"] = {"t": "MetaString", "c": source.stem}

    shift = int(any(b["t"] == "Header" and b["c"][0] == 1 for b in blocks))
    for node in nodes(document):
        kind, content = node["t"], node.get("c")
        if kind == "Header":
            content[0] = min(6, content[0] + shift)
        elif kind == "Math" and content[0]["t"] == "DisplayMath":
            # Pandoc keeps equation labels inside the TeX annotation only.
            label = re.search(r"\\label\{([^{}]+)\}", content[1])
            if label:
                content[1] = content[1][:label.start()] + content[1][label.end():]
                node.update(t="Span", c=[[label[1], [], []], [{"t": "Math", "c": content}]])
        elif kind == "CodeBlock":
            attrs, text = content
            html = diagram(text, attrs[1])
            if html:
                node.update(t="RawBlock", c=["html", html])
            elif "diagram" in attrs[1]:
                print(f"{source.name}: unsupported diagram kept as code", file=sys.stderr)
        elif kind in ("Image", "Link"):
            target = content[2][0]
            href = resolve(target, kind, source, routes, public, image_url)
            if href:
                content[2][0] = href
            else:
                print(f"{source.name}: unresolved {kind.lower()} {target}", file=sys.stderr)
                node.update(t="Span", c=content[:2])


def build(files, public=None):
    routes = {file: f"/{i}.html" if i else "/" for i, file in enumerate(files)}
    if not routes or len(routes) != len(files) or any(f.suffix.lower() not in FORMATS for f in files):
        raise ValueError("Supply distinct .md, .markdown or .tex files.")

    assets = {}
    lock = Lock()

    def image_url(file):
        with lock:
            return assets.setdefault(file, f"/image-{len(assets)}{file.suffix.lower()}")

    def render(source):
        data = pandoc(source.read_bytes(), "-f", FORMATS[source.suffix.lower()], "-t", "json")
        document = json.loads(data)
        prepare(document, source, routes, public or source.parent, image_url)
        filename = escape(source.name) if len(files) > 1 else ""
        return pandoc(json.dumps(document).encode(), "-f", "json", "-t", "html5",
                      "--template", str(TEMPLATE / "reader.html"), "--section-divs",
                      "--mathml", "--toc", "--toc-depth=2", "--wrap=none", "--no-highlight",
                      "-V", "filename=" + filename)

    pages = {"/reader.css": ("text/css", (TEMPLATE / "reader.css").read_bytes()),
             "/reader.js": ("text/javascript", (TEMPLATE / "reader.js").read_bytes())}
    with ThreadPoolExecutor(max_workers=4) as pool:
        if len(files) > 1:
            items = "".join(f'<li><a href="{url}">{escape(f.name)}</a></li>' for f, url in routes.items())
            index = pool.submit(pandoc, f"<ol>{items}</ol>".encode(), "-f", "html", "-t", "html5",
                                "--template", str(TEMPLATE / "reader.html"), "-M", "title=Documents")
        for url, html in zip(routes.values(), pool.map(render, files)):
            pages[url] = ("text/html; charset=utf-8", html)
        if len(files) > 1:
            pages["/documents.html"] = ("text/html; charset=utf-8", index.result())
    for file, url in assets.items():
        pages[url] = ("image/" + IMAGES[file.suffix.lower()], file.read_bytes())
    return pages


class Reader(BaseHTTPRequestHandler):
    def do_GET(self):
        page = self.server.pages.get(urlsplit(self.path).path)
        if not page:
            self.send_error(404)
            return
        mime, body = page
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'self' 'unsafe-inline'; "
                         "script-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+")
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--public", type=Path, help="Directory for shared and root-relative images")
    args = parser.parse_args()
    try:
        pages = build([f.resolve() for f in args.files], args.public and args.public.resolve())
        with ThreadingHTTPServer(("127.0.0.1", args.port), Reader) as server:
            server.pages = pages
            print(f"http://127.0.0.1:{server.server_port}/", flush=True)
            server.serve_forever()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        parser.error(str(error))
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
