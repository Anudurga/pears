// API Keys - Will be set from UI or localStorage
let OPENAI_API_KEY = '';
let COHERE_API_KEY = '';
let STABILITY_API_KEY = '';

function saveKeysToStorage() {
    localStorage.setItem('pear_openai_key', OPENAI_API_KEY);
    localStorage.setItem('pear_cohere_key', COHERE_API_KEY);
    localStorage.setItem('pear_stability_key', STABILITY_API_KEY);
}

function loadKeysFromStorage() {
    OPENAI_API_KEY = localStorage.getItem('pear_openai_key') || '';
    COHERE_API_KEY = localStorage.getItem('pear_cohere_key') || '';
    STABILITY_API_KEY = localStorage.getItem('pear_stability_key') || '';
    document.getElementById('openai-key').value = OPENAI_API_KEY;
    document.getElementById('cohere-key').value = COHERE_API_KEY;
    document.getElementById('stability-key').value = STABILITY_API_KEY;
}

function validateKey(key, name) {
    if (!key || key.trim().length === 0) {
        alert(`Please enter ${name} in the API Keys section and click Save Keys.`);
        return false;
    }
    return true;
}

document.getElementById('save-keys').addEventListener('click', () => {
    OPENAI_API_KEY = document.getElementById('openai-key').value.trim();
    COHERE_API_KEY = document.getElementById('cohere-key').value.trim();
    STABILITY_API_KEY = document.getElementById('stability-key').value.trim();
    saveKeysToStorage();
    alert('Keys saved! You can now use the app.');
});

loadKeysFromStorage();

document.getElementById('enhance-btn').addEventListener('click', enhancePrompt);
document.getElementById('approve-btn').addEventListener('click', generateImageFromText);
document.getElementById('analyze-btn').addEventListener('click', analyzeImage);

async function enhancePrompt() {
    const api = document.getElementById('text-api-select').value;
    if (api === 'openai' && !validateKey(OPENAI_API_KEY, 'OpenAI API Key')) return;
    if (api === 'cohere' && !validateKey(COHERE_API_KEY, 'Cohere API Key')) return;

    const text = document.getElementById('text-input').value;
    if (!text) return alert('Please enter text.');

    document.getElementById('loading-text').classList.remove('hidden');
    document.getElementById('enhance-btn').disabled = true;

    try {
        let enhanced;
        if (api === 'openai') {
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

            if (!response.ok) throw new Error('OpenAI API error');

            const data = await response.json();
            enhanced = data.choices[0].message.content;
        } else if (api === 'cohere') {
            const response = await fetch('https://api.cohere.ai/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${COHERE_API_KEY}`
                },
                body: JSON.stringify({
                    model: 'command',
                    prompt: `Enhance this prompt for image generation: ${text}`,
                    max_tokens: 100
                })
            });

            if (!response.ok) throw new Error('Cohere API error');

            const data = await response.json();
            enhanced = data.generations[0].text.trim();
        }

        document.getElementById('enhanced-content').textContent = enhanced;
        document.getElementById('enhanced-text').classList.remove('hidden');
    } catch (error) {
        alert('Error enhancing prompt: ' + error.message);
    } finally {
        document.getElementById('loading-text').classList.add('hidden');
        document.getElementById('enhance-btn').disabled = false;
    }
}

async function generateImageFromText() {
    const api = document.getElementById('image-api-select').value;
    if (api === 'openai' && !validateKey(OPENAI_API_KEY, 'OpenAI API Key')) return;
    if (api === 'stability' && !validateKey(STABILITY_API_KEY, 'Stability AI API Key')) return;

    const prompt = document.getElementById('enhanced-content').textContent;
    if (!prompt) return alert('No enhanced prompt available. Please enhance text first.');

    document.getElementById('approve-btn').disabled = true;
    document.getElementById('approve-btn').textContent = 'Generating...';

    try {
        let imageUrl;
        if (api === 'openai') {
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

            if (!response.ok) throw new Error('OpenAI API error');

            const data = await response.json();
            imageUrl = data.data[0].url;
        } else if (api === 'stability') {
            const response = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${STABILITY_API_KEY}`
                },
                body: JSON.stringify({
                    text_prompts: [{ text: prompt }],
                    cfg_scale: 7,
                    height: 1024,
                    width: 1024,
                    samples: 1,
                    steps: 30
                })
            });

            if (!response.ok) throw new Error('Stability API error');

            const data = await response.json();
            imageUrl = `data:image/png;base64,${data.artifacts[0].base64}`;
        }

        displayImage(imageUrl);
    } catch (error) {
        alert('Error generating image: ' + error.message);
    } finally {
        document.getElementById('approve-btn').disabled = false;
        document.getElementById('approve-btn').textContent = 'Approve and Generate Image';
    }
}

async function analyzeImage() {
    const genApi = document.getElementById('image-api-select').value;
    if (genApi === 'openai' && !validateKey(OPENAI_API_KEY, 'OpenAI API Key')) return;
    if (genApi === 'stability' && !validateKey(STABILITY_API_KEY, 'Stability AI API Key')) return;

    const file = document.getElementById('image-upload').files[0];
    if (!file) return alert('Please upload an image.');

    document.getElementById('loading-image').classList.remove('hidden');
    document.getElementById('analyze-btn').disabled = true;

    try {
        // Fallback image description: obtain from filename and fixed template.
        const filename = file.name.replace(/[-_]/g, ' ').replace(/\.[^.]+$/, '');
        const description = `A high-quality photo featuring ${filename} with vivid colors, clean composition, and modern style.`;

        const genApi = document.getElementById('image-api-select').value;

        if (genApi === 'openai') {
            const genResponse = await fetch('https://api.openai.com/v1/images/generations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${OPENAI_API_KEY}`
                },
                body: JSON.stringify({
                    prompt: `Generate 3 variations of this image style: ${description}`,
                    n: 3,
                    size: '512x512'
                })
            });

            if (!genResponse.ok) {
                const errText = await genResponse.text();
                console.error('OpenAI response error:', errText);
                throw new Error('OpenAI API error: ' + errText);
            }

            const data = await genResponse.json();
            data.data.forEach(img => displayImage(img.url));
        } else if (genApi === 'stability') {
            for (let i = 0; i < 3; i++) {
                const genResponse = await fetch('https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'Authorization': `Bearer ${STABILITY_API_KEY}`
                    },
                    body: JSON.stringify({
                        text_prompts: [{ text: `Generate a variation of this: ${description}` }],
                        cfg_scale: 7,
                        height: 1024,
                        width: 1024,
                        samples: 1,
                        steps: 30
                    })
                });

                if (!genResponse.ok) {
                    const errText = await genResponse.text();
                    console.error('Stability response error:', errText);
                    throw new Error('Stability API error: ' + errText);
                }

                const stabilityData = await genResponse.json();
                displayImage(`data:image/png;base64,${stabilityData.artifacts[0].base64}`);
            }
        }
    } catch (error) {
        console.error('analyzeImage error:', error);
        alert('Error processing image: ' + error.message);
    } finally {
        document.getElementById('loading-image').classList.add('hidden');
        document.getElementById('analyze-btn').disabled = false;
    }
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
    if (!url) {
        console.error('No image URL to display.');
        return;
    }
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Generated result';
    document.getElementById('image-results').appendChild(img);
}

document.getElementById('clear-results').addEventListener('click', () => {
    document.getElementById('image-results').innerHTML = '';
});