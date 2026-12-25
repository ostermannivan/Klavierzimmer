import re,os
R='b/homr/'
def sub(f,pairs):
    s=open(R+f).read()
    for a,b in pairs:
        n=len(re.findall(a,s)); assert n,(f,a); s=re.sub(a,b,s)
    open(R+f,'w').write(s)
sub('segmentation/inference_segnet.py',[(r'    def run\(','    async def run('),(r'(?s)self\.io_binding\.bind_output\("output", "cpu"\).*?return out','return (await self.model.run(None, {"input": input_data.astype(np.float32)}))[0]'),
 (r'(?s)        if self\.fp16:\n            self\.io_binding.*?np\.float32\)\)\n',''),
 (r'self\.io_binding = self\.model\.io_binding\(\)','pass'),(r'\ndef inference\(','\nasync def inference('),(r'\ndef extract\(','\nasync def extract('),(r'= _segnet_inference\.run\(','= await _segnet_inference.run('),(r'clefs_keys = inference\(','clefs_keys = await inference('),(r'use_gpu_inference: bool = True','use_gpu_inference: bool = False'),(r'import lzma\n',''),(r'batch_size: int = 8','batch_size: int = 2')])
s=open(R+'segmentation/inference_segnet.py').read()
s=s.replace('lzma.LZMAError, ','');open(R+'segmentation/inference_segnet.py','w').write(s)
sub('main.py',[(r'\ndef (get_predictions|load_and_preprocess_predictions|read_page|detect_single_staffs|group_staffs|detect_staffs_in_image)\(',r'\nasync def \1('),
 (r'result = extract\(','result = await extract('),(r'predictions = get_predictions\(','predictions = await get_predictions('),(r'= load_and_preprocess_predictions\(','= await load_and_preprocess_predictions('),
 (r'= staff_relations\.join_pieces_with_model\(','= await staff_relations.join_pieces_with_model('),(r'= staff_relations\.get_model\(\)\.predict\(','= await staff_relations.get_model().predict('),
 (r'single = detect_single_staffs\(','single = await detect_single_staffs('),(r'multi_staffs = group_staffs\(','multi_staffs = await group_staffs('),(r'to_input_image = detect_staffs_in_image\(','to_input_image = await detect_staffs_in_image('),(r'result_staffs = parse_staffs\(','result_staffs = await parse_staffs('),
 (r'from homr\.title_detection.*\n',''),(r'from homr import color_adjust, download_utils','from homr import color_adjust'),(r'from homr\.pdf_utils.*\n','')])
sub('staff_relations.py',[(r'    def predict\(','    async def predict('),(r'logits = self\.session\.run\((.*?)\)\[0\]',r'logits = (await self.session.run(\1))[0]'),(r'\ndef join_pieces_with_model\(','\nasync def join_pieces_with_model('),(r'(\w+\([^()\n]*\)|\w+)\.predict\(',r'await \1.predict(')])
sub('number_recognition.py',[(r'    def read\(','    async def read('),(r'= self\.session\.run\(','= await self.session.run('),(r'\ndef read_numbers\(','\nasync def read_numbers('),(r'= reader\.read\(','= await reader.read('),(r'if not os\.path\.exists\(model_path\):','if False:')])
sub('staff_parsing.py',[(r'\ndef parse_staff_image\(','\nasync def parse_staff_image('),(r'\ndef parse_staffs\(','\nasync def parse_staffs('),(r'= parse_staff_tromr\(','= await parse_staff_tromr('),(r'= read_numbers\(','= await read_numbers('),(r'result_staff = parse_staff_image\(','result_staff = await parse_staff_image(')])
sub('staff_parsing_tromr.py',[(r'\ndef (parse_staff_tromr|predict_best)\(',r'\nasync def \1('),(r'return predict_best','return await predict_best'),(r'inference\.predict\(','await inference.predict(')])
sub('transformer/staff2score.py',[(r'    def predict\(','    async def predict('),(r'context = self\.encoder\.generate\(x\)','out = await self.decoder.lies(x)'),(r'(?s)        context_dtype = .*?context=context,\n        \)\n',''),(r'self\.encoder = Encoder\(self\.config\)','pass')])
s=open(R+'transformer/decoder_inference.py').read()
# Die Schleife selbst laeuft in JavaScript, hier werden nur die Symbole gebaut
s=s[:s.index('        self.fp16 = fp16')].replace('self.io_binding = self.net.io_binding()','pass')+'''        self.fp16 = False

    async def lies(self, x):
        tokens, orte = await ort.staff(x)
        symbols = []
        for t, ort_xy in zip(tokens, orte):
            def d(i, vocab):
                r = vocab[int(t[i])]
                return "" if r in ("[BOS]", "[EOS]", "[PAD]") else r
            symbols.append(EncodedSymbol(rhythm=d(0, self.inv_rhythm_vocab), pitch=d(1, self.inv_pitch_vocab),
                lift=d(2, self.inv_lift_vocab), position=d(3, self.inv_position_vocab),
                articulation=d(4, self.inv_articulation_vocab), slur=d(5, self.inv_slur_vocab), coordinates=ort_xy))
        return symbols


'''+s[s.index('def detokenize'):]
open(R+'transformer/decoder_inference.py','w').write(s)
sub('staff_parsing.py',[(r'    regions = StaffRegions\(staffs\)\n','    regions = StaffRegions(staffs)\n    js.zeilenZahl(sum(len(row.staffs) for row in staffs))\n'),(r'\nimport math\n','\nimport math\n\nimport js\n')])
# Mehrere Rechner gleichzeitig: Bildstuecke und Notenzeilen verteilen
sub('segmentation/inference_segnet.py',[(r'(?s)            if len\(batch\) == batch_size:.*?        data\.extend\(batch_out\)\n\n    eprint\(f"Segnet',
'''
    leer = [bool(hop.min() > 250) for hop in batch]  # weisse Stuecke enthalten nichts
    js.felderZahl(leer.count(False))

    async def rechne(hop, ist_leer):
        if ist_leer:
            return np.zeros((win_size, win_size), dtype=np.uint8)
        return (await _segnet_inference.run(hop[None]))[0]

    data = list(await asyncio.gather(*[rechne(h, w) for h, w in zip(batch, leer)]))

    eprint(f"Segnet''')])
s=open(R+'segmentation/inference_segnet.py').read();s=s.replace('import numpy as np\n','import js\nimport numpy as np\n',1);s='import asyncio\n'+s if 'import asyncio' not in s else s;open(R+'segmentation/inference_segnet.py','w').write(s)
s=open(R+'staff_parsing.py').read()
a=s.index('            result_staff = await parse_staff_image(');b=s.index('    voices = []\n',a)
s=s[:a]+'''            auftraege.append(lies(i, staff, (staff_index, voice)))
            i += 1
    await asyncio.gather(*auftraege)

'''+s[b:]
s=s.replace('    regions = StaffRegions(staffs)\n','''    regions = StaffRegions(staffs)
    auftraege = []

    async def lies(nr, staff, key):
        result_staff = await parse_staff_image(
            debug, nr, staff, image, regions, config, page_to_input_image
        )
        if len(result_staff) == 0:
            eprint("Skipping empty staff", nr)
        else:
            results[key] = result_staff

''',1).replace('import js\n','import asyncio\nimport js\n',1)
open(R+'staff_parsing.py','w').write(s)
