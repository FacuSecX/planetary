"""Publish NASA's current ISS OEM as a same-origin browser asset.

The original NASA endpoint does not allow cross-origin browser requests.
Run when deploying and every six hours; never invent or extrapolate states.
"""
import datetime as dt
import json
import math
import pathlib
import re
import ssl
import sys
import urllib.request

SOURCE = 'https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt'

def convert(text, now=None):
    now = now or dt.datetime.now(dt.timezone.utc)
    metadata = dict(re.findall(r'^\s*(\w+)\s*=\s*([^\r\n]+)', text, re.M))
    if any(metadata.get(k, '').strip() != v for k, v in {
        'ORIGINATOR': 'NASA/JSC/FOD/TOPO', 'REF_FRAME': 'EME2000',
        'TIME_SYSTEM': 'UTC', 'CENTER_NAME': 'Earth', 'OBJECT_NAME': 'ISS'
    }.items()):
        raise ValueError('Unexpected NASA OEM frame, time system or originator')
    created = dt.datetime.fromisoformat(metadata['CREATION_DATE'].strip().replace('Z', '')).replace(tzinfo=dt.timezone.utc)
    if not dt.timedelta(hours=-1) <= now-created <= dt.timedelta(days=7):
        raise ValueError('NASA OEM is not current')
    states = []
    for line in text.splitlines():
        parts = line.split()
        if len(parts) != 7 or not re.match(r'^\d{4}-\d\d-\d\dT', parts[0]):
            continue
        stamp = dt.datetime.fromisoformat(parts[0].replace('Z', '')).replace(tzinfo=dt.timezone.utc).timestamp()
        values = list(map(float, parts[1:]))
        if not all(map(math.isfinite, values)) or not 6500 < math.hypot(*values[:3]) < 7300 or not 6 < math.hypot(*values[3:]) < 9:
            raise ValueError('Invalid ISS state vector')
        if states and stamp <= states[-1][0]:
            raise ValueError('Overlapping or non-monotonic OEM segments; manual review needed')
        states.append([stamp, *[round(v, 6 if i < 3 else 9) for i, v in enumerate(values)]])
    if len(states) < 4 or not states[0][0] <= now.timestamp() <= states[-1][0] or states[-1][0]-now.timestamp() < 86400:
        raise ValueError('Insufficient NASA coverage')
    if any(b[0]-a[0] > 600 for a,b in zip(states, states[1:])):
        raise ValueError('Gap in NASA ephemeris')
    return dict(source=SOURCE, originator='NASA/JSC/FOD/TOPO', frame='EME2000', timeSystem='UTC',
                created=created.isoformat().replace('+00:00','Z'), retrieved=now.isoformat().replace('+00:00','Z'), states=states)

def main():
    request = urllib.request.Request(SOURCE, headers={'User-Agent':'FacuSecX-Planetary-ISS/5'})
    context=ssl.create_default_context()
    try:
        import certifi
        context=ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        pass
    with urllib.request.urlopen(request, context=context, timeout=60) as response:
        data=convert(response.read().decode('utf-8'))
    target=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'docs/assets/iss/trajectory.json')
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf-8')
    print(f"NASA ISS: {len(data['states'])} states; created {data['created']}")

if __name__=='__main__':
    main()
