"""Render short, independent paths. Keep unsupported blocks as code."""

from html import escape
import re


ARROWS = {"->": "→", "<-": "←", "<->": "↔", "→": "→", "←": "←", "↔": "↔"}
SEPARATOR = re.compile(r"(?<!\s)\s+(" + "|".join(ARROWS) + r")\s+")
LABEL = re.compile(r"[\w][\w .-]*")


def diagram(text, classes):
    if classes and classes != ["diagram"]:
        return None
    # MathML keeps each arrow between its two operands at any font size.
    paths = []
    for line in text.strip().splitlines():
        parts = SEPARATOR.split(line.strip())
        labels = parts[::2]
        if len(labels) < 2 or any(not LABEL.fullmatch(s) for s in labels):
            return None
        terms = [f"<mtext>{escape(labels[0])}</mtext>"]
        for arrow, label in zip(parts[1::2], labels[1:]):
            terms.append(f"<mo>{ARROWS[arrow]}</mo><mtext>{escape(label)}</mtext>")
        paths.append('<math display="block"><mrow>' + "".join(terms) + "</mrow></math>")
    if not paths:
        return None
    return '<div class="diagram">' + "".join(paths) + "</div>"
