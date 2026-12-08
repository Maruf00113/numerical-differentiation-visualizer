
const API_URL = 'http://localhost:5000/api/calculation';

export async function calculateDerivative(method, payload) {
    const response = await fetch(`${API_URL}/${method}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Calculation failed');
    }

    return data;
}
