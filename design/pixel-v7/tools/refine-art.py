"""Compatibility entry point: never restore the superseded 176x112 artwork."""
from pathlib import Path
import runpy

def generate():
    runpy.run_path(str(Path(__file__).with_name('quality-art.py')), run_name='__main__')

if __name__ == '__main__':
    generate()
