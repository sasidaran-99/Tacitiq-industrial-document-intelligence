from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
out=Path("target/core-final")
im=Image.new("RGB",(1600,640),"white")
text = """Inspection report
Pump P-897
Model: Delta 920
Component: Bearing
Fault code: F42
Symptom: Elevated vibration
Procedure: Check the inspection record ZETA-81"""
ImageDraw.Draw(im).multiline_text((60,45),text,font=ImageFont.truetype("arial.ttf",54),fill="black",spacing=21)
im.save(out/"inspection.png")
if not (out/"scan.pdf").exists():
    im.save(out/"scan.pdf",resolution=170.0)
