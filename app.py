from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os
from datetime import datetime
import uuid
import docx2txt
import PyPDF2
from dotenv import load_dotenv
import google.generativeai as genai

# Initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Load environment variables
load_dotenv()

# Configuration
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 5 * 1024 * 1024  # 5MB limit
app.config['ALLOWED_EXTENSIONS'] = {'pdf', 'docx'}
app.config['STATIC_FOLDER'] = 'static'

# Configure Gemini AI
genai.configure(api_key=os.getenv('GOOGLE_API_KEY'))
model = genai.GenerativeModel('models/gemini-1.5-pro')

# Database setup
DATABASE = 'resume_analyzer.db'

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
        ''')
        db.execute('''
            CREATE TABLE IF NOT EXISTS uploads (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                filename TEXT NOT NULL,
                original_name TEXT NOT NULL,
                upload_date TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        db.commit()

# Initialize the database
init_db()

# Helper function to check file type
def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']

# Signup route
@app.route('/signup', methods=['POST'])
def signup():
    data = request.json
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')

    if not name or not email or not password:
        return jsonify({'error': 'Missing fields'}), 400

    hashed_password = generate_password_hash(password)
    user_id = str(uuid.uuid4())
    created_at = datetime.utcnow().isoformat()

    try:
        db = get_db()
        cursor = db.cursor()
        cursor.execute('INSERT INTO users (id, name, email, password, created_at) VALUES (?, ?, ?, ?, ?)',
                       (user_id, name, email, hashed_password, created_at))
        db.commit()
        return jsonify({'message': 'User registered successfully'})
    except sqlite3.IntegrityError:
        return jsonify({'error': 'Email already exists'}), 409

# File upload route - Updated to match frontend expectations
@app.route('/upload', methods=['POST'])
def upload_file():
    if 'resume' not in request.files:  # Changed from 'file' to 'resume' to match frontend
        return jsonify({'error': 'No file part'}), 400

    file = request.files['resume']

    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400

    if file and allowed_file(file.filename):
        filename = str(uuid.uuid4()) + "_" + file.filename
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)

        if not os.path.exists(app.config['UPLOAD_FOLDER']):
            os.makedirs(app.config['UPLOAD_FOLDER'])

        file.save(file_path)

        return jsonify({
            'message': 'File uploaded successfully', 
            'filename': filename,
            'original_name': file.filename
        })
    else:
        return jsonify({'error': 'Invalid file type. Only PDF and DOCX files are allowed.'}), 400

# Analysis route
@app.route('/analyze', methods=['POST'])
def analyze_resume():
    data = request.json
    filename = data.get('filename')
    
    if not filename:
        return jsonify({'error': 'Filename is required'}), 400
    
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    
    if not os.path.exists(file_path):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        # Extract text based on file type
        if filename.endswith('.pdf'):
            with open(file_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                text = "\n".join([page.extract_text() for page in reader.pages])
        elif filename.endswith('.docx'):
            text = docx2txt.process(file_path)
        else:
            return jsonify({'error': 'Unsupported file type'}), 400
        
        # Analyze with Gemini AI
        prompt = f"""Analyze this resume and provide detailed feedback:
        {text}
        
        Provide feedback on:
        1. Overall structure and formatting
        2. Key strengths
        3. Areas for improvement
        4. Missing sections
        5. Suggestions for optimization"""
        
        response = model.generate_content(prompt)
        return jsonify({'analysis': response.text})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Q&A route
@app.route('/qna', methods=['POST'])
def question_answer():
    data = request.json
    filename = data.get('filename')
    question = data.get('question')
    
    if not filename or not question:
        return jsonify({'error': 'Filename and question are required'}), 400
    
    file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
    
    if not os.path.exists(file_path):
        return jsonify({'error': 'File not found'}), 404
    
    try:
        # Extract text based on file type
        if filename.endswith('.pdf'):
            with open(file_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                text = "\n".join([page.extract_text() for page in reader.pages])
        elif filename.endswith('.docx'):
            text = docx2txt.process(file_path)
        else:
            return jsonify({'error': 'Unsupported file type'}), 400
        
        # Answer question with Gemini AI
        prompt = f"""Based on this resume:
        {text}
        
        Answer the following question:
        {question}"""
        
        response = model.generate_content(prompt)
        return jsonify({'answer': response.text})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Serve static files
@app.route('/static/<path:path>')
def send_static(path):
    return send_from_directory(app.config['STATIC_FOLDER'], path)

# Home route
@app.route('/')
def home():
    return "Resume Analyzer API is running!"

if __name__ == '__main__':
    app.run(debug=True)