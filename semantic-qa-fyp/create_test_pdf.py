#!/usr/bin/env python3
"""
Create a simple test PDF for testing the upload endpoint
"""

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
import os

def create_test_pdf():
    """Create a simple test PDF with psychology content"""
    
    # Create the PDF
    filename = "semantic-qa-fyp/pdfs/test_course.pdf"
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    
    c = canvas.Canvas(filename, pagesize=letter)
    width, height = letter
    
    # Title
    c.setFont("Helvetica-Bold", 16)
    c.drawString(100, height - 100, "Introduction to Psychology")
    
    # Chapter 1
    c.setFont("Helvetica-Bold", 14)
    c.drawString(100, height - 150, "Chapter 1: What is Psychology?")
    
    c.setFont("Helvetica", 12)
    text = """
    Psychology is the scientific study of behavior and mental processes. It encompasses 
    the study of human thought, emotion, and behavior, and how these processes are 
    influenced by biological, social, and environmental factors.
    
    The field of psychology has many branches, including clinical psychology, 
    cognitive psychology, developmental psychology, and social psychology. Each 
    branch focuses on different aspects of human behavior and mental processes.
    """
    
    lines = text.strip().split('\n')
    y_position = height - 200
    
    for line in lines:
        if line.strip():
            c.drawString(100, y_position, line.strip())
            y_position -= 20
    
    # Chapter 2
    c.setFont("Helvetica-Bold", 14)
    c.drawString(100, y_position - 30, "Chapter 2: Research Methods")
    
    c.setFont("Helvetica", 12)
    text2 = """
    Psychological research uses various methods to study behavior and mental processes. 
    These include experimental methods, observational studies, case studies, and 
    surveys. Each method has its own advantages and limitations.
    
    Experimental methods allow researchers to establish cause-and-effect relationships 
    by manipulating variables and controlling for other factors. Observational studies 
    involve watching and recording behavior in natural settings.
    """
    
    lines2 = text2.strip().split('\n')
    y_position -= 60
    
    for line in lines2:
        if line.strip():
            c.drawString(100, y_position, line.strip())
            y_position -= 20
    
    # Save the PDF
    c.save()
    
    print(f"✅ Test PDF created: {filename}")
    print("📄 Content includes:")
    print("   - Introduction to Psychology")
    print("   - Chapter 1: What is Psychology?")
    print("   - Chapter 2: Research Methods")
    print("   - Sample psychology content for testing")

if __name__ == "__main__":
    create_test_pdf()
