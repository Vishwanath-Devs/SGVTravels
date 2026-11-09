from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field


PackageStatus = Literal["upcoming", "ongoing", "completed"]


class TourCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    destination: str = Field(min_length=2, max_length=150)
    price: float = Field(ge=0)
    description: str = Field(min_length=5)
    contact_number: str = Field(min_length=7, max_length=20)
    travel_date: Optional[date] = None
    duration: Optional[str] = None
    status: PackageStatus = "upcoming"


class TourUpdate(BaseModel):
    name: Optional[str] = None
    destination: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)
    description: Optional[str] = None
    contact_number: Optional[str] = None
    travel_date: Optional[date] = None
    duration: Optional[str] = None
    status: Optional[PackageStatus] = None
    is_published: Optional[bool] = None


class EnquiryCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=150)
    phone_number: str = Field(min_length=7, max_length=20)
    tour_id: Optional[str] = None
    number_of_travellers: int = Field(default=1, ge=1)
    travel_date: Optional[date] = None
    message: Optional[str] = None
