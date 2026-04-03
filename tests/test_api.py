import pytest
from httpx import AsyncClient, ASGITransport
from taskboard.main import app


@pytest.fixture(autouse=True)
async def setup_db():
    from taskboard.database import init_db
    await init_db()


@pytest.mark.asyncio
async def test_create_board():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.post("/api/boards/", json={"title": "Test Board"})
        assert r.status_code == 200
        assert r.json()["title"] == "Test Board"


@pytest.mark.asyncio
async def test_get_boards():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.get("/api/boards/")
        assert r.status_code == 200
        assert isinstance(r.json(), list)


@pytest.mark.asyncio
async def test_board_has_default_columns():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        r = await client.post("/api/boards/", json={"title": "Board With Columns"})
        board_id = r.json()["id"]

        r = await client.get(f"/api/boards/{board_id}")
        assert r.status_code == 200
        assert len(r.json()["columns"]) == 3


@pytest.mark.asyncio
async def test_create_and_delete_card():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        board = await client.post("/api/boards/", json={"title": "Card Test"})
        board_data = (await client.get(f"/api/boards/{board.json()['id']}")).json()
        col_id = board_data["columns"][0]["id"]

        card = await client.post("/api/cards/", json={
            "title": "My Card",
            "description": "desc",
            "color": "blue",
            "column_id": col_id
        })
        assert card.status_code == 200
        card_id = card.json()["id"]

        r = await client.delete(f"/api/cards/{card_id}")
        assert r.json()["ok"] is True