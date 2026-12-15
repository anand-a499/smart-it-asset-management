from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymysql.err import DataError, IntegrityError, OperationalError
from starlette.exceptions import HTTPException as StarletteHTTPException

from .config import CORS_ORIGINS
from .routers import assets, dashboard, employees, subscriptions

app = FastAPI(title="Smart IT Asset & Subscription Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Constraint names come from schema.sql
UNIQUE_MESSAGES = {
    "uq_employees_employee_id": "Employee ID already exists",
    "uq_employees_email": "Email address already exists",
    "uq_assets_asset_code": "Asset ID already exists",
}


def error_response(status_code: int, message: str, errors=None):
    return JSONResponse(
        status_code=status_code,
        content={"success": False, "message": message, "errors": errors or []},
    )


@app.exception_handler(StarletteHTTPException)
async def http_error(request, exc):
    return error_response(exc.status_code, str(exc.detail))


@app.exception_handler(RequestValidationError)
async def validation_error(request, exc):
    errors = []
    for err in exc.errors():
        loc = [str(p) for p in err["loc"] if p not in ("body", "query", "path")]
        errors.append({"field": ".".join(loc), "message": err["msg"].removeprefix("Value error, ")})
    message = "; ".join(f"{e['field']}: {e['message']}" if e["field"] else e["message"] for e in errors)
    return error_response(422, message or "Validation failed", errors)


@app.exception_handler(IntegrityError)
async def integrity_error(request, exc):
    code = exc.args[0] if exc.args else 0
    detail = str(exc.args[1]) if len(exc.args) > 1 else ""
    if code == 1062:  # duplicate entry
        for name, text in UNIQUE_MESSAGES.items():
            if name in detail:
                return error_response(409, text)
        return error_response(409, "A record with this unique value already exists")
    if code == 3819:  # CHECK constraint violated
        return error_response(422, "The data violates a database rule")
    if code == 1451:  # parent row referenced elsewhere
        return error_response(409, "This record is referenced by other records")
    if code == 1452:  # foreign key target missing
        return error_response(409, "Referenced record does not exist")
    return error_response(409, "Database integrity error")


@app.exception_handler(DataError)
async def data_error(request, exc):
    return error_response(422, "A value is too long or out of range")


@app.exception_handler(OperationalError)
async def db_down(request, exc):
    return error_response(503, "Database is unavailable")


app.include_router(employees.router)
app.include_router(assets.router)
app.include_router(subscriptions.router)
app.include_router(dashboard.router)


@app.get("/health", tags=["Health"])
def health():
    return {"success": True, "message": "API is running"}