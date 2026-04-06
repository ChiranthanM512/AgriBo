document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chatForm');
    const userInput = document.getElementById('userInput');
    const chatWindow = document.getElementById('chatWindow');
    const typingIndicator = document.getElementById('typingIndicator');

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const message = userInput.value.trim();
        
        if (!message) return;

        // Add user message to UI
        addMessage(message, 'user-message', '<i class="fas fa-user"></i>');
        userInput.value = '';

        // Show typing indicator
        typingIndicator.style.display = 'flex';
        chatWindow.scrollTop = chatWindow.scrollHeight;

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ message: message }),
            });

            const data = await response.json();
            
            // Hide typing indicator
            typingIndicator.style.display = 'none';

            if (data.response) {
                addMessage(data.response, 'bot-message', '<i class="fas fa-robot"></i>');
            } else if (data.error) {
                addMessage("Oops! There was an error connecting to the local LLM. Make sure Ollama is running.", 'bot-message', '<i class="fas fa-exclamation-triangle"></i>');
            }
        } catch (error) {
            typingIndicator.style.display = 'none';
            addMessage("Unable to connect to the server. Please check if the Flask backend is running.", 'bot-message', '<i class="fas fa-wifi-slash"></i>');
        }
        
        chatWindow.scrollTop = chatWindow.scrollHeight;
    });

    function addMessage(text, className, iconHtml) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${className}`;
        
        messageDiv.innerHTML = `
            <div class="avatar">${iconHtml}</div>
            <div class="text">${formatText(text)}</div>
        `;
        
        chatWindow.appendChild(messageDiv);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    function formatText(text) {
        // Basic Markdown-like formatting for bold and lists
        return text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>')
            .replace(/• (.*?)(<br>|$)/g, '<li>$1</li>');
    }

    // Global Section Swapping
    window.switchSection = function(sectionId, element) {
        // Hide all sections
        document.querySelectorAll('.view-section').forEach(section => {
            section.classList.remove('active');
        });

        // Show target section
        const targetSection = document.getElementById(`section-${sectionId}`);
        if (targetSection) {
            targetSection.classList.add('active');
        }

        // Update sidebar active state
        if (element) {
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
            });
            element.classList.add('active');
        } else {
            // Handle if called via return-btn (Back to Assistant)
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
                if (item.getAttribute('onclick')?.includes('assistant')) {
                    item.classList.add('active');
                }
            });
        }
    };

    // Load AI-Generated Guide
    window.loadGuide = async function(sectionId) {
        const placeholder = document.getElementById(`content-${sectionId}`);
        const guideBox = document.getElementById(`guide-${sectionId}`);
        const btn = placeholder.querySelector('button');
        const subTopicInput = document.getElementById(`input-${sectionId}`);
        const subTopic = subTopicInput ? subTopicInput.value.trim() : "";

        // Loading state
        const originalBtnText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating Expert Guide...';
        btn.disabled = true;

        try {
            const response = await fetch('/generate_guide', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    section: sectionId,
                    sub_topic: subTopic
                })
            });

            const data = await response.json();

            if (data.response) {
                // Formatting AI content
                let html = formatGuideContent(data.response);
                
                // Add a back button at the bottom
                html += `<div style="text-align:center; margin-top:30px;">
                            <button class="return-btn" onclick="switchSection('assistant')">Back to Assistant</button>
                         </div>`;
                
                guideBox.innerHTML = html;
                
                // Transition UI
                placeholder.classList.add('hidden');
                guideBox.classList.remove('hidden');
            } else {
                throw new Error(data.error || "Generation failed");
            }
        } catch (error) {
            console.error("Error loading guide:", error);
            btn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Try Again';
            btn.disabled = false;
            alert("Could not connect to Ollama. Make sure it is running.");
        }
    };

    function formatGuideContent(text) {
        // Simple markdown-style formatter for headers and lists
        return text
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/• (.*$)/gim, '<li>$1</li>')
            .replace(/(<li>.*<\/li>)/gms, '<ul>$1</ul>')
            .replace(/^/g, '<p>') + '</p>';
    }
});
