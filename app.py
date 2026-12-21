
from flask import Flask, render_template, request, jsonify
import qrcode
import cv2
import numpy as np
import base64
from io import BytesIO

app = Flask(__name__)


# Home Page
@app.route("/")
def home():
    return render_template("index.html")


# Generate QR Page
@app.route("/generate")
def generate_page():
    return render_template("generate.html")


# Scan QR Page
@app.route("/scan")
def scan_page():
    return render_template("scan.html")


# About Page
@app.route("/about")
def about():
    return render_template("about.html")


# Generate QR Code
@app.route("/generate-qr", methods=["POST"])
def generate_qr():

    data = request.json.get("text", "").strip()

    if not data:
        return jsonify({"error": "Please enter text or a link."}), 400

    qr = qrcode.make(data)

    buffer = BytesIO()
    qr.save(buffer, format="PNG")

    image_data = base64.b64encode(buffer.getvalue()).decode("utf-8")

    return jsonify({
        "image": "data:image/png;base64," + image_data
    })


# QR Scanning Function
def scan_qr(image):

    detector = cv2.QRCodeDetector()
    result, points, straight = detector.detectAndDecode(image)

    return result


# Scan Uploaded Image
@app.route("/scan-image", methods=["POST"])
def scan_image():

    if "file" not in request.files:
        return jsonify({"error": "Please select an image."}), 400

    file = request.files["file"]

    image_data = np.frombuffer(file.read(), np.uint8)
    image = cv2.imdecode(image_data, cv2.IMREAD_COLOR)

    if image is None:
        return jsonify({"error": "Invalid image file."}), 400

    result = scan_qr(image)

    if result:
        return jsonify({"result": result})

    return jsonify({"error": "No QR code found. Try another image."}), 400


# Scan Webcam Frame
@app.route("/scan-frame", methods=["POST"])
def scan_frame():

    if "frame" not in request.files:
        return jsonify({"error": "No frame received."}), 400

    frame_data = np.frombuffer(
        request.files["frame"].read(), np.uint8
    )

    frame = cv2.imdecode(frame_data, cv2.IMREAD_COLOR)

    if frame is None:
        return jsonify({"error": "Invalid frame."}), 400

    result = scan_qr(frame)

    if result:
        return jsonify({"result": result})

    return jsonify({"error": "No QR code found. Try again."}), 400


if __name__ == "__main__":
    app.run(debug=True)
