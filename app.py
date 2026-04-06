from flask import Flask, request, jsonify, render_template
import requests
import json
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Ollama local API endpoint
OLLAMA_API_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "llama3"

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    user_input = request.json.get("message")
    
    if not user_input:
        return jsonify({"error": "No message provided"}), 400

    # System prompt for agricultural expertise
    system_prompt = "You are an expert Agriculture Assistant. Provide practical, clear, and scientific advice for farmers on crops, pests, and fertilizers. Keep responses helpful and empathetic. "
    full_prompt = system_prompt + user_input

    payload = {
        "model": MODEL_NAME,
        "prompt": full_prompt,
        "stream": False
    }

    try:
        response = requests.post(OLLAMA_API_URL, json=payload)
        response.raise_for_status()
        result = response.json()
        return jsonify({"response": result.get("response", "I'm sorry, I couldn't generate a response.")})
    except requests.exceptions.RequestException as e:
        return jsonify({"error": f"Ollama connection error: {str(e)}"}), 500

@app.route('/generate_guide', methods=['POST'])
def generate_guide():
    section_id = request.json.get("section")
    sub_topic = request.json.get("sub_topic", "").strip()
    
    if not section_id:
        return jsonify({"error": "No section id provided"}), 400

    # Base prompt headers
    topic_header = f" focusing SPECIFICALLY on '{sub_topic}'" if sub_topic else ""

    # Section-specific expert prompts
    prompts = {
        "crop-guide": f"Generate a highly detailed and structured Agriculture Expert Guide on Seasonal Crops{topic_header}. Include sections on soil preparation, planting timelines, moisture requirements, and harvesting cycles. Format beautifully with bullet points and bold headers.",
        "pest-control": f"Generate a comprehensive Agriculture Expert Guide on Integrated Pest Management (IPM){topic_header}. Cover common crop pests, organic prevention methods, and safe chemical treatment strategies. Format with clear headers and actionable bullet points.",
        "soil-health": f"Generate a professional Agriculture Expert Guide on Soil Health and Nutrient Management{topic_header}. Explain soil testing, pH balance, natural fertilizers, and crop rotation benefits. Include tips for improving soil texture and microbial life. Format with structure."
    }

    full_prompt = prompts.get(section_id, "Provide general agricultural advice.")

    payload = {
        "model": MODEL_NAME,
        "prompt": full_prompt,
        "stream": False
    }

    try:
        response = requests.post(OLLAMA_API_URL, json=payload)
        response.raise_for_status()
        result = response.json()
        return jsonify({"response": result.get("response", "No content generated.")})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
