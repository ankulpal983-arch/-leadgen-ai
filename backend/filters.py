"""
Lead Filtering Module for Lead Generation App

This file contains the filtering logic to help users find specific types of leads.
Filters include: no website, minimum rating, minimum reviews, has phone, etc.
"""

from typing import List, Dict, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_
from models import Lead


class LeadFilter:
    """
    A class to handle lead filtering operations.
    
    This class provides methods to filter leads based on various criteria.
    It supports both in-memory filtering (for lists) and database filtering (for queries).
    """
    
    def __init__(
        self,
        no_website: Optional[bool] = None,
        min_rating: Optional[float] = None,
        min_reviews: Optional[int] = None,
        has_phone: Optional[bool] = None,
        has_website: Optional[bool] = None,
        max_rating: Optional[float] = None,
        max_reviews: Optional[int] = None
    ):
        """
        Initialize the filter with criteria.
        
        Args:
            no_website: If True, only return leads without websites
            min_rating: Minimum Google rating (1-5 scale)
            min_reviews: Minimum number of Google reviews
            has_phone: If True, only return leads with phone numbers
            has_website: If True, only return leads with websites
            max_rating: Maximum Google rating (1-5 scale)
            max_reviews: Maximum number of Google reviews
        
        Note:
            no_website and has_website are mutually exclusive.
            If both are set, has_website takes precedence.
        """
        self.no_website = no_website
        self.min_rating = min_rating
        self.min_reviews = min_reviews
        self.has_phone = has_phone
        self.has_website = has_website
        self.max_rating = max_rating
        self.max_reviews = max_reviews
    
    def apply_to_list(self, leads: List[Dict]) -> List[Dict]:
        """
        Apply filters to a list of lead dictionaries (in-memory filtering).
        
        This is useful for filtering results that are already loaded in memory,
        such as when working with cached data or small datasets.
        
        Args:
            leads: List of lead dictionaries
        
        Returns:
            Filtered list of leads that match all criteria
        """
        filtered = leads
        
        # Filter: No website
        if self.no_website:
            filtered = [lead for lead in filtered if not lead.get("has_website", True)]
        
        # Filter: Has website
        elif self.has_website:
            filtered = [lead for lead in filtered if lead.get("has_website", False)]
        
        # Filter: Minimum rating
        if self.min_rating is not None:
            filtered = [
                lead for lead in filtered 
                if lead.get("rating") is not None and lead["rating"] >= self.min_rating
            ]
        
        # Filter: Maximum rating
        if self.max_rating is not None:
            filtered = [
                lead for lead in filtered 
                if lead.get("rating") is not None and lead["rating"] <= self.max_rating
            ]
        
        # Filter: Minimum reviews
        if self.min_reviews is not None:
            filtered = [
                lead for lead in filtered 
                if lead.get("total_reviews") is not None and lead["total_reviews"] >= self.min_reviews
            ]
        
        # Filter: Maximum reviews
        if self.max_reviews is not None:
            filtered = [
                lead for lead in filtered 
                if lead.get("total_reviews") is not None and lead["total_reviews"] <= self.max_reviews
            ]
        
        # Filter: Has phone
        if self.has_phone:
            filtered = [
                lead for lead in filtered 
                if lead.get("phone") is not None and lead["phone"].strip() != ""
            ]
        
        return filtered
    
    def apply_to_query(self, query, db: Session):
        """
        Apply filters to a SQLAlchemy query (database filtering).
        
        This is more efficient than in-memory filtering for large datasets
        because the database does the filtering, not Python.
        
        Args:
            query: SQLAlchemy query object
            db: Database session
        
        Returns:
            Modified query with filter conditions applied
        """
        # Filter: No website
        if self.no_website:
            query = query.filter(Lead.has_website == False)
        
        # Filter: Has website
        elif self.has_website:
            query = query.filter(Lead.has_website == True)
        
        # Filter: Minimum rating
        if self.min_rating is not None:
            query = query.filter(
                and_(
                    Lead.rating.isnot(None),
                    Lead.rating >= self.min_rating
                )
            )
        
        # Filter: Maximum rating
        if self.max_rating is not None:
            query = query.filter(
                and_(
                    Lead.rating.isnot(None),
                    Lead.rating <= self.max_rating
                )
            )
        
        # Filter: Minimum reviews
        if self.min_reviews is not None:
            query = query.filter(
                and_(
                    Lead.total_reviews.isnot(None),
                    Lead.total_reviews >= self.min_reviews
                )
            )
        
        # Filter: Maximum reviews
        if self.max_reviews is not None:
            query = query.filter(
                and_(
                    Lead.total_reviews.isnot(None),
                    Lead.total_reviews <= self.max_reviews
                )
            )
        
        # Filter: Has phone
        if self.has_phone:
            query = query.filter(
                and_(
                    Lead.phone.isnot(None),
                    Lead.phone != ""
                )
            )
        
        return query
    
    def to_dict(self) -> Dict:
        """
        Convert filter criteria to a dictionary.
        
        Useful for serialization (e.g., storing in database or sending to frontend).
        """
        return {
            "no_website": self.no_website,
            "has_website": self.has_website,
            "min_rating": self.min_rating,
            "max_rating": self.max_rating,
            "min_reviews": self.min_reviews,
            "max_reviews": self.max_reviews,
            "has_phone": self.has_phone
        }
    
    @classmethod
    def from_dict(cls, data: Dict) -> "LeadFilter":
        """
        Create a LeadFilter instance from a dictionary.
        
        Useful for deserialization (e.g., loading from database or frontend request).
        """
        return cls(
            no_website=data.get("no_website"),
            has_website=data.get("has_website"),
            min_rating=data.get("min_rating"),
            max_rating=data.get("max_rating"),
            min_reviews=data.get("min_reviews"),
            max_reviews=data.get("max_reviews"),
            has_phone=data.get("has_phone")
        )
    
    def get_description(self) -> str:
        """
        Get a human-readable description of the filter criteria.
        
        Returns:
            String describing what filters are applied
        """
        parts = []
        
        if self.no_website:
            parts.append("no website")
        elif self.has_website:
            parts.append("has website")
        
        if self.min_rating is not None:
            if self.max_rating is not None:
                parts.append(f"rating {self.min_rating}-{self.max_rating} stars")
            else:
                parts.append(f"rating ≥ {self.min_rating} stars")
        elif self.max_rating is not None:
            parts.append(f"rating ≤ {self.max_rating} stars")
        
        if self.min_reviews is not None:
            if self.max_reviews is not None:
                parts.append(f"{self.min_reviews}-{self.max_reviews} reviews")
            else:
                parts.append(f"≥ {self.min_reviews} reviews")
        elif self.max_reviews is not None:
            parts.append(f"≤ {self.max_reviews} reviews")
        
        if self.has_phone:
            parts.append("has phone")
        
        if not parts:
            return "No filters applied"
        
        return ", ".join(parts)


