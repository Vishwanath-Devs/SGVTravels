
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.database import supabase
from app.schemas import EnquiryCreate
from app.routes.auth import require_admin

router = APIRouter(
    prefix="/api/enquiries",
    tags=["Customer Enquiries"]
)


class EnquiryStatusUpdate(BaseModel):
    enquiry_status: Literal["new", "contacted", "completed"]


# PUBLIC: Submit a customer enquiry
@router.post("/")
def create_enquiry(enquiry: EnquiryCreate):

    if enquiry.tour_id:
        try:
            tour = (
                supabase.table("tours")
                .select("id")
                .eq("id", enquiry.tour_id)
                .eq("is_published", True)
                .maybe_single()
                .execute()
            )

            if not tour.data:
                raise HTTPException(
                    status_code=404,
                    detail="Selected package not found"
                )

        except HTTPException:
            raise
        except Exception as error:
            print("SUPABASE TOUR CHECK ERROR:", repr(error))
            raise HTTPException(
                status_code=500,
                detail="Unable to verify selected package."
            ) from error

    try:
        response = (
            supabase.table("enquiries")
            .insert(enquiry.model_dump(mode="json"))
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=500,
                detail="Enquiry could not be saved."
            )

        print("ENQUIRY SAVED:", response.data[0].get("id"))

        return {
            "message": "Your enquiry was submitted successfully!",
            "enquiry": response.data[0]
        }

    except HTTPException:
        raise
    except Exception as error:
        print("SUPABASE ENQUIRY ERROR:", repr(error))
        raise HTTPException(
            status_code=500,
            detail="Unable to save enquiry."
        ) from error


# ADMIN: View all customer enquiries
@router.get("/")
def get_enquiries(admin=Depends(require_admin)):

    try:
        response = (
            supabase.table("enquiries")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )

        return response.data or []

    except Exception as error:
        print("SUPABASE FETCH ENQUIRIES ERROR:", repr(error))
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve enquiries."
        ) from error


# ADMIN: Update enquiry status
@router.patch("/{enquiry_id}/status")
def update_enquiry_status(
    enquiry_id: str,
    status_data: EnquiryStatusUpdate,
    admin=Depends(require_admin)
):

    try:
        response = (
            supabase.table("enquiries")
            .update({
                "enquiry_status": status_data.enquiry_status
            })
            .eq("id", enquiry_id)
            .execute()
        )

        if not response.data:
            raise HTTPException(
                status_code=404,
                detail="Enquiry not found."
            )

        return {
            "message": "Enquiry status updated successfully.",
            "enquiry": response.data[0]
        }

    except HTTPException:
        raise
    except Exception as error:
        print("SUPABASE UPDATE ENQUIRY ERROR:", repr(error))
        raise HTTPException(
            status_code=500,
            detail="Unable to update enquiry status."
        ) from error
