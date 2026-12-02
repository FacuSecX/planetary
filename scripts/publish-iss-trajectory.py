"""Refresh only the public ISS data branch, keeping normal Pages unchanged."""
import base64
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

def main():
    repository=os.environ['GITHUB_REPOSITORY']
    token=os.environ['GH_TOKEN']
    base='https://api.github.com/repos/'+repository
    def api(path,data=None,method=None):
        request=urllib.request.Request(base+path,data=None if data is None else json.dumps(data).encode(),method=method,
            headers={'Authorization':'Bearer '+token,'User-Agent':'Planetary-ISS-NASA-refresh','Accept':'application/vnd.github+json','Content-Type':'application/json'})
        with urllib.request.urlopen(request,timeout=45) as response:
            return json.load(response)
    branch='iss-data';target='/contents/docs/assets/iss/trajectory.json'
    try:
        api('/git/ref/heads/'+branch)
    except urllib.error.HTTPError as error:
        if error.code!=404:raise
        head=api('/git/ref/heads/main')['object']['sha']
        api('/git/refs',{'ref':'refs/heads/'+branch,'sha':head})
    content=pathlib.Path(sys.argv[1]).read_bytes();fresh=json.loads(content)
    previous=api(target+'?ref='+branch)
    old=json.loads(base64.b64decode(previous['content']))
    if all(old.get(k)==fresh.get(k) for k in ['created','originator','frame','timeSystem','states']):
        print('NASA trajectory unchanged; no publication needed')
        return
    api(target,{'message':'Refresh official NASA ISS trajectory '+fresh['created'],
        'content':base64.b64encode(content).decode(),'sha':previous['sha'],'branch':branch},method='PUT')
    print('Published current NASA ISS trajectory on '+branch)

if __name__=='__main__':
    main()
