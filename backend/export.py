"""
Export Module for Lead Generation App

This file handles exporting leads to CSV and Excel formats.
It provides functions to generate downloadable files from lead data.
"""

import csv
import io
from typing import List, Dict
from datetime import datetime

# For Excel export, we use openpyxl
# It's a pure Python library for reading/writing Excel files
try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    EXCEL_AVAILABLE = True
except ImportError:
    EXCEL_AVAILABLE = False
    print("⚠️ openpyxl not installed. Excel export will not be available.")


def export_to_csv(leads: List[Dict], include_headers: bool = True) -> str:
    """
    Export leads to CSV format.
    
    CSV (Comma-Separated Values) is a simple text format that can be
    opened in Excel, Google Sheets, and other spreadsheet applications.
    
    Args:
        leads: List of lead dictionaries to export
        include_headers: Whether to include column headers in the first row
    
    Returns:
        CSV content as a string
    
    Example output:
        Name,Address,Phone,Website,Rating,Reviews
        "Joe's Pizza","123 Main St","555-1234","http://...",4.5,100
    """
    if not leads:
        return ""
    
    # Create a string buffer to write CSV data
    output = io.StringIO()
    
    # Define the columns we want to export
    # These are the keys we'll look for in each lead dictionary
    fieldnames = [
        "name",
        "address",
        "phone",
        "website",
        "rating",
        "total_reviews",
        "has_website",
        "google_maps_url",
        "business_type",
        "place_id"
    ]
    
    # Create a CSV writer
    writer = csv.DictWriter(
        output,
        fieldnames=fieldnames,
        extrasaction="ignore",  # Ignore fields not in fieldnames
        quoting=csv.QUOTE_MINIMAL
    )
    
    # Write header row if requested
    if include_headers:
        writer.writeheader()
    
    # Write data rows
    for lead in leads:
        # Clean up the data before writing
        row = {
            "name": lead.get("name", ""),
            "address": lead.get("address", ""),
            "phone": lead.get("phone", ""),
            "website": lead.get("website", ""),
            "rating": lead.get("rating", ""),
            "total_reviews": lead.get("total_reviews", ""),
            "has_website": "Yes" if lead.get("has_website") else "No",
            "google_maps_url": lead.get("google_maps_url", ""),
            "business_type": lead.get("business_type", ""),
            "place_id": lead.get("place_id", "")
        }
        writer.writerow(row)
    
    # Get the CSV content as a string
    csv_content = output.getvalue()
    output.close()
    
    return csv_content


