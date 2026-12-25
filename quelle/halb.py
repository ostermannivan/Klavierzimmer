import onnx,glob,numpy as np,json
from onnx import numpy_helper as nh,helper,TensorProto as T
over={}
for n,p in(('encoder.onnx','w/x/encoder*b695497.onnx'),('segnet.onnx','w/x/segnet*argmax.onnx'),('numbers.onnx','w/x/numbers*')):
    m=onnx.load(glob.glob(p.replace('b695497','695497'))[0]);g=m.graph;neu=[]
    for t in g.initializer:
        if t.data_type==T.FLOAT:
            a=nh.to_array(t)
            if a.size>512 and np.abs(a).max()<65000:
                name=t.name;t.CopyFrom(nh.from_array(a.astype(np.float16),name+'_h'));neu.append(helper.make_node('Cast',[name+'_h'],[name],to=T.FLOAT))
    alt=list(g.node);del g.node[:];g.node.extend(neu+alt);onnx.save(m,'w/'+n);over[n]='w/'+n;print(n,len(neu),len(m.SerializeToString())/1e6)
json.dump(over,open('over.json','w'))
