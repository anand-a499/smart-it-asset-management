from decimal import Decimal
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db, update_row
from ..schemas import (BillingCycle, SubscriptionCategory, SubscriptionCreate,
                       SubscriptionStatus, SubscriptionUpdate)
from ..utils import (annual_equivalent, build_where, money, monthly_equivalent,
                     next_renewal_date, ok, validate_subscription_rules)

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

SORT_COLUMNS = {
    "next_renewal_date": "next_renewal_date",
    "subscription_cost": "subscription_cost",
    "subscription_name": "subscription_name",
    "created_at": "created_at",
}


def enrich(row: dict) -> dict:
    """Add calculated fields. Cancelled/expired subscriptions have zero recurring cost."""
    total, used = row["total_licenses"], row["used_licenses"]
    unused = total - used
    utilization = (Decimal(used) * 100 / Decimal(total)).quantize(Decimal("0.01"))
    is_active = row["subscription_status"] == "Active"

    monthly = monthly_equivalent(row["subscription_cost"], row["billing_cycle"]) if is_active else money(0)
    annual = annual_equivalent(row["subscription_cost"], row["billing_cycle"]) if is_active else money(0)

    row["auto_renewal"] = bool(row["auto_renewal"])  # MySQL stores booleans as 0/1
    row["unused_licenses"] = unused
    row["license_utilization_pct"] = utilization
    row["low_utilization"] = is_active and utilization < 50
    row["monthly_equivalent"] = monthly
    row["annual_equivalent"] = annual
    row["unused_license_monthly_cost"] = money(monthly * unused / total)
    return row


def fetch_subscription(db, subscription_id: int, lock: bool = False) -> dict:
    sql = "SELECT * FROM subscriptions WHERE id = %s" + (" FOR UPDATE" if lock else "")
    row = db.execute(sql, (subscription_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Subscription not found")
    return row


@router.post("", status_code=201)
def create_subscription(body: SubscriptionCreate, db=Depends(get_db)):
    cur = db.execute(
        """INSERT INTO subscriptions
           (subscription_name, service_provider, subscription_category, subscription_cost, billing_cycle,
            subscription_start_date, next_renewal_date, total_licenses, used_licenses,
            subscription_status, auto_renewal, notes)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)""",
        (body.subscription_name, body.service_provider, body.subscription_category,
         body.subscription_cost, body.billing_cycle, body.subscription_start_date,
         body.next_renewal_date, body.total_licenses, body.used_licenses,
         body.subscription_status, body.auto_renewal, body.notes),
    )
    new_id = cur.lastrowid
    db.commit()
    return ok(enrich(fetch_subscription(db, new_id)), "Subscription created successfully")


@router.get("")
def list_subscriptions(
    status: Optional[SubscriptionStatus] = None,
    billing_cycle: Optional[BillingCycle] = None,
    category: Optional[SubscriptionCategory] = None,
    q: Optional[str] = None,
    sort_by: Literal["next_renewal_date", "subscription_cost",
                     "subscription_name", "created_at"] = "next_renewal_date",
    order: Literal["asc", "desc"] = "asc",
    db=Depends(get_db),
):
    clauses, params = [], []
    if status:
        clauses.append("subscription_status = %s")
        params.append(status)
    if billing_cycle:
        clauses.append("billing_cycle = %s")
        params.append(billing_cycle)
    if category:
        clauses.append("subscription_category = %s")
        params.append(category)
    if q:
        clauses.append("(subscription_name LIKE %s OR service_provider LIKE %s)")
        params += [f"%{q}%"] * 2

    sql = f"SELECT * FROM subscriptions {build_where(clauses)} ORDER BY {SORT_COLUMNS[sort_by]} {order.upper()}, id"
    return ok([enrich(r) for r in db.execute(sql, params).fetchall()])


@router.get("/{subscription_id}")
def get_subscription(subscription_id: int, db=Depends(get_db)):
    return ok(enrich(fetch_subscription(db, subscription_id)))


@router.patch("/{subscription_id}")
def update_subscription(subscription_id: int, body: SubscriptionUpdate, db=Depends(get_db)):
    current = fetch_subscription(db, subscription_id, lock=True)
    values = body.model_dump(exclude_unset=True, exclude_none=True)
    if not values:
        raise HTTPException(400, "No fields provided to update")

    validate_subscription_rules(
        values.get("total_licenses", current["total_licenses"]),
        values.get("used_licenses", current["used_licenses"]),
        values.get("subscription_start_date", current["subscription_start_date"]),
        values.get("next_renewal_date", current["next_renewal_date"]),
    )
    row = update_row(db, "subscriptions", subscription_id, values)
    db.commit()
    return ok(enrich(row), "Subscription updated successfully")


@router.post("/{subscription_id}/renew")
def renew_subscription(subscription_id: int, db=Depends(get_db)):
    sub = fetch_subscription(db, subscription_id, lock=True)
    if sub["subscription_status"] != "Active":
        raise HTTPException(409, "Only active subscriptions can be renewed")

    new_date = next_renewal_date(sub["next_renewal_date"], sub["billing_cycle"])
    row = update_row(db, "subscriptions", subscription_id, {"next_renewal_date": new_date})
    db.commit()
    return ok(enrich(row), f"Subscription renewed. Next renewal on {new_date.isoformat()}")