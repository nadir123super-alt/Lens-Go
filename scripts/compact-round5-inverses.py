"""Reduce generated replacements to exact contextual display hunks; no new dependency."""
import difflib
import json
from pathlib import Path

path = Path('scripts/round5-presentation-inverses.json')
record = json.loads(path.read_text(encoding='utf-8'))
result = []
for change in record['changes']:
    before = change['before'].splitlines(keepends=True)
    after = change['after'].splitlines(keepends=True)
    matcher = difflib.SequenceMatcher(None, before, after, autojunk=False)
    # Context is expanded until each replacement matches once in its source.
    context = 2
    while True:
        hunks = []
        valid = True
        for group in matcher.get_grouped_opcodes(context):
            first, last = group[0], group[-1]
            b = ''.join(before[first[1]:last[2]])
            a = ''.join(after[first[3]:last[4]])
            if not a or change['after'].count(a) != 1:
                valid = False
                break
            hunks.append({'file': change['file'], 'before': b, 'after': a})
        if valid:
            result.extend(hunks)
            break
        context *= 2
        if context > max(len(before), len(after)) * 2:
            raise RuntimeError(change['file'])
record['changes'] = result
path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Compacted to {len(result)} exact contextual presentation hunks.')
