"""Озвучивает фразы ёжика нейросетевым голосом Supertonic 3 (русский язык) и сразу проверяет их:
каждую запись слушают две независимые модели распознавания русской речи. Непонятая запись переделывается.

  npm run --silent voice:list > phrases.json
  python3 scripts/make-voice.py <папка с моделями> phrases.json

Модели — из выпусков k2-fsa/sherpa-onnx на GitHub: sherpa-onnx-supertonic-3-tts-int8-2026-05-11,
sherpa-onnx-nemo-ctc-giga-am-v3-russian-2025-12-16, sherpa-onnx-small-zipformer-ru-2024-09-18.
Нужны pip-пакеты sherpa-onnx, numpy и ffmpeg. Готовые записи не переделываются, если текст не менялся.
"""
import hashlib, json, os, re, subprocess, sys
import numpy as np, sherpa_onnx as so

MODELS, LIST = sys.argv[1], sys.argv[2]
REDO = '--syllables' in sys.argv  # заново записать отдельные слоги
VOWELS = '--vowels' in sys.argv  # заново записать фразы, где название гласной не расслышала ни одна модель
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT, REPORT, TS = (os.path.join(ROOT, p) for p in ('assets/voice', 'assets/voice/report.json', 'src/voice/clips.ts'))
VOICE, SPEED, STEPS, TRIES = 1, 0.92, 16, 9
S = MODELS + '/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
G = MODELS + '/sherpa-onnx-nemo-ctc-giga-am-v3-russian-2025-12-16/'
Z = MODELS + '/sherpa-onnx-small-zipformer-ru-2024-09-18/'

tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=2, supertonic=so.OfflineTtsSupertonicModelConfig(
    *[S + f for f in ('duration_predictor.int8.onnx', 'text_encoder.int8.onnx', 'vector_estimator.int8.onnx', 'vocoder.int8.onnx', 'tts.json', 'unicode_indexer.bin', 'voice.bin')]))))
EARS = [so.OfflineRecognizer.from_nemo_ctc(G + 'model.int8.onnx', G + 'tokens.txt', num_threads=2),
        so.OfflineRecognizer.from_transducer(Z + 'encoder.int8.onnx', Z + 'decoder.onnx', Z + 'joiner.int8.onnx', Z + 'tokens.txt', num_threads=2)]

def speak(text, speed):
    c = so.GenerationConfig(); c.sid = VOICE; c.speed = speed; c.num_steps = STEPS; c.extra = {'lang': 'ru'}
    a = tts.generate(text, c)
    return np.array(a.samples, dtype=np.float32), a.sample_rate

def tidy(x, sr):
    """Убирает тишину по краям, оставляет запас в конце, выравнивает громкость"""
    n = int(sr * .01); e = np.sqrt(np.convolve(x ** 2, np.ones(n) / n, 'same')); loud = np.where(e > max(.004, e.max() * .02))[0]
    a, b = max(0, loud[0] - int(.05 * sr)), min(len(x), loud[-1] + int(.12 * sr))
    whole = loud[-1] < len(x) - int(.03 * sr)  # конец фразы не обрезан
    y = x[a:b].copy(); f = int(.02 * sr); y[-f:] *= np.linspace(1, 0, f); y[:n] *= np.linspace(0, 1, n)
    voiced = y[np.abs(y) > .02]; y *= .13 / max(1e-4, np.sqrt((voiced ** 2).mean()))
    peak = np.abs(y).max()
    if peak > .95: y *= .95 / peak
    return np.concatenate([y, np.zeros(int(.2 * sr), np.float32)]), whole

NAMES = dict(б='бэ', в='вэ', г='гэ', д='дэ', ж='жэ', з='зэ', к='ка', л='эль', м='эм', н='эн', п='пэ', р='эр', с='эс', т='тэ', ф='эф', х='ха', ц='цэ', ч='че', ш='ша', щ='ща', йэ='е', йе='е', йу='ю', ё='йо')
def norm(t):
    t = re.sub('[^а-яё ]+', ' ', t.lower().replace('\u0301', '')).split()
    return ' '.join(NAMES.get(w, w).replace('ё', 'е') for w in t)
def sound(t):
    """Как слышится: звонкие в конце глухие, э = е и так далее"""
    t = norm(t).replace(' ', '').replace('э', 'е').replace('й', 'и').replace('ь', '').replace('ъ', '').replace('о', 'а').replace('ы', 'и').replace('я', 'а').replace('ю', 'у')
    t = re.sub(r'(.)\1+', r'\1', t)
    return t.translate(str.maketrans('бвгджз', 'пфктшс')).replace('щ', 'ш').replace('ч', 'ш').replace('ц', 'с')
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
def hear(ear, x, sr):
    p = np.zeros(int(sr * .4), np.float32); s = ear.create_stream(); s.accept_waveform(sr, np.concatenate([p, x, p])); ear.decode_stream(s)
    return s.result.text
