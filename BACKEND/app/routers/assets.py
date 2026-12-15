from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db, update_row
from ..schemas import AssetCategory, AssetCreate, AssetStatus, AssetUpdate, AssignRequest
from ..utils import build_where, ok, validate_asset_dates

router = APIRouter(prefix="/assets", tags=["IT Assets"])

ASSET_SELECT = """
    SELECT a.*, e.employee_name AS assigned_employee_name, e.employee_id AS assigned_employee_code
    FROM assets a
    LEFT JOIN employees e ON e.id = a.assigned_employee_id
"""

SORT_COLUMNS = {
    "purchase_price": "a.purchase_price",
    "purchase_date": "a.purchase_date",
    "warranty_expiry_date": "a.warranty_expiry_date",
    "asset_name": "a.asset_name",
    "created_at": "a.created_at",
}


def fetch_asset(db, asset_id: int):
    row = db.execute(ASSET_SELECT + " WHERE a.id = %s", (asset_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Asset not found")
    return row


def lock_asset(db, asset_id: int):
    row = db.execute("SELECT * FROM assets WHERE id = %s FOR UPDATE", (asset_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Asset not found")
    return row


@router.post("", status_code=201)
def create_asset(body: AssetCreate, db=Depends(get_db)):
    cur = db.execute(
        """INSERT INTO assets (asset_code, asset_name, asset_category, brand, model, serial_number,
                               purchase_date, purchase_price, warranty_expiry_date, asset_status, notes)
           VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'Available', %s)""",
        (body.asset_code, body.asset_name, body.asset_category, body.brand, body.model,
         body.serial_number, body.purchase_date, body.purchase_price,
         body.warranty_expiry_date, body.notes),
    )
    new_id = cur.lastrowid
    db.commit()
    return ok(fetch_asset(db, new_id), "Asset created successfully")


@router.get("")
def list_assets(
    category: Optional[AssetCategory] = None,
    status: Optional[AssetStatus] = None,
    assigned_employee_id: Optional[int] = None,
    q: Optional[str] = None,
    sort_by: Literal["purchase_price", "purchase_date", "warranty_expiry_date",
                     "asset_name", "created_at"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
    db=Depends(get_db),
):
    clauses, params = [], []
    if category:
        clauses.append("a.asset_category = %s")
        params.append(category)
    if status:
        clauses.append("a.asset_status = %s")
        params.append(status)
    if assigned_employee_id:
        clauses.append("a.assigned_employee_id = %s")
        params.append(assigned_employee_id)
    if q:
        clauses.append("(a.asset_name LIKE %s OR a.asset_code LIKE %s OR a.serial_number LIKE %s)")
        params += [f"%{q}%"] * 3

    sql = f"{ASSET_SELECT} {build_where(clauses)} ORDER BY {SORT_COLUMNS[sort_by]} {order.upper()}, a.id"
    return ok(db.execute(sql, params).fetchall())


@router.get("/{asset_id}")
def get_asset(asset_id: int, db=Depends(get_db)):
    return ok(fetch_asset(db, asset_id))


@router.patch("/{asset_id}")
def update_asset(asset_id: int, body: AssetUpdate, db=Depends(get_db)):
    current = lock_asset(db, asset_id)
    values = body.model_dump(exclude_unset=True, exclude_none=True)
    if not values:
        raise HTTPException(400, "No fields provided to update")

    validate_asset_dates(
        values.get("purchase_date", current["purchase_date"]),
        values.get("warranty_expiry_date", current["warranty_expiry_date"]),
    )

    new_status = values.get("asset_status")
    if new_status == "Assigned" and current["asset_status"] != "Assigned":
        raise HTTPException(409, "Use the assign action to assign an asset to an employee")
    if new_status and new_status != "Assigned":
        # Any non-Assigned status means nobody holds the asset (keeps the DB constraint satisfied)
        values["assigned_employee_id"] = None

    update_row(db, "assets", asset_id, values)
    db.commit()
    return ok(fetch_asset(db, asset_id), "Asset updated successfully")


@router.post("/{asset_id}/assign")
def assign_asset(asset_id: int, body: AssignRequest, db=Depends(get_db)):
    asset = lock_asset(db, asset_id)  # row lock prevents double assignment under concurrent requests
    if asset["asset_status"] == "Assigned":
        raise HTTPException(409, "Asset is already assigned. Unassign it first.")
    if asset["asset_status"] != "Available":
        raise HTTPException(409, f"Assets that are '{asset['asset_status']}' cannot be assigned")

    employee = db.execute("SELECT * FROM employees WHERE id = %s", (body.employee_id,)).fetchone()
    if not employee:
        raise HTTPException(404, "Employee not found")
    if employee["employment_status"] != "Active":
        raise HTTPException(409, "Only active employees can receive assets")

    db.execute(
        "UPDATE assets SET asset_status = 'Assigned', assigned_employee_id = %s WHERE id = %s",
        (body.employee_id, asset_id),
    )
    db.commit()
    return ok(fetch_asset(db, asset_id), "Asset assigned successfully")


@router.post("/{asset_id}/unassign")
def unassign_asset(asset_id: int, db=Depends(get_db)):
    asset = lock_asset(db, asset_id)
    if asset["asset_status"] != "Assigned":
        raise HTTPException(409, "Asset is not currently assigned")

    db.execute(
        "UPDATE assets SET asset_status = 'Available', assigned_employee_id = NULL WHERE id = %s",
        (asset_id,),
    )
    db.commit()
    return ok(fetch_asset(db, asset_id), "Asset unassigned successfully")