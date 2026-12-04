"""Re-render one room from authored painters; preserves camera, alpha and furniture."""
from pathlib import Path
import argparse,importlib.util
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser();parser.add_argument('room',choices=['study','bedroom','kitchen','bathroom','living']);args=parser.parse_args()
spec=importlib.util.spec_from_file_location('room_turn_renderer',ROOT/'scripts/generate-room-turns.py')
renderer=importlib.util.module_from_spec(spec);spec.loader.exec_module(renderer)
scene=renderer.render(args.room)
path=ROOT/'assets/images/personal-rooms'/f'{args.room}.png'
scene.save(path,optimize=True)
print(args.room,scene.size,len(scene.getcolors() or []),'colours')
