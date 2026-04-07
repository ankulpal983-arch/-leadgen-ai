"""
Database Configuration for Lead Generation App

This file sets up the SQLite database connection and session management.
SQLite is a simple, file-based database that doesn't require a separate server.
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os

# Get the directory where this file is located
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# SQLite database file path
# The database will be stored as 'leads.db' in the same folder as this file
DATABASE_URL = f"sqlite:///{os.path.join(BASE_DIR, 'leads.db')}"

# Create the SQLAlchemy engine
# connect_args is needed for SQLite to allow multi-threading (required for FastAPI)
engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False}
)

# Create a session factory
# Sessions are used to interact with the database (add, query, delete records)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for our models
# All model classes will inherit from this base
Base = declarative_base()


def get_db():
    """
    Dependency function to get a database session.
    
    This function is used with FastAPI's dependency injection system.
    It creates a new database session for each request and ensures
    the session is properly closed when the request is done.
    
    Usage in FastAPI routes:
        @app.get("/items")
        def get_items(db: Session = Depends(get_db)):
            ...
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Initialize the database by creating all tables.
    
    This function should be called when the application starts.
    It reads all the model classes and creates the corresponding tables
    in the SQLite database file.
    """
    Base.metadata.create_all(bind=engine)
    print("✅ Database initialized successfully!")
