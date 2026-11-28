"""Build a standalone static HTML file from the editable JSON and front-end sources."""
import json
from html import escape
from pathlib import Path
root=Path(__file__).parent
data=json.loads((root/'data'/'accelerators.json').read_text())
ids=[c['id'] for c in data['cards']]
assert len(ids)==len(set(ids)), 'Duplicate card ids'
for c in data['cards']:
 for key,field in c['fields'].items():
  if field is None: continue
  assert field['value']>0 and field['status'] in ('official','derived','estimate'), (c['id'],key)
  assert field['sources'] and all(s in data['sources'] for s in field['sources']), (c['id'],key)
html=(root/'src'/'index.html').read_text().replace('{{VERSION}}',escape(data['version'])).replace('/*__CSS__*/',(root/'src'/'style.css').read_text()).replace('/*__DATA__*/',json.dumps(data,ensure_ascii=False).replace('</','<\\/')).replace('/*__I18N__*/',(root/'src'/'i18n.js').read_text()).replace('/*__JS__*/',(root/'src'/'app.js').read_text())
(root/'index.html').write_text(html)
print(f"Built index.html with {len(ids)} accelerator models")
