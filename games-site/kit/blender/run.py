# In Blender: exec(open(r'<folder>/run.py').read()) with BL='<folder>', OUT='<folder>/models', SETS=['set1'], ONLY=None. Or: python3 run.py set1 [names]
import sys, os
if 'BL' not in globals(): BL = os.path.dirname(os.path.abspath(__file__)); OUT = BL+'/../models'; SETS = [sys.argv[1]]; ONLY = sys.argv[2:] or None
exec(compile(open(BL+'/lib.py').read(), 'lib.py', 'exec'))
for _s in SETS: exec(compile(open(f'{BL}/{_s}.py').read(), _s, 'exec')); build(OUT, ONLY)
