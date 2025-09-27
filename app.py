import os
import smtplib
from dotenv import load_dotenv
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.mime.base import MIMEBase
from email import encoders

# Load environment variables from a .env file
load_dotenv()

# Initialize the Flask application
app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)

# --- CONFIGURATION ---
# Load email credentials from environment variables
SENDER_EMAIL = os.getenv("EMAIL_ADDRESS")
SENDER_PASSWORD = os.getenv("EMAIL_PASSWORD")
RECIPIENT_EMAIL = os.getenv("RECIPIENT_EMAIL")


# --- FRONTEND ROUTES (Serving HTML Pages) ---

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/citizen")
def citizen():
    return render_template("citizen.html")

@app.route("/workers")
def workers():
    return render_template("workers.html")

@app.route("/champions")
def champions():
    return render_template("champions.html")

@app.route("/facilities")
def facilities():
    return render_template("facilities.html")

@app.route("/report")
def report():
    return render_template("report.html")

@app.route("/map")
def map_page():
    return render_template("map.html")

@app.route("/analytics")
def analytics():
    return render_template("analytics.html")

@app.route("/training")
def training():
    return render_template("training.html")


@app.route('/maproute')
def maproute():
    return render_template('maproute.html')


@app.route("/facility-details")
def facility_details():
    return render_template("facility-details.html")




# --- API ROUTES (Handling Data and Emails) ---

@app.route("/api/send-report/", methods=["POST"])
def send_report():
    try:
        msg = MIMEMultipart()
        
        # Handle JSON data (from text-only report form)
        if 'application/json' in request.content_type:
            data = request.get_json()
            if not data or 'description' not in data or 'location' not in data:
                return jsonify({"error": "Missing description or location"}), 400

            msg['Subject'] = "New Text Waste Report Submitted"
            body = f"A new text-based report has been submitted.\n\nLocation: {data['location']}\n\nProblem Description:\n{data['description']}"
            msg.attach(MIMEText(body, 'plain'))

        # Handle form data (from photo upload form)
        elif 'multipart/form-data' in request.content_type:
            if 'location' not in request.form or 'photo' not in request.files:
                return jsonify({"error": "Missing location or photo"}), 400

            location = request.form['location']
            photo = request.files['photo']
            
            msg['Subject'] = "New Photo Waste Report Submitted"
            body = f"A new photo waste violation has been reported.\n\nLocation (Coordinates): {location}\n\nPlease see the attached image."
            msg.attach(MIMEText(body, 'plain'))

            # Attach the photo to the email
            part = MIMEBase('application', 'octet-stream')
            part.set_payload(photo.read())
            encoders.encode_base64(part)
            part.add_header('Content-Disposition', f"attachment; filename={photo.filename}")
            msg.attach(part)
        else:
            return jsonify({"error": "Unsupported data format"}), 415

        # Set email headers
        msg['From'] = SENDER_EMAIL
        msg['To'] = RECIPIENT_EMAIL
        
        # Connect to Gmail's SMTP server and send the email
        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SENDER_EMAIL, SENDER_PASSWORD)
        server.sendmail(SENDER_EMAIL, RECIPIENT_EMAIL, msg.as_string())
        server.quit()

        return jsonify({"message": "Report sent successfully!"}), 200

    except Exception as e:
        # Log the error to the console for debugging
        print(f"An error occurred in send_report: {e}")
        return jsonify({"error": "Failed to send report."}), 500


@app.route("/api/send-order-email/", methods=["POST"])
def send_order_email():
    try:
        data = request.get_json()
        if not data or not all(k in data for k in ['productName', 'productPrice', 'userName', 'userAddress', 'userPhone']):
            return jsonify({"error": "Missing order details"}), 400

        msg = MIMEMultipart()
        msg['From'] = SENDER_EMAIL
        msg['To'] = RECIPIENT_EMAIL
        msg['Subject'] = f"New Green Coin Shop Order: {data['productName']}"

        body = (
            f"A new order has been placed from the Green Coin Shop!\n\n"
            f"--- Product Details ---\n"
            f"Product: {data['productName']}\n"
            f"Price: {data['productPrice']} Green Coins\n\n"
            f"--- Delivery Details ---\n"
            f"Name: {data['userName']}\n"
            f"Address: {data['userAddress']}\n"
            f"Phone: {data['userPhone']}\n"
        )
        msg.attach(MIMEText(body, 'plain'))

        server = smtplib.SMTP('smtp.gmail.com', 587)
        server.starttls()
        server.login(SENDER_EMAIL, SENDER_PASSWORD)
        server.sendmail(SENDER_EMAIL, RECIPIENT_EMAIL, msg.as_string())
        server.quit()

        return jsonify({"message": "Order placed successfully!"}), 200

    except Exception as e:
        print(f"An error occurred in send_order_email: {e}")
        return jsonify({"error": "Failed to place order."}), 500


# --- MAIN EXECUTION BLOCK ---

if __name__ == "__main__":
    # Note: debug=True is for development only.
    # Set debug=False when you deploy your application.
    app.run(debug=True, port=8000)