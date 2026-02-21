import requests
import json

BASE = 'http://127.0.0.1:5000'
TIMEOUT = 10

endpoints = [
    ('GET', '/'),
    ('POST', '/api/preferences', {'user_id':'smoke','occasion':'casual','gender':'female','favorite_colors':'blue','budget':'mid','style_type':'chic'}),
    ('POST', '/api/recommendations', {'occasion':'casual','gender':'female','favorite_colors':'blue','budget':'mid','style_type':'chic'}),
    ('POST', '/api/trends', {'region':'global'}),
    ('POST', '/api/saved-outfits', {'user_id':'smoke','outfit_description':'Test outfit from smoke','accessories':'watch','styling_tips':'none','occasion':'casual'}),
    ('GET', '/api/saved-outfits/smoke'),
    ('POST', '/api/stylist-chat', {'message':'What shoes go with a blue dress?'}),
]

results = []

for entry in endpoints:
    # support tuples of (method, path) or (method, path, payload)
    if len(entry) == 2:
        method, path = entry
        payload = None
    else:
        method, path, payload = entry
    url = BASE + path
    try:
        if method == 'GET':
            r = requests.get(url, timeout=TIMEOUT)
        else:
            r = requests.post(url, json=payload, timeout=TIMEOUT)
        try:
            body = r.json()
            body_str = json.dumps(body)[:1000]
        except Exception:
            body_str = (r.text or '')[:1000]
        results.append((path, r.status_code, body_str))
    except Exception as e:
        results.append((path, 'EXCEPTION', str(e)))

print('\nSMOKE TEST RESULTS')
for path, status, body in results:
    print('---')
    print(f'Endpoint: {path}')
    print(f'Status: {status}')
    print('Body snippet:')
    print(body)

# Exit with non-zero code if any endpoint failed
failed = [s for (_, s, _) in results if not (isinstance(s, int) and 200 <= s < 300)]
if failed:
    print('\nOne or more endpoints failed')
    raise SystemExit(1)

print('\nAll endpoints returned 2xx responses')
