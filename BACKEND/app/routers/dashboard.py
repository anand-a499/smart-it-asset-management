from datetime import timedelta

from fastapi import APIRouter, Depends, Query

from ..database import get_db
from ..utils import ok, today_ist

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

# Number of months per billing cycle, used inside SQL
MONTHS = "(CASE billing_cycle WHEN 'Monthly' THEN 1 WHEN 'Quarterly' THEN 3 WHEN 'Half-Yearly' THEN 6 ELSE 12 END)"
MONTHLY = f"(subscription_cost / {MONTHS})"
ANNUAL = f"(subscription_cost * 12 / {MONTHS})"
UNUSED_COST = f"({MONTHLY} * (total_licenses - used_licenses) / total_licenses)"


def window(days: int = 30):
    today = today_ist()  # date arithmetic always uses IST
    return {"today": today, "limit": today + timedelta(days=days)}


@router.get("/summary")
def summary(db=Depends(get_db)):
    p = window()
    a = db.execute(
        """SELECT COUNT(*) AS total_assets,
                  COUNT(CASE WHEN asset_status = 'Assigned' THEN 1 END) AS assigned_assets,
                  COUNT(CASE WHEN asset_status = 'Available' THEN 1 END) AS available_assets,
                  COUNT(CASE WHEN asset_status = 'Under Maintenance' THEN 1 END) AS assets_under_maintenance,
                  COALESCE(SUM(purchase_price), 0) AS total_asset_purchase_value,
                  COUNT(CASE WHEN asset_status <> 'Retired'
                              AND warranty_expiry_date BETWEEN %(today)s AND %(limit)s THEN 1 END)
                        AS warranty_expiring_30_days
           FROM assets""", p).fetchone()

    s = db.execute(
        f"""SELECT COUNT(*) AS active_subscriptions,
                   COALESCE(ROUND(SUM({MONTHLY}), 2), 0) AS monthly_subscription_expenses,
                   COALESCE(ROUND(SUM({ANNUAL}), 2), 0) AS annual_subscription_expenses,
                   COUNT(CASE WHEN next_renewal_date BETWEEN %(today)s AND %(limit)s THEN 1 END)
                        AS renewals_30_days,
                   COALESCE(SUM(total_licenses - used_licenses), 0) AS total_unused_licenses,
                   COALESCE(ROUND(SUM({UNUSED_COST}), 2), 0) AS monthly_unused_license_cost
            FROM subscriptions WHERE subscription_status = 'Active'""", p).fetchone()

    return ok({**a, **s, "as_of_date": p["today"]})


@router.get("/expenses")
def expenses(db=Depends(get_db)):
    by_category = db.execute(
        f"""SELECT subscription_category AS category, COUNT(*) AS subscriptions,
                   ROUND(SUM({MONTHLY}), 2) AS monthly_cost, ROUND(SUM({ANNUAL}), 2) AS annual_cost
            FROM subscriptions WHERE subscription_status = 'Active'
            GROUP BY subscription_category ORDER BY monthly_cost DESC""").fetchall()

    by_provider = db.execute(
        f"""SELECT service_provider AS provider, COUNT(*) AS subscriptions,
                   ROUND(SUM({MONTHLY}), 2) AS monthly_cost, ROUND(SUM({ANNUAL}), 2) AS annual_cost
            FROM subscriptions WHERE subscription_status = 'Active'
            GROUP BY service_provider ORDER BY monthly_cost DESC""").fetchall()

    utilization = db.execute(
        f"""SELECT id, subscription_name, total_licenses, used_licenses,
                   total_licenses - used_licenses AS unused_licenses,
                   ROUND(used_licenses * 100.0 / total_licenses, 2) AS utilization_pct,
                   ROUND({UNUSED_COST}, 2) AS unused_monthly_cost,
                   (used_licenses * 100.0 / total_licenses) < 50 AS low_utilization
            FROM subscriptions WHERE subscription_status = 'Active'
            ORDER BY utilization_pct ASC""").fetchall()
    for row in utilization:
        row["low_utilization"] = bool(row["low_utilization"])  # MySQL returns 0/1

    assets_by_category = db.execute(
        """SELECT asset_category AS category, COUNT(*) AS `count`, SUM(purchase_price) AS total_value
           FROM assets GROUP BY asset_category ORDER BY `count` DESC""").fetchall()

    assets_by_status = db.execute(
        """SELECT asset_status AS status, COUNT(*) AS `count`
           FROM assets GROUP BY asset_status ORDER BY `count` DESC""").fetchall()

    return ok({
        "by_category": by_category,
        "by_provider": by_provider,
        "license_utilization": utilization,
        "assets_by_category": assets_by_category,
        "assets_by_status": assets_by_status,
    })


@router.get("/upcoming-renewals")
def upcoming_renewals(days: int = Query(30, ge=1, le=365), db=Depends(get_db)):
    p = window(days)
    renewals = db.execute(
        """SELECT id, subscription_name, service_provider, subscription_cost, billing_cycle,
                  next_renewal_date, auto_renewal, DATEDIFF(next_renewal_date, %(today)s) AS days_remaining
           FROM subscriptions
           WHERE subscription_status = 'Active'
             AND next_renewal_date BETWEEN %(today)s AND %(limit)s
           ORDER BY next_renewal_date""", p).fetchall()
    for r in renewals:
        r["auto_renewal"] = bool(r["auto_renewal"])

    warranties = db.execute(
        """SELECT id, asset_code, asset_name, asset_category, asset_status, warranty_expiry_date,
                  DATEDIFF(warranty_expiry_date, %(today)s) AS days_remaining
           FROM assets
           WHERE asset_status <> 'Retired'
             AND warranty_expiry_date BETWEEN %(today)s AND %(limit)s
           ORDER BY warranty_expiry_date""", p).fetchall()

    return ok({"as_of_date": p["today"], "renewals": renewals, "warranty_expiries": warranties})