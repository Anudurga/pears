// API Keys - Replace with your actual keys
const OPENAI_API_KEY = 'your-openai-api-key-here';

document.getElementById('enhance-btn').addEventListener('click', enhancePrompt);
document.getElementById('approve-btn').addEventListener('click', generateImageFromText);
document.getElementById('analyze-btn').addEventListener('click', analyzeImage);

async function enhancePrompt() {
    const text = document.getElementById('text-input').value;
    if (!text) return alert('Please enter text.');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [
                { role: 'system', content: 'Enhance this prompt for image generation. Make it more descriptive and vivid.' },
                { role: 'user', content: text }
            ]
        })
    });

    const data = await response.json();
    const enhanced = data.choices[0].message.content;
    document.getElementById('enhanced-content').textContent = enhanced;
    document.getElementById('enhanced-text').classList.remove('hidden');
}

async function generateImageFromText() {
    const prompt = document.getElementById('enhanced-content').textContent;

    const response = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            prompt: prompt,
            n: 1,
            size: '512x512'
        })
    });

    const data = await response.json();
    const imageUrl = data.data[0].url;
    displayImage(imageUrl);
}

async function analyzeImage() {
    const file = document.getElementById('image-upload').files[0];
    if (!file) return alert('Please upload an image.');

    const base64 = await toBase64(file);

    // Use GPT-4 vision to analyze
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: 'gpt-4-vision-preview',
            messages: [
                { role: 'user', content: [
                    { type: 'text', text: 'Describe this image in detail for generating similar variations.' },
                    { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${base64}` } }
                ]}
            ]
        })
    });

    const data = await response.json();
    const description = data.choices[0].message.content;

    // Generate variations
    const genResponse = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            prompt: `Generate a variation of this: ${description}`,
            n: 3,
            size: '512x512'
        })
    });

    const genData = await genResponse.json();
    genData.data.forEach(img => displayImage(img.url));
}

function toBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = error => reject(error);
    });
}

function displayImage(url) {
    const img = document.createElement('img');
    img.src = url;
    document.getElementById('image-results').appendChild(img);
}