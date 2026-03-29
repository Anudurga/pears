// API Keys - Replace with your actual keys
const OPENAI_API_KEY = 'your-openai-api-key-here';
const COHERE_API_KEY = 'your-cohere-api-key-here';
const STABILITY_API_KEY = 'your-stability-api-key-here';

document.getElementById('enhance-btn').addEventListener('click', enhancePrompt);
document.getElementById('approve-btn').addEventListener('click', generateImageFromText);
document.getElementById('analyze-btn').addEventListener('click', analyzeImage);

async function enhancePrompt() {
    const text = document.getElementById('text-input').value;
    if (!text) return alert('Please enter text.');

    const api = document.getElementById('text-api-select').value;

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
    const prompt = document.getElementById('enhanced-content').textContent;
    const api = document.getElementById('image-api-select').value;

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
    const file = document.getElementById('image-upload').files[0];
    if (!file) return alert('Please upload an image.');

    document.getElementById('loading-image').classList.remove('hidden');
    document.getElementById('analyze-btn').disabled = true;

    try {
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

        if (!response.ok) throw new Error('API error');

        const data = await response.json();
        const description = data.choices[0].message.content;

        // Generate variations
        const genApi = document.getElementById('image-api-select').value;
        let genData;
        if (genApi === 'openai') {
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

            if (!genResponse.ok) throw new Error('OpenAI API error');

            genData = await genResponse.json();
            genData.data.forEach(img => displayImage(img.url));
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

                if (!genResponse.ok) throw new Error('Stability API error');

                const data = await genResponse.json();
                displayImage(`data:image/png;base64,${data.artifacts[0].base64}`);
            }
        }
    } catch (error) {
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
    const img = document.createElement('img');
    img.src = url;
    document.getElementById('image-results').appendChild(img);
}