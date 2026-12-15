import re
from datetime import date
from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

EmploymentStatus = Literal["Active", "Inactive"]
AssetCategory = Literal["Laptop", "Desktop", "Mobile Phone", "Monitor",
                        "Networking Equipment", "Accessories", "Other"]
AssetStatus = Literal["Available", "Assigned", "Under Maintenance", "Retired"]
SubscriptionCategory = Literal["Productivity Software", "Cloud Infrastructure", "Artificial Intelligence",
                               "Developer Tools", "Security", "Domain and Hosting", "Communication", "Other"]
BillingCycle = Literal["Monthly", "Quarterly", "Half-Yearly", "Yearly"]
SubscriptionStatus = Literal["Active", "Expired", "Cancelled"]

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _check_email(v):
    if v is None:
        return v
    v = v.lower()
    if not EMAIL_RE.match(v):
        raise ValueError("Enter a valid email address")
    return v


class Base(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


# ---------------- Employees ----------------
class EmployeeCreate(Base):
    employee_id: str = Field(min_length=1, max_length=50)
    employee_name: str = Field(min_length=1, max_length=120)
    email: str = Field(max_length=255)
    department: str = Field(min_length=1, max_length=100)
    employment_status: EmploymentStatus = "Active"

    @field_validator("email")
    @classmethod
    def valid_email(cls, v):
        return _check_email(v)


class EmployeeUpdate(Base):
    employee_id: Optional[str] = Field(None, min_length=1, max_length=50)
    employee_name: Optional[str] = Field(None, min_length=1, max_length=120)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, min_length=1, max_length=100)
    employment_status: Optional[EmploymentStatus] = None

    @field_validator("email")
    @classmethod
    def valid_email(cls, v):
        return _check_email(v)


# ---------------- Assets ----------------
class AssetCreate(Base):
    asset_code: str = Field(min_length=1, max_length=50)
    asset_name: str = Field(min_length=1, max_length=150)
    asset_category: AssetCategory
    brand: str = Field(min_length=1, max_length=100)
    model: str = Field(min_length=1, max_length=100)
    serial_number: str = Field(min_length=1, max_length=100)
    purchase_date: date
    purchase_price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: date
    notes: Optional[str] = None

    @model_validator(mode="after")
    def check_dates(self):
        if self.warranty_expiry_date < self.purchase_date:
            raise ValueError("Warranty expiry date cannot be earlier than the purchase date")
        return self


class AssetUpdate(Base):
    asset_code: Optional[str] = Field(None, min_length=1, max_length=50)
    asset_name: Optional[str] = Field(None, min_length=1, max_length=150)
    asset_category: Optional[AssetCategory] = None
    brand: Optional[str] = Field(None, min_length=1, max_length=100)
    model: Optional[str] = Field(None, min_length=1, max_length=100)
    serial_number: Optional[str] = Field(None, min_length=1, max_length=100)
    purchase_date: Optional[date] = None
    purchase_price: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    warranty_expiry_date: Optional[date] = None
    asset_status: Optional[AssetStatus] = None
    notes: Optional[str] = None


class AssignRequest(Base):
    employee_id: int  # the employee's database id (employees.id)


# ---------------- Subscriptions ----------------
class SubscriptionCreate(Base):
    subscription_name: str = Field(min_length=1, max_length=150)
    service_provider: str = Field(min_length=1, max_length=150)
    subscription_category: SubscriptionCategory
    subscription_cost: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    billing_cycle: BillingCycle
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int = Field(gt=0)
    used_licenses: int = Field(0, ge=0)
    subscription_status: SubscriptionStatus = "Active"
    auto_renewal: bool = False
    notes: Optional[str] = None

    @model_validator(mode="after")
    def check_rules(self):
        if self.used_licenses > self.total_licenses:
            raise ValueError("Used licenses cannot exceed total licenses")
        if self.next_renewal_date < self.subscription_start_date:
            raise ValueError("Next renewal date cannot be earlier than the start date")
        return self


class SubscriptionUpdate(Base):
    subscription_name: Optional[str] = Field(None, min_length=1, max_length=150)
    service_provider: Optional[str] = Field(None, min_length=1, max_length=150)
    subscription_category: Optional[SubscriptionCategory] = None
    subscription_cost: Optional[Decimal] = Field(None, gt=0, max_digits=12, decimal_places=2)
    billing_cycle: Optional[BillingCycle] = None
    subscription_start_date: Optional[date] = None
    next_renewal_date: Optional[date] = None
    total_licenses: Optional[int] = Field(None, gt=0)
    used_licenses: Optional[int] = Field(None, ge=0)
    subscription_status: Optional[SubscriptionStatus] = None
    auto_renewal: Optional[bool] = None
    notes: Optional[str] = None