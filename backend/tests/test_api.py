import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure test DB before importing app
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["SECRET_KEY"] = "test-secret-key-at-least-32-chars-long"

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402

engine = create_engine(f"sqlite:///{_tmp_db.name}", connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    return TestClient(app)


def register_user(client: TestClient, email="ajai@example.com", password="password123", name="Ajai Kumar"):
    res = client.post("/api/auth/register", json={"name": name, "email": email, "password": password})
    assert res.status_code == 201
    return res.json()["access_token"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_auth_required():
    c = TestClient(app)
    assert c.get("/api/accounts").status_code == 401
    assert c.get("/api/transactions").status_code == 401
    assert c.get("/api/analytics/spending").status_code == 401


def test_full_expense_tracker_workflow(client: TestClient):
    token = register_user(client)
    headers = auth_headers(token)

    # 1. Check 3 default accounts
    acc_res = client.get("/api/accounts", headers=headers)
    assert acc_res.status_code == 200
    data = acc_res.json()
    assert len(data["accounts"]) == 3
    slugs = [a["slug"] for a in data["accounts"]]
    assert slugs == ["cash", "google_pay", "wallet"]
    assert float(data["total_balance"]) == 0.0

    acc_by_slug = {a["slug"]: a for a in data["accounts"]}
    cash_id = acc_by_slug["cash"]["id"]
    gpay_id = acc_by_slug["google_pay"]["id"]
    wallet_id = acc_by_slug["wallet"]["id"]

    # 2. Adjust balances manually with reasons
    r1 = client.post(
        f"/api/accounts/{cash_id}/adjust",
        json={"new_balance": 2000, "reason": "Initial cash in hand"},
        headers=headers,
    )
    assert r1.status_code == 201
    assert float(r1.json()["delta"]) == 2000.0

    r2 = client.post(
        f"/api/accounts/{gpay_id}/adjust",
        json={"new_balance": 5000, "reason": "Bank opening balance"},
        headers=headers,
    )
    assert r2.status_code == 201

    r3 = client.post(
        f"/api/accounts/{wallet_id}/adjust",
        json={"new_balance": 1000, "reason": "Wallet cash"},
        headers=headers,
    )
    assert r3.status_code == 201

    acc_res = client.get("/api/accounts", headers=headers).json()
    assert float(acc_res["total_balance"]) == 8000.0

    # 3. Quick Expense Add (minimal fields: amount, description, account_id)
    tx_res = client.post(
        "/api/transactions",
        json={"amount": 150, "description": "Lunch", "account_id": gpay_id},
        headers=headers,
    )
    assert tx_res.status_code == 201
    tx = tx_res.json()
    assert tx["category_name"] == "Food"
    assert tx["type"] == "expense"
    assert float(tx["amount"]) == 150.0

    # Verify GPay deducted and total updated
    acc_res = client.get("/api/accounts", headers=headers).json()
    acc_by_slug = {a["slug"]: a for a in acc_res["accounts"]}
    assert float(acc_by_slug["google_pay"]["balance"]) == 4850.0
    assert float(acc_res["total_balance"]) == 7850.0

    # 4. Overdraft prevention
    over_res = client.post(
        "/api/transactions",
        json={"amount": 5000, "description": "Expensive phone", "account_id": wallet_id},
        headers=headers,
    )
    assert over_res.status_code == 400
    assert "Insufficient balance" in over_res.json()["detail"]

    # 5. Transfer between accounts (GPay -> Wallet ₹500)
    tr_res = client.post(
        "/api/accounts/transfer",
        json={"from_account_id": gpay_id, "to_account_id": wallet_id, "amount": 500, "note": "ATM withdrawal"},
        headers=headers,
    )
    assert tr_res.status_code == 201
    acc_res = client.get("/api/accounts", headers=headers).json()
    acc_by_slug = {a["slug"]: a for a in acc_res["accounts"]}
    assert float(acc_by_slug["google_pay"]["balance"]) == 4350.0
    assert float(acc_by_slug["wallet"]["balance"]) == 1500.0
    assert float(acc_res["total_balance"]) == 7850.0  # Unchanged total

    # 6. Analytics excludes transfer and counts only the ₹150 expense
    an_res = client.get("/api/analytics/spending?period=this_month", headers=headers).json()
    assert float(an_res["total_expenses"]) == 150.0
    assert len(an_res["categories"]) == 1
    assert an_res["categories"][0]["category_name"] == "Food"
    assert an_res["categories"][0]["percentage"] == 100.0

    # 7. Edit transaction amount & account (move ₹150 Lunch -> ₹250 on Cash)
    edit_res = client.patch(
        f"/api/transactions/{tx['id']}",
        json={"amount": 250, "account_id": cash_id},
        headers=headers,
    )
    assert edit_res.status_code == 200
    acc_res = client.get("/api/accounts", headers=headers).json()
    acc_by_slug = {a["slug"]: a for a in acc_res["accounts"]}
    assert float(acc_by_slug["google_pay"]["balance"]) == 4500.0  # refunded 150
    assert float(acc_by_slug["cash"]["balance"]) == 1750.0  # deducted 250
    assert float(acc_res["total_balance"]) == 7750.0

    # 8. Delete transaction refunds Cash
    del_res = client.delete(f"/api/transactions/{tx['id']}", headers=headers)
    assert del_res.status_code == 204
    acc_res = client.get("/api/accounts", headers=headers).json()
    acc_by_slug = {a["slug"]: a for a in acc_res["accounts"]}
    assert float(acc_by_slug["cash"]["balance"]) == 2000.0
    assert float(acc_res["total_balance"]) == 8000.0


def test_user_isolation(client: TestClient):
    token_a = register_user(client, email="usera@example.com", name="User A")
    token_b = register_user(client, email="userb@example.com", name="User B")

    acc_a = client.get("/api/accounts", headers=auth_headers(token_a)).json()["accounts"][0]
    res = client.post(
        f"/api/accounts/{acc_a['id']}/adjust",
        json={"new_balance": 999, "reason": "Hack"},
        headers=auth_headers(token_b),
    )
    assert res.status_code == 404
