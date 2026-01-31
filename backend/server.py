from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# =====================
# MODELS
# =====================

class Profile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    language: str = "en"
    pin_hash: Optional[str] = None
    biometric_enabled: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ProfileCreate(BaseModel):
    name: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    language: str = "en"

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    language: Optional[str] = None
    pin_hash: Optional[str] = None
    biometric_enabled: Optional[bool] = None

class Attachment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    file_type: str  # 'image' or 'pdf'
    data: str  # base64 encoded
    created_at: datetime = Field(default_factory=datetime.utcnow)

class AttachmentCreate(BaseModel):
    filename: str
    file_type: str
    data: str

class ExamRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    category: str  # blood_tests, imaging, cardiology, prescriptions, other
    exam_date: str
    doctor: Optional[str] = None
    diagnostic_center: Optional[str] = None
    notes: Optional[str] = None
    attachments: List[Attachment] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class ExamRecordCreate(BaseModel):
    title: str
    category: str
    exam_date: str
    doctor: Optional[str] = None
    diagnostic_center: Optional[str] = None
    notes: Optional[str] = None
    attachments: List[AttachmentCreate] = []

class ExamRecordUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    exam_date: Optional[str] = None
    doctor: Optional[str] = None
    diagnostic_center: Optional[str] = None
    notes: Optional[str] = None
    attachments: Optional[List[AttachmentCreate]] = None

# =====================
# PROFILE ROUTES
# =====================

@api_router.get("/")
async def root():
    return {"message": "MedVault API - Personal Medical Organizer"}

@api_router.get("/profile", response_model=Optional[Profile])
async def get_profile():
    profile = await db.profiles.find_one({})
    if profile:
        profile['id'] = str(profile.get('_id', profile.get('id', '')))
        return Profile(**profile)
    return None

@api_router.post("/profile", response_model=Profile)
async def create_profile(input: ProfileCreate):
    # Check if profile exists
    existing = await db.profiles.find_one({})
    if existing:
        raise HTTPException(status_code=400, detail="Profile already exists")
    
    profile_dict = input.model_dump()
    profile_obj = Profile(**profile_dict)
    await db.profiles.insert_one(profile_obj.model_dump())
    return profile_obj

@api_router.put("/profile", response_model=Profile)
async def update_profile(input: ProfileUpdate):
    profile = await db.profiles.find_one({})
    if not profile:
        # Create new profile if doesn't exist
        profile_dict = input.model_dump(exclude_none=True)
        profile_obj = Profile(**profile_dict)
        await db.profiles.insert_one(profile_obj.model_dump())
        return profile_obj
    
    update_data = input.model_dump(exclude_none=True)
    update_data['updated_at'] = datetime.utcnow()
    
    await db.profiles.update_one({}, {"$set": update_data})
    updated_profile = await db.profiles.find_one({})
    updated_profile['id'] = str(updated_profile.get('_id', updated_profile.get('id', '')))
    return Profile(**updated_profile)

# =====================
# EXAM RECORDS ROUTES
# =====================

@api_router.get("/exams", response_model=List[ExamRecord])
async def get_exams(
    category: Optional[str] = None,
    year: Optional[int] = None,
    search: Optional[str] = None
):
    query = {}
    
    if category:
        query['category'] = category
    
    if year:
        query['exam_date'] = {'$regex': f'^{year}'}
    
    if search:
        query['$or'] = [
            {'title': {'$regex': search, '$options': 'i'}},
            {'doctor': {'$regex': search, '$options': 'i'}},
            {'diagnostic_center': {'$regex': search, '$options': 'i'}},
            {'notes': {'$regex': search, '$options': 'i'}}
        ]
    
    exams = await db.exams.find(query).sort('exam_date', -1).to_list(1000)
    result = []
    for exam in exams:
        exam['id'] = str(exam.get('_id', exam.get('id', '')))
        result.append(ExamRecord(**exam))
    return result

@api_router.get("/exams/{exam_id}", response_model=ExamRecord)
async def get_exam(exam_id: str):
    exam = await db.exams.find_one({'id': exam_id})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    exam['id'] = str(exam.get('_id', exam.get('id', '')))
    return ExamRecord(**exam)

@api_router.post("/exams", response_model=ExamRecord)
async def create_exam(input: ExamRecordCreate):
    exam_dict = input.model_dump()
    
    # Convert attachments
    attachments = []
    for att in exam_dict.get('attachments', []):
        attachment = Attachment(**att)
        attachments.append(attachment.model_dump())
    
    exam_dict['attachments'] = attachments
    exam_obj = ExamRecord(**exam_dict)
    
    await db.exams.insert_one(exam_obj.model_dump())
    return exam_obj

@api_router.put("/exams/{exam_id}", response_model=ExamRecord)
async def update_exam(exam_id: str, input: ExamRecordUpdate):
    exam = await db.exams.find_one({'id': exam_id})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    update_data = input.model_dump(exclude_none=True)
    
    # Handle attachments if provided
    if 'attachments' in update_data:
        attachments = []
        for att in update_data['attachments']:
            attachment = Attachment(**att)
            attachments.append(attachment.model_dump())
        update_data['attachments'] = attachments
    
    update_data['updated_at'] = datetime.utcnow()
    
    await db.exams.update_one({'id': exam_id}, {"$set": update_data})
    updated_exam = await db.exams.find_one({'id': exam_id})
    updated_exam['id'] = str(updated_exam.get('_id', updated_exam.get('id', '')))
    return ExamRecord(**updated_exam)

@api_router.delete("/exams/{exam_id}")
async def delete_exam(exam_id: str):
    result = await db.exams.delete_one({'id': exam_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Exam not found")
    return {"message": "Exam deleted successfully"}

# Add attachment to existing exam
@api_router.post("/exams/{exam_id}/attachments", response_model=ExamRecord)
async def add_attachment(exam_id: str, attachment: AttachmentCreate):
    exam = await db.exams.find_one({'id': exam_id})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    
    new_attachment = Attachment(**attachment.model_dump())
    
    await db.exams.update_one(
        {'id': exam_id},
        {
            '$push': {'attachments': new_attachment.model_dump()},
            '$set': {'updated_at': datetime.utcnow()}
        }
    )
    
    updated_exam = await db.exams.find_one({'id': exam_id})
    updated_exam['id'] = str(updated_exam.get('_id', updated_exam.get('id', '')))
    return ExamRecord(**updated_exam)

# Delete attachment from exam
@api_router.delete("/exams/{exam_id}/attachments/{attachment_id}")
async def delete_attachment(exam_id: str, attachment_id: str):
    result = await db.exams.update_one(
        {'id': exam_id},
        {
            '$pull': {'attachments': {'id': attachment_id}},
            '$set': {'updated_at': datetime.utcnow()}
        }
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Exam or attachment not found")
    return {"message": "Attachment deleted successfully"}

# Get exam categories statistics
@api_router.get("/stats/categories")
async def get_category_stats():
    pipeline = [
        {'$group': {'_id': '$category', 'count': {'$sum': 1}}},
        {'$sort': {'count': -1}}
    ]
    stats = await db.exams.aggregate(pipeline).to_list(100)
    return {item['_id']: item['count'] for item in stats}

# Get exam years for filtering
@api_router.get("/stats/years")
async def get_exam_years():
    pipeline = [
        {'$project': {'year': {'$substr': ['$exam_date', 0, 4]}}},
        {'$group': {'_id': '$year'}},
        {'$sort': {'_id': -1}}
    ]
    years = await db.exams.aggregate(pipeline).to_list(100)
    return [item['_id'] for item in years if item['_id']]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
