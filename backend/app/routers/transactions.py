from datetime import datetime, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Account, Category, Transaction, User
from app.schemas.schemas import (
    CategoryOut,
    TransactionCreate,
    TransactionListOut,
    TransactionOut,
    TransactionUpdate,
)
from app.services.security import get_current_user
from app.services.seed import smart_guess_category

router = APIRouter(prefix="/api", tags=["transactions"])


def _serialize_transaction(tx: Transaction, account: Account, category: Category) -> TransactionOut:
    return TransactionOut(
        id=tx.id,
        account_id=account.id,
        account_name=account.name,
        account_slug=account.slug,
        category_id=category.id,
        category_name=category.name,
        category_color=category.color,
        category_icon=category.icon,
        type=tx.type,
        amount=tx.amount,
        description=tx.description,
        occurred_at=tx.occurred_at,
        created_at=tx.created_at,
    )


def _signed_delta(tx_type: str, amount: Decimal) -> Decimal:
    return -amount if tx_type == "expense" else amount


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cats = db.scalars(
        select(Category)
        .where(Category.user_id == current_user.id)
        .order_by(Category.id.asc())
    ).all()
    return [CategoryOut.model_validate(c) for c in cats]


@router.get("/transactions", response_model=TransactionListOut)
def list_transactions(
    search: str | None = Query(default=None),
    account_id: int | None = Query(default=None),
    category_id: int | None = Query(default=None),
    type: str | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    base_filter = [Transaction.user_id == current_user.id]
    if account_id is not None:
        base_filter.append(Transaction.account_id == account_id)
    if category_id is not None:
        base_filter.append(Transaction.category_id == category_id)
    if type in ("expense", "income"):
        base_filter.append(Transaction.type == type)
    if start_date is not None:
        base_filter.append(Transaction.occurred_at >= start_date)
    if end_date is not None:
        base_filter.append(Transaction.occurred_at <= end_date)
    if search and search.strip():
        term = f"%{search.strip()}%"
        base_filter.append(Transaction.description.ilike(term))

    total = db.scalar(select(func.count(Transaction.id)).where(*base_filter)) or 0

    rows = db.execute(
        select(Transaction, Account, Category)
        .join(Account, Transaction.account_id == Account.id)
        .join(Category, Transaction.category_id == Category.id)
        .where(*base_filter)
        .order_by(Transaction.occurred_at.desc(), Transaction.id.desc())
        .offset(offset)
        .limit(limit)
    ).all()

    return TransactionListOut(
        items=[_serialize_transaction(tx, acc, cat) for tx, acc, cat in rows],
        total=total,
    )


@router.post("/transactions", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = db.scalar(
        select(Account).where(Account.id == payload.account_id, Account.user_id == current_user.id)
    )
    if account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Payment account not found.")

    user_categories = list(
        db.scalars(select(Category).where(Category.user_id == current_user.id)).all()
    )
    if payload.category_id is not None:
        category = next((c for c in user_categories if c.id == payload.category_id), None)
        if category is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    else:
        category = smart_guess_category(payload.description, payload.type, user_categories)

    amount = Decimal(payload.amount)
    delta = _signed_delta(payload.type, amount)
    new_balance = Decimal(account.balance) + delta

    if not current_user.allow_overdraft and new_balance < Decimal("0.00"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance in {account.name}. Available: ₹{Decimal(account.balance):.2f}.",
        )

    account.balance = new_balance
    tx = Transaction(
        user_id=current_user.id,
        account_id=account.id,
        category_id=category.id,
        type=payload.type,
        amount=amount,
        description=payload.description.strip(),
        occurred_at=payload.occurred_at or datetime.now(timezone.utc),
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    return _serialize_transaction(tx, account, category)


@router.patch("/transactions/{tx_id}", response_model=TransactionOut)
def update_transaction(
    tx_id: int,
    payload: TransactionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tx = db.scalar(
        select(Transaction).where(Transaction.id == tx_id, Transaction.user_id == current_user.id)
    )
    if tx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    old_account = db.scalar(
        select(Account).where(Account.id == tx.account_id, Account.user_id == current_user.id)
    )
    new_account_id = payload.account_id if payload.account_id is not None else tx.account_id
    new_account = db.scalar(
        select(Account).where(Account.id == new_account_id, Account.user_id == current_user.id)
    )
    if old_account is None or new_account is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found.")

    new_category_id = payload.category_id if payload.category_id is not None else tx.category_id
    category = db.scalar(
        select(Category).where(Category.id == new_category_id, Category.user_id == current_user.id)
    )
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    new_type = payload.type if payload.type is not None else tx.type
    new_amount = Decimal(payload.amount) if payload.amount is not None else Decimal(tx.amount)

    # Reverse old impact, then apply new impact
    old_delta = _signed_delta(tx.type, Decimal(tx.amount))
    new_delta = _signed_delta(new_type, new_amount)

    if old_account.id == new_account.id:
        candidate_balance = Decimal(old_account.balance) - old_delta + new_delta
        if not current_user.allow_overdraft and candidate_balance < Decimal("0.00"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Insufficient balance in {old_account.name} for this update.",
            )
        old_account.balance = candidate_balance
    else:
        reverted_old = Decimal(old_account.balance) - old_delta
        candidate_new = Decimal(new_account.balance) + new_delta
        if not current_user.allow_overdraft and (reverted_old < Decimal("0.00") or candidate_new < Decimal("0.00")):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Insufficient balance for this account change.",
            )
        old_account.balance = reverted_old
        new_account.balance = candidate_new

    tx.account_id = new_account.id
    tx.category_id = category.id
    tx.type = new_type
    tx.amount = new_amount
    if payload.description is not None:
        tx.description = payload.description.strip()
    if payload.occurred_at is not None:
        tx.occurred_at = payload.occurred_at

    db.commit()
    db.refresh(tx)
    return _serialize_transaction(tx, new_account, category)


@router.delete("/transactions/{tx_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    tx_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tx = db.scalar(
        select(Transaction).where(Transaction.id == tx_id, Transaction.user_id == current_user.id)
    )
    if tx is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found.")

    account = db.scalar(
        select(Account).where(Account.id == tx.account_id, Account.user_id == current_user.id)
    )
    if account is not None:
        reverted = Decimal(account.balance) - _signed_delta(tx.type, Decimal(tx.amount))
        if not current_user.allow_overdraft and reverted < Decimal("0.00"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot delete income transaction: {account.name} balance would become negative.",
            )
        account.balance = reverted

    db.delete(tx)
    db.commit()
    return None
