# Tetris SPA

Python 3.12 + FastAPI static server for a responsive, single-page Tetris game.

## Run

From this directory:

```sh
uv run --python 3.12 uvicorn main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000. `uv` creates/uses `.venv` and syncs dependencies from `uv.lock`.

## Tests

```sh
node --test tests/*.js
node --check static/game.js
uv run --python 3.12 python -m compileall -q main.py
```

## Files

- `main.py`: FastAPI app serves the SPA and static assets.
- `static/index.html`: Korean-language game interface and SPA screens.
- `static/style.css`: Responsive dark arcade layout and touch-control styling.
- `static/game.js`: Board, pieces, collision, scoring, rendering, keyboard/touch input, and SPA state.
- `tests/test_game.js`: Collision, rotation, line clear/scoring, and level tests.
- `tests/test_spa.js`: Start/pause/resume state transition tests.
- `.python-version`, `pyproject.toml`, `uv.lock`: Python pin, project metadata/dependencies, and locked environment.
