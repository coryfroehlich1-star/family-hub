"""Collects public alert feeds into threat.json for the app's Threat watch page. Standard library only."""
import json, re, sys, time, urllib.request, xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

NOW = datetime.now(timezone.utc)
STAMP = NOW.strftime('%Y-%m-%dT%H:%M:%SZ')
EDGE = re.compile(r'\b(router|firewall|vpn|gateway|scada|plc|ics|cisco|fortinet|palo alto|ivanti|juniper|sonicwall|citrix|siemens|rockwell)\b', re.I)

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'family-hub-threat-watch', 'Accept': 'application/json, text/xml, */*'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read(20_000_000).decode('utf-8-sig', 'replace')

def clean(text):
    return ' '.join(re.sub(r'<[^>]*>|[\x00-\x1f\x7f]', ' ', str(text or '')).split())[:200]

def sans():
    level = get('https://isc.sans.edu/infocon.txt').strip().lower()
    if level not in ('green', 'yellow', 'orange', 'red'):
        raise ValueError('unexpected level')
    return {'level': level}

def kev():
    try:
        raw = get('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json')
        rows = json.loads(raw)['vulnerabilities']
    except Exception:   # CISA's own copy of the same list
        rows = json.loads(get('https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json'))['vulnerabilities']
    if not rows:
        raise ValueError('empty list')
    since = (NOW - timedelta(days=14)).strftime('%Y-%m-%d')
    recent = sorted((v for v in rows if v.get('dateAdded', '') >= since), key=lambda v: v['dateAdded'], reverse=True)
    is_edge = lambda v: bool(EDGE.search(' '.join(str(v.get(k, '')) for k in ('vendorProject', 'product', 'vulnerabilityName'))))
    items = []
    for v in sorted(recent, key=is_edge, reverse=True)[:3]:
        cve = v.get('cveID', '')
        items.append({'title': clean(v.get('vulnerabilityName')), 'sub': clean(f"{v.get('vendorProject')} {v.get('product')}"), 'date': clean(v['dateAdded'])[:10],
                      'url': 'https://nvd.nist.gov/vuln/detail/' + cve if re.fullmatch(r'CVE-\d{4}-\d+', cve) else 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog'})
    return {'count14': len(recent), 'edge14': sum(map(is_edge, recent)), 'items': items}

def who():
    rows = json.loads(get('https://www.who.int/api/news/diseaseoutbreaknews?$orderby=PublicationDateAndTime%20desc&$top=40'))['value']
    items = []
    for x in rows:
        slug = str(x.get('ItemDefaultUrl') or x.get('UrlName') or '').strip('/')
        date = str(x.get('PublicationDateAndTime') or x.get('PublicationDate') or '')[:10]
        title = clean(x.get('OverrideTitle') if x.get('UseOverrideTitle') else x.get('Title'))
        if title and re.fullmatch(r'\d{4}-\d{2}-\d{2}', date) and re.fullmatch(r'[\w-]+', slug):
            items.append({'title': title, 'date': date, 'url': 'https://www.who.int/emergencies/disease-outbreak-news/item/' + slug})
    if not items:
        raise ValueError('no usable reports')
    return {'items': items}

def gdacs():
    root = ET.fromstring(get('https://www.gdacs.org/xml/rss.xml').lstrip())
    found = root.findall('.//item')
    if not found:
        raise ValueError('no items')
    out = {'red': 0, 'orange': 0, 'usRed': 0, 'usOrange': 0}
    items = []
    for node in found:
        f = {child.tag.split('}')[-1].lower(): (child.text or '').strip() for child in node}
        level = f.get('alertlevel', '').lower()
        if f.get('iscurrent', 'true').lower() == 'false' or level not in ('red', 'orange'):
            continue
        us = f.get('iso3') == 'USA' or 'United States' in f.get('country', '')
        out[level] += 1
        if us:
            out['us' + level.title()] += 1
        try:
            date = parsedate_to_datetime(f.get('pubdate', '')).strftime('%Y-%m-%d')
        except Exception:
            date = ''
        link = f.get('link', '').replace('http://', 'https://')
        items.append({'title': clean(f.get('title')), 'level': level.title(), 'date': date, 'us': us,
                      'url': link if link.startswith('https://www.gdacs.org/') else 'https://www.gdacs.org/'})
    out['items'] = sorted(items, key=lambda x: (x['us'], x['level'] == 'Red', x['date']), reverse=True)[:3]
    return out

def ransom():
    # Businesses that ransomware gangs claim to have hit, counted by when the claim was found. Numbers only, no names.
    month, rows = NOW.replace(day=1), []
    for i in range(3):   # this month and the two before cover the 60 days compared below
        if i:
            time.sleep(65)   # the free feed allows one call a minute
        got = json.loads(get(f'https://api.ransomware.live/v2/victims/{month.year}/{month.month:02d}'))
        if not isinstance(got, list):
            raise ValueError('unexpected reply')
        rows += got
        month = (month - timedelta(days=1)).replace(day=1)
    seen = []
    for x in rows:
        try:
            when = datetime.fromisoformat(x['discovered'])
        except (KeyError, TypeError, ValueError):
            continue
        seen.append((when if when.tzinfo else when.replace(tzinfo=timezone.utc), x.get('group')))
    def span(days, back):
        end = NOW - timedelta(days=days * back)
        return [g for when, g in seen if end - timedelta(days=days) < when <= end]
    out = {name: [len(span(days, 0)), len(span(days, 1))] for name, days in (('day', 1), ('week', 7), ('month', 30))}
    out['gangs'] = [len(set(span(30, 0))), len(set(span(30, 1)))]
    if not out['month'][0]:
        raise ValueError('no recent claims')
    return out

def main(path):
    try:
        data = json.load(open(path))
    except Exception:
        data = {}
    errors = {}
    for name, fn in (('sans', sans), ('kev', kev), ('who', who), ('gdacs', gdacs), ('ransom', ransom)):
        try:
            data[name] = dict(fn(), at=STAMP)
        except Exception as e:   # keep the last good copy; its "at" time shows how old it is
            errors[name] = clean(f'{type(e).__name__}: {e}')
    # One entry a day, so the app can compare with last week. Only from feeds read just now.
    today = STAMP[:10]
    history = data.get('history', [])
    day = next((h for h in history if h['date'] == today), None) or {'date': today}
    if day not in history:
        history.append(day)
    if 'kev' not in errors:
        day['kev'] = data['kev']['count14']
    if 'who' not in errors:
        month = (NOW - timedelta(days=30)).strftime('%Y-%m-%d')
        day['who'] = sum(x['date'] >= month for x in data['who']['items'])
    if 'gdacs' not in errors:
        day['alerts'] = data['gdacs']['red'] + data['gdacs']['orange']
    data.update(updated=STAMP, errors=errors, history=history[-21:])
    json.dump(data, open(path, 'w'), separators=(',', ':'))
    print(json.dumps(errors) or 'ok')

if __name__ == '__main__':
    main(sys.argv[1])
