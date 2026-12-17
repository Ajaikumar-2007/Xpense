from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Auth & User ---
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    currency: str
    allow_overdraft: bool
    created_at: datetime


class UserSettingsUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    allow_overdraft: bool | None = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Accounts, Adjustments & Transfers ---
class AccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    balance: Decimal
    updated_at: datetime


class AccountsSummaryOut(BaseModel):
    accounts: list[AccountOut]
    total_balance: Decimal


class AdjustBalanceRequest(BaseModel):
    new_balance: Decimal = Field(ge=Decimal("0.00"), max_digits=12, decimal_places=2)
    reason: str = Field(min_length=1, max_length=255)


class AdjustmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    account_id: int
    account_name: str
    previous_balance: Decimal
    new_balance: Decimal
    delta: Decimal
    reason: str
    created_at: datetime


class TransferRequest(BaseModel):
    from_account_id: int
    to_account_id: int
    amount: Decimal = Field(gt=Decimal("0.00"), max_digits=12, decimal_places=2)
    note: str = Field(default="", max_length=255)


class TransferOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    from_account_id: int
    from_account_name: str
    to_account_id: int
    to_account_name: str
    amount: Decimal
    note: str
    created_at: datetime


# --- Categories ---
class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    color: str
    icon: str
    is_default: bool


# --- Transactions ---
class TransactionCreate(BaseModel):
    amount: Decimal = Field(gt=Decimal("0.00"), max_digits=12, decimal_places=2)
    description: str = Field(min_length=1, max_length=255)
    account_id: int
    category_id: int | None = None
    type: Literal["expense", "income"] = "expense"
    occurred_at: datetime | None = None


class TransactionUpdate(BaseModel):
    amount: Decimal | None = Field(default=None, gt=Decimal("0.00"), max_digits=12, decimal_places=2)
    description: str | None = Field(default=None, min_length=1, max_length=255)
    account_id: int | None = None
    category_id: int | None = None
    type: Literal["expense", "income"] | None = None
    occurred_at: datetime | None = None


class TransactionOut(BaseModel):
    id: int
    account_id: int
    account_name: str
    account_slug: str
    category_id: int
    category_name: str
    category_color: str
    category_icon: str
    type: Literal["expense", "income"]
    amount: Decimal
    description: str
    occurred_at: datetime
    created_at: datetime


class TransactionListOut(BaseModel):
    items: list[TransactionOut]
    total: int


# --- Analytics ---
class CategorySpendingItem(BaseModel):
    category_id: int
    category_name: str
    color: str
    amount: Decimal
    percentage: float
    count: int


class SpendingAnalyticsOut(BaseModel):
    period: str
    start_date: datetime | None
    end_date: datetime | None
    total_expenses: Decimal
    total_income: Decimal
    categories: list[CategorySpendingItem]
