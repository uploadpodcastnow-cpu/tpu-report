#!/usr/bin/env python3
"""Rebuild <client>/data.json from the 'Report Data' tab of the client's Google Sheet.

Usage: python3 scripts/sheet_to_data.py <values.json> <client-folder>

values.json is the tab's cell values as a list of rows (what the Google Sheets get_values call returns,
either the bare list or {"values": [...]}). Row 1 is the header:
month, platform, asset, link, link2, views, lpv, cpl, spent, subs, notes, source
- source (optional) is how the ad is labelled in the monthly source tab (where it ran). Shown under the ad name.
- month is YYYY-MM. platform is Meta, Instagram, Meta + Instagram, YouTube, Shorts or Acast.
- A row whose platform is "Month note" adds a note under that month's heading (text in the notes column).
- Platform "Insight" (month: all): asset = takeaway title, notes = takeaway text. Shown under Key takeaways on the Overview.
- Platform "Overview stat" (month: all): asset = label, notes = "value | small text". Extra card in the Overview highlights.
- Platform "Month stat" (month: YYYY-MM): asset = label, notes = "value | small text". Extra card at the top of that month.
- cpl is optional: leave it blank and the page works it out from spent / lpv.
Settings such as client name and preparedBy are kept from the existing data.json.
"""
import json, sys, datetime, calendar, pathlib

def num(x):
    x = str(x).strip().replace('$', '').replace(',', '')
    if x == '' or x.lower() in ('na', 'n/a', '-', '—'):
        return None
    f = float(x)
    return int(f) if f == int(f) else f

def main(values_path, folder):
    raw = json.load(open(values_path, encoding='utf-8'))
    rows = raw['values'] if isinstance(raw, dict) else raw
    hdr = [h.strip().lower() for h in rows[0]]
    need = ['month', 'platform', 'asset', 'views', 'lpv', 'spent']
    missing = [k for k in need if k not in hdr]
    if missing:
        sys.exit('Header row is missing columns: ' + ', '.join(missing))
    path = pathlib.Path(folder) / 'data.json'
    data = json.load(open(path, encoding='utf-8'))
    months = {}
    insights, ostats, mstats = [], [], {}
    def vs(t):
        a, _, b = t.partition('|')
        return a.strip(), b.strip()
    for r in rows[1:]:
        r = list(r) + [''] * (len(hdr) - len(r))
        o = {k: str(v).strip() if k in ('month', 'platform', 'asset', 'link', 'link2', 'notes', 'source') else v for k, v in zip(hdr, r)}
        if not o['month'] or not o['platform']:
            continue
        pl = o['platform'].lower()
        if pl == 'insight':
            insights.append({'title': o['asset'], 'text': o.get('notes', '')}); continue
        if pl == 'overview stat':
            v, sub = vs(o.get('notes', '')); ostats.append({'label': o['asset'], 'value': v, 'sub': sub}); continue
        m = months.setdefault(o['month'], {'id': o['month'], 'notes': [], 'rows': []})
        if pl == 'month stat':
            v, sub = vs(o.get('notes', '')); m.setdefault('stats', []).append({'label': o['asset'], 'value': v, 'sub': sub}); continue
        if o['platform'].lower() == 'month note':
            if o.get('notes'):
                m['notes'].append(o['notes'])
            continue
        m['rows'].append({
            'platform': o['platform'], 'asset': o['asset'], 'link': o.get('link', ''), 'link2': o.get('link2', ''),
            'views': num(o['views']), 'lpv': num(o['lpv']), 'cpl': num(o.get('cpl', '')),
            'spent': num(o['spent']), 'subs': num(o.get('subs', '')), 'notes': o.get('notes', ''), 'source': o.get('source', ''),
        })
    data['insights'] = insights
    data['stats'] = ostats
    data['months'] = [months[k] for k in sorted(months)]
    last = data['months'][-1]['id']
    y, mo = map(int, last.split('-'))
    data['dataThrough'] = '%04d-%02d-%02d' % (y, mo, calendar.monthrange(y, mo)[1])
    data['reportDate'] = datetime.date.today().isoformat()
    json.dump(data, open(path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print('wrote', path, '-', len(data['months']), 'months,', sum(len(m['rows']) for m in data['months']), 'rows')

if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
