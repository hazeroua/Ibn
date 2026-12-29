# Essai de voix : crée une voix par personnage à partir d'une description, puis enregistre plusieurs prises.
# usage : python -I essai.py <modele> <sortie> <nb de prises> [cle,cle...]
import inspect, sys, time
from pathlib import Path
import numpy as np, soundfile as sf, torch
from voxcpm import VoxCPM

modele, sortie, prises = sys.argv[1], Path(sys.argv[2]), int(sys.argv[3])
seules = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else None
TAMERLAN = 'A 65-year-old conqueror, very deep rough low voice, slow, quiet and menacing, close to the microphone, long pauses, no theatrics'
RACHID = 'A 68-year-old former soldier, hoarse worn voice, low, slow, restrained emotion, almost whispering, bitter tenderness'
IBN = 'A 69-year-old scholar, tired warm grave voice, slow and calm, slightly breathless, thoughtful'
REPLIQUES = {
    'fr-rachid': (RACHID, 'Tu as vieilli, Abd al-Rahman.'),
    'fr-tamerlan': (TAMERLAN, "On dit que tu sais pourquoi les empires naissent... et meurent. Raconte. Si ton histoire me plaît, je t'écoute. Sinon... Damas brûle."),
    'fr-ibn': (IBN, 'Alors... il faut commencer par les figues.'),
    'ar-rachid': (RACHID, 'لقد شِختَ يا عبدَ الرحمن.'),
    'ar-tamerlan': (TAMERLAN, 'يُقالُ إنّكَ تعرفُ لماذا تُولَدُ الدُّوَلُ... ولماذا تموت. احكِ. إن أعجبتني حكايتُكَ أصغيتُ إليك. وإلّا... احترقت دمشق.'),
    'ar-ibn': (IBN, 'إذن... علينا أن نبدأَ بالتّين.'),
}
torch.set_num_threads(6)  # les autres programmes ont besoin du reste du processeur
options = {k: v for k, v in {'load_denoiser': False, 'optimize': False, 'device': 'cpu'}.items()
           if k in inspect.signature(VoxCPM.from_pretrained).parameters}
print('options', options, flush=True)
t = time.time(); m = VoxCPM.from_pretrained(modele, **options); print(f'chargé en {time.time() - t:.0f} s', flush=True)
taux = m.tts_model.sample_rate
for cle, (voix, texte) in REPLIQUES.items():
    if seules and cle not in seules: continue
    for p in range(1, prises + 1):
        torch.manual_seed(100 * p + 7); t = time.time()
        son = np.asarray(m.generate(text=f'({voix}){texte}', cfg_value=2.0, inference_timesteps=10), dtype=np.float32).squeeze()
        sf.write(sortie / f'{cle}-{p}.wav', son, taux)
        print(f'{cle}-{p} : {len(son) / taux:.1f} s de voix en {time.time() - t:.0f} s, crête {np.abs(son).max():.2f}', flush=True)
