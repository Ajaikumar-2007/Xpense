from decimal import Decimal
from sqlalchemy.orm import Session

from app.models.models import Account, Category, User

DEFAULT_ACCOUNTS = [
    ("cash", "Cash on Hand"),
    ("google_pay", "Google Pay"),
    ("wallet", "Wallet"),
]

DEFAULT_CATEGORIES = [
    ("Food", "#5B50EC", "utensils"),
    ("Transport", "#3B82F6", "car"),
    ("Shopping", "#EC4899", "shopping-bag"),
    ("Entertainment", "#F59E0B", "film"),
    ("Education", "#8B5CF6", "graduation-cap"),
    ("Bills", "#EF4444", "receipt"),
    ("Health", "#10B981", "heart-pulse"),
    ("Other", "#64748B", "tag"),
    ("Income", "#16A34A", "trending-up"),
]

KEYWORD_CATEGORY_MAP = {
    "Food": ["lunch", "dinner", "breakfast", "coffee", "tea", "snack", "food", "swiggy", "zomato", "restaurant", "cafe", "grocer", "milk", "bread", "pizza", "burger", "biryani"],
    "Transport": ["uber", "ola", "rapido", "auto", "cab", "metro", "bus", "train", "flight", "petrol", "diesel", "fuel", "parking", "toll", "ticket"],
    "Shopping": ["amazon", "flipkart", "myntra", "mall", "shirt", "shoes", "clothes", "watch", "bag", "shop", "electronics", "gadget"],
    "Entertainment": ["netflix", "spotify", "movie", "cinema", "pvr", "inox", "game", "concert", "prime", "hotstar", "youtube"],
    "Education": ["course", "udemy", "book", "tuition", "exam", "college", "school", "fee", "stationery", "pen", "notebook"],
    "Bills": ["bill", "electricity", "water", "rent", "wifi", "internet", "broadband", "recharge", "mobile", "gas", "emi", "insurance"],
    "Health": ["doctor", "pharmacy", "medicine", "hospital", "clinic", "dental", "gym", "vitamin", "test", "lab"],
}


def provision_user_defaults(db: Session, user: User) -> None:
    """Create the three required accounts and default categories for a new user."""
    for slug, name in DEFAULT_ACCOUNTS:
        db.add(Account(user_id=user.id, slug=slug, name=name, balance=Decimal("0.00")))

    for name, color, icon in DEFAULT_CATEGORIES:
        db.add(Category(user_id=user.id, name=name, color=color, icon=icon, is_default=True))


def smart_guess_category(description: str, tx_type: str, categories: list[Category]) -> Category:
    """Infer a category from transaction description when omitted in Quick Expense Add."""
    by_name = {c.name: c for c in categories}
    if tx_type == "income" and "Income" in by_name:
        return by_name["Income"]

    lower = description.lower()
    for cat_name, keywords in KEYWORD_CATEGORY_MAP.items():
        if cat_name in by_name and any(kw in lower for kw in keywords):
            return by_name[cat_name]

    return by_name.get("Other") or categories[0]
