# TaskBoard 📋

Trello-like task board built with FastAPI, SQLite and vanilla JavaScript.

![TaskBoard](screenshot.png)

## Features

- Create multiple boards
- Columns: To Do, In Progress, Done (+ custom columns)
- Cards with title, description and color labels
- Edit and move cards between columns
- Delete boards and cards
- Persistent storage with SQLite

## Stack

- **Backend:** FastAPI + SQLAlchemy + SQLite
- **Frontend:** Vanilla JS + CSS (no frameworks)
- **Tests:** pytest + httpx

## Installation
```bash
git clone https://github.com/wibantexx/taskboard.git
cd taskboard
python -m venv venv
venv\Scripts\activate
pip install -e .
```

## Run
```bash
uvicorn taskboard.main:app --reload
```

Then open http://localhost:8000

## Tests
```bash
python -m pytest tests/ -v -p no:cacheprovider
```