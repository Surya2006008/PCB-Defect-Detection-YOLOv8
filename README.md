# PCB Defect Detection using YOLOv8

## Overview
This project focuses on **automatic defect detection in Printed Circuit Boards (PCBs)** using **YOLOv8**, a state-of-the-art object detection model. By leveraging the **DeepPCB dataset**, the model is trained to identify and classify various types of PCB defects with high accuracy.

## Objective
The primary goal of this project is to develop a **computer vision model** capable of detecting and classifying PCB defects into six categories:

- **Open**
- **Short**
- **Mousebite**
- **Spur**
- **Copper**
- **Pin-hole**

This solution can be applied to **automated quality control systems** in PCB manufacturing, reducing manual inspection efforts and improving efficiency.

## Project Structure
```
├── website/              # Flask web application and its demo assets
├── examples/             # Sample images before and after detection
│   ├── original.jpg      # Original PCB image
│   ├── detected.jpg      # Image with detected defects
│
├── weights/best.pt       # Model weights used by the web application
├── model/yolov8n_pcb/results.csv  # Training metrics shown in the dashboard
├── PCB-defect -detection.ipynb    # Training and inference notebook
└── requirements.txt      # Python dependencies
```

## Example Output
Below is an example of the defect detection results:

| Original Image | Detected Defects |
|---------------|-----------------|
| ![Original PCB](examples/original.jpg) | ![Detected PCB](examples/detected.png) |

The detected defects are highlighted with bounding boxes and classified into one of the six defect categories.

## Web Application & Live Inspector

The project includes an interactive web dashboard for real-time Automated Optical Inspection (AOI).

### Features:
- **Interactive Split-Comparison Slider**: Drag divider across PCB image to compare raw board traces with YOLOv8 defect bounding boxes.
- **Custom Image Upload**: Drag-and-drop or upload custom PCB photos for instant defect inference.
- **Defect Filter & Confidence Tuning**: Real-time adjustment of confidence thresholds and per-class filters.
- **Quality Inspection Report**: Automated PASS/FAIL status generation, defect logs, and printable/downloadable JSON inspection reports.
- **Training Analytics**: Interactive convergence curves for losses, precision, recall, and mAP across all 19 epochs.

### 1-Click Launch:
Double-click `start_website.bat` in the project root, or execute:
```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python website\app.py
```
Then navigate to: **`http://127.0.0.1:5000`**

## Training data

The training datasets and generated experiment outputs are deliberately excluded from this repository to keep it lightweight and avoid publishing unnecessary files. Download the DeepPCB dataset separately if you want to retrain the model.

---
This project serves as an efficient **deep learning-based quality control solution** for PCB defect detection, offering potential applications in real-world manufacturing and automated inspection systems.

