from datetime import date
from typing import Optional

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)

from app.database import supabase
from app.routes.auth import require_admin
from app.services.package_service import upload_package_photo
from app.schemas import TourUpdate

router = APIRouter(
    prefix="/api/packages",
    tags=["Packages"]
)


# PUBLIC: View all published packages
@router.get("/")
def get_packages():
    response = (
        supabase.table("tours")
        .select("*")
        .eq("is_published", True)
        .order("created_at", desc=True)
        .execute()
    )

    return response.data


# PUBLIC: View one published package
@router.get("/{package_id}")
def get_package(package_id: str):
    response = (
        supabase.table("tours")
        .select("*")
        .eq("id", package_id)
        .eq("is_published", True)
        .maybe_single()
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=404,
            detail="Package not found"
        )

    return response.data


# ADMIN: Add a new package
@router.post("/")
def create_package(
    name: str = Form(...),
    destination: str = Form(...),
    price: float = Form(...),
    description: str = Form(...),
    contact_number: str = Form(...),
    travel_date: Optional[date] = Form(None),
    duration: Optional[str] = Form(None),
    status: str = Form("upcoming"),
    photo: UploadFile = File(...),
    admin=Depends(require_admin),
):
    if status not in ["upcoming", "ongoing", "completed"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid package status"
        )

    photo_url = upload_package_photo(photo)

    package_data = {
        "name": name,
        "destination": destination,
        "price": price,
        "description": description,
        "contact_number": contact_number,
        "travel_date": travel_date.isoformat() if travel_date else None,
        "duration": duration,
        "status": status,
        "photo_url": photo_url,
        "is_published": True,
    }

    response = (
        supabase.table("tours")
        .insert(package_data)
        .execute()
    )

    return {
        "message": "Package created successfully",
        "package": response.data[0] if response.data else None,
    }


# ADMIN: Edit package details and status
@router.patch("/{package_id}")
def update_package(
    package_id: str,
    package: TourUpdate,
    admin=Depends(require_admin),
):
    update_data = package.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No changes provided"
        )

    response = (
        supabase.table("tours")
        .update(update_data)
        .eq("id", package_id)
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=404,
            detail="Package not found"
        )

    return {
        "message": "Package updated successfully",
        "package": response.data[0]
    }


# ADMIN: Delete a package
@router.delete("/{package_id}")
def delete_package(
    package_id: str,
    admin=Depends(require_admin),
):
    response = (
        supabase.table("tours")
        .delete()
        .eq("id", package_id)
        .execute()
    )

    if not response.data:
        raise HTTPException(
            status_code=404,
            detail="Package not found"
        )

    return {
        "message": "Package deleted successfully"
    }
