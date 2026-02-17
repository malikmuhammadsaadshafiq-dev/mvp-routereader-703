export async function askAI(prompt: string, systemPrompt?: string): Promise<string> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, systemPrompt }),
  })
  
  if (!res.ok) {
    const error = await res.text()
    throw new Error(`AI request failed: ${error}`)
  }
  
  const data = await res.json()
  return data.result
}

export const ENDPOINT_EXTRACTION_PROMPT = `Analyze the provided backend source code and extract all REST API endpoints. Return a JSON array of endpoint objects with this exact structure:
[
  {
    "method": "GET|POST|PUT|DELETE|PATCH",
    "path": "/api/users/:id",
    "description": "Brief description of what this endpoint does",
    "parameters": [
      { "name": "id", "type": "string", "required": true, "description": "User identifier", "in": "path|query|header" }
    ],
    "requestBody": { "type": "object", "description": "Request body schema description", "required": false },
    "responses": [
      { "code": "200", "description": "Success response", "schema": "User object" }
    ],
    "framework": "express|fastify|nestjs|flask|django|rails|spring|laravel|gin|echo|other",
    "tags": ["users", "auth"]
  }
]

Rules:
1. Detect the framework from code patterns
2. Include all HTTP methods found
3. Parse path parameters (e.g., :id, {id})
4. Identify query parameters and body schemas
5. Return ONLY the JSON array, no markdown, no explanations`
