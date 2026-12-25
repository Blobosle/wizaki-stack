"""Run with python3 -m unittest discover -s scripts from the skill directory."""

from pathlib import Path
import unittest
from unittest.mock import patch
from xml.etree import ElementTree

from diagrams import diagram
from serve import build


EXAMPLES = Path(__file__).resolve().parents[1] / "examples"


def render(sources, public=None, images=None):
    # Feed virtual documents to real Pandoc without writing fixtures to disk.
    read = Path.read_bytes
    files = {**sources, **(images or {})}
    with patch.object(Path, "read_bytes", lambda path: files[path] if path in files else read(path)):
        return build(list(sources), public)


class ReaderTests(unittest.TestCase):
    def test_example_collection(self):
        pages = build([EXAMPLES / "paths.md", EXAMPLES / "limits.tex"])
        index = pages["/documents.html"][1]
        first = pages["/"][1].decode()
        second = pages["/1.html"][1].decode()
        self.assertLess(index.index(b'paths.md'), index.index(b'limits.tex'))
        self.assertIn('href="/1.html#sum"', first)
        self.assertIn('id="sum"', second)
        self.assertIn('href="/#reading-a-signal"', second)
        self.assertIn('id="reading-a-signal"', first)
        self.assertIn('<mtext>Light</mtext><mo>→</mo><mtext>Controller</mtext><mo>←</mo><mtext>Heat</mtext>', first)
        self.assertIn('<mtext>Controller</mtext><mo>→</mo><mtext>Motor</mtext><mo>→</mo><mtext>Blinds</mtext>', first)
        self.assertIn('<mtext>Controller</mtext><mo>↔</mo><mtext>Motor</mtext>', second)
        self.assertIn('<munderover>', second)

    def test_single_article(self):
        pages = render({EXAMPLES / "Solo.markdown": b"A single paragraph."})
        html = pages["/"][1]
        self.assertIn(b"<h1>Solo</h1>", html)
        self.assertNotIn(b"<nav", html)
        self.assertNotIn("/documents.html", pages)

    def test_sections_and_footnotes(self):
        source = b"# Notes\n\n## Topic\n\nOne.^[First]\n\n## Topic\n\nTwo.^[Second]"
        html = render({EXAMPLES / "x.md": source})["/"][1]
        for target in [b"topic", b"topic-1", b"fn1", b"fn2"]:
            self.assertIn(b'href="#' + target + b'"', html)
            self.assertIn(b'id="' + target + b'"', html)

    def test_equation_reference_and_literal_tex(self):
        source = br"""\section{Result}
\begin{equation}\label{eq:one} x^2 \end{equation}
Compare \eqref{eq:one}.
\begin{lstlisting}[language=text]
A -> B
\end{lstlisting}"""
        html = render({EXAMPLES / "x.tex": source})["/"][1]
        self.assertIn(b'id="eq:one"', html)
        self.assertIn(b'href="#eq:one"', html)
        self.assertIn(b'A -&gt; B', html)

    def test_shared_images(self):
        image = EXAMPLES / "plot.svg"
        sources = {EXAMPLES / "a.md": b"![Graph](/plot.svg)",
                   EXAMPLES / "sub/b.md": b"![Graph](../plot.svg)"}
        with patch.object(Path, "is_file", lambda path: path == image):
            pages = render(sources, EXAMPLES, {image: b"<svg/>"})
        self.assertEqual([url for url in pages if url.endswith(".svg")], ["/image-0.svg"])
        for route in ["/", "/1.html"]:
            self.assertIn(b'src="/image-0.svg"', pages[route][1])

    def test_literal_code_and_bad_rows(self):
        for classes in [["text"], ["python"]]:
            self.assertIsNone(diagram("A -> B", classes))
        for text in ["", "A -> B\n  |", "A -> B\nC -- D", "a" + " " * 10000 + "b"]:
            self.assertIsNone(diagram(text, []))

    def test_multiple_rows(self):
        html = diagram("A <- B\nC ↔ D", ["diagram"])
        rows = ElementTree.fromstring(html)
        self.assertEqual(["".join(row.itertext()) for row in rows], ["A←B", "C↔D"])
