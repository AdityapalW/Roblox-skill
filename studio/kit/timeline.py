"""Voice timeline: word lookup for cutting shots on spoken words."""
import json, re

norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())

class Timeline:
    def __init__(self, path):
        tl = json.load(open(path))
        self.words, self.duration = tl['words'], tl['duration']
        self.cursor = 0

    def reset(self): self.cursor = 0

    def _find(self, phrase, prefix):
        toks = [norm(t) for t in phrase.split()]
        ok = (lambda w, t: w == t or (len(t) >= 4 and w.startswith(t))) if prefix else (lambda w, t: w == t)
        for i in range(self.cursor, len(self.words) - len(toks) + 1):
            if all(ok(norm(self.words[i + k]['w']), toks[k]) for k in range(len(toks))):
                return i, len(toks)
        raise LookupError(f'phrase not found after word {self.cursor}: {phrase!r}')

    def at(self, phrase, lead=.08, prefix=False):
        """Start time of the next occurrence of phrase at/after the cursor (moves the cursor)."""
        i, _ = self._find(phrase, prefix)
        self.cursor = i + 1
        return max(0, self.words[i]['s'] - lead)

    def end_of(self, phrase, prefix=False):
        """End time of the next occurrence of phrase (cursor unchanged)."""
        i, n = self._find(phrase, prefix)
        return self.words[i + n - 1]['e']
