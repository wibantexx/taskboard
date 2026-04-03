from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from taskboard.database import get_db
from taskboard.models import Board, Column, Card

router = APIRouter(prefix="/api/boards", tags=["boards"])


class BoardCreate(BaseModel):
    title: str


class ColumnCreate(BaseModel):
    title: str


@router.get("/")
async def get_boards(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Board).order_by(Board.created_at))
    return result.scalars().all()


@router.post("/")
async def create_board(data: BoardCreate, db: AsyncSession = Depends(get_db)):
    board = Board(title=data.title)
    db.add(board)
    await db.commit()
    await db.refresh(board)

    # Создаём три стандартные колонки
    for i, title in enumerate(["To Do", "In Progress", "Done"]):
        col = Column(title=title, position=i, board_id=board.id)
        db.add(col)
    await db.commit()
    return board


@router.get("/{board_id}")
async def get_board(board_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Board)
        .where(Board.id == board_id)
        .options(
            selectinload(Board.columns).selectinload(Column.cards)
        )
    )
    board = result.scalar_one_or_none()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    return board


@router.delete("/{board_id}")
async def delete_board(board_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Board).where(Board.id == board_id))
    board = result.scalar_one_or_none()
    if not board:
        raise HTTPException(status_code=404, detail="Board not found")
    await db.delete(board)
    await db.commit()
    return {"ok": True}


@router.post("/{board_id}/columns")
async def create_column(
    board_id: int, data: ColumnCreate, db: AsyncSession = Depends(get_db)
):
    column = Column(title=data.title, board_id=board_id)
    db.add(column)
    await db.commit()
    await db.refresh(column)
    return column