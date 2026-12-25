import hashlib,json,os,zipfile,glob,shutil
T=24*1000*1000
P='/root/py/dist/pyodide/';X='w/x/';O='site/lesen/'
g=lambda p:glob.glob(p)[0]
lock=json.load(open(P+'pyodide-lock.json'));pk=lock['packages'];need=set()
def add(n):
    n=n.lower()
    if n in need:return
    need.add(n);[add(d) for d in pk[n]['depends']]
[add(n) for n in('numpy','opencv-python','typing-extensions','pillow')];print(need)
lock['packages']={k:v for k,v in pk.items() if k in need};json.dump(lock,open('/tmp/lock.json','w'))
with zipfile.ZipFile('/tmp/homr.zip','w',zipfile.ZIP_DEFLATED) as z:
    for r,_,fs in os.walk('b'):
        for f in fs:
            if '__pycache__' not in r:z.write(os.path.join(r,f),os.path.relpath(os.path.join(r,f),'b'))
D={'pyodide.asm.wasm':P+'pyodide.asm.wasm','python_stdlib.zip':P+'python_stdlib.zip','pyodide-lock.json':'/tmp/lock.json','ort.wasm':'/root/py/ort/package/dist/ort-wasm-simd-threaded.wasm','homr.zip':'/tmp/homr.zip',
 'segnet.onnx':X+'segnet_308-3296ccd40960f90ca6ab9c035cca945675d30a0f_argmax.onnx','relations.onnx':g(X+'staff_rel*'),'pieces.onnx':g(X+'staff_pie*'),'numbers.onnx':X+'numbers_v1.onnx',
 'encoder.onnx':g(X+'encoder*0.onnx') if glob.glob(X+'encoder*0.onnx') else X+'encoder_pytorch_model_617-b37c78a93962ecd3b4d64c17c1e4e9452e695497.onnx','decoder.onnx':X+'decoder_pytorch_model_617-b37c78a93962ecd3b4d64c17c1e4e9452e695497.onnx'}
over=json.load(open('over.json')) if os.path.exists('over.json') else {}
D.update(over)
for n in need:D[lock['packages'][n]['file_name']]=P+lock['packages'][n]['file_name']
for f in [x for x in glob.glob(O+'*0.*')]+glob.glob(O+'*1.bin'):os.remove(f)
out={};tot=0
for n,p in D.items():
    b=open(p,'rb').read();tot+=len(b);out[n]=[]
    s=n.split('-')[0].replace('.','_');en='.json' if n.endswith('.json') else '.wasm' if b[:4]==b'\0asm' else '.zip' if b[:2]==b'PK' else '.bin'
    for i in range(0,len(b),T):
        q=f'{s}{i//T}{en}';open(O+q,'wb').write(b[i:i+T]);out[n].append([q,len(b[i:i+T]),hashlib.sha256(b[i:i+T]).hexdigest()[:10]])
json.dump({'gesamt':tot,'dateien':out},open(O+'paket.json','w'))
for a,b in((P+'pyodide.mjs','pyodide.mjs'),(P+'pyodide.asm.js','pyodide.asm.js'),('/root/py/ort/package/dist/ort.wasm.bundle.min.mjs','ort.js')):shutil.copy(a,O+b)
print(tot/1e6,sorted(os.listdir(O)))
# iPadOS lehnt 4 GB gemeinsamen Speicher ab: hoechste Groesse selbst waehlen (siehe arbeiter.js)
p=O+'ort.js';t=open(p).read();a='new WebAssembly.Memory({initial:256,maximum:65536,shared:!0})';assert t.count(a)==1
open(p,'w').write(t.replace(a,'self.ortSpeicher()'))
p=O+'pyodide.asm.js';t=open(p).read();a='maximum:65536';assert t.count(a)==1;open(p,'w').write(t.replace(a,'maximum:16384'))