def export_to_excel(leads: List[Dict], job_info: Dict = None) -> bytes:
    """
    Export leads to Excel format (.xlsx).
    
    Excel files are more feature-rich than CSV:
    - Formatted headers with colors
    - Auto-sized columns
    - Multiple sheets possible
    - Better handling of special characters
    
    Args:
        leads: List of lead dictionaries to export
        job_info: Optional dictionary with search job info (business_type, city, etc.)
    
    Returns:
        Excel file content as bytes
    
    Raises:
        ImportError: If openpyxl is not installed
    """
    if not EXCEL_AVAILABLE:
        raise ImportError(
            "openpyxl is required for Excel export. "
            "Install it with: pip install openpyxl"
        )
    
    if not leads:
        # Return an empty workbook
        workbook = Workbook()
        output = io.BytesIO()
        workbook.save(output)
        return output.getvalue()
    
    # Create a new workbook
    workbook = Workbook()
    worksheet = workbook.active
    
    # Set the sheet title
    worksheet.title = "Leads"
    
    # Define styles for formatting
    header_font = Font(bold=True, color="FFFFFF", size=11)
    header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
    header_alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    
    # Border style
    thin_border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # Define column headers and their widths
    columns = [
        ("Name", 35),
        ("Address", 45),
        ("Phone", 18),
        ("Website", 40),
        ("Rating", 10),
        ("Reviews", 10),
        ("Has Website", 12),
        ("Google Maps", 50),
        ("Business Type", 25),
        ("Place ID", 30)
    ]
    
    # Write headers with formatting
    for col_idx, (header, width) in enumerate(columns, start=1):
        cell = worksheet.cell(row=1, column=col_idx, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = header_alignment
        cell.border = thin_border
        worksheet.column_dimensions[cell.column_letter].width = width
    
    # Set header row height
    worksheet.row_dimensions[1].height = 25
    
    # Write data rows
    for row_idx, lead in enumerate(leads, start=2):
        worksheet.cell(row=row_idx, column=1, value=lead.get("name", ""))
        worksheet.cell(row=row_idx, column=2, value=lead.get("address", ""))
        worksheet.cell(row=row_idx, column=3, value=lead.get("phone", ""))
        worksheet.cell(row=row_idx, column=4, value=lead.get("website", ""))
        worksheet.cell(row=row_idx, column=5, value=lead.get("rating", ""))
        worksheet.cell(row=row_idx, column=6, value=lead.get("total_reviews", ""))
        worksheet.cell(row=row_idx, column=7, value="Yes" if lead.get("has_website") else "No")
        worksheet.cell(row=row_idx, column=8, value=lead.get("google_maps_url", ""))
        worksheet.cell(row=row_idx, column=9, value=lead.get("business_type", ""))
        worksheet.cell(row=row_idx, column=10, value=lead.get("place_id", ""))
        
        # Add borders to data cells
        for col_idx in range(1, 11):
            worksheet.cell(row=row_idx, column=col_idx).border = thin_border
    
    # Add a summary sheet if job_info is provided
    if job_info:
        summary_sheet = workbook.create_sheet("Summary", 0)
        summary_sheet.column_dimensions["A"].width = 25
        summary_sheet.column_dimensions["B"].width = 40
        
        # Title
        title_cell = summary_sheet.cell(row=1, column=1, value="Lead Generation Report")
        title_cell.font = Font(bold=True, size=16, color="366092")
        summary_sheet.merge_cells("A1:B1")
        
        # Job information
        row = 3
        info_items = [
            ("Search Query", f"{job_info.get('business_type', 'N/A')} in {job_info.get('city', 'N/A')}"),
            ("Total Leads", len(leads)),
            ("Generated On", datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
            ("Status", job_info.get('status', 'Unknown')),
        ]
        
        for label, value in info_items:
            label_cell = summary_sheet.cell(row=row, column=1, value=label)
            label_cell.font = Font(bold=True)
            summary_sheet.cell(row=row, column=2, value=value)
            row += 1
        
        # Add statistics if available
        if leads:
            row += 2
            stats_title = summary_sheet.cell(row=row, column=1, value="Statistics")
            stats_title.font = Font(bold=True, size=12, color="366092")
            row += 1
            
            with_website = sum(1 for l in leads if l.get("has_website"))
            with_phone = sum(1 for l in leads if l.get("phone"))
            
            stats = [
                ("Leads with Website", f"{with_website} ({with_website/len(leads)*100:.1f}%)"),
                ("Leads without Website", f"{len(leads) - with_website} ({(len(leads) - with_website)/len(leads)*100:.1f}%)"),
                ("Leads with Phone", f"{with_phone} ({with_phone/len(leads)*100:.1f}%)"),
            ]
            
            for label, value in stats:
                label_cell = summary_sheet.cell(row=row, column=1, value=label)
                label_cell.font = Font(bold=True)
                summary_sheet.cell(row=row, column=2, value=value)
                row += 1
    
    # Freeze the header row
    worksheet.freeze_panes = "A2"
    
    # Save to bytes buffer
    output = io.BytesIO()
    workbook.save(output)
    output.seek(0)
    
    return output.getvalue()


def get_export_filename(format_type: str, business_type: str = "leads", city: str = "") -> str:
    """
    Generate a filename for the export file.
    
    Args:
        format_type: "csv" or "excel"
        business_type: Type of business searched for
        city: City that was searched
    
    Returns:
        Suggested filename string
    """
    # Clean up the business type and city for use in filename
    clean_business = business_type.lower().replace(" ", "_").replace("/", "_")
    clean_city = city.lower().replace(" ", "_").replace(",", "")
    
    # Add timestamp
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    
    # Determine extension
    extension = "csv" if format_type == "csv" else "xlsx"
    
    # Build filename
    if clean_city:
        filename = f"{clean_business}_{clean_city}_{timestamp}.{extension}"
    else:
        filename = f"{clean_business}_{timestamp}.{extension}"
    
    return filename


def get_content_type(format_type: str) -> str:
    """
    Get the HTTP Content-Type header value for a file format.
    
    Args:
        format_type: "csv" or "excel"
    
    Returns:
        Content-Type string for HTTP headers
    """
    if format_type == "csv":
        return "text/csv; charset=utf-8"
    elif format_type in ["excel", "xlsx"]:
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        return "application/octet-stream"
