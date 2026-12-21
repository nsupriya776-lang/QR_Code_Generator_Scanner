
// Generate QR Code

async function generateQR() {

    const text = document.getElementById("qrText").value.trim();
    const output = document.getElementById("qrOutput");

    if (!text) {
        output.textContent = "Please enter some text or a link.";
        return;
    }

    output.textContent = "Generating QR code...";

    try {

        const response = await fetch("/generate-qr", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ text: text })
        });

        const data = await response.json();

        if (!response.ok) {
            output.textContent = data.error;
            return;
        }

        output.innerHTML = "";

        const container = document.createElement("div");
        container.className = "qr-result";

        const image = document.createElement("img");
        image.src = data.image;
        image.alt = "Generated QR Code";

        const download = document.createElement("a");
        download.href = data.image;
        download.download = "my_qr_code.png";
        download.textContent = "Download QR Code";
        download.className = "download-link";

        container.appendChild(image);
        container.appendChild(download);

        output.appendChild(container);

    } catch (error) {

        output.textContent = "Something went wrong. Please try again.";

    }
}


// Scan Uploaded QR Image

async function scanUpload() {

    const file = document.getElementById("qrFile").files[0];
    const output = document.getElementById("uploadResult");

    if (!file) {
        output.textContent = "Please select an image first.";
        return;
    }

    if (!file.type.startsWith("image/")) {
        output.textContent = "Please select a valid image.";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    output.textContent = "Scanning image...";

    try {

        const response = await fetch("/scan-image", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (data.result) {
            showResult(output, data.result);
        } else {
            output.textContent = data.error;
        }

    } catch (error) {

        output.textContent = "Unable to scan the image.";

    }
}


// Start Webcam

let cameraStream = null;

async function startCamera() {

    const video = document.getElementById("video");
    const output = document.getElementById("cameraResult");

    try {

        if (cameraStream) {
            return;
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false
        });

        video.srcObject = cameraStream;

        await video.play();

        output.textContent = "Camera started. Show a QR code.";

    } catch (error) {

        cameraStream = null;
        output.textContent = "Unable to access camera. Check camera permission.";

    }
}


// Capture Webcam Frame and Scan

async function captureQR() {

    const video = document.getElementById("video");
    const canvas = document.getElementById("canvas");
    const output = document.getElementById("cameraResult");

    if (!cameraStream || !video.videoWidth) {

        output.textContent = "Please start the camera first.";
        return;

    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    context.drawImage(video, 0, 0);

    output.textContent = "Scanning QR code...";

    canvas.toBlob(async function(blob) {

        if (!blob) {
            output.textContent = "Unable to capture the frame.";
            return;
        }

        const formData = new FormData();

        formData.append("frame", blob, "webcam.jpg");

        try {

            const response = await fetch("/scan-frame", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (data.result) {
                showResult(output, data.result);
            } else {
                output.textContent = data.error;
            }

        } catch (error) {

            output.textContent = "Unable to scan the webcam frame.";

        }

    }, "image/jpeg");

}


// Stop Webcam

function stopCamera() {

    if (cameraStream) {

        cameraStream.getTracks().forEach(track => {
            track.stop();
        });

        cameraStream = null;

    }

    document.getElementById("video").srcObject = null;

    document.getElementById("cameraResult").textContent =
        "Camera stopped.";

}


// Display Scanned Result

function showResult(output, result) {

    output.innerHTML = "";

    const box = document.createElement("div");
    box.className = "result-box";

    const heading = document.createElement("h3");
    heading.textContent = "Scanned Result";

    const content = document.createElement("p");
    content.textContent = result;

    box.appendChild(heading);
    box.appendChild(content);

    try {

        const url = new URL(result);

        if (url.protocol === "http:" || url.protocol === "https:") {

            const link = document.createElement("a");

            link.href = url.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "Open Website";
            link.className = "result-link";

            box.appendChild(link);

        }

    } catch (error) {

        // Scanned content is not a valid URL.

    }

    output.appendChild(box);

}
