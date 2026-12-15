from datetime import date, datetime
from decimal import Decimal, ROUND_HALF_UP
from zoneinfo import ZoneInfo

from dateutil.relativedelta import relativedelta
from fastapi import HTTPException

from .config import APP_TIMEZONE

CYCLE_MONTHS = {"Monthly": 1, "Quarterly": 3, "Half-Yearly": 6, "Yearly": 12}


def ok(data=None, message: str = "Success"):
    """Consistent success response format."""
    return {"success": True, "message": message, "data": data}


def build_where(clauses: list) -> str:
    return ("WHERE " + " AND ".join(clauses)) if clauses else ""


def today_ist() -> date:
    """All date logic uses IST, never the server's or database's timezone."""
    return datetime.now(ZoneInfo(APP_TIMEZONE)).date()


def money(value) -> Decimal:
    return Decimal(value).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def monthly_equivalent(cost, cycle: str) -> Decimal:
    return money(Decimal(cost) / CYCLE_MONTHS[cycle])


def annual_equivalent(cost, cycle: str) -> Decimal:
    return money(Decimal(cost) * 12 / CYCLE_MONTHS[cycle])


def next_renewal_date(current: date, cycle: str) -> date:
    """Calendar-based: 15 Jan + 1 month = 15 Feb (not +30 days)."""
    return current + relativedelta(months=CYCLE_MONTHS[cycle])


def validate_asset_dates(purchase_date: date, warranty_expiry_date: date):
    if warranty_expiry_date < purchase_date:
        raise HTTPException(422, "Warranty expiry date cannot be earlier than the purchase date")


def validate_subscription_rules(total: int, used: int, start: date, renewal: date):
    if used > total:
        raise HTTPException(422, "Used licenses cannot exceed total licenses")
    if renewal < start:
        raise HTTPException(422, "Next renewal date cannot be earlier than the start date")