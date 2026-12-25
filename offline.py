import ctypes, os
_runtime=ctypes.WinDLL(os.path.join(os.environ['SystemRoot'],'System32','msvcp140.dll'))
import sys, io, re, wave, pathlib, hashlib, json, base64
from piper_tts import PiperVoice, SynthesisConfig

voices = {
    'ValluvarNeural': '42b910a553962c11c78c994adb649c9e74c2f9b286a859706eb161b1645100c4',
    'HemaLatha': '4cd3bc5f295f549a6c5057a464dcce68d87404fae8257f7b77d9c333b9cce325',
    'bryce': 'dc9caa6c313199ffb5ac698b6e542fa6cba388aeaf2731e25262e33b9810aef1',
    'ljspeech': '6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22'
}

name = sys.argv[1]
model = pathlib.Path('.tc-private/piper') / (name + '.onnx')
if hashlib.sha256(model.read_bytes()).hexdigest() != voices[name]:
    raise ValueError('Unexpected voice file')
voice = PiperVoice.load(model)

# Expression-based prosody profiles tuned for calm, friendly educational storytelling (~115-135 WPM in English)
EXPRESSION_PROFILES = {
    'Neutral':     {'length_scale': 1.44, 'noise_scale': 0.667, 'noise_w_scale': 0.80},
    'Curious':     {'length_scale': 1.42, 'noise_scale': 0.720, 'noise_w_scale': 0.84},
    'Surprised':   {'length_scale': 1.40, 'noise_scale': 0.740, 'noise_w_scale': 0.85},
    'Excited':     {'length_scale': 1.38, 'noise_scale': 0.740, 'noise_w_scale': 0.85},
    'Thoughtful':  {'length_scale': 1.50, 'noise_scale': 0.640, 'noise_w_scale': 0.78},
    'Friendly':    {'length_scale': 1.43, 'noise_scale': 0.700, 'noise_w_scale': 0.82},
    'Explaining':  {'length_scale': 1.45, 'noise_scale': 0.680, 'noise_w_scale': 0.80},
    'Questioning': {'length_scale': 1.44, 'noise_scale': 0.720, 'noise_w_scale': 0.84},
    'Conclusion':  {'length_scale': 1.48, 'noise_scale': 0.660, 'noise_w_scale': 0.80},
}

def shape_english(text):
    t = text.strip()
    t = re.sub(r'\s*—\s*|\s+-\s+', ', ', t)
    t = re.sub(r'(\d+)\s*h\s*(\d+)\s*m\b', r'\1 hours and \2 minutes', t, flags=re.I)
    t = re.sub(r'(\d+)\s*h\b', r'\1 hours', t, flags=re.I)
    t = re.sub(r'\bapprox\.\s*', 'approximately ', t, flags=re.I)
    t = re.sub(r'\s+', ' ', t)
    if t and t[-1] not in '.?!':
        t += '.'
    return t

def shape_tamil(text):
    t = text.strip()
    t = re.sub(r'\s*—\s*', ', ', t)
    t = re.sub(r'\s+', ' ', t)
    return t

def synth_config(expression):
    expr = expression if expression in EXPRESSION_PROFILES else 'Explaining'
    p = EXPRESSION_PROFILES[expr]
    if name in ('bryce', 'ljspeech'):
        return SynthesisConfig(
            length_scale=p['length_scale'],
            noise_scale=p['noise_scale'],
            noise_w_scale=p['noise_w_scale']
        )
    # Tamil voices: keep natural baseline speed with subtle expression nuance
    ta_len = 1.04 if expr in ('Thoughtful', 'Conclusion') else 1.0
    return SynthesisConfig(length_scale=ta_len, noise_scale=p['noise_scale'], noise_w_scale=p['noise_w_scale'])

def speech(item):
    if isinstance(item, dict):
        raw_text = item.get('text', '')
        expression = item.get('expression', 'Explaining')
    else:
        raw_text = str(item)
        expression = 'Explaining'
    shaped = shape_english(raw_text) if name in ('bryce', 'ljspeech') else shape_tamil(raw_text)
    out = io.BytesIO()
    with wave.open(out, 'wb') as audio:
        voice.synthesize_wav(shaped, audio, synth_config(expression))
    return out.getvalue()

if '--batch' in sys.argv:
    for item in json.load(sys.stdin.buffer):
        print(base64.b64encode(speech(item)).decode('ascii'), flush=True)
else:
    expr = sys.argv[2] if len(sys.argv) > 2 else 'Explaining'
    raw = sys.stdin.buffer.read().decode('utf8')
    sys.stdout.buffer.write(speech({'text': raw, 'expression': expr}))
