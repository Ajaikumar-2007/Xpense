from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Account, AccountTransfer, BalanceAdjustment, User
from app.schemas.schemas import (
    AccountOut,
    AccountsSummaryOut,
    AdjustBalanceRequest,
    AdjustmentOut,
    TransferOut,
    TransferRequest,
)
from app.services.security import get_current_user

router = APIRouter(prefix="/api/accounts", tags=["accounts"])

SLUG_ORDER = {"cash": 0, "google_pay": 1, "wallet": 2}


def _get_user_account(db: Session, user_id: int, account_id: int) -> Account:
    account = db.scalar(
        select(Account).where(Account.id == account_id, Account.user_id == user_id)
    )
    if account is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found.",
        )
    return account


@router.get("", response_model=AccountsSummaryOut)
def list_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    accounts = list(
        db.scalars(select(Account).where(Account.user_id == current_user.id)).all()
    )
    accounts.sort(key=lambda a: SLUG_ORDER.get(a.slug, 99))
    total = sum((Decimal(a.balance) for a in accounts), Decimal("0.00"))
    return AccountsSummaryOut(
        accounts=[AccountOut.model_validate(a) for a in accounts],
        total_balance=total,
    )


@router.post("/{account_id}/adjust", response_model=AdjustmentOut, status_code=status.HTTP_201_CREATED)
def adjust_balance(
    account_id: int,
    payload: AdjustBalanceRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    account = _get_user_account(db, current_user.id, account_id)
    previous = Decimal(account.balance)
    new_bal = Decimal(payload.new_balance)
    delta = new_bal - previous

    account.balance = new_bal
    adjustment = BalanceAdjustment(
        user_id=current_user.id,
        account_id=account.id,
        previous_balance=previous,
        new_balance=new_bal,
        delta=delta,
        reason=payload.reason.strip(),
    )
    db.add(adjustment)
    db.commit()
    db.refresh(adjustment)

    return AdjustmentOut(
        id=adjustment.id,
        account_id=account.id,
        account_name=account.name,
        previous_balance=adjustment.previous_balance,
        new_balance=adjustment.new_balance,
        delta=adjustment.delta,
        reason=adjustment.reason,
        created_at=adjustment.created_at,
    )


@router.get("/adjustments", response_model=list[AdjustmentOut])
def list_adjustments(
    account_id: int | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = (
        select(BalanceAdjustment, Account.name)
        .join(Account, BalanceAdjustment.account_id == Account.id)
        .where(BalanceAdjustment.user_id == current_user.id)
        .order_by(BalanceAdjustment.created_at.desc(), BalanceAdjustment.id.desc())
        .limit(limit)
    )
    if account_id is not None:
        stmt = stmt.where(BalanceAdjustment.account_id == account_id)

    rows = db.execute(stmt).all()
    return [
        AdjustmentOut(
            id=adj.id,
            account_id=adj.account_id,
            account_name=acc_name,
            previous_balance=adj.previous_balance,
            new_balance=adj.new_balance,
            delta=adj.delta,
            reason=adj.reason,
            created_at=adj.created_at,
        )
        for adj, acc_name in rows
    ]


@router.post("/transfer", response_model=TransferOut, status_code=status.HTTP_201_CREATED)
def transfer_money(
    payload: TransferRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.from_account_id == payload.to_account_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Source and destination accounts must be different.",
        )

    from_acc = _get_user_account(db, current_user.id, payload.from_account_id)
    to_acc = _get_user_account(db, current_user.id, payload.to_account_id)

    amount = Decimal(payload.amount)
    if not current_user.allow_overdraft and Decimal(from_acc.balance) < amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Insufficient balance in {from_acc.name}. Available: ₹{Decimal(from_acc.balance):.2f}.",
        )

    from_acc.balance = Decimal(from_acc.balance) - amount
    to_acc.balance = Decimal(to_acc.balance) + amount

    transfer = AccountTransfer(
        user_id=current_user.id,
        from_account_id=from_acc.id,
        to_account_id=to_acc.id,
        amount=amount,
        note=payload.note.strip(),
    )
    db.add(transfer)
    db.commit()
    db.refresh(transfer)

    return TransferOut(
        id=transfer.id,
        from_account_id=from_acc.id,
        from_account_name=from_acc.name,
        to_account_id=to_acc.id,
        to_account_name=to_acc.name,
        amount=transfer.amount,
        note=transfer.note,
        created_at=transfer.created_at,
    )


@router.get("/transfers", response_model=list[TransferOut])
def list_transfers(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    accounts = {
        a.id: a.name
        for a in db.scalars(select(Account).where(Account.user_id == current_user.id)).all()
    }
    transfers = db.scalars(
        select(AccountTransfer)
        .where(AccountTransfer.user_id == current_user.id)
        .order_by(AccountTransfer.created_at.desc(), AccountTransfer.id.desc())
        .limit(limit)
    ).all()

    return [
        TransferOut(
            id=t.id,
            from_account_id=t.from_account_id,
            from_account_name=accounts.get(t.from_account_id, "Unknown"),
            to_account_id=t.to_account_id,
            to_account_name=accounts.get(t.to_account_id, "Unknown"),
            amount=t.amount,
            note=t.note,
            created_at=t.created_at,
        )
        for t in transfers
    ]
