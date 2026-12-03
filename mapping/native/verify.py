#!/usr/bin/env python3
"""Compatibility entry point for the manuscript's reproduction link."""
from pathlib import Path
import runpy
runpy.run_path(str(Path(__file__).resolve().parents[2]/'scripts/reproduce.py'),run_name='__main__')
