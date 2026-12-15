from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException

from ..database import get_db, update_row
from ..schemas import EmployeeCreate, EmployeeUpdate
from ..utils import build_where, ok

router = APIRouter(prefix="/employees", tags=["Employees"])


def fetch_employee(db, employee_id: int):
    row = db.execute("SELECT * FROM employees WHERE id = %s", (employee_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Employee not found")
    return row


@router.post("", status_code=201)
def create_employee(body: EmployeeCreate, db=Depends(get_db)):
    cur = db.execute(
        """INSERT INTO employees (employee_id, employee_name, email, department, employment_status)
           VALUES (%s, %s, %s, %s, %s)""",
        (body.employee_id, body.employee_name, body.email, body.department, body.employment_status),
    )
    new_id = cur.lastrowid
    db.commit()
    return ok(fetch_employee(db, new_id), "Employee created successfully")


@router.get("/departments")
def list_departments(db=Depends(get_db)):
    rows = db.execute("SELECT DISTINCT department FROM employees ORDER BY department").fetchall()
    return ok([r["department"] for r in rows])


@router.get("")
def list_employees(
    department: Optional[str] = None,
    status: Optional[Literal["Active", "Inactive"]] = None,
    q: Optional[str] = None,
    db=Depends(get_db),
):
    clauses, params = [], []
    if department:
        clauses.append("e.department = %s")
        params.append(department)
    if status:
        clauses.append("e.employment_status = %s")
        params.append(status)
    if q:
        clauses.append("(e.employee_name LIKE %s OR e.employee_id LIKE %s OR e.email LIKE %s)")
        params += [f"%{q}%"] * 3

    rows = db.execute(
        f"""SELECT e.*,
                   (SELECT COUNT(*) FROM assets a WHERE a.assigned_employee_id = e.id) AS assigned_assets_count
            FROM employees e {build_where(clauses)}
            ORDER BY e.employee_name""",
        params,
    ).fetchall()
    return ok(rows)


@router.get("/{employee_id}")
def get_employee(employee_id: int, db=Depends(get_db)):
    employee = fetch_employee(db, employee_id)
    employee["assigned_assets"] = db.execute(
        """SELECT id, asset_code, asset_name, asset_category, brand, model, purchase_price
           FROM assets WHERE assigned_employee_id = %s ORDER BY asset_name""",
        (employee_id,),
    ).fetchall()
    return ok(employee)


@router.patch("/{employee_id}")
def update_employee(employee_id: int, body: EmployeeUpdate, db=Depends(get_db)):
    current = fetch_employee(db, employee_id)
    values = body.model_dump(exclude_unset=True, exclude_none=True)
    if not values:
        raise HTTPException(400, "No fields provided to update")

    if values.get("employment_status") == "Inactive" and current["employment_status"] == "Active":
        n = db.execute(
            "SELECT COUNT(*) AS n FROM assets WHERE assigned_employee_id = %s", (employee_id,)
        ).fetchone()["n"]
        if n:
            raise HTTPException(409, f"Employee still has {n} assigned asset(s). Unassign them first.")

    row = update_row(db, "employees", employee_id, values)
    db.commit()
    return ok(row, "Employee updated successfully")