def filter_leads(
    leads: List[Dict],
    no_website: Optional[bool] = None,
    min_rating: Optional[float] = None,
    min_reviews: Optional[int] = None,
    has_phone: Optional[bool] = None
) -> List[Dict]:
    """
    Convenience function to quickly filter a list of leads.
    
    This is a simple wrapper that creates a LeadFilter and applies it.
    
    Args:
        leads: List of lead dictionaries
        no_website: Filter for businesses without websites
        min_rating: Minimum rating filter
        min_reviews: Minimum reviews filter
        has_phone: Filter for businesses with phone numbers
    
    Returns:
        Filtered list of leads
    
    Example:
        >>> filtered = filter_leads(leads, no_website=True, min_rating=4.0)
    """
    filter_obj = LeadFilter(
        no_website=no_website,
        min_rating=min_rating,
        min_reviews=min_reviews,
        has_phone=has_phone
    )
    return filter_obj.apply_to_list(leads)


def get_filter_statistics(leads: List[Dict]) -> Dict:
    """
    Get statistics about a list of leads to help users understand the data.
    
    Args:
        leads: List of lead dictionaries
    
    Returns:
        Dictionary with statistics like counts, averages, etc.
    """
    if not leads:
        return {
            "total": 0,
            "with_website": 0,
            "without_website": 0,
            "with_phone": 0,
            "avg_rating": None,
            "avg_reviews": None
        }
    
    total = len(leads)
    
    # Count leads with/without websites
    with_website = sum(1 for lead in leads if lead.get("has_website"))
    without_website = total - with_website
    
    # Count leads with phone numbers
    with_phone = sum(
        1 for lead in leads 
        if lead.get("phone") is not None and lead["phone"].strip() != ""
    )
    
    # Calculate average rating (excluding None values)
    ratings = [lead["rating"] for lead in leads if lead.get("rating") is not None]
    avg_rating = sum(ratings) / len(ratings) if ratings else None
    
    # Calculate average reviews (excluding None values)
    reviews = [lead["total_reviews"] for lead in leads if lead.get("total_reviews") is not None]
    avg_reviews = sum(reviews) / len(reviews) if reviews else None
    
    return {
        "total": total,
        "with_website": with_website,
        "without_website": without_website,
        "with_phone": with_phone,
        "avg_rating": round(avg_rating, 2) if avg_rating else None,
        "avg_reviews": round(avg_reviews, 1) if avg_reviews else None
    }
