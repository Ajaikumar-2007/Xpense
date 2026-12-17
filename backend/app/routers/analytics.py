from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Category, Transaction, User
from app.schemas.schemas import CategorySpendingItem, SpendingAnalyticsOut
from app.services.security import get_current_user

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


def _resolve_date_range(
    period: str,
    start_date: datetime | None,
    end_date: datetime | None,
) -> tuple[datetime | None, datetime | None]:
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    if period == "this_week":
        start = today_start - timedelta(days=today_start.weekday())
        return start, now
    if period == "this_month":
        start = today_start.replace(day=1)
        return start, now
    if period == "last_month":
        first_this_month = today_start.replace(day=1)
        last_month_end = first_this_month - timedelta(microseconds=1)
        last_month_start = last_month_end.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        return last_month_start, last_month_end
    if period == "this_year":
        start = today_start.replace(month=1, day=1)
        return start, now
    if period == "custom":
        if start_date is None or end_date is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="start_date and end_date are required for custom period.",
            )
        return start_date, end_date
    if period == "all_time":
        return None, None

    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid period. Use this_week, this_month, last_month, this_year, custom, or all_time.",
    )


@router.get("/spending", response_model=SpendingAnalyticsOut)
def spending_analytics(
    period: str = Query(default="this_month"),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resolved_start, resolved_end = _resolve_date_range(period, start_date, end_date)

    filters = [Transaction.user_id == current_user.id]
    if resolved_start is not None:
        filters.append(Transaction.occurred_at >= resolved_start)
    if resolved_end is not None:
        filters.append(Transaction.occurred_at <= resolved_end)

    expense_rows = db.execute(
        select(
            Category.id,
            Category.name,
            Category.color,
            func.coalesce(func.sum(Transaction.amount), 0),
            func.count(Transaction.id),
        )
        .join(Transaction, Transaction.category_id == Category.id)
        .where(*filters, Transaction.type == "expense")
        .group_by(Category.id, Category.name, Category.color)
        .order_by(func.sum(Transaction.amount).desc())
    ).all()

    total_expenses = sum((Decimal(row[3]) for row in expense_rows), Decimal("0.00"))

    income_total_raw = db.scalar(
        select(func.coalesce(func.sum(Transaction.amount), 0)).where(
            *filters, Transaction.type == "income"
        )
    )
    total_income = Decimal(income_total_raw or 0)

    categories: list[CategorySpendingItem] = []
    for cat_id, cat_name, cat_color, raw_amt, cnt in expense_rows:
        amt = Decimal(raw_amt)
        pct = float((amt / total_expenses) * Decimal("100")) if total_expenses > 0 else 0.0
        categories.append(
            CategorySpendingItem(
                category_id=cat_id,
                category_name=cat_name,
                color=cat_color,
                amount=amt,
                percentage=round(pct, 1),
                count=int(cnt),
            )
        )

    return SpendingAnalyticsOut(
        period=period,
        start_date=resolved_start,
        end_date=resolved_end,
        total_expenses=total_expenses,
        total_income=total_income,
        categories=categories,
    )
