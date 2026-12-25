"""Loopback only. Exercise a local Apache vhost with a throwaway TLS certificate."""
from http.client import HTTPSConnection, HTTPConnection
from base64 import b64encode
from ssl import create_default_context
import os, re, urllib.parse
ctx=create_default_context(cafile=os.environ['STAGE_CERT'])
auth=b64encode(('preview:'+os.environ['STAGE_SECRET']).encode()).decode()
cookie=''
def probe(path,expected,login=True,tls=True,data=None,host='localhost'):
    global cookie
    conn=HTTPSConnection('127.0.0.1',8443,context=ctx,timeout=10) if tls else HTTPConnection('127.0.0.1',8083,timeout=10)
    headers={'Host':host}
    if login:
        headers['Authorization']='Basic '+auth
        if cookie:headers['Cookie']=cookie
    if data is not None:headers['Content-Type']='application/x-www-form-urlencoded'
    conn.request('POST' if data is not None else 'GET',path,urllib.parse.urlencode(data) if data else None,headers)
    resp=conn.getresponse()
    content=resp.read()
    assert resp.status==expected,(path,resp.status,content[:120])
    if resp.getheader('Set-Cookie'):
        flags=resp.getheader('Set-Cookie').lower()
        assert 'secure' in flags and 'httponly' in flags
        cookie=resp.getheader('Set-Cookie').split(';')[0]
    conn.close()
    return content
probe('/',401,False)
probe('/ilumadmin/',401,False)
probe('/media/ENAK.png',401,False)
probe('/',503,False,False)
probe('/',503,True,True,host='other.example.test')
probe('/payment/notify/',404,False,data={'test':'only'})
probe('/.env',403)
probe('/app/core.php',404)
probe('/bin/install.php',404)
probe('/vendor/autoload.php',404)
probe('/ilumadmin/',200)
assert probe('/media/ENAK.png',200).startswith(b'\x89PNG')
assert b'Google Sans' in probe('/site.css',200)
assert 'Γίνε'.encode() in probe('/',200)
assert b'Become a lifeguard' in probe('/en/',200)
form=probe('/checkout/?id=1',200)
key=re.search(b'name="csrf" value="([^"]+)"',form)[1].decode()
probe('/checkout/?id=1',303,data={'action':'review','csrf':key,'id':1,'name':'Preview','email':'enak@example.test'})
review=probe('/review/',200)
assert b'value="reserve"' not in review
for action in ('simulate','reserve'):
    probe('/review/',403 if action=='simulate' else 422,data={'action':action,'csrf':key})
print('Apache HTTPS wall / private roots / assets / EL-EN / disabled payments OK')
