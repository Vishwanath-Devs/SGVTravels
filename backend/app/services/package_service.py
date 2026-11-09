
import uuid

from fastapi import HTTPException, UploadFile
from app.database import supabase

BUCKET_NAME = "tour-images"
MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_TYPES = {
    "image/jpeg": ".jpg",
}


def upload_package_photo(file: UploadFile) -> str:
    # Check image type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Only JPG/JPEG images are allowed."
        )

    # Read and check file size
    file_content = file.file.read()

    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="Please select an image."
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="Image must be smaller than 5 MB."
        )

    # Generate a unique filename
    filename = f"{uuid.uuid4()}.jpg"
    file_path = f"packages/{filename}"

    try:
        # Upload image to Supabase Storage
        supabase.storage.from_(BUCKET_NAME).upload(
            path=file_path,
            file=file_content,
            file_options={
                "content-type": file.content_type,
                "upsert": "false",
            },
        )

        # Get public image URL
        public_url = supabase.storage.from_(
            BUCKET_NAME
        ).get_public_url(file_path)

        return public_url

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail="Unable to upload package image."
        ) from error
