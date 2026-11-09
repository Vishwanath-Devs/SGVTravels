
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field
from supabase import create_client

from app.config import SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
from app.database import supabase


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)

security = HTTPBearer()

# Separate client for admin login
auth_client = create_client(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
)


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


# VERIFY ADMIN ACCESS
def require_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    token = credentials.credentials

    try:
        response = supabase.auth.get_user(token)

        if not response or not response.user:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication."
            )

        user_id = str(response.user.id)

        admin = (
            supabase.table("admin_users")
            .select("user_id")
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )

        if not admin.data:
            raise HTTPException(
                status_code=403,
                detail="Admin access required."
            )

        return response.user

    except HTTPException:
        raise

    except Exception as error:
        print("ADMIN AUTH ERROR:", repr(error))

        raise HTTPException(
            status_code=401,
            detail="Authentication failed."
        ) from error


# ADMIN LOGIN
@router.post("/login")
def admin_login(credentials: AdminLoginRequest):

    try:
        response = auth_client.auth.sign_in_with_password({
            "email": credentials.email,
            "password": credentials.password
        })

        if not response.user or not response.session:
            raise HTTPException(
                status_code=401,
                detail="Invalid email or password."
            )

        user_id = str(response.user.id)

        admin = (
            supabase.table("admin_users")
            .select("user_id")
            .eq("user_id", user_id)
            .maybe_single()
            .execute()
        )

        if not admin.data:
            auth_client.auth.sign_out()

            raise HTTPException(
                status_code=403,
                detail="You are not authorized as an admin."
            )

        return {
            "message": "Admin login successful.",
            "access_token": response.session.access_token,
            "token_type": "bearer",
            "user": {
                "id": user_id,
                "email": response.user.email
            }
        }

    except HTTPException:
        raise

    except Exception as error:
        print("ADMIN LOGIN ERROR:", repr(error))

        raise HTTPException(
            status_code=401,
            detail="Login failed. Check your email and password."
        ) from error


# VERIFY ADMIN SESSION
@router.get("/me")
def get_admin_profile(admin=Depends(require_admin)):

    return {
        "id": str(admin.id),
        "email": admin.email,
        "role": "admin"
    }