def errors(text, heard):
    a, b = norm(text).replace(' ', ''), norm(heard).replace(' ', '')
    return min(dist(a, b), dist(sound(text), sound(heard))) / max(1, len(a))

def forms(key):
    """Как модели записывают отдельный слог: «мё» они слышат как «мио», «од» как «от»"""
    k = key.lower(); end = dict(zip('бвгджз', 'пфктшс')); out = {k, k[:-1] + end.get(k[-1], k[-1])}
    for f in list(out):
        for a, b in (('ё', 'ио'), ('ё', 'йо'), ('ё', 'ьо'), ('ю', 'ью'), ('ю', 'йу'), ('шё', 'шо'), ('жё', 'жо'), ('чё', 'чо'), ('щё', 'що'), ('ше', 'шэ'), ('же', 'жэ')): out.add(f.replace(a, b))
    return out
def syllable(key, heard):
    h = heard.lower().replace(' ', '')
    if h in forms(key): return 0
    if any(h.startswith(f) and len(h) == len(f) + 1 for f in forms(key)) or h == key.lower().replace('ё', 'е'): return .15
    return .3 + errors(key, heard)
def spellings(key, text):
    """Слог без слова диктору труден: пробуем написать его по-разному"""
    k = key.lower(); v = max((i for i, c in enumerate(k) if c in 'аеёиоуыэюя'), default=0)
    out = [text, (k[:v + 1] + ('' if k[v] == 'ё' else '\u0301') + k[v + 1:]).capitalize() + '.', k.capitalize() + '!']
    if v and k[v] == 'ё': out.insert(1, (k[:v] + 'ьо\u0301' + k[v + 1:]).capitalize() + '.')
    if v and k[v] == 'ю': out.append((k[:v] + 'ью\u0301' + k[v + 1:]).capitalize() + '.')
    return out

SAID = dict(А='а', О='о', У='у', Ы='ы й', И='и', Е='е', Ё='ё йо её', Э='э', Ю='ю', Я='я')
def lost(key, heard):
    """Сколько названий гласных после слова «буква» не расслышала ни одна модель: спутать О и А в азбуке нельзя"""
    after = [w for t in heard for w in re.findall(r'букв\w* ([а-яё]+)', t)]
    return sum(not set(SAID[c].split()) & set(after) for c in re.findall(r'[Бб]укв\w+ ([АОУЫИЕЁЭЮЯ])(?!\w)', key))

report = json.load(open(REPORT)) if os.path.exists(REPORT) else {}
phrases = json.load(open(LIST)); keep = {}
os.makedirs(OUT, exist_ok=True)
for i, p in enumerate(phrases):
    old = report.get(p['key'])
    if old and old['text'] == p['text'] and not (REDO and re.fullmatch('[А-ЯЁ]{2,4}', p['key'])) and not (VOWELS and lost(p['key'], old['heard'])) and os.path.exists(f"{OUT}/{old['file']}"): keep[p['key']] = old; continue
    best = None
    short = bool(re.fullmatch('[А-ЯЁ]{2,4}', p['key'])); say = spellings(p['key'], p['text']) if short else [p['text']]
    for k in range(9 if short else TRIES):
        x, sr = speak(say[k % len(say)], SPEED - .03 * (k % 3))
        y, whole = tidy(x, sr)
        h = [hear(e, y, sr) for e in EARS]; er = [syllable(p['key'], t) if short else errors(p['text'], t) for t in h]
        miss = lost(p['key'], h); bad = (0 if whole else 1) + sum(er) + 3 * min(er) + 2 * miss
        if best is None or bad < best[0]: best = (bad, y, sr, h, er, whole)
        if bad == 0 or (not miss and len(p['text']) > 14 and whole and min(er) == 0 and max(er) < .06) or (short and whole and min(er) == 0 and max(er) < .2): break
    bad, y, sr, h, er, whole = best
    name = 'v' + hashlib.sha1(p['key'].encode()).hexdigest()[:10] + '.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', '24000', '-b:a', '48k', f'{OUT}/{name}'], input=y.tobytes(), check=True)
    keep[p['key']] = dict(text=p['text'], file=name, ms=round(len(y) / sr * 1000), heard=h, err=[round(float(e), 3) for e in er], whole=bool(whole))
    if i % 25 == 0: print(i, len(phrases), p['key'], keep[p['key']]['err'], flush=True); json.dump({**report, **keep}, open(REPORT, 'w'), ensure_ascii=False)
for f in os.listdir(OUT):
    if f.endswith('.mp3') and f not in {v['file'] for v in keep.values()}: os.remove(f'{OUT}/{f}')
json.dump(keep, open(REPORT, 'w'), ensure_ascii=False, indent=0)
with open(TS, 'w') as f:
    f.write('// Создано scripts/make-voice.py, руками не править: фраза → запись и её длина в миллисекундах\nexport const CLIPS: Record<string, [number, number]> = {\n')
    for k, v in keep.items(): f.write(f"  {json.dumps(k, ensure_ascii=False)}: [require('../../assets/voice/{v['file']}'), {v['ms']}],\n")
    f.write('};\n')
