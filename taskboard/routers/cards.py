from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from taskboard.database import get_db
from taskboard.models import Card

router = APIRouter(prefix="/api/cards", tags=["cards"])


class CardCreate(BaseModel):
    title: str
    description: str = ""
    color: str = "default"
    column_id: int


class CardUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    color: str | None = None
    column_id: int | None = None
    position: int | None = None


@router.post("/")
async def create_card(data: CardCreate, db: AsyncSession = Depends(get_db)):
    card = Card(
        title=data.title,
        description=data.description,
        color=data.color,
        column_id=data.column_id,
    )
    db.add(card)
    await db.commit()
    await db.refresh(card)
    return card


@router.patch("/{card_id}")
async def update_card(
    card_id: int, data: CardUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Card).where(Card.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")

    if data.title is not None:
        card.title = data.title
    if data.description is not None:
        card.description = data.description
    if data.color is not None:
        card.color = data.color
    if data.column_id is not None:
        card.column_id = data.column_id
    if data.position is not None:
        card.position = data.position

    await db.commit()
    await db.refresh(card)
    return card


@router.delete("/{card_id}")
async def delete_card(card_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Card).where(Card.id == card_id))
    card = result.scalar_one_or_none()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    await db.delete(card)
    await db.commit()
    return {"ok": True}